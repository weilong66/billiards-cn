/**
 * Resolve the two-letter country code attached to a match result. The scoreboard
 * turns it into the flag shown on a replay (see `countryFlag`/`C()` in the lobby
 * bundle); an unknown code is rendered as "XX".
 *
 * Resolution order:
 *   1. the player's manual override in localStorage (winning);
 *   2. the browser's language preferences (`navigator.languages`);
 *   3. "XX" when nothing usable is available.
 */

/** Shared with the manual setting in lobby.html and the relay match field. */
export const COUNTRY_STORAGE_KEY = "locationCountry"

/** Code used when the country cannot be determined. */
export const UNKNOWN_COUNTRY = "XX"

const COUNTRY_RE = /^[A-Za-z]{2}$/

/**
 * For language tags that carry no region subtag (e.g. `ja`, `zh`), map the
 * language to its most common country so a flag can still be shown.
 */
const LANGUAGE_FALLBACK: Record<string, string> = {
  ar: "SA",
  bg: "BG",
  ca: "ES",
  cs: "CZ",
  da: "DK",
  de: "DE",
  el: "GR",
  en: "US",
  es: "ES",
  fi: "FI",
  fr: "FR",
  he: "IL",
  hi: "IN",
  hr: "HR",
  hu: "HU",
  id: "ID",
  it: "IT",
  ja: "JP",
  ko: "KR",
  ms: "MY",
  nl: "NL",
  no: "NO",
  pl: "PL",
  pt: "PT",
  ro: "RO",
  ru: "RU",
  sk: "SK",
  sv: "SE",
  th: "TH",
  tr: "TR",
  uk: "UA",
  vi: "VN",
  zh: "CN",
}

/** Normalise a value to an uppercase two-letter code, or null if invalid. */
export function normaliseCountryCode(value: unknown): string | null {
  if (typeof value !== "string") return null
  const code = value.trim().toUpperCase()
  return COUNTRY_RE.test(code) ? code : null
}

/** Read the player's manual override, or null when unset/invalid. */
export function getManualCountry(): string | null {
  try {
    return normaliseCountryCode(
      globalThis.localStorage?.getItem(COUNTRY_STORAGE_KEY)
    )
  } catch {
    return null
  }
}

/**
 * Store (or clear) the manual override. Passing null/"" removes the override
 * so inference takes over again.
 */
export function setManualCountry(value: string | null): void {
  try {
    const code = normaliseCountryCode(value)
    if (code) {
      globalThis.localStorage?.setItem(COUNTRY_STORAGE_KEY, code)
    } else {
      globalThis.localStorage?.removeItem(COUNTRY_STORAGE_KEY)
    }
  } catch {
    // localStorage may be unavailable (private mode / sandbox); ignore.
  }
}

/** Extract the region subtag from a BCP-47 tag, e.g. `zh-Hant-TW` -> "TW". */
function countryFromTag(tag: string): string | null {
  const parts = tag.trim().split("-")
  // Region subtags are two letters and never the leading language subtag.
  // Script subtags are four letters (Hans/Hant), so they cannot match here.
  for (let i = 1; i < parts.length; i++) {
    if (COUNTRY_RE.test(parts[i])) return parts[i].toUpperCase()
  }
  return null
}

/** Best-effort country code from the browser's language preferences. */
export function inferCountryFromBrowser(): string {
  if (typeof navigator === "undefined") return UNKNOWN_COUNTRY

  let languages: string[] = []
  if (navigator.languages?.length) {
    languages = [...navigator.languages]
  } else if (navigator.language) {
    languages = [navigator.language]
  }

  for (const tag of languages) {
    const region = countryFromTag(tag)
    if (region) return region
    const language = tag.split("-")[0].toLowerCase()
    const fallback = LANGUAGE_FALLBACK[language]
    if (fallback) return fallback
  }
  return UNKNOWN_COUNTRY
}

/** The code to attach to a match result: manual override, else inference. */
export function getLocationCountry(): string {
  return getManualCountry() ?? inferCountryFromBrowser()
}
