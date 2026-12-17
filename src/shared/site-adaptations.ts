export interface SiteAdaptation {
  id: string
  label: string
  hosts: string[]
  skipSelectors: string[]
  /**
   * When set, only these roots are translated (tweet bodies, etc.).
   * Default page-wide collection is replaced for matching hosts.
   */
  translateRootSelectors?: string[]
}

/**
 * Always-on skips for market index / quote chrome that should stay in the
 * source language on any site (Barron's, WSJ, and similar finance pages).
 */
export const GLOBAL_SKIP_SELECTORS = [
  // Market index / futures / quote ticker strips
  "[data-module*='MarketData']",
  "[data-module*='MarketsBar']",
  "[data-module*='MarketBar']",
  "[data-module*='QuoteBar']",
  "[data-module*='QuotesBar']",
  "[data-module*='Ticker']",
  "[data-module*='IndexBar']",
  "[data-module='ContinuousQuote']",
  "[data-module='QuoteStrip']",
  "[data-testid*='market-data' i]",
  "[data-testid*='markets-bar' i]",
  "[data-testid*='quote-bar' i]",
  "[data-testid*='ticker' i]",
  "[aria-label*='market data' i]",
  "[aria-label*='market indexes' i]",
  "[aria-label*='market indices' i]",
  "[aria-label*='quotes bar' i]",
  "[class*='MarketData']",
  "[class*='market-data' i]",
  "[class*='MarketsBar']",
  "[class*='markets-bar' i]",
  "[class*='MarketBar']",
  "[class*='market-bar' i]",
  "[class*='QuoteBar']",
  "[class*='quote-bar' i]",
  "[class*='QuotesBar']",
  "[class*='TickerBar']",
  "[class*='ticker-bar' i]",
  "[class*='IndexBar']",
  "[class*='index-bar' i]",
  "[class*='QuoteStrip']",
  "[class*='quote-strip' i]",
  "[class*='ContinuousQuote']",
  "[class*='WSJTheme--markets']",
  "[class*='WSJTheme--quote']",
  "[class*='BarronsTheme--markets']",
  "[class*='BarronsTheme--quote']",
  "[class*='MarketWatch--markets']",
  "[class*='MarketWatch--quote']",
] as const

/**
 * Host-specific skip overlays for the default page translator.
 * These keep nav chrome and ad modules out of translation without
 * forcing a full Site Rule region boundary.
 */
export const SITE_ADAPTATIONS: SiteAdaptation[] = [
  {
    id: "dow-jones-news",
    label: "Dow Jones news sites",
    hosts: ["wsj.com", "barrons.com", "marketwatch.com"],
    skipSelectors: [
      // Navigation / chrome
      "header",
      "nav",
      "[role='navigation']",
      "[data-module='Header']",
      "[data-module='Nav']",
      "[data-module='Navigation']",
      "[data-module='TopSection']",
      "[data-testid*='nav' i]",
      "[data-testid*='header' i]",
      "[class*='masthead' i]",
      "[class*='MainNav']",
      "[class*='SiteHeader']",
      "[class*='PageHeader']",
      "[class*='HeaderNav']",
      "[class*='WSJTheme--header']",
      "[class*='BarronsTheme--header']",
      "[class*='MarketWatchHeader']",

      // Newsletter signup cards embedded in articles
      "[data-module*='newsletter' i]",
      "[data-testid*='newsletter' i]",
      "[data-type='newsletter' i]",
      "[data-component*='newsletter' i]",
      "aside[aria-label*='newsletter' i]",
      "aside[class*='newsletter' i]",
      "form[class*='newsletter' i]",
      "div.newsletter",
      ".element--newsletter",
      "[class*='newsletter-signup' i]",
      "[class*='newsletterSignup' i]",
      "[class*='newsletter-card' i]",
      "[class*='newsletterCard' i]",
      "[id*='newsletter-signup' i]",

      // Ads / sponsored modules
      "[data-type='ad']",
      "[data-module='Ad']",
      "[data-module*='Ad']",
      "[data-ad-ticket]",
      "[data-testid*='advert' i]",
      "[aria-label='Advertisement']",
      "[aria-label='advertisement']",
      "[aria-label*='Advertisement' i]",
      "[id*='google_ads' i]",
      "[id*='ad-slot' i]",
      "[id*='adSlot']",
      "[class*='ad-container' i]",
      "[class*='adContainer']",
      "[class*='ad-wrapper' i]",
      "[class*='adWrapper']",
      "[class*='adSlot']",
      "[class*='partner-center' i]",
      "[class*='PartnerCenter']",
      "[class*='WSJTheme--ad']",
      "[class*='BarronsTheme--ad']",
      "[class*='sponsored' i]",
      ".wsj-ad",
      "aside[data-type='ad']",
      "aside[class*='ad-' i]",
      "aside[class*='Ad']",
    ],
  },
  {
    id: "x-twitter",
    label: "X / Twitter feed",
    hosts: ["x.com", "twitter.com"],
    // Only post bodies and replies; chrome stays in the source language.
    // Live new X web app (verified in-browser on /home and /status/…):
    //   Feed / replies:
    //     li > div[role="article"][data-href] > article[role="none"] >
    //       div.text-body.letterforms-chirp.whitespace-pre-wrap
    //   Post detail focal post (no role="article"):
    //     li > div.contents > div > article >
    //       div.text-lead.letterforms-chirp.whitespace-pre-wrap
    // Legacy layout still uses data-testid="tweetText".
    // Scope via article + text-body/text-lead so reply composer
    // (letterforms-chirp inside form, text-headline2) is excluded.
    translateRootSelectors: [
      '[data-testid="tweetText"]',
      "article div.text-body.letterforms-chirp.whitespace-pre-wrap",
      "article div.text-lead.letterforms-chirp.whitespace-pre-wrap",
    ],
    skipSelectors: [
      "header",
      "nav",
      "form",
      "[contenteditable='true']",
      "[role='navigation']",
      "[role='tablist']",
      "[data-testid='sidebarColumn']",
      "[data-testid='primaryColumn'] nav",
      "[aria-label='Primary']",
      "[aria-label='Account menu']",
      "[data-testid='AppTabBar_Home_Link']",
      "[data-testid='AppTabBar_Explore_Link']",
      "[data-testid='AppTabBar_Notifications_Link']",
      "[data-testid='AppTabBar_Profile_Link']",
      "[data-testid='SideNav_AccountSwitcher_Button']",
      "[data-testid='DMDrawer']",
      "[data-testid='searchBox']",
      "[data-testid='placementTracking']",
      "[data-testid='UserCell']",
      "[data-testid='trend']",
      "[aria-label='Trending']",
      "[aria-label='Timeline: Trending now']",
      "[aria-label='Who to follow']",
      "[aria-label='Footer']",
    ],
  },
]

export function normalizeAdaptationHost(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/^www\./, "")
}

export function adaptationHostsMatch(hostname: string, hosts: string[]): boolean {
  const normalized = normalizeAdaptationHost(hostname)
  if (!normalized) {
    return false
  }

  return hosts.some(host => {
    const pattern = normalizeAdaptationHost(host)
    return normalized === pattern || normalized.endsWith(`.${pattern}`)
  })
}

export function getSiteAdaptationForHost(
  hostname: string,
  adaptations: SiteAdaptation[] = SITE_ADAPTATIONS,
): SiteAdaptation | undefined {
  return adaptations.find(adaptation => adaptationHostsMatch(hostname, adaptation.hosts))
}

export function getSiteAdaptationSkipSelectors(
  hostname: string,
  adaptations: SiteAdaptation[] = SITE_ADAPTATIONS,
): string[] {
  const hostSelectors = getSiteAdaptationForHost(hostname, adaptations)?.skipSelectors ?? []
  return [...GLOBAL_SKIP_SELECTORS, ...hostSelectors]
}

export function matchesSiteAdaptationSkip(
  element: Element,
  hostname: string = typeof window !== "undefined" ? window.location.hostname : "",
  adaptations: SiteAdaptation[] = SITE_ADAPTATIONS,
): boolean {
  const adaptation = getSiteAdaptationForHost(hostname, adaptations)
  if (adaptation?.translateRootSelectors?.length && isInsideTranslateRoot(element, adaptation.translateRootSelectors)) {
    return false
  }

  const selectors = getSiteAdaptationSkipSelectors(hostname, adaptations)
  if (selectors.some(selector => {
    try {
      return !!element.closest(selector)
    }
    catch {
      return false
    }
  })) {
    return true
  }

  if (adaptation?.id === "dow-jones-news" && isNewsletterSignupCopy(element)) {
    return true
  }

  const text = (element.textContent || "").replace(/\s+/g, " ").trim()
  return looksLikeMarketIndexLabel(text)
}

// Some cards use generated classes. Require a newsletter label directly
// inside the card so the surrounding article cannot inherit the match.
function isNewsletterSignupCopy(element: Element): boolean {
  const card = element.closest("div, aside, section, form")
  if (!card || card.childElementCount > 12) {
    return false
  }

  const hasLabel = Array.from(card.children).some(child =>
    child.matches("h2, h3, h4, h5, h6, p, span, strong")
    && /^(?:free\s+)?(?:(?:daily|weekly|monthly)\s+)?newsletter(?:\s+sign[ -]?up)?$/i.test(child.textContent?.trim() ?? ""),
  )
  return hasLabel && Array.from(card.querySelectorAll("button, a, [role='button']")).some(control =>
    /^(?:subscribe|sign up)$/i.test(control.textContent?.trim() ?? ""),
  )
}

export function isInsideTranslateRoot(element: Element, rootSelectors: string[]): boolean {
  return rootSelectors.some(selector => {
    try {
      return !!element.closest(selector)
    }
    catch {
      return false
    }
  })
}

/**
 * Short market-index / futures labels such as "DJIA Futures" or "WTI Crude".
 * Keeps quote-bar chrome untranslated without skipping article sentences.
 */
export function looksLikeMarketIndexLabel(text: string): boolean {
  const normalized = text.replace(/\s+/g, " ").trim()
  if (!normalized || normalized.length > 28) {
    return false
  }
  if (/[.。!！?？;；]/.test(normalized)) {
    return false
  }
  if (normalized.split(" ").length > 4) {
    return false
  }

  if (/^(DJIA|SPX|COMP|NDX|RUT|TNX|CL\.?[1-9]?|BZ\.?[1-9]?|GC\.?[1-9]?|SI\.?[1-9]?)$/i.test(normalized)) {
    return true
  }

  return /\b(DJIA|Dow(?:\s+Jones)?(?:\s+Industrial)?(?:\s+Average)?|S&P(?:\s*500)?|Nasdaq|NASDAQ|Russell(?:\s*2000)?|WTI|Brent|US\s*10(?:-|\s+)Year|10(?:-|\s+)Year(?:\s+Treasury)?|Treasury|Crude(?:\s+Oil)?|Gold|Silver)\b/i
    .test(normalized)
    && /\b(Futures|Index|Yield|Crude|Oil|Treasury|Year)\b/i.test(normalized)
}
