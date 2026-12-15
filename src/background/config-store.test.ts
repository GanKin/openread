import { describe, expect, it, vi, beforeEach } from "vitest"
import { CONFIG_STORAGE_KEY } from "@/shared/storage-keys"
import { DEFAULT_USER_CONFIG } from "@/shared/types"
import { assertUsableConfig, getConfig, saveConfig } from "./config-store"

describe("config store", () => {
  let storage: Record<string, unknown>

  beforeEach(() => {
    storage = {}
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn(async (key: string) => ({ [key]: storage[key] })),
          set: vi.fn(async (value: Record<string, unknown>) => {
            storage = { ...storage, ...value }
          }),
        },
      },
    })
  })

  it("preserves input translation, progress position, auto-translate hosts, and interface locale when saving and reading config", async () => {
    const saved = await saveConfig({
      ...DEFAULT_USER_CONFIG,
      autoTranslateHosts: ["https://www.wsj.com", "Barrons.com"],
      inputTranslationEnabled: false,
      progressPosition: "top-right",
      uiLocale: "ru",
    })

    expect(saved.autoTranslateHosts).toEqual(["wsj.com", "barrons.com"])
    expect(saved.inputTranslationEnabled).toBe(false)
    expect(saved.progressPosition).toBe("top-right")
    expect(saved.uiLocale).toBe("ru")
    expect((storage[CONFIG_STORAGE_KEY] as typeof DEFAULT_USER_CONFIG).autoTranslateHosts).toEqual([
      "wsj.com",
      "barrons.com",
    ])
    expect((storage[CONFIG_STORAGE_KEY] as typeof DEFAULT_USER_CONFIG).inputTranslationEnabled).toBe(false)
    expect((storage[CONFIG_STORAGE_KEY] as typeof DEFAULT_USER_CONFIG).progressPosition).toBe("top-right")
    expect((storage[CONFIG_STORAGE_KEY] as typeof DEFAULT_USER_CONFIG).uiLocale).toBe("ru")

    const loaded = await getConfig()

    expect(loaded.autoTranslateHosts).toEqual(["wsj.com", "barrons.com"])
    expect(loaded.inputTranslationEnabled).toBe(false)
    expect(loaded.progressPosition).toBe("top-right")
    expect(loaded.uiLocale).toBe("ru")
  })

  it("allows a request-level target language override for input translation", () => {
    expect(() => assertUsableConfig(
      {
        ...DEFAULT_USER_CONFIG,
        targetLanguage: "",
        providers: [{ ...DEFAULT_USER_CONFIG.providers[0], apiKey: "test-key" }],
      },
      DEFAULT_USER_CONFIG.providers[0].id,
      "English",
    )).not.toThrow()
  })

  it("upgrades legacy default system prompts to the current default", async () => {
    storage[CONFIG_STORAGE_KEY] = {
      ...DEFAULT_USER_CONFIG,
      systemPrompt: `You are a careful bilingual web translation engine.
Translate the user's HTML fragment into {{targetLanguage}}.
Keep the original HTML tag structure, links, emphasis, line breaks, safe inline spans, and inline code tags such as code, kbd, samp, and var.
Only translate human-readable text nodes.
Do not translate text inside code, kbd, samp, or var tags.
Do not add explanations, markdown fences, or surrounding commentary.
Return only the translated HTML fragment.`,
    }

    const loaded = await getConfig()

    expect(loaded.systemPrompt).toBe(DEFAULT_USER_CONFIG.systemPrompt)
    expect(loaded.systemPrompt).toContain("financial news")
    expect(loaded.systemPrompt).toContain("Geographical Names")
  })
})
