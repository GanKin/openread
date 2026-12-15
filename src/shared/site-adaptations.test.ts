import { describe, expect, it } from "vitest"
import {
  adaptationHostsMatch,
  getSiteAdaptationForHost,
  matchesSiteAdaptationSkip,
  normalizeAdaptationHost,
  SITE_ADAPTATIONS,
} from "./site-adaptations"

describe("site adaptations", () => {
  it("matches Dow Jones hosts with and without www or subdomains", () => {
    expect(normalizeAdaptationHost("www.wsj.com")).toBe("wsj.com")
    expect(adaptationHostsMatch("www.wsj.com", ["wsj.com"])).toBe(true)
    expect(adaptationHostsMatch("blogs.wsj.com", ["wsj.com"])).toBe(true)
    expect(adaptationHostsMatch("www.barrons.com", ["barrons.com"])).toBe(true)
    expect(adaptationHostsMatch("www.marketwatch.com", ["marketwatch.com"])).toBe(true)
    expect(adaptationHostsMatch("example.com", ["wsj.com"])).toBe(false)
    expect(getSiteAdaptationForHost("www.wsj.com")?.id).toBe("dow-jones-news")
    expect(getSiteAdaptationForHost("news.ycombinator.com")).toBeUndefined()
  })

  it("skips navigation and ad modules on Dow Jones hosts only", () => {
    document.body.innerHTML = `
      <header id="site-header">
        <nav>
          <a id="nav-link" href="/markets">Markets</a>
        </nav>
      </header>
      <main>
        <p id="article-copy">Markets rose after the Federal Reserve held rates steady.</p>
        <div class="adWrapper" data-type="ad">
          <p id="ad-copy">Sponsored offer for premium subscribers only today.</p>
        </div>
        <aside class="AdRail" data-module="Ad">
          <p id="aside-ad">Buy this sponsored investing course right now.</p>
        </aside>
      </main>
    `

    const navLink = document.getElementById("nav-link")!
    const articleCopy = document.getElementById("article-copy")!
    const adCopy = document.getElementById("ad-copy")!
    const asideAd = document.getElementById("aside-ad")!

    expect(matchesSiteAdaptationSkip(navLink, "www.wsj.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(adCopy, "www.barrons.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(asideAd, "www.marketwatch.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(articleCopy, "www.wsj.com")).toBe(false)

    expect(matchesSiteAdaptationSkip(navLink, "example.com")).toBe(false)
    expect(matchesSiteAdaptationSkip(adCopy, "example.com")).toBe(false)
    expect(SITE_ADAPTATIONS).toHaveLength(1)
  })
})
