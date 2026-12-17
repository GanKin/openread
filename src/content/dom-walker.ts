import { OPENREAD_WRAPPER_CLASS, SKIP_TAGS, TRANSLATABLE_BLOCK_SELECTOR } from "@/shared/dom-rules"
import {
  getSiteAdaptationForHost,
  matchesSiteAdaptationSkip,
} from "@/shared/site-adaptations"

const MIN_TEXT_LENGTH = 8
const MIN_NAVIGATION_TEXT_LENGTH = 2
const MIN_ADAPTED_ROOT_TEXT_LENGTH = 2

export function collectTranslatableBlocks(root: ParentNode = document.body): HTMLElement[] {
  const hostname = typeof window !== "undefined" ? window.location.hostname : ""
  const adaptation = getSiteAdaptationForHost(hostname)

  if (adaptation?.translateRootSelectors?.length) {
    return collectAdaptedTranslatableBlocks(root, adaptation.translateRootSelectors)
  }

  const candidates = [...root.querySelectorAll<HTMLElement>(TRANSLATABLE_BLOCK_SELECTOR)]
  return candidates.filter(isTranslatableBlock)
}

function collectAdaptedTranslatableBlocks(
  root: ParentNode,
  rootSelectors: string[],
): HTMLElement[] {
  const blocks: HTMLElement[] = []
  const seen = new Set<HTMLElement>()

  for (const selector of rootSelectors) {
    for (const node of querySelectorAllIncludingRoot(root, selector)) {
      if (seen.has(node) || !isAdaptedTranslatableRoot(node)) {
        continue
      }
      seen.add(node)
      blocks.push(node)
    }
  }

  return blocks
}

/**
 * Like querySelectorAll, but also returns `root` when it is an Element that
 * matches the selector. Needed because MutationObserver often delivers the
 * translate-root node itself as an addedNode.
 */
function querySelectorAllIncludingRoot(
  root: ParentNode,
  selector: string,
): HTMLElement[] {
  const matches: HTMLElement[] = []

  try {
    if (root instanceof Element && root.matches(selector) && root instanceof HTMLElement) {
      matches.push(root)
    }
    matches.push(...root.querySelectorAll<HTMLElement>(selector))
  }
  catch {
    return []
  }

  return matches
}

function isAdaptedTranslatableRoot(element: HTMLElement): boolean {
  if (shouldSkipElement(element)) {
    return false
  }

  if (element.closest(`.${OPENREAD_WRAPPER_CLASS}`)) {
    return false
  }

  const text = getElementText(element)
  if (text.length < MIN_ADAPTED_ROOT_TEXT_LENGTH) {
    return false
  }

  if (/^[\d\s.,:%/+\-()]+$/.test(text)) {
    return false
  }

  return true
}

export function isTranslatableBlock(element: HTMLElement): boolean {
  if (shouldSkipElement(element)) {
    return false
  }

  if (element.closest(`.${OPENREAD_WRAPPER_CLASS}`)) {
    return false
  }

  if (isSimpleLinkedListItem(element)) {
    return false
  }

  const text = getElementText(element)
  const minLength = isShortInlineTextElement(element) ? MIN_NAVIGATION_TEXT_LENGTH : MIN_TEXT_LENGTH
  if (text.length < minLength) {
    return false
  }

  if (/^[\d\s.,:%/+\-()]+$/.test(text)) {
    return false
  }

  return true
}

export function isNavigationTextElement(element: HTMLElement): boolean {
  return element.tagName === "A" && !!element.closest("header,nav,footer")
}

export function isSimpleListLinkElement(element: HTMLElement): boolean {
  if (element.tagName !== "A" || element.parentElement?.tagName !== "LI") {
    return false
  }

  return getOnlyElementChild(element.parentElement) === element
}

function getElementText(element: HTMLElement): string {
  return (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim()
}

function isShortInlineTextElement(element: HTMLElement): boolean {
  return isNavigationTextElement(element) || isSimpleListLinkElement(element)
}

function isSimpleLinkedListItem(element: HTMLElement): boolean {
  return element.tagName === "LI" && getOnlyElementChild(element)?.tagName === "A"
}

function getOnlyElementChild(element: HTMLElement): Element | null {
  const meaningfulChildren = [...element.childNodes].filter(node => {
    if (node.nodeType === Node.TEXT_NODE) {
      return !!node.textContent?.trim()
    }
    return node.nodeType === Node.ELEMENT_NODE
  })

  if (meaningfulChildren.length !== 1) {
    return null
  }

  const child = meaningfulChildren[0]
  return child.nodeType === Node.ELEMENT_NODE ? child as Element : null
}

export function shouldSkipElement(element: HTMLElement): boolean {
  if (SKIP_TAGS.has(element.tagName)) {
    return true
  }

  if (element.closest(".notranslate,[translate='no']")) {
    return true
  }

  if (matchesSiteAdaptationSkip(element)) {
    return true
  }

  if (!element.isConnected) {
    return true
  }

  const style = window.getComputedStyle(element)
  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
    return true
  }

  return false
}
