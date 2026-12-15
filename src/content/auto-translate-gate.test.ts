import { describe, expect, it, vi } from "vitest"
import {
  looksLikeClientErrorPage,
  waitForDomQuiet,
  waitForDocumentComplete,
} from "./auto-translate-gate"

describe("auto-translate gate", () => {
  it("detects Next.js style client error pages", () => {
    document.body.innerHTML = `
      <div>应用程序错误：在加载 www.marketwatch.com 时发生了客户端异常（更多信息请查看浏览器控制台）。</div>
    `
    expect(looksLikeClientErrorPage()).toBe(true)

    document.body.innerHTML = `<main><p>Markets rose after inflation cooled overnight.</p></main>`
    expect(looksLikeClientErrorPage()).toBe(false)
  })

  it("resolves once the document is complete", async () => {
    Object.defineProperty(document, "readyState", {
      configurable: true,
      value: "complete",
    })
    await expect(waitForDocumentComplete()).resolves.toBeUndefined()
  })

  it("waits for a quiet DOM window before resolving", async () => {
    vi.useFakeTimers()
    document.body.innerHTML = `<main id="root"></main>`
    const root = document.getElementById("root")!

    const quiet = waitForDomQuiet(200, 2000)
    root.append("tick")
    await vi.advanceTimersByTimeAsync(100)
    root.append("tock")
    await vi.advanceTimersByTimeAsync(200)

    await expect(quiet).resolves.toBeUndefined()
    vi.useRealTimers()
  })
})
