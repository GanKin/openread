import { describe, expect, it } from "vitest"
import {
  adaptationHostsMatch,
  getSiteAdaptationForHost,
  looksLikeMarketIndexLabel,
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
    expect(getSiteAdaptationForHost("x.com")?.id).toBe("x-twitter")
    expect(getSiteAdaptationForHost("twitter.com")?.id).toBe("x-twitter")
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
    expect(SITE_ADAPTATIONS.map(item => item.id)).toEqual(["dow-jones-news", "x-twitter"])
  })

  it("limits newsletter skips to Dow Jones cards and keeps newsletter articles", () => {
    document.body.innerHTML = `
      <article class="newsletter">
        <div class="newsletter-body"><p id="copy">Our weekly newsletter covers the markets.</p></div>
        <aside data-module="NewsletterSignup"><p id="offer">Get updates in your inbox.</p></aside>
      </article>
    `

    const offer = document.getElementById("offer")!
    expect(matchesSiteAdaptationSkip(offer, "www.barrons.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(offer, "example.com")).toBe(false)
    expect(matchesSiteAdaptationSkip(document.getElementById("copy")!, "www.wsj.com")).toBe(false)
  })

  it("skips market index ticker bars on any host", () => {
    document.body.innerHTML = `
      <div class="BarronsTheme--markets-bar" data-module="MarketsBar">
        <a id="dow-futures" href="/quote/DJIA">DJIA Futures</a>
        <a id="spx-futures" href="/quote/SPX">S&P 500 Futures</a>
      </div>
      <main>
        <p id="story">S&P 500 Futures climbed after inflation cooled overnight.</p>
      </main>
    `

    expect(matchesSiteAdaptationSkip(document.getElementById("dow-futures")!, "www.barrons.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(document.getElementById("spx-futures")!, "www.example-finance.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(document.getElementById("story")!, "www.barrons.com")).toBe(false)
  })

  it("recognizes short market-index labels without matching article sentences", () => {
    expect(looksLikeMarketIndexLabel("DJIA Futures")).toBe(true)
    expect(looksLikeMarketIndexLabel("S&P 500 Futures")).toBe(true)
    expect(looksLikeMarketIndexLabel("Nasdaq Futures")).toBe(true)
    expect(looksLikeMarketIndexLabel("US 10 Year")).toBe(true)
    expect(looksLikeMarketIndexLabel("WTI Crude")).toBe(true)
    expect(looksLikeMarketIndexLabel("Brent Crude")).toBe(true)
    expect(looksLikeMarketIndexLabel("Buy Bitcoin now")).toBe(false)
    expect(looksLikeMarketIndexLabel("S&P 500 Futures climbed after inflation cooled overnight.")).toBe(false)
  })

  it("does not skip X tweet text even when chrome selectors wrap the page", () => {
    document.body.innerHTML = `
      <nav aria-label="Primary"><a id="home-link" href="/home">Home</a></nav>
      <div data-testid="sidebarColumn"><span id="trend">Trending now</span></div>
      <article>
        <div id="tweet" data-testid="tweetText">One forecast in last week's FOMC projections stood out.</div>
      </article>
    `

    expect(matchesSiteAdaptationSkip(document.getElementById("home-link")!, "x.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(document.getElementById("trend")!, "x.com")).toBe(true)
    expect(matchesSiteAdaptationSkip(document.getElementById("tweet")!, "x.com")).toBe(false)
    expect(getSiteAdaptationForHost("x.com")?.translateRootSelectors).toEqual([
      '[data-testid="tweetText"]',
      "article div.text-body.letterforms-chirp.whitespace-pre-wrap",
      "article div.text-lead.letterforms-chirp.whitespace-pre-wrap",
    ])
  })
})
