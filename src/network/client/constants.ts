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

// The relay is deployed alongside the site, on port 80 of the same host.
// Using the current hostname keeps localhost, LAN IPs and deployments working
// without any WAN access.
export const LOBBY_NCHAN_URL = `ws://${localHost}`
export const ARENA_BASE_URL = `http://${localHost}`
export const SCOREBOARD_BASE_URL = `http://${localHost}`
