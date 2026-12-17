import { describe, expect, it, vi } from "vitest"
import { DEFAULT_PROVIDER_CONFIG, DEFAULT_USER_CONFIG } from "@/shared/types"
import {
  buildChatCompletionRequest,
  normalizeBaseUrl,
  stripThinking,
  testOpenAICompatibleProvider,
  translateWithOpenAICompatible,
} from "./openai-compatible"

describe("openai compatible provider", () => {
  it("normalizes base url", () => {
    expect(normalizeBaseUrl("https://api.example.com/v1///")).toBe("https://api.example.com/v1")
  })

  it("returns translated html content", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: "<strong>Bonjour</strong>" } }],
    }), { status: 200 }))

    const response = await translateWithOpenAICompatible(
      {
        ...DEFAULT_USER_CONFIG,
        providers: [{ ...DEFAULT_USER_CONFIG.providers[0], apiKey: "test-key" }],
      },
      { id: "1", providerId: DEFAULT_USER_CONFIG.providers[0].id, sourceHtml: "<strong>Hello</strong>", sourceText: "Hello" },
      fetcher as unknown as typeof fetch,
    )

    expect(response.translatedHtml).toBe("<strong>Bonjour</strong>")
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it("uses a request-level target language override in provider prompts", async () => {
    let requestBody: unknown
    const fetcher = vi.fn(async (_url, init) => {
      requestBody = JSON.parse(String(init?.body))
      return new Response(JSON.stringify({
        choices: [{ message: { content: "Hello" } }],
      }), { status: 200 })
    })

    await translateWithOpenAICompatible(
      {
        ...DEFAULT_USER_CONFIG,
        targetLanguage: "Simplified Chinese",
        systemPrompt: "Translate to {{targetLanguage}}",
        providers: [{ ...DEFAULT_USER_CONFIG.providers[0], apiKey: "test-key" }],
      },
      {
        id: "1",
        providerId: DEFAULT_USER_CONFIG.providers[0].id,
        sourceHtml: "你好",
        sourceText: "你好",
        targetLanguage: "English",
      },
      fetcher as unknown as typeof fetch,
    )

    expect((requestBody as { messages: Array<{ content: string; role: string }> }).messages[0])
      .toMatchObject({ role: "system", content: "Translate to English" })
  })

  it("surfaces provider errors", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({
      error: { message: "bad key" },
    }), { status: 401 }))

    await expect(translateWithOpenAICompatible(
      {
        ...DEFAULT_USER_CONFIG,
        providers: [{ ...DEFAULT_USER_CONFIG.providers[0], apiKey: "bad" }],
      },
      { id: "1", providerId: DEFAULT_USER_CONFIG.providers[0].id, sourceHtml: "Hello", sourceText: "Hello" },
      fetcher as unknown as typeof fetch,
    )).rejects.toThrow("bad key")
  })

  it("tests provider connectivity with the active provider", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: "测试成功" } }],
    }), { status: 200 }))
    const config = {
      ...DEFAULT_USER_CONFIG,
      providers: [{ ...DEFAULT_USER_CONFIG.providers[0], apiKey: "test-key" }],
    }

    const response = await testOpenAICompatibleProvider(config, fetcher as unknown as typeof fetch)

    expect(response.providerId).toBe(DEFAULT_USER_CONFIG.providers[0].id)
    expect(response.message).toContain("Provider responded successfully")
    expect(response.message).toContain("测试成功")
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it.each([
    [false, "lacks site access to http://gwin.local:8080"],
    [true, "Failed to fetch from http://gwin.local:8080"],
  ] as const)("diagnoses failed provider requests when host access is %s", async (granted, message) => {
    const contains = vi.fn().mockResolvedValue(granted)
    vi.stubGlobal("chrome", { permissions: { contains } })
    try {
      const config = {
        ...DEFAULT_USER_CONFIG,
        providers: [{ ...DEFAULT_PROVIDER_CONFIG, baseUrl: "http://gwin.local:8080/v1?secret=private" }],
      }
      const fetcher = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))
      const result = testOpenAICompatibleProvider(config, fetcher)
      await expect(result).rejects.toThrow(message)
      await expect(result).rejects.not.toThrow("private")
      expect(contains).toHaveBeenCalledWith({ origins: ["http://gwin.local/*"] })
    }
    finally {
      vi.unstubAllGlobals()
    }
  })

  it.each(["qwen3-8b", "qwen4", "Qwen/Qwen4-32B", "qwen-4-flash"])("disables thinking for %s by default", (model) => {
    const body = buildChatCompletionRequest(
      { ...DEFAULT_PROVIDER_CONFIG, model, disableThinking: undefined },
      "system",
      "user",
    )

    expect(body.enable_thinking).toBe(false)
    expect(body.chat_template_kwargs).toEqual({ enable_thinking: false })
  })

  it("does not send thinking flags for OpenAI models even when toggle is on", () => {
    const body = buildChatCompletionRequest(
      { ...DEFAULT_PROVIDER_CONFIG, model: "gpt-4o-mini", disableThinking: true },
      "system",
      "user",
    )

    expect(body.enable_thinking).toBeUndefined()
    expect(body.chat_template_kwargs).toBeUndefined()
  })

  it.each(["Qwen/Qwen3-32B", "qwen4-flash"])("respects disableThinking=false on %s", (model) => {
    const body = buildChatCompletionRequest(
      { ...DEFAULT_PROVIDER_CONFIG, model, disableThinking: false },
      "system",
      "user",
    )

    expect(body.enable_thinking).toBeUndefined()
  })

  it("strips thinking tags from provider content", () => {
    expect(stripThinking("<think>plan</think><strong>你好</strong>")).toBe("<strong>你好</strong>")
  })

  it("sends thinking-disable flags when translating with Qwen3", async () => {
    let requestBody: unknown
    const fetcher = vi.fn(async (_url, init) => {
      requestBody = JSON.parse(String(init?.body))
      return new Response(JSON.stringify({
        choices: [{ message: { content: "<think>x</think>Bonjour" } }],
      }), { status: 200 })
    })

    const response = await translateWithOpenAICompatible(
      {
        ...DEFAULT_USER_CONFIG,
        providers: [{
          ...DEFAULT_USER_CONFIG.providers[0],
          apiKey: "test-key",
          model: "qwen3-flash",
        }],
      },
      { id: "1", providerId: DEFAULT_USER_CONFIG.providers[0].id, sourceHtml: "Hello", sourceText: "Hello" },
      fetcher as unknown as typeof fetch,
    )

    expect(response.translatedHtml).toBe("Bonjour")
    expect(requestBody).toMatchObject({
      enable_thinking: false,
      chat_template_kwargs: { enable_thinking: false },
    })
  })
})
