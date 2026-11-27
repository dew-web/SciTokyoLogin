// ポータルのログインページで動くスクリプト。
// 1. 認証方式の選択ページ (Template=idg_key) ではマトリックス認証を選んで次へ進む。
// 2. マトリックス認証ページでは、保存済みの表から指定座標の文字を入力して送信する。
// ユーザー名・パスワードは扱わない。

;(() => {
  const COORD_RE = /\[([A-J]),\s*([1-7])\]/
  const SUBMIT_DELAY_MS = 500
  // 直前の自動送信からこの時間内にもう一度マトリックスページが出たら、
  // 入力値が間違っている可能性が高いので自動送信しない (失敗の繰り返しでロックされるのを防ぐ)。
  const RETRY_GUARD_MS = 30 * 1000
  const RETRY_GUARD_KEY = "sciTokyoLogin.lastMatrixSubmit"

  let banner = null

  function showBanner(text, isWarning = false) {
    if (!document.body) return
    if (!banner) {
      banner = document.createElement("div")
      Object.assign(banner.style, {
        position: "fixed",
        bottom: "0",
        left: "0",
        width: "100%",
        padding: "10px",
        textAlign: "center",
        fontSize: "1rem",
        zIndex: "2147483647",
        boxSizing: "border-box"
      })
      document.body.appendChild(banner)
    }
    banner.textContent = text
    banner.style.background = isWarning ? "#fde2e1" : "#ffffe0"
    banner.style.color = isWarning ? "#8a1c14" : "#333"
  }

  function hideBanner() {
    banner?.remove()
    banner = null
  }

  function findSubmitButton() {
    return document.querySelector("input[type='submit']")
  }

  function submitSoon(button) {
    setTimeout(() => {
      button.click()
      hideBanner()
    }, SUBMIT_DELAY_MS)
  }

  function runKeyFlow() {
    const select = document.querySelector('select[name="message5"]')
    const gridOption = select?.querySelector('option[value="GridAuthOption"]')
    const button = findSubmitButton()
    if (!gridOption || !button) return

    showBanner("自動ログインを行なっています...")
    gridOption.selected = true
    submitSoon(button)
  }

  async function runMatrixFlow() {
    const form = document.querySelector("form[name='login']")
    if (!form) return

    const targets = []
    for (const th of document.querySelectorAll("th")) {
      const match = th.textContent?.match(COORD_RE)
      if (!match) continue
      const input = th.closest("tr")?.querySelector("input[type='password']")
      if (!input) continue
      const col = match[1].charCodeAt(0) - "A".charCodeAt(0)
      const row = Number(match[2]) - 1
      targets.push({ input, row, col, label: `[${match[1]},${match[2]}]` })
    }
    if (targets.length === 0) return

    const matrix = await stlLoadMatrix()
    if (!stlIsMatrixFilled(matrix)) {
      showBanner("Science Tokyo Login: マトリックスが未設定です。拡張機能のアイコンから設定してください。", true)
      return
    }

    const missing = targets.filter(({ row, col }) => !matrix[row]?.[col])
    if (missing.length > 0) {
      showBanner(
        `Science Tokyo Login: ${missing.map((t) => t.label).join(" ")} の値が未設定のため自動ログインしませんでした。`,
        true
      )
      return
    }

    const last = Number(sessionStorage.getItem(RETRY_GUARD_KEY) || 0)
    if (Date.now() - last < RETRY_GUARD_MS) {
      showBanner(
        "Science Tokyo Login: 直前の自動ログインが失敗した可能性があるため、自動送信を止めました。マトリックスの設定を確認してください。",
        true
      )
      return
    }

    const button = findSubmitButton()
    if (!button) return

    showBanner("自動ログインを行なっています...")
    for (const { input, row, col } of targets) {
      input.value = matrix[row][col]
    }
    sessionStorage.setItem(RETRY_GUARD_KEY, String(Date.now()))
    submitSoon(button)
  }

  function run() {
    if (location.href.includes("Template=idg_key")) {
      runKeyFlow()
    } else {
      runMatrixFlow().catch((error) => {
        console.error("Science Tokyo Login:", error)
        hideBanner()
      })
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true })
  } else {
    run()
  }
})()
