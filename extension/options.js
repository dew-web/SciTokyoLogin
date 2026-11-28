const ROW_LABELS = ["1", "2", "3", "4", "5", "6", "7"]
const COL_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]

const table = document.getElementById("matrix")
const statusEl = document.getElementById("status")
const saveButton = document.getElementById("save")
const resetButton = document.getElementById("reset")
const syncCheckbox = document.getElementById("sync-enabled")
const syncNote = document.getElementById("sync-note")

const SYNC_ON_NOTE =
  "保存した内容は Chrome の同期で Google アカウントに保存され、同じアカウントでログインした他の Chrome にも配られます。"
const SYNC_OFF_NOTE = "保存した内容はこのパソコンのブラウザ内にのみ保存され、どこにも送信・同期されません。"

function renderSyncNote(enabled) {
  syncCheckbox.checked = enabled
  syncNote.textContent = enabled ? SYNC_ON_NOTE : SYNC_OFF_NOTE
}

let statusTimer = null

function showStatus(text, isError = false) {
  statusEl.textContent = text
  statusEl.classList.toggle("error", isError)
  statusEl.hidden = false
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    statusEl.hidden = true
  }, 3000)
}

function cellInput(row, col) {
  return document.getElementById(`cell-${row}-${col}`)
}

function focusNextCell(row, col) {
  let nextRow = row
  let nextCol = col + 1
  if (nextCol >= COL_LABELS.length) {
    nextCol = 0
    nextRow++
  }
  if (nextRow >= ROW_LABELS.length) {
    saveButton.focus()
    return
  }
  cellInput(nextRow, nextCol)?.focus()
}

function buildTable() {
  const headRow = document.createElement("tr")
  headRow.appendChild(document.createElement("th"))
  for (const label of COL_LABELS) {
    const th = document.createElement("th")
    th.textContent = label
    headRow.appendChild(th)
  }
  table.tHead.appendChild(headRow)

  const tbody = table.tBodies[0]
  ROW_LABELS.forEach((label, row) => {
    const tr = document.createElement("tr")
    const th = document.createElement("th")
    th.textContent = label
    tr.appendChild(th)

    COL_LABELS.forEach((colLabel, col) => {
      const td = document.createElement("td")
      td.className = "cell"
      const input = document.createElement("input")
      input.id = `cell-${row}-${col}`
      input.type = "text"
      input.maxLength = 1
      input.autocomplete = "off"
      input.spellcheck = false
      input.setAttribute("aria-label", `${colLabel}${label}`)
      input.addEventListener("input", () => {
        input.value = input.value.slice(0, 1)
        if (input.value) focusNextCell(row, col)
      })
      td.appendChild(input)
      tr.appendChild(td)
    })
    tbody.appendChild(tr)
  })
}

function readMatrix() {
  return ROW_LABELS.map((_, row) => COL_LABELS.map((_, col) => cellInput(row, col).value.slice(0, 1)))
}

function writeMatrix(matrix) {
  matrix.forEach((cells, row) => {
    cells.forEach((value, col) => {
      cellInput(row, col).value = value
    })
  })
}

saveButton.addEventListener("click", async () => {
  try {
    await stlSaveMatrix(readMatrix())
    showStatus("マトリックスデータを保存しました！")
  } catch (error) {
    console.error("Error saving matrix data:", error)
    showStatus("保存に失敗しました。", true)
  }
})

resetButton.addEventListener("click", async () => {
  const message = syncCheckbox.checked
    ? "保存済みのマトリックスデータを削除します。同期を使っている他の端末からも削除されます。よろしいですか？"
    : "保存済みのマトリックスデータを削除します。よろしいですか？"
  if (!confirm(message)) return
  try {
    await stlClearMatrix()
    writeMatrix(stlEmptyMatrix())
    showStatus("マトリックスデータを削除しました。")
  } catch (error) {
    console.error("Error clearing matrix data:", error)
    showStatus("削除に失敗しました。", true)
  }
})

syncCheckbox.addEventListener("change", async () => {
  const enabled = syncCheckbox.checked
  if (
    !enabled &&
    !confirm(
      "同期をオフにすると、保存済みのマトリックスをこの端末だけに移し、Google アカウントからは削除します。\n" +
        "同期を使っている他の端末では、マトリックスを入力し直す必要があります。よろしいですか？"
    )
  ) {
    syncCheckbox.checked = true
    return
  }
  try {
    await stlSetSyncEnabled(enabled)
    renderSyncNote(enabled)
    writeMatrix((await stlLoadMatrix()) ?? stlEmptyMatrix())
    showStatus(enabled ? "同期をオンにしました。" : "同期をオフにしました。")
  } catch (error) {
    console.error("Error changing sync setting:", error)
    renderSyncNote(!enabled)
    showStatus("同期設定の変更に失敗しました。", true)
  }
})

buildTable()
stlIsSyncEnabled().then(renderSyncNote)
stlLoadMatrix()
  .then((matrix) => {
    if (matrix) writeMatrix(matrix)
  })
  .catch((error) => {
    console.error("Error loading matrix data:", error)
    showStatus("保存済みデータの読み込みに失敗しました。", true)
  })
