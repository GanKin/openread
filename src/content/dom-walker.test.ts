import { afterEach, describe, expect, it, vi } from "vitest"
import { collectTranslatableBlocks } from "./dom-walker"

describe("collectTranslatableBlocks", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("skips code, form, hidden, and notranslate content", () => {
    document.body.innerHTML = `
      <main>
        <nav>
          <a href="/source">Source</a>
          <a href="/docs">Docs</a>
        </nav>
        <p>This paragraph should be translated because it has enough readable text.</p>
        <h6>Posted by Rails Foundation</h6>
        <p class="notranslate">This paragraph should not be translated.</p>
        <pre><code>This code should not be translated.</code></pre>
        <textarea>This textarea should not be translated.</textarea>
        <p style="display:none">This hidden paragraph should not be translated.</p>
      </main>
    `

    const blocks = collectTranslatableBlocks(document.body)

    expect(blocks).toHaveLength(4)
    expect(blocks[0].textContent).toContain("Source")
    expect(blocks[1].textContent).toContain("Docs")
    expect(blocks[2].textContent).toContain("This paragraph should be translated")
    expect(blocks[3].textContent).toContain("Posted by Rails Foundation")
  })

  it("translates simple linked list items through the link instead of the li", () => {
    document.body.innerHTML = `
      <main>
        <ul>
          <li id="speaker-item"><a id="speaker-link" href="/speaker">Aaron Patterson</a></li>
          <li id="plain-item">A plain list item with enough readable text.</li>
        </ul>
      </main>
    `

    const blocks = collectTranslatableBlocks(document.body)

    expect(blocks).toContain(document.getElementById("speaker-link"))
    expect(blocks).not.toContain(document.getElementById("speaker-item"))
    expect(blocks).toContain(document.getElementById("plain-item"))
  })

  it("skips Dow Jones navigation and ad modules while keeping article copy", () => {
    vi.stubGlobal("location", {
      ...window.location,
      hostname: "www.wsj.com",
    })

    document.body.innerHTML = `
      <header>
        <nav>
          <a href="/business">Business</a>
        </nav>
      </header>
      <main>
        <p id="story">Wall Street opened higher after inflation data cooled overnight.</p>
        <div class="adWrapper" data-type="ad">
          <p>Sponsored brokerage offer with enough readable marketing text.</p>
        </div>
      </main>
    `

    const blocks = collectTranslatableBlocks(document.body)

    expect(blocks).toHaveLength(1)
    expect(blocks[0].id).toBe("story")
  })

  it.each([
    ["www.marketwatch.com", 'class="element--newsletter"'],
    ["www.barrons.com", 'data-module="NewsletterSignup"'],
    ["www.wsj.com", 'data-testid="newsletter-card"'],
    ["www.marketwatch.com", 'class="css-xyz"'],
  ])("skips newsletter signup cards on %s (%s) without losing nearby copy", (hostname, attributes) => {
    vi.stubGlobal("location", { ...window.location, hostname })
    document.body.innerHTML = `
      <article>
        <div>
          <p id="before">The company launched a new financial newsletter this week.</p>
          <div ${attributes}>
            <h2><a href="/newsletters">Don’t Short Yourself</a></h2>
            <h3>Free weekly newsletter</h3>
            <p>Weekly money tips to help you earn it, stack it and grow it.</p>
            <div><button>Subscribe</button></div>
          </div>
          <p id="after">Analysts expect revenue to increase next year.</p>
        </div>
      </article>
    `

    expect(collectTranslatableBlocks().map(block => block.id)).toEqual(["before", "after"])
  })

  it("on X only collects tweet text bodies and ignores chrome copy", () => {
    vi.stubGlobal("location", {
      ...window.location,
      hostname: "x.com",
    })

    document.body.innerHTML = `
      <nav aria-label="Primary"><a href="/home">Home</a></nav>
      <div data-testid="sidebarColumn">
        <p>What's happening around the markets today?</p>
      </div>
      <main>
        <article>
          <div data-testid="tweetText" id="post">
            One forecast in last week's FOMC projections stood out clearly.
          </div>
        </article>
        <article>
          <div data-testid="tweetText" id="reply">
            Throughout US history stocks and commodities have been alter egos.
          </div>
        </article>
        <p id="chrome-copy">Who to follow suggestions should stay untranslated on X.</p>
      </main>
    `

    const blocks = collectTranslatableBlocks(document.body)

    expect(blocks.map(block => block.id)).toEqual(["post", "reply"])
  })

  it("on X new layout collects chirp post text from feed and detail pages", () => {
    vi.stubGlobal("location", {
      ...window.location,
      hostname: "x.com",
    })

    document.body.innerHTML = `
      <main>
        <ul>
          <li>
            <div class="contents">
              <div>
                <article>
                  <div id="focal" dir="auto" class="text-lead letterforms-chirp whitespace-pre-wrap">
                    Ah... should I just switch everything over to Mac?
                  </div>
                  <form>
                    <div id="composer" class="text-headline2 letterforms-chirp whitespace-pre-wrap">
                      Draft reply text that must stay untranslated.
                    </div>
                  </form>
                </article>
              </div>
            </div>
          </li>
          <li>
            <div role="article" data-href="/user/status/2">
              <article role="none">
                <div id="reply" dir="auto" class="text-body letterforms-chirp whitespace-pre-wrap">
                  Throughout US history stocks and commodities have been alter egos.
                </div>
              </article>
            </div>
          </li>
        </ul>
        <div id="chrome-chirp" class="letterforms-chirp whitespace-pre-wrap"></div>
      </main>
    `

    const blocks = collectTranslatableBlocks(document.body)

    expect(blocks.map(block => block.id).sort()).toEqual(["focal", "reply"])
  })

  it("includes adapted X post text when scanning from a newly inserted feed entry", () => {
    vi.stubGlobal("location", {
      ...window.location,
      hostname: "x.com",
    })

    document.body.innerHTML = `
      <div id="entry" role="article" data-href="/user/status/3">
        <article role="none">
          <div id="tweet" class="text-body letterforms-chirp whitespace-pre-wrap">
            A newly inserted tweet body should be observed from its feed entry.
          </div>
        </article>
      </div>
    `
    const entry = document.getElementById("entry")!

    expect(collectTranslatableBlocks(entry).map(block => block.id)).toEqual(["tweet"])
  })
})
