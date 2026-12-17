export function detectSourceLanguage(text: string): { code: string; label: string } {
  const hiraganaKatakanaCount = countMatches(text, /[\p{Script=Hiragana}\p{Script=Katakana}]/gu)
  const hangulCount = countMatches(text, /\p{Script=Hangul}/gu)
  const hanCount = countMatches(text, /\p{Script=Han}/gu)
  const latinCount = countMatches(text, /\p{Script=Latin}/gu)

  if (hiraganaKatakanaCount > 0) {
    return { code: "ja", label: "Japanese" }
  }
  if (hangulCount > 0) {
    return { code: "ko", label: "Korean" }
  }
  if (hanCount >= 2 && hanCount >= latinCount) {
    return { code: "zh", label: "Chinese" }
  }
  if (latinCount >= 2) {
    return { code: "en", label: "English" }
  }

  return { code: "auto", label: "Auto" }
}

function countMatches(text: string, pattern: RegExp): number {
  return [...text.matchAll(pattern)].length
}

export function isChineseLanguage(targetLanguage: string | undefined): boolean {
  if (!targetLanguage?.trim()) {
    return false
  }

  const normalized = targetLanguage.trim().toLowerCase()
  return /chinese|中文|汉语|漢語|简体|繁体|繁體|簡體|\bzh([-_]|$)/i.test(normalized)
}
