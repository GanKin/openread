import { describe, expect, it } from "vitest"
import { DEFAULT_SYSTEM_PROMPT, DEFAULT_USER_CONFIG, PROGRESS_POSITIONS } from "./types"

describe("default user config", () => {
  it("defaults progress chip to bottom center", () => {
    expect(DEFAULT_USER_CONFIG.progressPosition).toBe("bottom-center")
    expect(PROGRESS_POSITIONS).toContain(DEFAULT_USER_CONFIG.progressPosition)
    expect(DEFAULT_USER_CONFIG.uiLocale).toBe("auto")
    expect(DEFAULT_USER_CONFIG.inputTranslationEnabled).toBe(true)
    expect(DEFAULT_USER_CONFIG.autoTranslateHosts).toEqual([])
  })

  it("ships a finance-oriented default system prompt", () => {
    expect(DEFAULT_SYSTEM_PROMPT).toContain("{{targetLanguage}}")
    expect(DEFAULT_SYSTEM_PROMPT).toContain("Stock Tickers")
    expect(DEFAULT_SYSTEM_PROMPT).toContain("inline style attributes")
    expect(DEFAULT_SYSTEM_PROMPT).toContain("↑ ↓")
    expect(DEFAULT_SYSTEM_PROMPT).toContain("Original Name（中文译名）")
    expect(DEFAULT_USER_CONFIG.systemPrompt).toBe(DEFAULT_SYSTEM_PROMPT)
  })
})
