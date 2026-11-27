const stateEl = document.getElementById("state")

document.getElementById("open-options").addEventListener("click", () => {
  chrome.runtime.openOptionsPage()
  window.close()
})

stlLoadMatrix()
  .then((matrix) => {
    if (stlIsMatrixFilled(matrix)) {
      stateEl.textContent = "Matrix 自動入力が有効です"
    } else {
      stateEl.textContent = "マトリックスが未設定です"
      stateEl.classList.add("unset")
    }
  })
  .catch(() => {
    stateEl.textContent = "設定を読み込めませんでした"
    stateEl.classList.add("unset")
  })
