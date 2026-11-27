// マトリックス表の保存・読み込み。
// 保存先はこの端末内 (chrome.storage.local) のみで、どこにも送信しない。
// v0.1.x は chrome.storage.sync (Google アカウントに同期される領域) に
// JSON 文字列で保存していたため、初回読み込み時に local へ移し、sync 側は削除する。

const STL_MATRIX_KEY = "matrix"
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

async function stlMigrateFromSync() {
  const synced = await chrome.storage.sync.get(STL_MATRIX_KEY)
  let legacy = synced[STL_MATRIX_KEY]
  if (legacy === undefined) return null
  if (typeof legacy === "string") {
    try {
      legacy = JSON.parse(legacy)
    } catch {
      legacy = null
    }
  }
  if (stlIsValidMatrix(legacy)) {
    await chrome.storage.local.set({ [STL_MATRIX_KEY]: legacy })
  }
  await chrome.storage.sync.remove(STL_MATRIX_KEY)
  return stlIsValidMatrix(legacy) ? legacy : null
}

async function stlLoadMatrix() {
  const local = await chrome.storage.local.get(STL_MATRIX_KEY)
  if (stlIsValidMatrix(local[STL_MATRIX_KEY])) return local[STL_MATRIX_KEY]
  return stlMigrateFromSync()
}

async function stlSaveMatrix(matrix) {
  if (!stlIsValidMatrix(matrix)) throw new Error("invalid matrix")
  await chrome.storage.local.set({ [STL_MATRIX_KEY]: matrix })
}

async function stlClearMatrix() {
  await chrome.storage.local.remove(STL_MATRIX_KEY)
  await chrome.storage.sync.remove(STL_MATRIX_KEY)
}

function stlIsMatrixFilled(matrix) {
  return stlIsValidMatrix(matrix) && matrix.some((row) => row.some((cell) => cell !== ""))
}
