#!/usr/bin/env node
/**
 * Minimal, Docker-free stand-in for the nginx+nchan relay in tailuge/messaging.
 *
 * It implements only the surface the @tailuge/messaging client actually uses:
 *   POST /publish/presence/lobby      POST /publish/table/:id
 *   POST /publish/arena/:id           POST /api/presence/heartbeat
 *   GET  /api/online/presence         GET  /api/clubs/points
 *   GET  /health
 *   WS   /subscribe/presence/lobby    WS   /subscribe/table/:id
 *   WS   /subscribe/arena/:id
 *
 * Everything stays in memory; no .env, no Upstash, no Docker. Messages are
 * kept in the compact wire form the library publishes, so this file never
 * needs to import the private wire codec. `meta` is stamped with the same
 * compact keys (`i` = msgId, `t` = ts, `o` = origin, `u` = ua, `c` = country).
 *
 * Usage: node tools/local-relay.mjs [--port 18765]
 */
import http from "node:http"
import { mkdirSync, readFileSync } from "node:fs"
import { randomBytes } from "node:crypto"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { DatabaseSync } from "node:sqlite"
import { WebSocketServer } from "ws"

const args = process.argv.slice(2)
const portArg = args.indexOf("--port")
const PORT =
  portArg >= 0
    ? Number(args[portArg + 1])
    : Number(process.env.PORT ?? 18765)
const MAX_TABLE_MESSAGES = 3000
const MAX_ARENA_MESSAGES = 20
const MAX_BODY_BYTES = 1024 * 1024
const GAME_BASE = process.env.GAME_BASE_URL ?? "http://localhost:8080/"
// The lobby links to /elo for the Elo leaderboard. Serve a local page for it
// (and /player/<name>) so the links never fall back to a third-party host.
const ELO_PAGE_PATH = fileURLToPath(
  new URL("../dist/elo/index.html", import.meta.url)
)
// High-break links are built from the relay origin on HTTP, so the relay also
// serves the hi-score page there (HTTPS serves it from the static site).
const HISCORE_PAGE_PATH = fileURLToPath(
  new URL("../dist/hiscore.html", import.meta.url)
)
const startedAt = Date.now()
const RULE_TYPES = [
  "threecushion",
  "sagu",
  "snooker",
  "nineball",
  "eightball",
  "libre",
]
const HISCORE_RULE_TYPES = [
  "snooker",
  "nineball",
  "threecushion",
  "threecushion:traditional",
  "sagu",
  "libre",
]
const SUMMARY_MATCH_FIELDS = [
  "id",
  "timestamp",
  "ruleType",
  "winner",
  "loser",
  "winnerScore",
  "loserScore",
  "locationCountry",
  "arenaId",
  "club",
  "card",
  "tableSize",
  "freeaim",
  "berserk",
]

// Local, from-scratch persistence. No external service, no credentials.
// RELAY_DB_PATH lets the smoke test use a throwaway database.
const dbPath = process.env.RELAY_DB_PATH
  ? resolve(process.env.RELAY_DB_PATH)
  : fileURLToPath(new URL("../data/relay.sqlite", import.meta.url))
mkdirSync(dirname(dbPath), { recursive: true })
const db = new DatabaseSync(dbPath)
db.exec(`
  CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY, timestamp INTEGER, ruleType TEXT,
    winner TEXT, winnerId TEXT, loser TEXT, loserId TEXT,
    winnerScore INTEGER, loserScore INTEGER, replayData TEXT,
    hasReplay INTEGER, locationCountry TEXT, arenaId TEXT, club TEXT,
    card TEXT, tableSize REAL, freeaim INTEGER, berserk INTEGER
  );
  CREATE INDEX IF NOT EXISTS matches_time ON matches(timestamp DESC);
  CREATE TABLE IF NOT EXISTS ratings (
    ruleType TEXT, name TEXT, rating INTEGER, gamesPlayed INTEGER,
    wins INTEGER, losses INTEGER, lastUpdated INTEGER,
    PRIMARY KEY (ruleType, name)
  );
  CREATE TABLE IF NOT EXISTS hiscores (
    ruleType TEXT, id TEXT, name TEXT, score INTEGER, state TEXT,
    PRIMARY KEY (ruleType, id)
  );
  CREATE TABLE IF NOT EXISTS arenas (
    id TEXT PRIMARY KEY, data TEXT, createdAt INTEGER, status TEXT, endTime INTEGER
  );
  CREATE TABLE IF NOT EXISTS arena_scores (
    arenaId TEXT, playerId TEXT, name TEXT, score INTEGER,
    PRIMARY KEY (arenaId, playerId)
  );
  CREATE TABLE IF NOT EXISTS arena_winners (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, userName TEXT, arenaId TEXT, ts INTEGER
  );
  CREATE TABLE IF NOT EXISTS speedrun_results (
    id TEXT PRIMARY KEY, positionId TEXT, playerName TEXT, timeSec REAL,
    ruleType TEXT, state TEXT, ts INTEGER
  );
`)

const all = (sql, ...params) => db.prepare(sql).all(...params)
const one = (sql, ...params) => db.prepare(sql).get(...params)
const run = (sql, ...params) => db.prepare(sql).run(...params)
const uid = () => randomBytes(4).toString("hex")

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Last-Event-ID",
  "Access-Control-Max-Age": "86400",
}

/** Nchan-style ids: `<unix seconds>:<per-second counter>`. */
let idSecond = 0
let idCounter = 0
function nextId() {
  const second = Math.floor(Date.now() / 1000)
  if (second !== idSecond) {
    idSecond = second
    idCounter = 0
  }
  return `${second}:${idCounter++}`
}

/** Stamps the compact `meta` object the library's wire decoder expects. */
function stampMeta(record, origin = "network") {
  const incoming =
    record && typeof record.meta === "object" && !Array.isArray(record.meta)
      ? record.meta
      : {}
  return {
    ...incoming,
    t: Date.now(),
    i: nextId(),
    o: origin,
    u: String(incoming.u ?? "local-relay").slice(0, 120),
    c: "XX",
  }
}

/** A fresh compact frame: decodeWire() restores the canonical field names. */
function frame(fields, origin) {
  return { ...fields, meta: stampMeta(fields, origin) }
}

const presence = new Map() // userId -> compact presence record
const challenges = new Map() // key -> compact challenge record
const presenceSubscribers = new Set()
const tables = new Map() // tableId -> { buffer, subscribers }
const arenas = new Map() // arenaId -> { buffer, subscribers }

function channel(map, id) {
  let entry = map.get(id)
  if (!entry) {
    entry = { buffer: [], subscribers: new Set() }
    map.set(id, entry)
  }
  return entry
}

function send(socket, text, id) {
  if (socket.readyState !== 1) return
  try {
    socket.send(id ? `id: ${id}\n\n${text}` : text)
  } catch {
    // A peer that died between the readyState check and send() is fine.
  }
}

function broadcast(entry, text, id, metaId) {
  for (const socket of entry.subscribers) send(socket, text, id ?? metaId)
}

function json(response, status, body, extra = {}) {
  const payload = body === undefined ? "" : JSON.stringify(body)
  const headers = {
    ...corsHeaders,
    "Content-Length": Buffer.byteLength(payload),
    ...extra,
  }
  if (body !== undefined) headers["Content-Type"] = "application/json"
  response.writeHead(status, headers)
  response.end(payload)
}

function html(response, status, body) {
  const headers = {
    ...corsHeaders,
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  }
  response.writeHead(status, headers)
  response.end(body)
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    request.on("data", (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error("body too large"))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")))
    request.on("error", reject)
  })
}

/** Mirrors the handful of registry effects the njs publish hook performs. */
function updateRegistry(record) {
  const kind = record?.m
  if (kind === "p") {
    const userId = record.u
    if (!userId) return
    const type = record.t
    if (type === "l") {
      presence.delete(userId)
    } else {
      presence.set(userId, { ...record, lastSeen: Date.now() })
    }
    return
  }
  if (kind === "c") {
    const key = `${record.u ?? ""}|${record.e ?? ""}|${record.r ?? ""}`
    if (record.t === "o") challenges.set(key, record)
    else challenges.delete(key)
  }
}

function publishPresence(record) {
  const enriched = frame(record)
  updateRegistry(enriched)
  const text = JSON.stringify(enriched)
  for (const socket of presenceSubscribers) send(socket, text)
  return enriched
}

function autoLeavePresence(userId) {
  const known = presence.get(userId)
  if (!known) return
  publishPresence({ m: "p", t: "l", u: userId, n: known.n ?? "" })
}

function publishTo(entry, record, origin = "network") {
  const enriched = frame(record, origin)
  const text = JSON.stringify(enriched)
  entry.buffer.push({ id: enriched.meta.i, text })
  if (entry.buffer.length > MAX_TABLE_MESSAGES) entry.buffer.shift()
  broadcast(entry, text, enriched.meta.i)
  return enriched
}

function broadcastFrom(entry, text) {
  for (const socket of entry.subscribers) send(socket, text)
}

function redirect(response, location) {
  response.writeHead(302, { ...corsHeaders, Location: location })
  response.end()
}

function intParam(value, fallback) {
  const parsed = Number.parseInt(value ?? "", 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/** The lobby's scoreboard payload: hiscores, Elo leaders and recent matches. */
function summaryPayload(url) {
  const limitElo = Math.min(intParam(url.searchParams.get("limitElo"), 4), 20)
  const limitMatches = Math.min(
    intParam(url.searchParams.get("limitMatches"), 32),
    100
  )
  const hiscores = {}
  for (const rule of HISCORE_RULE_TYPES) {
    hiscores[rule] = all(
      "SELECT id, name, score FROM hiscores WHERE ruleType = ? ORDER BY score DESC, id LIMIT 4",
      rule
    ).map((row) => ({ name: row.name, id: row.id, score: row.score }))
  }
  const topPlayers = {}
  for (const rule of RULE_TYPES) {
    topPlayers[rule] = all(
      "SELECT name, rating FROM ratings WHERE ruleType = ? ORDER BY rating DESC, name LIMIT ?",
      rule,
      limitElo
    )
  }
  const recentMatches = all(
    "SELECT * FROM matches ORDER BY timestamp DESC LIMIT ?",
    limitMatches
  ).map((row) => {
    const match = {}
    for (const field of SUMMARY_MATCH_FIELDS) {
      if (row[field] != null) match[field] = row[field]
    }
    return match
  })
  return { hiscores, topPlayers, recentMatches }
}

/** Club points served to the local map pages, keyed by the ?club= name. */
function clubPointsPayload() {
  const rows = all(
    `SELECT club,
            COUNT(*) AS visits,
            COALESCE(SUM(COALESCE(winnerScore, 1)), 0) AS points
     FROM matches
     WHERE club IS NOT NULL AND TRIM(club) <> ''
     GROUP BY club
     ORDER BY points DESC, club`
  )
  const clubs = {}
  for (const row of rows) {
    clubs[row.club] = { points: row.points, visits: row.visits }
  }
  return { clubs }
}

/** Classic Elo, K=32, the same arithmetic as the upstream scoreboard. */
function updateRatings(ruleType, winner, loser, timestamp) {
  if (!winner || !loser || winner === loser) return
  const before = (name) => {
    const row = one(
      "SELECT rating, gamesPlayed, wins, losses FROM ratings WHERE ruleType = ? AND name = ?",
      ruleType,
      name
    )
    return {
      rating: row?.rating ?? 1500,
      gamesPlayed: row?.gamesPlayed ?? 0,
      wins: row?.wins ?? 0,
      losses: row?.losses ?? 0,
    }
  }
  const w = before(winner)
  const l = before(loser)
  const expected = 1 / (1 + 10 ** ((l.rating - w.rating) / 400))
  const delta = Math.round(32 * (1 - expected))
  for (const [name, rating, games, wins, losses] of [
    [winner, w.rating + delta, w.gamesPlayed + 1, w.wins + 1, w.losses],
    [loser, l.rating - delta, l.gamesPlayed + 1, l.wins, l.losses + 1],
  ]) {
    run(
      `INSERT INTO ratings (ruleType, name, rating, gamesPlayed, wins, losses, lastUpdated)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(ruleType, name) DO UPDATE SET
         rating = excluded.rating, gamesPlayed = excluded.gamesPlayed,
         wins = excluded.wins, losses = excluded.losses,
         lastUpdated = excluded.lastUpdated`,
      ruleType,
      name,
      rating,
      games,
      wins,
      losses,
      timestamp
    )
  }
}

function recordMatch(body) {
  const record = { ...body }
  delete record.replayData
  record.ruleType ??= "nineball"
  record.id = uid()
  record.timestamp = Date.now()
  record.hasReplay =
    typeof body.replayData === "string" && body.replayData.length > 0
  // Only two-letter country codes are meaningful to the flag renderer; keep
  // the stored value clean so a malformed client payload cannot render as a
  // broken flag (the lobby falls back to XX for anything it cannot handle).
  const country =
    typeof body.locationCountry === "string"
      ? body.locationCountry.trim().toUpperCase()
      : ""
  record.locationCountry = /^[A-Z]{2}$/.test(country) ? country : "XX"
  run(
    `INSERT INTO matches (id, timestamp, ruleType, winner, winnerId, loser, loserId,
       winnerScore, loserScore, replayData, hasReplay, locationCountry, arenaId,
       club, card, tableSize, freeaim, berserk)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    record.id,
    record.timestamp,
    record.ruleType,
    record.winner ?? null,
    record.winnerId ?? null,
    record.loser ?? null,
    record.loserId ?? null,
    record.winnerScore ?? null,
    record.loserScore ?? null,
    body.replayData ?? null,
    record.hasReplay ? 1 : 0,
    record.locationCountry,
    record.arenaId ?? null,
    record.club ?? null,
    record.card ?? null,
    record.tableSize ?? null,
    record.freeaim ? 1 : 0,
    record.berserk ? 1 : 0
  )
  if (record.loser)
    updateRatings(
      record.ruleType,
      record.winner,
      record.loser,
      record.timestamp
    )
  return record
}

function recordHiscore(ruleType, id, score, state) {
  const current = one(
    "SELECT score FROM hiscores WHERE ruleType = ? AND id = ?",
    ruleType,
    id
  )
  if (current && current.score >= score) return
  run(
    `INSERT INTO hiscores (ruleType, id, name, score, state) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(ruleType, id) DO UPDATE SET
       name = excluded.name, score = excluded.score, state = excluded.state`,
    ruleType,
    id,
    id,
    score,
    state
  )
}

function replayRedirect(response, kind, url) {
  const state =
    kind === "rank"
      ? one(
          "SELECT state FROM hiscores WHERE id = ? AND ruleType = ? ORDER BY score DESC",
          url.pathname.split("/").pop() ?? "",
          url.searchParams.get("ruletype") ?? ""
        )?.state
      : one(
          "SELECT replayData FROM matches WHERE id = ?",
          url.searchParams.get("id") ?? ""
        )?.replayData
  if (!state) return json(response, 404, { error: "No replay found" })
  return redirect(response, `${GAME_BASE}?state=${encodeURIComponent(state)}`)
}

function saveArena(arena) {
  run(
    "UPDATE arenas SET data = ?, status = ? WHERE id = ?",
    JSON.stringify(arena),
    arena.status,
    arena.id
  )
}

/** Older local arenas stored the player key as `id`; the lobby UI reads `playerId`. */
function normalizeArena(arena) {
  if (!arena) return arena
  if (Array.isArray(arena.players)) {
    arena.players = arena.players.map((p) =>
      p && p.playerId === undefined && p.id !== undefined
        ? { ...p, playerId: p.id }
        : p
    )
  }
  return arena
}

function arenaPayload() {
  const arenas = all("SELECT data FROM arenas ORDER BY createdAt DESC").map(
    (row) => normalizeArena(JSON.parse(row.data))
  )
  return { status: "success", arenas }
}

function arenaById(id) {
  const row = one("SELECT data FROM arenas WHERE id = ?", id)
  return row ? normalizeArena(JSON.parse(row.data)) : null
}

function arenaResults() {
  return {
    status: "success",
    results: all(
      "SELECT data FROM arenas WHERE status = 'finished' ORDER BY createdAt DESC LIMIT 20"
    ).map((row) => normalizeArena(JSON.parse(row.data))),
  }
}

/**
 * Leaderboard rows for an arena. The lobby builds both its standings table and
 * its pairing candidate list from this array, so it must include every player
 * who joined — not just those with a recorded result. Scores come from
 * arena_scores; joined-but-unplayed players appear with zeroed stats.
 */
function arenaLeaderboard(arena) {
  const scores = new Map()
  for (const row of all(
    "SELECT playerId, name, score FROM arena_scores WHERE arenaId = ?",
    arena.id
  )) {
    scores.set(row.playerId, row)
  }
  const players = Array.isArray(arena.players) ? arena.players : []
  const rows = players.map((player) => {
    const playerId = player.playerId
    const score = scores.get(playerId)
    const points = Number(score?.score ?? 0)
    return {
      playerId,
      name: player.name ?? score?.name ?? playerId,
      points,
      // Local results increment score by one per win; expose the same value as
      // wins and an approximate games count so the standings columns are sane.
      wins: points,
      games: points,
      active: player.active !== false,
    }
  })
  return rows.sort((a, b) => b.points - a.points)
}

function arenaWinners() {
  return {
    status: "success",
    winners: all(
      "SELECT userName, arenaId FROM arena_winners ORDER BY seq DESC LIMIT 20"
    ),
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`
  )
  const path = url.pathname

  if (request.method === "OPTIONS") return json(response, 204)

  if (path === "/health" && request.method === "GET") {
    response.writeHead(200, { ...corsHeaders, "Content-Type": "text/plain" })
    return response.end("OK")
  }

  // Local Elo leaderboard page (the lobby's "Rankings" link targets /elo).
  if ((path === "/elo" || path === "/elo/") && request.method === "GET") {
    try {
      return html(response, 200, readFileSync(ELO_PAGE_PATH, "utf8"))
    } catch {
      return json(response, 404, { error: "Leaderboard page not found" })
    }
  }

  // Hi-score page for upload links when the relay itself is the scoreboard.
  if (
    (path === "/hiscore.html" || path === "/hiscore") &&
    request.method === "GET"
  ) {
    try {
      return html(response, 200, readFileSync(HISCORE_PAGE_PATH, "utf8"))
    } catch {
      return json(response, 404, { error: "Hi-score page not found" })
    }
  }

  // Player profile links and any leftover /leaderboard links from the lobby:
  // point at the local leaderboard, which lists every rule's table.
  if (
    (path === "/leaderboard" || /^\/player\//.test(path)) &&
    request.method === "GET"
  ) {
    return redirect(response, "/elo")
  }

  if (path === "/api/online/presence" && request.method === "GET") {
    const names = []
    for (const user of presence.values()) {
      names.push(String(user.n ?? ""), String(user.u ?? ""))
    }
    return json(response, 200, {
      names,
      challenges: [...challenges.values()],
    })
  }

  if (path === "/api/presence/heartbeat" && request.method === "POST") {
    try {
      const raw = await readBody(request)
      const record = JSON.parse(raw)
      if (record?.u && presence.has(record.u)) {
        const merged = {
          ...presence.get(record.u),
          ...record,
          lastSeen: Date.now(),
        }
        presence.set(record.u, merged)
        // Heartbeats carry arena/table changes (e.g. joining an arena). The
        // lobby's online-user list is driven by WS pushes, so rebroadcast the
        // merged record or other windows never see this player's arenaId and
        // pairing finds no candidates ("暂无可用对手").
        const wire = { ...merged }
        delete wire.lastSeen
        publishPresence(wire)
      }
      return json(response, 200)
    } catch {
      return json(response, 400)
    }
  }

  const tableMatch = /^\/publish\/table\/([^/]+)$/.exec(path)
  const arenaMatch = /^\/publish\/arena\/([^/]+)$/.exec(path)
  if (
    request.method === "POST" &&
    (path === "/publish/presence/lobby" || tableMatch || arenaMatch)
  ) {
    try {
      const raw = await readBody(request)
      const record = JSON.parse(raw)
      if (path === "/publish/presence/lobby") {
        publishPresence(record)
      } else if (tableMatch) {
        publishTo(channel(tables, decodeURIComponent(tableMatch[1])), record)
      } else {
        const entry = channel(arenas, decodeURIComponent(arenaMatch[1]))
        const enriched = frame(record)
        entry.buffer.push({
          id: enriched.meta.i,
          text: JSON.stringify(enriched),
        })
        if (entry.buffer.length > MAX_ARENA_MESSAGES) entry.buffer.shift()
        broadcastFrom(entry, entry.buffer.at(-1).text)
      }
      return json(response, 200)
    } catch (error) {
      console.error("[relay] publish failed", path, error.message)
      return json(response, 400)
    }
  }

  if (path === "/api/summary" && request.method === "GET") {
    return json(response, 200, summaryPayload(url))
  }

  if (path === "/api/clubs/points" && request.method === "GET") {
    return json(response, 200, clubPointsPayload())
  }

  if (path === "/api/stats" && request.method === "GET") {
    const uptimeSeconds = Math.floor((Date.now() - startedAt) / 1000)
    return json(response, 200, {
      uptime: {
        days: Math.floor(uptimeSeconds / 86400),
        hours: Math.floor((uptimeSeconds % 86400) / 3600),
        mins: Math.floor((uptimeSeconds % 3600) / 60),
      },
      ip_cache: {},
      online_users: presence.size,
      ts: new Date().toISOString(),
    })
  }

  if (path === "/api/match-results" && request.method === "POST") {
    try {
      return json(
        response,
        201,
        recordMatch(JSON.parse(await readBody(request)))
      )
    } catch (error) {
      console.error("[relay] match result failed", error.message)
      return json(response, 400, { error: "Invalid match result" })
    }
  }

  if (path === "/api/hiscore" && request.method === "POST") {
    try {
      const body = new URLSearchParams(
        (await readBody(request)).replace(/^\?/, "")
      )
      const ruleType =
        url.searchParams.get("ruletype") ?? body.get("ruletype") ?? "nineball"
      const id = url.searchParams.get("id") ?? body.get("id") ?? ""
      const score = Number.parseInt(body.get("score") ?? "0", 10)
      const state = body.get("state")
      if (!id || !state || !Number.isFinite(score)) return json(response, 400)
      recordHiscore(ruleType, id, score, state)
      return json(response, 201, { ruleType, id, score })
    } catch {
      return json(response, 400)
    }
  }

  if (path === "/api/hiscores/sagu" && request.method === "GET") {
    const limit = Math.min(intParam(url.searchParams.get("limit"), 40), 100)
    return json(response, 200, {
      ruleType: "sagu",
      hiscores: all(
        "SELECT id, name, score FROM hiscores WHERE ruleType = 'sagu' ORDER BY score DESC, id LIMIT ?",
        limit
      ).map((row) => ({ name: row.name, id: row.id, score: row.score })),
    })
  }

  const rankMatch = /^\/api\/rank\/([^/]+)$/.exec(path)
  if ((rankMatch || path === "/api/match-replay") && request.method === "GET") {
    return replayRedirect(response, rankMatch ? "rank" : "match", url)
  }

  if (path === "/api/arena" && request.method === "GET")
    return json(response, 200, arenaPayload())
  if (path === "/api/arena/winners" && request.method === "GET")
    return json(response, 200, arenaWinners())
  if (path === "/api/arena/results" && request.method === "GET")
    return json(response, 200, arenaResults())
  if (path === "/api/arena" && request.method === "POST") {
    try {
      const body = JSON.parse(await readBody(request))
      const now = Date.now()
      const arena = {
        id: uid(),
        status: "active",
        createdAt: now,
        endTime: now + (body.durationMinutes ?? 10) * 60_000,
        ruleType: body.ruleType ?? "threecushion",
        options: body.options ?? {},
        creatorId: body.creatorId,
        creatorName: body.creatorName,
        players: body.creatorId
          ? [
              {
                playerId: body.creatorId,
                name: body.creatorName,
                active: true,
              },
            ]
          : [],
      }
      run(
        "INSERT INTO arenas (id, data, createdAt, status, endTime) VALUES (?, ?, ?, ?, ?)",
        arena.id,
        JSON.stringify(arena),
        arena.createdAt,
        arena.status,
        arena.endTime
      )
      return json(response, 201, { status: "success", arena })
    } catch {
      return json(response, 400)
    }
  }

  const arenaDetailMatch =
    /^\/api\/arena\/([^/]+)(?:\/(result|join|leave))?$/.exec(path)
  if (arenaDetailMatch && !arenaDetailMatch[2] && request.method === "GET") {
    const arena = arenaById(arenaDetailMatch[1])
    if (!arena) return json(response, 404, { error: "No arena found" })
    const leaderboard = arenaLeaderboard(arena)
    return json(response, 200, { status: "success", arena, leaderboard })
  }
  // The lobby's Join/Leave Arena buttons POST here. Missing routes used to
  // fall through to the bodyless 404, so the client's `await res.json()` threw
  // "Unexpected end of JSON input". Keep the players array in the shape the
  // UI reads (`playerId`), including for legacy arenas that stored `id`.
  if (
    (arenaDetailMatch?.[2] === "join" || arenaDetailMatch?.[2] === "leave") &&
    request.method === "POST"
  ) {
    const arena = arenaById(arenaDetailMatch[1])
    if (!arena) return json(response, 404, { error: "No arena found" })
    try {
      const body = JSON.parse(await readBody(request))
      const playerId = String(body.playerId ?? body.id ?? "").trim()
      const action = arenaDetailMatch[2]
      if (!playerId) {
        return json(response, 400, { error: "Missing playerId" })
      }
      const players = Array.isArray(arena.players) ? arena.players : []
      if (action === "join") {
        const existing = players.find((p) => p.playerId === playerId)
        if (existing) {
          existing.name = String(body.name ?? existing.name ?? "")
          existing.active = true
        } else {
          players.push({
            playerId,
            name: String(body.name ?? ""),
            active: true,
          })
        }
      } else {
        for (const player of players) {
          if (player.playerId === playerId) player.active = false
        }
      }
      arena.players = players
      saveArena(arena)
      return json(response, 200, { status: "success", arena })
    } catch {
      return json(response, 400, { error: "Invalid request" })
    }
  }
  if (arenaDetailMatch?.[2] === "result" && request.method === "POST") {
    const arena = arenaById(arenaDetailMatch[1])
    if (!arena) return json(response, 404, { error: "No arena found" })
    try {
      const body = JSON.parse(await readBody(request))
      run(
        `INSERT INTO arena_scores (arenaId, playerId, name, score) VALUES (?, ?, ?, 1)
         ON CONFLICT(arenaId, playerId) DO UPDATE SET score = score + 1`,
        arena.id,
        body.winnerId,
        body.winnerId
      )
      run(
        "INSERT INTO arena_winners (userName, arenaId, ts) VALUES (?, ?, ?)",
        body.winnerId,
        arena.id,
        Date.now()
      )
      arena.status = "finished"
      run(
        "UPDATE arenas SET data = ?, status = 'finished' WHERE id = ?",
        JSON.stringify(arena),
        arena.id
      )
      return json(response, 200, { status: "success" })
    } catch {
      return json(response, 400)
    }
  }

  if (
    (path === "/api/referrer" || path === "/api/shorten") &&
    request.method === "POST"
  ) {
    try {
      const body = JSON.parse(await readBody(request))
      return json(response, 200, { shortUrl: body.input ?? "" })
    } catch {
      return json(response, 200, { shortUrl: "" })
    }
  }
  if (path === "/api/speedrun-results") {
    if (request.method === "GET") {
      return json(
        response,
        200,
        all("SELECT * FROM speedrun_results ORDER BY timeSec ASC")
      )
    }
    if (request.method === "POST") {
      try {
        const body = JSON.parse(await readBody(request))
        const entry = {
          id: uid(),
          positionId: String(body.positionId ?? ""),
          playerName: String(body.playerName ?? ""),
          timeSec: Number(body.timeSec ?? 0),
          ruleType: String(body.ruleType ?? ""),
          state: String(body.state ?? ""),
          ts: Date.now(),
        }
        run(
          `INSERT INTO speedrun_results
           (id, positionId, playerName, timeSec, ruleType, state, ts)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          entry.id,
          entry.positionId,
          entry.playerName,
          entry.timeSec,
          entry.ruleType,
          entry.state,
          entry.ts
        )
        return json(response, 201, entry)
      } catch {
        return json(response, 400)
      }
    }
  }
  const speedrunMatch = /^\/api\/speedrun-results\/([^/]+)$/.exec(path)
  if (speedrunMatch && request.method === "GET") {
    const entry = one(
      "SELECT * FROM speedrun_results WHERE id = ?",
      speedrunMatch[1]
    )
    if (!entry) return json(response, 404)
    return redirect(
      response,
      `${GAME_BASE}?state=${encodeURIComponent(entry.state)}`
    )
  }
  if (path.startsWith("/api/usage")) return json(response, 200)

  // Any other /api/ caller parses JSON; never answer those with an empty body
  // (that would surface as "Unexpected end of JSON input" in the browser).
  if (path.startsWith("/api/"))
    return json(response, 404, { error: "Not found" })
  return json(response, 404)
})

const wss = new WebSocketServer({
  noServer: true,
  handleProtocols: (protocols) =>
    protocols.has("ws+meta.nchan") ? "ws+meta.nchan" : false,
})

server.on("upgrade", (request, socket, head) => {
  const url = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`
  )
  const path = url.pathname
  const known =
    path === "/subscribe/presence/lobby" ||
    /^\/subscribe\/(table|arena)\/[^/]+$/.test(path)
  if (!known) {
    socket.destroy()
    return
  }
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit("connection", ws, request, url)
  })
})

wss.on("connection", (ws, request, url) => {
  const path = url.pathname
  const userId = url.searchParams.get("uid") ?? ""
  const meta = ws.protocol === "ws+meta.nchan"

  if (path === "/subscribe/presence/lobby") {
    presenceSubscribers.add(ws)
    ws.on("close", () => {
      presenceSubscribers.delete(ws)
      const stillHere = [...presenceSubscribers].some(
        (peer) => peer.uid === userId
      )
      if (!stillHere) autoLeavePresence(userId)
    })
    ws.uid = userId
    return
  }

  const tableMatch = /^\/subscribe\/table\/([^/]+)$/.exec(path)
  const arenaMatch = /^\/subscribe\/arena\/([^/]+)$/.exec(path)
  if (!tableMatch && !arenaMatch) return

  const id = decodeURIComponent((tableMatch ?? arenaMatch)[1])
  const entry = channel(tableMatch ? tables : arenas, id)
  const isSpectator = url.searchParams.get("spectator") === "1"
  const cursor = url.searchParams.get("last_event_id")
  const start = cursor
    ? entry.buffer.findIndex((message) => message.id === cursor) + 1
    : 0
  for (const message of entry.buffer.slice(start)) {
    send(ws, message.text, tableMatch && meta ? message.id : undefined)
  }
  entry.subscribers.add(ws)
  ws.uid = userId
  ws.isSpectator = isSpectator
  ws.channelId = id

  ws.on("close", () => {
    entry.subscribers.delete(ws)
    if (!tableMatch) return
    const peers = [...entry.subscribers].filter((peer) => peer.uid === userId)
    if (peers.length > 0) return
    publishTo(
      entry,
      {
        type: "table:leave",
        data: isSpectator ? { isSpectator: true } : {},
        senderId: userId,
      },
      "internal"
    )
  })
})

server.listen(PORT, () => {
  console.log(
    `[relay] local messaging relay on http://localhost:${PORT} (no Docker)`
  )
  console.log(`[relay] presence, table, lobby APIs; SQLite at ${dbPath}`)
})
