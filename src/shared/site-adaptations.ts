export interface SiteAdaptation {
  id: string
  label: string
  hosts: string[]
  skipSelectors: string[]
}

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
  return getSiteAdaptationForHost(hostname, adaptations)?.skipSelectors ?? []
}

export function matchesSiteAdaptationSkip(
  element: Element,
  hostname: string = typeof window !== "undefined" ? window.location.hostname : "",
  adaptations: SiteAdaptation[] = SITE_ADAPTATIONS,
): boolean {
  const selectors = getSiteAdaptationSkipSelectors(hostname, adaptations)
  if (selectors.length === 0) {
    return false
  }

  return selectors.some(selector => {
    try {
      return !!element.closest(selector)
    }
    catch {
      return false
    }
  })
}
