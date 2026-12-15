import { adaptationHostsMatch, normalizeAdaptationHost } from "./site-adaptations"

export function parseAutoTranslateHostsText(text: string): string[] {
  const hosts: string[] = []
  const seen = new Set<string>()

  for (const line of text.split(/\r?\n/)) {
    const host = parseAutoTranslateHostInput(line)
    if (!host || seen.has(host)) {
      continue
    }
    seen.add(host)
    hosts.push(host)
  }

  return hosts
}

export function formatAutoTranslateHosts(hosts: string[]): string {
  return hosts.join("\n")
}

export function parseAutoTranslateHostInput(value: string): string | null {
  const trimmed = value.trim().toLowerCase()
  if (!trimmed || trimmed.startsWith("#")) {
    return null
  }

  try {
    const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    const hostname = new URL(withProtocol).hostname
    return normalizeHostCandidate(hostname)
  }
  catch {
    const hostname = trimmed.split("/")[0]?.split(":")[0] ?? ""
    return normalizeHostCandidate(hostname)
  }
}

export function matchesAutoTranslateHost(hostname: string, hosts: string[]): boolean {
  if (!hosts.length) {
    return false
  }
  return adaptationHostsMatch(hostname, hosts)
}

export function normalizeAutoTranslateHosts(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  const hosts: string[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (typeof item !== "string") {
      continue
    }
    const host = parseAutoTranslateHostInput(item)
    if (!host || seen.has(host)) {
      continue
    }
    seen.add(host)
    hosts.push(host)
  }
  return hosts
}

function normalizeHostCandidate(hostname: string): string | null {
  const normalized = normalizeAdaptationHost(hostname)
  if (!normalized) {
    return null
  }
  if (normalized === "localhost" || normalized.includes(".")) {
    return normalized
  }
  return null
}
