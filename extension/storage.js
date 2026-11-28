// マトリックス表の保存・読み込み。
//
// 同期オン (既定): chrome.storage.sync に保存する。Chrome の同期が有効なら
//   Google アカウント経由で同じアカウントの他の端末にも配られる。
//   v0.1.x (Plasmo 版) と同じく JSON 文字列で保存するので、旧版の端末ともそのまま共有できる。
// 同期オフ: chrome.storage.local (この端末内のみ) に保存し、sync 側のデータは削除する。
//
// 同期オン/オフの設定自体は端末ごと (chrome.storage.local) に持つ。

const STL_MATRIX_KEY = "matrix"
const STL_SYNC_PREF_KEY = "syncEnabled"
const STL_ROWS = 7
const STL_COLS = 10

function stlIsValidMatrix(value) {
  return (
    Array.isArray(value) &&
    value.length === STL_ROWS &&
    value.every(
      (row) =>
        Array.isArray(row) &&
        row.length === STL_COLS &&
        row.every((cell) => typeof cell === "string")
    )
  )
}

function stlEmptyMatrix() {
  return Array.from({ length: STL_ROWS }, () => Array(STL_COLS).fill(""))
}

function stlIsMatrixFilled(matrix) {
  return stlIsValidMatrix(matrix) && matrix.some((row) => row.some((cell) => cell !== ""))
}

function stlParse(value) {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value)
    } catch {
      return null
    }
  }
  return stlIsValidMatrix(value) ? value : null
}

async function stlGet(area) {
  const got = await chrome.storage[area].get(STL_MATRIX_KEY)
  return stlParse(got[STL_MATRIX_KEY])
}

async function stlIsSyncEnabled() {
  const got = await chrome.storage.local.get(STL_SYNC_PREF_KEY)
  return got[STL_SYNC_PREF_KEY] !== false
}

async function stlLoadMatrix() {
  if (await stlIsSyncEnabled()) {
    return (await stlGet("sync")) ?? (await stlGet("local"))
  }
  return stlGet("local")
}

async function stlSaveMatrix(matrix) {
  if (!stlIsValidMatrix(matrix)) throw new Error("invalid matrix")
  if (await stlIsSyncEnabled()) {
    await chrome.storage.sync.set({ [STL_MATRIX_KEY]: JSON.stringify(matrix) })
    await chrome.storage.local.remove(STL_MATRIX_KEY)
  } else {
    await chrome.storage.local.set({ [STL_MATRIX_KEY]: matrix })
  }
}

// 同期のオン/オフを切り替え、保存済みのマトリックスを移す。
// オフにすると sync 側のデータを削除するので、同期を使っている他の端末からも消える。
async function stlSetSyncEnabled(enabled) {
  const current = await stlLoadMatrix()
  await chrome.storage.local.set({ [STL_SYNC_PREF_KEY]: enabled })
  if (enabled) {
    if (current) {
      await chrome.storage.sync.set({ [STL_MATRIX_KEY]: JSON.stringify(current) })
    }
    await chrome.storage.local.remove(STL_MATRIX_KEY)
  } else {
    if (current) {
      await chrome.storage.local.set({ [STL_MATRIX_KEY]: current })
    }
    await chrome.storage.sync.remove(STL_MATRIX_KEY)
  }
}

async function stlClearMatrix() {
  await chrome.storage.local.remove(STL_MATRIX_KEY)
  await chrome.storage.sync.remove(STL_MATRIX_KEY)
}
