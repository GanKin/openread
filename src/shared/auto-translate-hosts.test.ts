import { describe, expect, it } from "vitest"
import {
  formatAutoTranslateHosts,
  matchesAutoTranslateHost,
  normalizeAutoTranslateHosts,
  parseAutoTranslateHostInput,
  parseAutoTranslateHostsText,
} from "./auto-translate-hosts"

describe("auto-translate hosts", () => {
  it("parses domains, urls, and comments into normalized hosts", () => {
    expect(parseAutoTranslateHostInput("https://www.wsj.com/news")).toBe("wsj.com")
    expect(parseAutoTranslateHostInput("Barrons.com")).toBe("barrons.com")
    expect(parseAutoTranslateHostInput("# comment")).toBeNull()
    expect(parseAutoTranslateHostsText(`
      wsj.com
      https://www.marketwatch.com/story/x
      wsj.com
      # ignore
    `)).toEqual(["wsj.com", "marketwatch.com"])
    expect(formatAutoTranslateHosts(["wsj.com", "barrons.com"])).toBe("wsj.com\nbarrons.com")
    expect(normalizeAutoTranslateHosts(["WWW.WSJ.COM", 12, "https://a.barrons.com"])).toEqual([
      "wsj.com",
      "a.barrons.com",
    ])
  })

  it("matches configured hosts including subdomains", () => {
    expect(matchesAutoTranslateHost("www.wsj.com", ["wsj.com"])).toBe(true)
    expect(matchesAutoTranslateHost("blogs.wsj.com", ["wsj.com"])).toBe(true)
    expect(matchesAutoTranslateHost("example.com", ["wsj.com"])).toBe(false)
    expect(matchesAutoTranslateHost("www.wsj.com", [])).toBe(false)
  })
})
