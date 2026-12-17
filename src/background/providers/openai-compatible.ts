import { buildProviderPrompt } from "@/shared/prompt"
import {
  getProviderById,
  isQwen3Or4Model,
  shouldDisableThinking,
  type ProviderConfig,
  type TestProviderResponse,
  type TranslateFragmentRequest,
  type TranslateFragmentResponse,
  type UserConfig,
} from "@/shared/types"

interface ChatCompletionsResponse {
  choices?: Array<{
    message?: {
      content?: string
      reasoning_content?: string
    }
  }>
  error?: {
    message?: string
  }
}

export async function translateWithOpenAICompatible(
  config: UserConfig,
  fragment: TranslateFragmentRequest,
  fetcher: typeof fetch = fetch,
): Promise<TranslateFragmentResponse> {
  const provider = getProviderById(config, fragment.providerId)
  const prompt = buildProviderPrompt(config, fragment)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30_000)

  try {
    const response = await fetcher(`${normalizeBaseUrl(provider.baseUrl)}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify(buildChatCompletionRequest(provider, prompt.system, prompt.user)),
    })

    const payload = (await response.json().catch(() => ({}))) as ChatCompletionsResponse

    if (!response.ok) {
      throw new Error(
        payload.error?.message
          ? `Provider returned HTTP ${response.status}: ${payload.error.message}`
          : `Provider returned HTTP ${response.status}.`,
      )
    }

    const content = payload.choices?.[0]?.message?.content?.trim()
    if (!content) {
      throw new Error("Provider returned an empty translation.")
    }

    return {
      id: fragment.id,
      translatedHtml: stripThinking(stripCodeFence(content)),
    }
  }
  catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Translation request timed out after 30 seconds.")
    }
    throw error
  }
  finally {
    clearTimeout(timeoutId)
  }
}

export async function testOpenAICompatibleProvider(
  config: UserConfig,
  fetcher: typeof fetch = fetch,
): Promise<TestProviderResponse> {
  const provider = getProviderById(config, config.activeProviderId)
  const response = await translateWithOpenAICompatible(
    config,
    {
      id: "provider-test",
      providerId: provider.id,
      sourceHtml: "OpenRead provider test.",
      sourceText: "OpenRead provider test.",
    },
    fetcher,
  ).catch(async (error: unknown) => {
    if (!(error instanceof TypeError && error.message === "Failed to fetch")) {
      throw error
    }
    if (!/^https?:\/\//i.test(provider.baseUrl.trim()) || !URL.canParse(provider.baseUrl)) {
      throw new Error("Enter a complete Base URL starting with http:// or https://.")
    }
    const url = new URL(provider.baseUrl)
    const granted = await chrome.permissions.contains({
      origins: [`${url.protocol}//${url.hostname}/*`],
    }).catch(() => undefined)
    if (granted === false) {
      throw new Error(`OpenRead lacks site access to ${url.origin}. Allow this host in Chrome’s extension settings and retry.`)
    }
    throw new Error(`Failed to fetch from ${url.origin}. Check the Base URL, browser network permissions and proxy settings. See the extension service worker console for the network error.`)
  })
  const sample = (response.translatedHtml ?? response.translatedText ?? "").trim()

  return {
    providerId: provider.id,
    message: sample
      ? `Provider responded successfully. Sample: ${truncateSample(sample)}`
      : "Provider responded successfully.",
  }
}

export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "")
}

export function buildChatCompletionRequest(
  provider: ProviderConfig,
  systemPrompt: string,
  userPrompt: string,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: provider.model,
    temperature: 0.2,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  }

  if (shouldDisableThinking(provider) && supportsThinkingToggle(provider.model)) {
    // DashScope / QwenCloud accept top-level enable_thinking.
    // vLLM / SGLang commonly accept chat_template_kwargs.enable_thinking.
    body.enable_thinking = false
    body.chat_template_kwargs = { enable_thinking: false }
  }

  return body
}

export function supportsThinkingToggle(model: string): boolean {
  const normalized = model.trim().toLowerCase()
  if (!normalized) {
    return false
  }

  return isQwen3Or4Model(normalized)
    || /^qwen-(plus|flash|turbo)/.test(normalized)
    || /qwen\/qwen/.test(normalized)
}

export function stripThinking(value: string): string {
  return value
    .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, "")
    .replace(/<thinking\b[^>]*>[\s\S]*?<\/thinking>/gi, "")
    .trim()
}

function stripCodeFence(value: string): string {
  const trimmed = value.trim()
  const match = trimmed.match(/^```(?:html)?\s*([\s\S]*?)\s*```$/i)
  return match?.[1]?.trim() ?? trimmed
}

function truncateSample(value: string): string {
  return value.length > 120 ? `${value.slice(0, 117)}...` : value
}
