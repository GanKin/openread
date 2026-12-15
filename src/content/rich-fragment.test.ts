import { describe, expect, it } from "vitest"
import { extractRichFragment } from "./rich-fragment"

describe("extractRichFragment", () => {
  it("keeps inline code in source html and captures style hints", () => {
    document.body.innerHTML = `
      <p id="source">
        Calling
        <code
          class="language-plaintext highlighter-rouge"
          style="background-color: rgb(38, 27, 35); border-radius: 4px; color: rgb(255, 255, 255); display: inline-block; font-family: IBM Plex Mono, monospace; font-size: 13px; font-weight: 400; line-height: 23px; padding: 0px 6px;"
        >to_i</code>
        is useful.
      </p>
    `
    const source = document.getElementById("source") as HTMLElement

    const fragment = extractRichFragment(source)

    expect(fragment?.sourceHtml).toContain("<code")
    expect(fragment?.sourceHtml).toContain("to_i</code>")
    expect(fragment?.sourceHtml).not.toContain("language-plaintext")
    expect(fragment?.inlineCodeHints).toHaveLength(1)
    expect(fragment?.inlineCodeHints[0]).toMatchObject({
      tagName: "code",
      text: "to_i",
      style: {
        backgroundColor: "rgb(38, 27, 35)",
        borderRadius: "4px",
        color: "rgb(255, 255, 255)",
      },
    })
  })

  it("materializes class-based ticker colors into source html and style hints", () => {
    const style = document.createElement("style")
    style.textContent = `
      .quote-up { color: rgb(16, 128, 67); }
      .quote-down { color: rgb(196, 84, 48); }
      a.company { color: rgb(15, 82, 186); text-decoration: underline dotted; }
    `
    document.head.appendChild(style)
    document.body.innerHTML = `
      <p id="source">
        <a class="company" href="https://www.wsj.com/market-data/quotes/RL">Ralph Lauren</a>
        <span class="quote-down">↓ RL -1.43%</span>
        and
        <a class="company" href="https://www.wsj.com/market-data/quotes/AMZN">Amazon</a>
        <span class="quote-up">↑ AMZN +0.35%</span>
      </p>
    `
    const source = document.getElementById("source") as HTMLElement

    const fragment = extractRichFragment(source)

    expect(fragment?.sourceHtml).toContain("color:")
    expect(fragment?.sourceHtml).toContain("↓ RL -1.43%")
    expect(fragment?.sourceHtml).toContain("↑ AMZN +0.35%")
    expect(fragment?.sourceHtml).not.toContain("quote-down")
    expect(fragment?.styledInlineHints.some(hint =>
      hint.text === "↓ RL -1.43%" && !!hint.style.color,
    )).toBe(true)
    expect(fragment?.styledInlineHints.some(hint =>
      hint.text === "↑ AMZN +0.35%" && !!hint.style.color,
    )).toBe(true)
    expect(fragment?.styledInlineHints.some(hint =>
      hint.tagName === "a" && hint.text === "Ralph Lauren" && !!hint.style.color,
    )).toBe(true)

    style.remove()
  })
})
