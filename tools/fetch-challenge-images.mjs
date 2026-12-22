#!/usr/bin/env node
/**
 * Fetch a real Wikimedia Commons photograph for each of the 32 Chinese dishes
 * and save them locally under dist/challenge/images/. Writes an image manifest
 * (tools/challenge-cn-images.json) that the sinicize script consumes.
 *
 * Usage: node tools/fetch-challenge-images.mjs [--review-only]
 *   --review-only  only search + print a report, do not download.
 *
 * Uses curl (via the system proxy) because Node's built-in fetch cannot reach
 * the network in this environment.
 */
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dishes } from "./challenge-cn-dishes.mjs"

const REVIEW_ONLY = process.argv.includes("--review-only")
const UA = "Mozilla/5.0 (compatible; BilliardsLocal/1.0; local dev)"
const API = "https://commons.wikimedia.org/w/api.php"
const OUT_DIR = fileURLToPath(
  new URL("../dist/challenge/images/", import.meta.url)
)
const MANIFEST = fileURLToPath(
  new URL("./challenge-cn-images.json", import.meta.url)
)

const sleepBuf = new Int32Array(new SharedArrayBuffer(4))
function sleep(ms) {
  Atomics.wait(sleepBuf, 0, 0, ms)
}

function curl(url, binary = false) {
  const args = ["-s", "--max-time", "30", "-A", UA, url]
  // curl is intentional here: Node fetch cannot reach the network (proxy/TLS).
  // eslint-disable-next-line sonarjs/no-os-command-from-path
  const out = execFileSync("curl", args, {
    encoding: binary ? "buffer" : "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
  return out
}

function searchImages(term) {
  const url =
    `${API}?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent("filetype:bitmap " + term)}` +
    `&gsrnamespace=6&gsrlimit=8&prop=imageinfo` +
    `&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=400&format=json`
  for (let attempt = 0; attempt < 4; attempt++) {
    sleep(900)
    try {
      const res = JSON.parse(curl(url))
      const pages = Object.values(res?.query?.pages || {})
      pages.sort((a, b) => (a.index || 0) - (b.index || 0))
      return pages
    } catch (e) {
      // rate limited or transient error — back off and retry
      if (attempt < 3) {
        sleep(3000 * (attempt + 1))
        continue
      }
      console.error(`  search error for "${term}": ${e.message}`)
      return []
    }
  }
  return []
}

const BAD_WORDS = [
  "logo",
  "icon",
  "menu",
  "sign",
  "map",
  "poster",
  "screenshot",
  "diagram",
  "drawing",
  "illustration",
  "vector",
  "svg",
  "sticker",
  "banner",
  "font",
  "symbol",
]

function isBadTitle(title) {
  const lower = title.toLowerCase()
  return BAD_WORDS.some((word) => lower.includes(word))
}

function pickCandidate(pages) {
  for (const p of pages) {
    const ii = p.imageinfo?.[0]
    if (!ii?.thumburl) continue
    if (isBadTitle(p.title)) continue
    const w = ii.thumbwidth || 0
    const h = ii.thumbheight || 0
    if (w < 120 || h < 80) continue
    const ratio = w / h
    if (ratio < 0.5 || ratio > 2.2) continue
    const meta = ii.extmetadata || {}
    const license = meta.LicenseShortName?.value || ""
    const author = stripTags(meta.Artist?.value || "")
    return {
      title: p.title,
      thumburl: ii.thumburl,
      page: ii.descriptionurl,
      license,
      author,
      w,
      h,
    }
  }
  return null
}

function stripTags(value) {
  let out = ""
  let inTag = false
  for (const ch of value) {
    if (ch === "<") inTag = true
    else if (ch === ">") inTag = false
    else if (!inTag) out += ch
  }
  return out.trim()
}

function extFromMagic(magic) {
  if (magic === "ffd8ff") return "jpg"
  if (magic === "89504e") return "png"
  if (magic === "474946") return "gif"
  return "webp"
}

const manifest = []
const report = []

for (let i = 0; i < dishes.length; i++) {
  const dish = dishes[i]
  const no = String(i + 1).padStart(2, "0")
  let chosen = null
  for (const term of dish.search) {
    const pages = searchImages(term)
    chosen = pickCandidate(pages)
    if (chosen) {
      chosen.term = term
      break
    }
  }
  if (!chosen) {
    console.log(`${no}. ${dish.name} — NO IMAGE FOUND`)
    report.push([no, dish.name, "NONE", "", "", ""].join("\t"))
    manifest.push(null)
    continue
  }

  let local = ""
  if (!REVIEW_ONLY) {
    if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true })
    const bytes = curl(chosen.thumburl, true)
    const magic = bytes.subarray(0, 3).toString("hex")
    // jpeg ffd8ff, png 89504e, gif 474946, webp 524946
    const ok = ["ffd8ff", "89504e", "474946", "524946"].includes(magic)
    if (!ok || bytes.length < 2000) {
      console.log(
        `${no}. ${dish.name} — BAD IMAGE (magic=${magic}, size=${bytes.length})`
      )
      report.push(
        [no, dish.name, "BAD", chosen.title, chosen.thumburl, chosen.term].join(
          "\t"
        )
      )
      manifest.push(null)
      continue
    }
    const ext = extFromMagic(magic)
    local = `images/${no}.${ext}`
    writeFileSync(
      new URL(`../dist/challenge/images/${no}.${ext}`, import.meta.url),
      bytes
    )
  }

  console.log(
    `${no}. ${dish.name} — ${chosen.title} (${chosen.w}x${chosen.h}) [${chosen.license}]`
  )
  report.push(
    [
      no,
      dish.name,
      chosen.title,
      chosen.license,
      chosen.page,
      chosen.term,
    ].join("\t")
  )
  manifest.push({
    name: dish.name,
    local,
    title: chosen.title,
    page: chosen.page,
    license: chosen.license,
    author: chosen.author,
    term: chosen.term,
  })
}

writeFileSync(
  fileURLToPath(
    new URL("../tools/challenge-image-report.tsv", import.meta.url)
  ),
  ["no\tdish\tcommons_title\tlicense\tpage\tterm", ...report].join("\n")
)
if (!REVIEW_ONLY) {
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))
  console.log(
    `\nSaved ${manifest.filter(Boolean).length}/${dishes.length} images + manifest.`
  )
} else {
  console.log(
    "\nReview-only: no files written (report written to tools/challenge-image-report.tsv)."
  )
}
