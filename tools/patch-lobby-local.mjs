#!/usr/bin/env node
/**
 * The crossdeployed bundles from @tailuge/messaging v1.64.0 hardcode the
 * production relay. Run this after `crossdeploy` in ../messaging.
 *
 * Phase 1 converts the upstream localhost branches to the local relay.
 * Phase 2 removes every remaining third-party host, so the build can only
 * talk to the relay deployed next to it (localhost, a LAN IP, or a host).
 * Phase 3 makes the relay bases scheme-aware so an HTTPS deployment (relay
 * paths proxied on the page origin) does not trip mixed-content blocking.
 * Safe to run repeatedly.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const relayPort = "18765"
const localApi = "`http://${window.location.hostname}:18765`"
const localWs = "`ws://${window.location.hostname}:18765`"
const localSite = "`http://${window.location.hostname}:8080/`"
const dashboard = "./dashboard.html"
const usage = "./usage.html"

const patches = [
  {
    file: "dist/lobby.js",
    bootstrap: [
      [
        "W=`wss://${D}`",
        "W=ce?`ws://${window.location.hostname}:18765`:`wss://${D}`",
      ],
      ['I="https://billiards-network.onrender.com"', `I=${localApi}`],
      ['q="https://scoreboard-tailuge.vercel.app"', `q=${localApi}`],
      [
        "mn=`https://${D}/api/stats`",
        "mn=`http://${window.location.hostname}:18765/api/stats`",
      ],
      [
        "?`http://${location.hostname}:8080`:`https://${D}`",
        "?`http://${location.hostname}:18765`:`https://${D}`",
      ],
    ],
    forceLocal: [
      // The topbar/online-list client used this base directly, bypassing W.
      ["let i=`https://${D}`", `let i=${localApi}`],
      [
        "W=ce?`ws://${window.location.hostname}:18765`:`wss://${D}`",
        `W=${localWs}`,
      ],
      [
        'gs=ce?"./active.html":"https://billiards-network.onrender.com/active.html"',
        'gs="./active.html"',
      ],
      [":`https://${D}`", ":`http://${location.hostname}:18765`"],
      [
        'D=typeof localStorage<"u"&&localStorage.getItem("useProxy")==="true"?"nchanproxy.tailuge.workers.dev":"billiards-network.onrender.com"',
        "D=window.location.hostname",
      ],
      ["https://billiards-network.onrender.com/dashboard.html", dashboard],
      ["https://billiards-network.onrender.com/usage.html", usage],
      [
        "https://scoreboard-tailuge.vercel.app/api/replay/534?lod=4",
        "./reveal/reveal.html",
      ],
      // The per-rule hiscore caption links on the lobby point to the local
      // Elo/hiscore page instead of the upstream /leaderboard route.
      ['href="${q}/leaderboard"', 'href="${q}/elo"'],
      // Bound the arena bootstrap requests so a stalled relay cannot leave the
      // lobby's arena section spinning forever.
      [
        "let e=await fetch(`${I}/api/arena`),t=await e.json();if(!e.ok)throw new Error(t.error||`无法加载竞技场",
        "let e=await fetch(`${I}/api/arena`,{signal:AbortSignal.timeout?.(8000)}),t=await e.json();if(!e.ok)throw new Error(t.error||`无法加载竞技场",
      ],
      [
        'await fetch(`${I}/api/arena`,{method:"POST",headers:',
        'await fetch(`${I}/api/arena`,{method:"POST",signal:AbortSignal.timeout?.(8000),headers:',
      ],
      [
        ",e=await fetch(`${I}/api/arena`),t=await e.json(),!e.ok)throw new Error(t.error||`无法重新加载竞技场",
        ",e=await fetch(`${I}/api/arena`,{signal:AbortSignal.timeout?.(8000)}),t=await e.json(),!e.ok)throw new Error(t.error||`无法重新加载竞技场",
      ],
    ],
  },
  {
    file: "dist/arena.js",
    bootstrap: [
      [
        'w=de?"":"https://billiards-network.onrender.com"',
        `w=de?${localApi}:"https://billiards-network.onrender.com"`,
      ],
    ],
    forceLocal: [
      [
        "bt=de?`ws://${window.location.hostname}:18765`:`wss://${gt}`",
        `bt=${localWs}`,
      ],
      [
        'w=de?`http://${window.location.hostname}:18765`:"https://billiards-network.onrender.com"',
        `w=${localApi}`,
      ],
      [
        'bi=de?`http://${window.location.hostname}:8080/`:"https://billiards.tailuge.workers.dev/"',
        `bi=${localSite}`,
      ],
      [
        'gt=typeof localStorage<"u"&&localStorage.getItem("useProxy")==="true"?"nchanproxy.tailuge.workers.dev":"billiards-network.onrender.com"',
        "gt=window.location.hostname",
      ],
      [
        'href="https://billiards.tailuge.workers.dev/lobby"',
        'href="./lobby.html"',
      ],
    ],
  },
  {
    file: "dist/challenge/challenge.js",
    bootstrap: [
      [
        'j=Xe?"":"https://billiards-network.onrender.com"',
        `j=Xe?${localApi}:"https://billiards-network.onrender.com"`,
      ],
      ['ve="https://scoreboard-tailuge.vercel.app"', `ve=${localApi}`],
      [
        "Fs=`https://${S}/api/stats`",
        "Fs=`http://${window.location.hostname}:18765/api/stats`",
      ],
      [
        '`${location.protocol==="https:"?"https:":"http:"}//${location.host}`',
        "`http://${location.hostname}:18765`",
      ],
    ],
    forceLocal: [
      [
        "xs=Xe?`ws://${window.location.hostname}:18765`:`wss://${S}`",
        `xs=${localWs}`,
      ],
      [
        'j=Xe?`http://${window.location.hostname}:18765`:"https://billiards-network.onrender.com"',
        `j=${localApi}`,
      ],
      [
        'Mr=Xe?`http://${window.location.hostname}:8080/`:"https://billiards.tailuge.workers.dev/"',
        `Mr=${localSite}`,
      ],
      [
        'S=typeof localStorage<"u"&&localStorage.getItem("useProxy")==="true"?"nchanproxy.tailuge.workers.dev":"billiards-network.onrender.com"',
        "S=window.location.hostname",
      ],
      [
        'let t=`https://${typeof S<"u"&&S?S:"billiards-network.onrender.com"}`;',
        "let t=`http://${location.hostname}:18765`;",
      ],
      [
        'function Sn(s,e=window.location,t="billiards-network.onrender.com")',
        "function Sn(s,e=window.location,t=window.location.hostname)",
      ],
      [
        ":`https://${t}`,r=new URL(s,e.href)",
        ":`http://${t}:8080`,r=new URL(s,e.href)",
      ],
      ["https://billiards-network.onrender.com/dashboard.html", dashboard],
      ["https://billiards-network.onrender.com/usage.html", usage],
    ],
  },
  {
    file: "dist/map/map.js",
    bootstrap: [
      [
        'W=pe?"":"https://billiards-network.onrender.com"',
        `W=pe?${localApi}:"https://billiards-network.onrender.com"`,
      ],
      [
        "Fs=`https://${L}/api/stats`",
        "Fs=`http://${window.location.hostname}:18765/api/stats`",
      ],
      [
        '`${location.protocol==="https:"?"https:":"http:"}//${location.host}`',
        "`http://${location.hostname}:18765`",
      ],
    ],
    forceLocal: [
      [
        "Be=pe?`ws://${window.location.hostname}:18765`:`wss://${L}`",
        `Be=${localWs}`,
      ],
      [
        'W=pe?`http://${window.location.hostname}:18765`:"https://billiards-network.onrender.com"',
        `W=${localApi}`,
      ],
      [
        'jt=pe?`http://${window.location.hostname}:8080/`:"https://billiards.tailuge.workers.dev/"',
        `jt=${localSite}`,
      ],
      [
        'L=typeof localStorage<"u"&&localStorage.getItem("useProxy")==="true"?"nchanproxy.tailuge.workers.dev":"billiards-network.onrender.com"',
        "L=window.location.hostname",
      ],
      [
        'let t=`https://${typeof L<"u"&&L?L:"billiards-network.onrender.com"}`;',
        "let t=`http://${location.hostname}:18765`;",
      ],
      ["https://billiards-network.onrender.com/dashboard.html", dashboard],
      ["https://billiards-network.onrender.com/usage.html", usage],
    ],
  },
  {
    file: "dist/reveal/reveal.js",
    bootstrap: [
      [
        'le=oe?"":"https://billiards-network.onrender.com"',
        `le=oe?${localApi}:"https://billiards-network.onrender.com"`,
      ],
      ['ki="https://scoreboard-tailuge.vercel.app"', `ki=${localApi}`],
      [
        "cs=`https://${N}/api/stats`",
        "cs=`http://${window.location.hostname}:18765/api/stats`",
      ],
      [
        '`${location.protocol==="https:"?"https:":"http:"}//${location.host}`',
        "`http://${location.hostname}:18765`",
      ],
    ],
    forceLocal: [
      [
        "Rt=oe?`ws://${window.location.hostname}:18765`:`wss://${N}`",
        `Rt=${localWs}`,
      ],
      [
        'le=oe?`http://${window.location.hostname}:18765`:"https://billiards-network.onrender.com"',
        `le=${localApi}`,
      ],
      [
        'Nt=oe?`http://${window.location.hostname}:8080/`:"https://billiards.tailuge.workers.dev/"',
        `Nt=${localSite}`,
      ],
      [
        'N=typeof localStorage<"u"&&localStorage.getItem("useProxy")==="true"?"nchanproxy.tailuge.workers.dev":"billiards-network.onrender.com"',
        "N=window.location.hostname",
      ],
      [
        'let t=`https://${typeof N<"u"&&N?N:"billiards-network.onrender.com"}`;',
        "let t=`http://${location.hostname}:18765`;",
      ],
      ["https://billiards-network.onrender.com/dashboard.html", dashboard],
      ["https://billiards-network.onrender.com/usage.html", usage],
    ],
  },
  {
    file: "dist/speedrun/speedrun.js",
    bootstrap: [],
    forceLocal: [
      [
        'const API_BASE = "https://scoreboard-tailuge.vercel.app"',
        "const API_BASE = `http://${window.location.hostname}:18765`",
      ],
    ],
  },
]

// Upgrade builds that were already patched for the legacy :80 relay port.
function migrateLegacyPort(source) {
  return source
    .replace(/(hostname\}:)80(?!\d)/g, `$1${relayPort}`)
    .replace(/(location\.hostname\s*\+\s*":)80(?!\d)/g, `$1${relayPort}`)
}

// A page served over HTTPS cannot reach http://host:18765 or ws://host:18765
// (mixed content), so a TLS deployment serves /api, /publish and /subscribe
// from the page's own origin. Keep the dedicated port for plain HTTP, where the
// relay is reached directly and nginx may not proxy anything. The swaps stop at
// the port so templates that continue with a path (…:18765/api/stats) match too.
const relayHttp = `\${location.protocol==="https:"?location.origin:"http://"+location.hostname+":${relayPort}"}`
const relayWs = `\${location.protocol==="https:"?location.origin.replace("https","wss"):"ws://"+location.hostname+":${relayPort}"}`
// Links back to the static site: a TLS deployment is one origin for everything,
// while plain HTTP keeps the static port (the relay also serves /elo itself).
const siteHttp = `\${location.protocol==="https:"?location.origin:"http://"+location.hostname+":8080"}`

const secureSwaps = [
  [`http://\${window.location.hostname}:${relayPort}`, relayHttp],
  [`http://\${location.hostname}:${relayPort}`, relayHttp],
  [`ws://\${window.location.hostname}:${relayPort}`, relayWs],
  [`ws://\${location.hostname}:${relayPort}`, relayWs],
  [`http://\${window.location.hostname}:8080`, siteHttp],
  [`http://\${location.hostname}:8080`, siteHttp],
  // Inline pings in the localized pages use plain string concatenation.
  [
    `"http://" + location.hostname + ":${relayPort}/api/`,
    `(location.protocol==="https:"?location.origin:"http://" + location.hostname + ":${relayPort}") + "/api/`,
  ],
]

function migrateSecureRelay(source) {
  let next = source
  for (const [before, after] of secureSwaps)
    next = next.split(before).join(after)
  return next
}

let changed = 0
for (const { file, bootstrap, forceLocal } of patches) {
  const target = new URL(`../${file}`, import.meta.url)
  const raw = readFileSync(target, "utf8")
  let source = migrateLegacyPort(raw)
  let fileChanged = source !== raw
  // Once force-local is applied the bootstrap shape no longer exists; that is
  // fine, the bundle is already in its final state. A patched file may also
  // already carry the phase-3 (scheme-aware) spelling of the same constant.
  const applied = (text) =>
    source.includes(text) || source.includes(migrateSecureRelay(text))
  const forceLocalMarkers = forceLocal.map(([, after]) => after)
  for (const [before, after] of [...bootstrap, ...forceLocal]) {
    if (applied(after)) continue
    if (!source.includes(before)) {
      if (forceLocalMarkers.some(applied)) continue
      console.error(`[patch-lobby-local] ${file}: pattern not found: ${before}`)
      process.exit(1)
    }
    source = source.split(before).join(after)
    fileChanged = true
  }
  const secure = migrateSecureRelay(source)
  if (secure !== source) {
    source = secure
    fileChanged = true
  }
  if (fileChanged) {
    writeFileSync(target, source)
    changed++
    console.log(`[patch-lobby-local] patched ${file}`)
  }
}
// Localized pages ship an inline usage ping to the old relay. Point it at
// the relay next to this build as well.
function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* htmlFiles(path)
    else if (entry.name.endsWith(".html")) yield path
  }
}
const inlineFetch = 'fetch("https://billiards-network.onrender.com/api/'
const inlineFetchLocal = 'fetch("http://" + location.hostname + ":18765/api/'
// Static pages also link/load images from the production hosts. Rewrite them
// to root-relative paths so an offline LAN deployment never leaves the host.
const htmlLinks = [
  ['href="https://billiards-network.onrender.com"', 'href="/"'],
  ['href="https://billiards-network.onrender.com/', 'href="/'],
  ['href="https://billiards.tailuge.workers.dev/', 'href="/'],
  ['href="https://scoreboard-tailuge.vercel.app/', 'href="/'],
  ['src="https://billiards.tailuge.workers.dev/', 'src="/'],
]
// The lobby's pass-through service worker proxied every GET (including the
// local relay on :18765 and Google Fonts) and could stall arena loading offline.
// Unregister it and drop the external font requests for local-only use.
const lobbyRemovals = [
  [
    '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n',
    "",
  ],
  [
    `      @font-face {
        font-family: Exo;
        font-style: normal;
        font-weight: 200;
        font-display: swap;
        src: url("https://fonts.gstatic.com/s/exo/v25/4UaZrEtFpBI4f1ZSIK9d4LjJ4tM3CwM.ttf")
          format("truetype");
      }

      @font-face {
        font-family: Exo;
        font-style: normal;
        font-weight: 600;
        font-display: swap;
        src: url("https://fonts.gstatic.com/s/exo/v25/4UaZrEtFpBI4f1ZSIK9d4LjJ4o0wCwM.ttf")
          format("truetype");
      }

`,
    "",
  ],
  [
    `      if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
          navigator.serviceWorker.register("sw.js")
        })
      }`,
    `      // Remove the old pass-through service worker installed by earlier builds.
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => regs.forEach((reg) => reg.unregister()))
          .catch(() => {})
      }`,
  ],
]
for (const file of htmlFiles(
  fileURLToPath(new URL("../dist/", import.meta.url))
)) {
  const raw = readFileSync(file, "utf8")
  const source = migrateLegacyPort(raw)
  let next = source.split(inlineFetch).join(inlineFetchLocal)
  for (const [before, after] of htmlLinks) next = next.split(before).join(after)
  next = migrateSecureRelay(next)
  if (file.endsWith("lobby.html")) {
    for (const [before, after] of lobbyRemovals)
      next = next.split(before).join(after)
  }
  if (next !== raw) {
    writeFileSync(file, next)
    changed++
    console.log(`[patch-lobby-local] patched ${file}`)
  }
}

console.log(
  changed === 0
    ? "[patch-lobby-local] all patches already applied"
    : `[patch-lobby-local] patched ${changed} file(s)`
)
