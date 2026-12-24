const currentHostname =
  typeof globalThis !== "undefined" && globalThis.location?.hostname
    ? globalThis.location.hostname
    : "localhost"

const localHost = currentHostname === "::1" ? "localhost" : currentHostname

/**
 * The origin this build is being served from. A non-browser caller has no
 * location, so it falls back to the local dev server. No third-party service
 * is referenced anywhere in this build.
 */
const SITE_BASE_URL =
  typeof globalThis !== "undefined" && globalThis.location?.origin
    ? globalThis.location.origin
    : `http://${localHost}:8080`

export const LOBBY_URL = `${SITE_BASE_URL}/lobby.html`

export function getLobbyUrl(tournamentId?: string): string {
  if (!tournamentId) return LOBBY_URL

  const url = new URL(LOBBY_URL)
  url.searchParams.set("tournamentId", tournamentId)
  return url.toString()
}

// The relay runs on a dedicated high port of the same host, so it does not
// collide with nginx/Apache on port 80 when the static site is served locally.
// Using the current hostname keeps localhost, LAN IPs and deployments working
// without any WAN access.
export const RELAY_PORT = 18765

// A page loaded over HTTPS may not call http://…:18765 or ws://…:18765 (mixed
// content), so a TLS deployment publishes the relay paths (/api, /publish,
// /subscribe) from its own origin and both bases are derived from `location`.
const isSecure =
  typeof globalThis !== "undefined" &&
  globalThis.location?.protocol === "https:"

const RELAY_BASE_URL = isSecure
  ? SITE_BASE_URL
  : `http://${localHost}:${RELAY_PORT}`

export const LOBBY_NCHAN_URL = isSecure
  ? SITE_BASE_URL.replace(/^http/, "ws")
  : `ws://${localHost}:${RELAY_PORT}`
export const ARENA_BASE_URL = RELAY_BASE_URL
export const SCOREBOARD_BASE_URL = RELAY_BASE_URL
