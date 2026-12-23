import {
  COUNTRY_STORAGE_KEY,
  UNKNOWN_COUNTRY,
  getLocationCountry,
  getManualCountry,
  inferCountryFromBrowser,
  normaliseCountryCode,
  setManualCountry,
} from "../../src/utils/country"

function setLanguages(tags: string[]): void {
  Object.defineProperty(navigator, "languages", {
    configurable: true,
    value: tags,
  })
  Object.defineProperty(navigator, "language", {
    configurable: true,
    value: tags[0] ?? "",
  })
}

describe("normaliseCountryCode", () => {
  it("uppercases valid two-letter codes", () => {
    expect(normaliseCountryCode("cn")).toBe("CN")
    expect(normaliseCountryCode(" Tw ")).toBe("TW")
  })

  it("rejects anything that is not exactly two letters", () => {
    expect(normaliseCountryCode("USA")).toBeNull()
    expect(normaliseCountryCode("C")).toBeNull()
    expect(normaliseCountryCode("C1")).toBeNull()
    expect(normaliseCountryCode("")).toBeNull()
    expect(normaliseCountryCode(null)).toBeNull()
    expect(normaliseCountryCode(42)).toBeNull()
  })
})

describe("inferCountryFromBrowser", () => {
  it("uses the region subtag when present", () => {
    setLanguages(["zh-CN", "en-US"])
    expect(inferCountryFromBrowser()).toBe("CN")
  })

  it("walks past script subtags (zh-Hant-TW)", () => {
    setLanguages(["zh-Hant-TW"])
    expect(inferCountryFromBrowser()).toBe("TW")
  })

  it("falls back to a language-only mapping (ja -> JP)", () => {
    setLanguages(["ja"])
    expect(inferCountryFromBrowser()).toBe("JP")
  })

  it("falls back to the first language's mapping when no region is found", () => {
    setLanguages(["fr", "de-DE"])
    expect(inferCountryFromBrowser()).toBe("FR")
  })

  it("still uses a region subtag even for an unknown language", () => {
    setLanguages(["xx-ZZ"])
    expect(inferCountryFromBrowser()).toBe("ZZ")
  })

  it("returns XX when the language is unknown and has no region", () => {
    setLanguages(["xx"])
    expect(inferCountryFromBrowser()).toBe(UNKNOWN_COUNTRY)
  })

  it("returns XX when no languages are available", () => {
    setLanguages([])
    expect(inferCountryFromBrowser()).toBe(UNKNOWN_COUNTRY)
  })
})

describe("manual override", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("stores and reads a validated override", () => {
    setManualCountry("kr")
    expect(getManualCountry()).toBe("KR")
    expect(localStorage.getItem(COUNTRY_STORAGE_KEY)).toBe("KR")
  })

  it("removes the override when cleared", () => {
    setManualCountry("JP")
    setManualCountry(null)
    expect(getManualCountry()).toBeNull()
    expect(localStorage.getItem(COUNTRY_STORAGE_KEY)).toBeNull()
  })

  it("ignores invalid manual values", () => {
    setManualCountry("not-a-country")
    expect(getManualCountry()).toBeNull()
  })

  it("wins over browser inference", () => {
    setLanguages(["en-US"])
    setManualCountry("de")
    expect(getLocationCountry()).toBe("DE")
  })

  it("falls back to inference when no override is set", () => {
    setLanguages(["zh-CN"])
    setManualCountry(null)
    expect(getLocationCountry()).toBe("CN")
  })

  it("returns XX when neither source has a country", () => {
    setLanguages([])
    setManualCountry(null)
    expect(getLocationCountry()).toBe(UNKNOWN_COUNTRY)
  })
})
