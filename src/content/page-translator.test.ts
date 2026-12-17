import { beforeEach, describe, expect, it, vi } from "vitest"
import { SITE_RULE_SCHEMA_VERSION, type SiteRulePack } from "@/shared/site-rules"
import { PageTranslator } from "./page-translator"

describe("X post translation", () => {
  it.each([
    ["Simplified Chinese", ["english", "japanese"]],
    ["zh-TW", ["english", "japanese"]],
    ["中文", ["english", "japanese"]],
    ["English", ["chinese", "english", "japanese", "reply"]],
  ] as const)("filters posts before observing them for %s", async (targetLanguage, expected) => {
    const observed: string[] = []
    vi.stubGlobal("location", { ...window.location, hostname: "x.com" })
    vi.stubGlobal("IntersectionObserver", class {
      disconnect() {}
      observe(element: HTMLElement) {
        observed.push(element.id)
      }
    })
    vi.stubGlobal("chrome", { runtime: { sendMessage: async () => ({ ok: true, data: [] }) } })
    document.body.innerHTML = `
      <article>
        <div id="chinese" data-testid="tweetText">债跌股涨的时候，先看汇率。 https://t.co/abcdefghij</div>
        <div id="english" data-testid="tweetText">The market opened higher today.</div>
        <div id="japanese" data-testid="tweetText">今日の株式市場は上昇した。</div>
      </article>
    `
    const translator = new PageTranslator()
    try {
      await translator.start({
        providerId: "provider",
        targetLanguage,
        inputTranslationEnabled: true,
        progressPosition: "bottom-center",
        uiLocale: "en",
      })
      document.querySelector("article")!.insertAdjacentHTML("beforeend",
        '<div id="reply" class="text-body letterforms-chirp whitespace-pre-wrap" lang="zh-Hans">$GOOGL 涨了</div>')
      await Promise.resolve()
      expect(observed).toEqual(expected)
      expect(translator.getState().totalCount).toBe(expected.length)
    }
    finally {
      translator.stop()
      vi.unstubAllGlobals()
    }
  })
})

describe("PageTranslator site rules", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/articles/one")
  })

  it("uses matching site-rule candidates instead of generic page candidates", async () => {
    const observed: HTMLElement[] = []
    vi.stubGlobal("IntersectionObserver", class {
      constructor() {}
      disconnect() {}
      observe(element: HTMLElement) {
        observed.push(element)
      }
      unobserve() {}
    })
    vi.stubGlobal("chrome", {
      runtime: {
        sendMessage: vi.fn(async (message: { type: string }) => {
          if (message.type === "GET_SITE_RULES") {
            return { ok: true, data: [siteRule()] }
          }
          return { ok: true, data: {} }
        }),
      },
    })
    document.body.innerHTML = `
      <main>
        <p>Generic body paragraph should not be observed when a rule matches.</p>
        <article id="target"><p>Rule paragraph should be observed for translation.</p></article>
      </main>
    `

    const state = await new PageTranslator().start({
      providerId: "provider",
      inputTranslationEnabled: true,
      progressPosition: "bottom-center",
      uiLocale: "en",
    })

    expect(state.activeSiteRuleId).toBe("article-rule")
    expect(state.totalCount).toBe(1)
    expect(observed).toHaveLength(1)
    expect(observed[0].textContent).toContain("Rule paragraph")
  })

  it("honors an initial translation-only display mode", async () => {
    vi.stubGlobal("IntersectionObserver", class {
      disconnect() {}
      observe() {}
      unobserve() {}
    })
    vi.stubGlobal("chrome", {
      runtime: {
        sendMessage: vi.fn(async () => ({ ok: true, data: [] })),
      },
    })
    document.body.innerHTML = `<main><p>Enough readable text for translation.</p></main>`

    await new PageTranslator().start({
      providerId: "provider",
      displayMode: "translation",
      inputTranslationEnabled: true,
      progressPosition: "bottom-center",
      uiLocale: "en",
    })

    expect(document.documentElement.dataset.openreadDisplayMode).toBe("translation")
  })
})

function siteRule(): SiteRulePack {
  return {
    schemaVersion: SITE_RULE_SCHEMA_VERSION,
    id: "article-rule",
    name: "Article rule",
    enabled: true,
    priority: 0,
    scope: {
      kind: "same-page-type",
      url: {
        host: "localhost",
        pathPatterns: ["/articles/:slug"],
      },
      pageTraits: [{ selector: "#target", required: true }],
    },
    regions: [{
      id: "article",
      action: "translate",
      mode: "auto",
      rootSelectors: ["#target"],
      blockSelectors: ["p"],
    }],
    excludes: [],
    createdAt: 1,
    updatedAt: 1,
  }
}
