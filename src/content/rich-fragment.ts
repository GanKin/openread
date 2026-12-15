import { sanitizeRichHtml, htmlToText } from "@/shared/sanitize"
import { OPENREAD_SOURCE_CLASS } from "@/shared/dom-rules"

const STYLE_MATERIALIZATION_SELECTOR = "a,span,small,strong,b,em,i,code,kbd,samp,var,sup,sub"

export interface RichFragment {
  sourceHtml: string
  sourceText: string
  inlineCodeHints: InlineCodeHint[]
  styledInlineHints: StyledInlineHint[]
}

export interface InlineCodeHint {
  tagName: "code" | "kbd" | "samp" | "var"
  text: string
  style: InlineCodeStyleHint
}

export interface InlineCodeStyleHint {
  backgroundColor: string
  borderRadius: string
  color: string
  display: string
  fontFamily: string
  fontSize: string
  fontWeight: string
  lineHeight: string
  padding: string
}

export interface StyledInlineHint {
  tagName: string
  text: string
  href?: string
  style: StyledInlineStyleHint
}

export interface StyledInlineStyleHint {
  color?: string
  backgroundColor?: string
  fontWeight?: string
  fontStyle?: string
  textDecoration?: string
}

export function extractRichFragment(element: HTMLElement): RichFragment | null {
  const sourceElement = getSourceElement(element)
  const inlineCodeHints = extractInlineCodeHints(sourceElement)
  const prepared = materializeComputedInlineStyles(sourceElement)
  const sourceHtml = sanitizeRichHtml(prepared.innerHTML)
  const styledInlineHints = extractStyledInlineHints(sourceHtml)
  const sourceText = (htmlToText(sourceHtml) || element.innerText || element.textContent || "").trim()

  if (!sourceHtml || !sourceText) {
    return null
  }

  return {
    sourceHtml,
    sourceText,
    inlineCodeHints,
    styledInlineHints,
  }
}

function getSourceElement(element: HTMLElement): HTMLElement {
  return [...element.children].find((child): child is HTMLElement =>
    child instanceof HTMLElement && child.classList.contains(OPENREAD_SOURCE_CLASS),
  ) ?? element
}

function extractInlineCodeHints(element: HTMLElement): InlineCodeHint[] {
  const hints: InlineCodeHint[] = []

  for (const node of [...element.querySelectorAll<HTMLElement>("code,kbd,samp,var")]) {
    const text = node.textContent?.replace(/\s+/g, " ").trim()
    if (!text) {
      continue
    }

    const tagName = node.tagName.toLowerCase() as InlineCodeHint["tagName"]
    const style = window.getComputedStyle(node)
    hints.push({
      tagName,
      text,
      style: {
        backgroundColor: style.backgroundColor,
        borderRadius: style.borderRadius,
        color: style.color,
        display: style.display,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        padding: style.padding,
      },
    })
  }

  return hints
}

export function materializeComputedInlineStyles(element: HTMLElement): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement
  const sourceNodes = [element, ...element.querySelectorAll<HTMLElement>(STYLE_MATERIALIZATION_SELECTOR)]
  const cloneNodes = [clone, ...clone.querySelectorAll<HTMLElement>(STYLE_MATERIALIZATION_SELECTOR)]

  for (let index = 0; index < sourceNodes.length; index += 1) {
    const source = sourceNodes[index]
    const target = cloneNodes[index]
    if (!source || !target || source === element) {
      continue
    }

    const presentation = capturePresentationStyle(source)
    if (!presentation) {
      continue
    }

    applyPresentationStyle(target, presentation)
  }

  return clone
}

function extractStyledInlineHints(sourceHtml: string): StyledInlineHint[] {
  const template = document.createElement("template")
  template.innerHTML = sourceHtml
  const hints: StyledInlineHint[] = []

  for (const node of [...template.content.querySelectorAll<HTMLElement>(STYLE_MATERIALIZATION_SELECTOR)]) {
    const text = node.textContent?.replace(/\s+/g, " ").trim()
    if (!text) {
      continue
    }

    const style = readInlinePresentationStyle(node)
    if (!style) {
      continue
    }

    hints.push({
      tagName: node.tagName.toLowerCase(),
      text,
      href: node.tagName === "A" ? node.getAttribute("href") ?? undefined : undefined,
      style,
    })
  }

  return hints
}

function capturePresentationStyle(element: HTMLElement): StyledInlineStyleHint | null {
  const computed = window.getComputedStyle(element)
  const parent = element.parentElement
  const parentStyle = parent ? window.getComputedStyle(parent) : null
  const style: StyledInlineStyleHint = {}

  if (isDistinctColor(computed.color, parentStyle?.color)) {
    style.color = computed.color
  }

  if (
    isDistinctColor(computed.backgroundColor, parentStyle?.backgroundColor)
    && !isTransparentColor(computed.backgroundColor)
  ) {
    style.backgroundColor = computed.backgroundColor
  }

  if (isDistinctFontWeight(computed.fontWeight, parentStyle?.fontWeight)) {
    style.fontWeight = computed.fontWeight
  }

  if (computed.fontStyle && computed.fontStyle !== "normal" && computed.fontStyle !== parentStyle?.fontStyle) {
    style.fontStyle = computed.fontStyle
  }

  const textDecoration = serializeTextDecoration(computed)
  const parentDecoration = parentStyle ? serializeTextDecoration(parentStyle) : "none"
  if (textDecoration !== "none" && textDecoration !== parentDecoration) {
    style.textDecoration = textDecoration
  }

  return Object.keys(style).length > 0 ? style : null
}

function readInlinePresentationStyle(element: HTMLElement): StyledInlineStyleHint | null {
  const style: StyledInlineStyleHint = {}
  const color = element.style.color.trim()
  const backgroundColor = element.style.backgroundColor.trim()
  const fontWeight = element.style.fontWeight.trim()
  const fontStyle = element.style.fontStyle.trim()
  const textDecoration = element.style.textDecoration.trim()

  if (color) {
    style.color = color
  }
  if (backgroundColor) {
    style.backgroundColor = backgroundColor
  }
  if (fontWeight) {
    style.fontWeight = fontWeight
  }
  if (fontStyle) {
    style.fontStyle = fontStyle
  }
  if (textDecoration) {
    style.textDecoration = textDecoration
  }

  return Object.keys(style).length > 0 ? style : null
}

function applyPresentationStyle(element: HTMLElement, style: StyledInlineStyleHint): void {
  if (style.color) {
    element.style.color = style.color
  }
  if (style.backgroundColor) {
    element.style.backgroundColor = style.backgroundColor
  }
  if (style.fontWeight) {
    element.style.fontWeight = style.fontWeight
  }
  if (style.fontStyle) {
    element.style.fontStyle = style.fontStyle
  }
  if (style.textDecoration) {
    element.style.textDecoration = style.textDecoration
  }
}

function serializeTextDecoration(style: CSSStyleDeclaration): string {
  const line = style.textDecorationLine || "none"
  if (!line || line === "none") {
    return "none"
  }

  const parts = [line]
  if (style.textDecorationStyle && style.textDecorationStyle !== "solid") {
    parts.push(style.textDecorationStyle)
  }
  if (style.textDecorationColor && !isTransparentColor(style.textDecorationColor)) {
    parts.push(style.textDecorationColor)
  }
  return parts.join(" ")
}

function isDistinctColor(value: string | undefined, parentValue: string | undefined): boolean {
  if (!value || isTransparentColor(value)) {
    return false
  }
  if (!parentValue) {
    return true
  }
  return normalizeColor(value) !== normalizeColor(parentValue)
}

function isDistinctFontWeight(value: string | undefined, parentValue: string | undefined): boolean {
  if (!value) {
    return false
  }
  const normalized = normalizeFontWeight(value)
  const parent = normalizeFontWeight(parentValue || "400")
  return normalized !== parent && (normalized >= 600 || normalized <= 300)
}

function normalizeFontWeight(value: string): number {
  if (value === "bold") {
    return 700
  }
  if (value === "normal") {
    return 400
  }
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : 400
}

function isTransparentColor(value: string): boolean {
  const normalized = value.replace(/\s+/g, "").toLowerCase()
  return normalized === "transparent"
    || normalized === "rgba(0,0,0,0)"
    || normalized === "rgba(255,255,255,0)"
}

function normalizeColor(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase()
}
