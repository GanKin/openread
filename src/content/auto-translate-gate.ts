const DEFAULT_QUIET_MS = 900
const DEFAULT_TIMEOUT_MS = 10_000
const DEFAULT_POST_QUIET_MS = 400

export async function waitForAutoTranslateGate(
  options: {
    quietMs?: number
    timeoutMs?: number
    postQuietMs?: number
  } = {},
): Promise<void> {
  const quietMs = options.quietMs ?? DEFAULT_QUIET_MS
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const postQuietMs = options.postQuietMs ?? DEFAULT_POST_QUIET_MS

  await waitForDocumentComplete()
  await waitForDomQuiet(quietMs, timeoutMs)
  if (postQuietMs > 0) {
    await delay(postQuietMs)
  }
}

export function looksLikeClientErrorPage(root: ParentNode = document.body ?? document): boolean {
  const rawText = root instanceof HTMLElement
    ? (root.innerText || root.textContent || "")
    : (root.textContent || "")
  const text = rawText
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 800)

  if (!text) {
    return false
  }

  return /应用程序错误|Application error: a client-side exception|client-side exception occurred while loading/i
    .test(text)
}

export function waitForDocumentComplete(): Promise<void> {
  if (document.readyState === "complete") {
    return Promise.resolve()
  }

  return new Promise(resolve => {
    window.addEventListener("load", () => resolve(), { once: true })
  })
}

export function waitForDomQuiet(quietMs: number, timeoutMs: number): Promise<void> {
  if (!document.body) {
    return Promise.resolve()
  }

  return new Promise(resolve => {
    let settled = false
    let quietTimer = window.setTimeout(finish, quietMs)
    const timeoutTimer = window.setTimeout(finish, Math.max(quietMs, timeoutMs))

    const observer = new MutationObserver(() => {
      window.clearTimeout(quietTimer)
      quietTimer = window.setTimeout(finish, quietMs)
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    })

    function finish(): void {
      if (settled) {
        return
      }
      settled = true
      window.clearTimeout(quietTimer)
      window.clearTimeout(timeoutTimer)
      observer.disconnect()
      resolve()
    }
  })
}

export function delay(ms: number): Promise<void> {
  return new Promise(resolve => {
    window.setTimeout(resolve, ms)
  })
}
