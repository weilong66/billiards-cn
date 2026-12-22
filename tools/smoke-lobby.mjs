import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtempSync, rmSync } from "node:fs"
import { createServer } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const log = (...a) => console.log("[smoke-lobby]", ...a)

const port = await new Promise((resolve, reject) => {
  const probe = createServer()
  probe.once("error", reject)
  probe.listen(0, "127.0.0.1", () => {
    const free = probe.address().port
    probe.close(() => resolve(free))
  })
})
const BASE = `http://127.0.0.1:${port}`
const tempDir = mkdtempSync(join(tmpdir(), "billiards-relay-smoke-"))
const relay = spawn(
  process.execPath,
  [
    fileURLToPath(new URL("./local-relay.mjs", import.meta.url)),
    "--port",
    String(port),
  ],
  {
    env: { ...process.env, RELAY_DB_PATH: join(tempDir, "relay.sqlite") },
    stdio: ["ignore", "pipe", "pipe"],
  }
)
relay.stderr.on("data", (chunk) => process.stderr.write(chunk))

const json = async (path, init) => {
  const res = await fetch(`${BASE}${path}`, init)
  const body = await res.json()
  return { status: res.status, body }
}

const post = (path, value) =>
  json(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  })

const suffix = Math.random().toString(36).slice(2, 6)
const winner = `Winner-${suffix}`
const loser = `Loser-${suffix}`

async function waitForRelay() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const res = await fetch(`${BASE}/health`)
      if (res.ok) return
    } catch {
      // relay is still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error("local relay did not become healthy")
}

try {
  await waitForRelay()

  const stats = await json("/api/stats")
  assert.equal(stats.status, 200)
  log("stats uptime:", stats.body.uptime)

  const match = await post("/api/match-results", {
    winner,
    winnerScore: 7,
    loser,
    loserScore: 3,
    ruleType: "threecushion",
    replayData: "f~smoke-replay",
    locationCountry: "cn",
  })
  assert.equal(match.status, 201)
  assert.ok(match.body.id)
  assert.equal(match.body.locationCountry, "CN")
  log("match recorded:", match.body.id, "country:", match.body.locationCountry)

  const badCountry = await post("/api/match-results", {
    winner,
    loser,
    ruleType: "nineball",
    locationCountry: "not-a-country",
  })
  assert.equal(badCountry.status, 201)
  assert.equal(badCountry.body.locationCountry, "XX")
  log("invalid country normalised to:", badCountry.body.locationCountry)

  const hiscore = await fetch(
    `${BASE}/api/hiscore?ruletype=snooker&id=${winner}`,
    {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: "?ruletype=snooker&state=f~hiscore-state&score=66&v=1",
    }
  )
  assert.ok(hiscore.ok)
  log("hiscore recorded:", hiscore.status)

  const summary = await json("/api/summary")
  assert.equal(summary.status, 200)
  const recorded = summary.body.recentMatches.find((m) => m.id === match.body.id)
  assert.ok(recorded)
  assert.equal(recorded.locationCountry, "CN")
  assert.ok(
    summary.body.hiscores.snooker.some(
      (h) => h.name === winner && h.score === 66
    )
  )
  assert.ok(
    summary.body.topPlayers.threecushion.some(
      (p) => p.name === winner && p.rating > 1500
    )
  )
  log(
    "summary:",
    summary.body.recentMatches.length,
    "matches,",
    summary.body.hiscores.snooker.length,
    "snooker hiscores,",
    summary.body.topPlayers.threecushion.length,
    "rated players"
  )

  const rank = await fetch(
    `${BASE}/api/rank/${winner}?ruletype=snooker&lod=2`,
    {
      redirect: "manual",
    }
  )
  assert.equal(rank.status, 302)
  assert.ok(rank.headers.get("location").includes("f~hiscore-state"))
  log("rank replay:", rank.headers.get("location"))

  const replay = await fetch(
    `${BASE}/api/match-replay?id=${match.body.id}&lod=2`,
    { redirect: "manual" }
  )
  assert.equal(replay.status, 302)
  assert.ok(replay.headers.get("location").includes("f~smoke-replay"))
  log("match replay:", replay.headers.get("location"))

  const created = await post("/api/arena", {
    creatorId: winner,
    creatorName: winner,
    ruleType: "nineball",
    durationMinutes: 10,
  })
  assert.equal(created.status, 201)
  const arenaId = created.body.arena.id
  assert.ok(
    created.body.arena.players?.some((p) => p.playerId === winner),
    "creator must be stored with the playerId field the lobby UI reads"
  )
  const listed = await json("/api/arena")
  assert.ok(listed.body.arenas.some((a) => a.id === arenaId))

  // Join / Leave used to fall through to a bodyless 404, so the client's
  // `await res.json()` threw "Unexpected end of JSON input". Guard that path.
  const joined = await post(`/api/arena/${arenaId}/join`, {
    playerId: loser,
    name: loser,
  })
  assert.equal(joined.status, 200)
  assert.ok(
    joined.body.arena.players.some(
      (p) => p.playerId === loser && p.active === true
    )
  )
  const detail = await json(`/api/arena/${arenaId}`)
  assert.ok(detail.body.arena.players.some((p) => p.playerId === loser))
  // The lobby builds standings + pairing candidates from leaderboard, so a
  // joined player with no match results must still be present (0 points).
  assert.ok(
    detail.body.leaderboard.some(
      (r) => r.playerId === loser && r.points === 0 && r.name === loser
    ),
    "joined-but-unplayed player must appear in the leaderboard with 0 points"
  )
  assert.ok(
    detail.body.leaderboard.some((r) => r.playerId === winner),
    "arena creator must appear in the leaderboard"
  )
  const left = await post(`/api/arena/${arenaId}/leave`, { playerId: loser })
  assert.equal(left.status, 200)
  assert.ok(
    left.body.arena.players.some(
      (p) => p.playerId === loser && p.active === false
    )
  )
  const missing = await post("/api/arena/does-not-exist/join", {
    playerId: loser,
  })
  assert.equal(missing.status, 404)
  assert.equal(missing.body.error, "No arena found")

  const result = await post(`/api/arena/${arenaId}/result`, {
    challengeId: "table-smoke",
    winnerId: winner,
    loserId: loser,
  })
  assert.equal(result.status, 200)
  const winners = await json("/api/arena/winners")
  assert.ok(winners.body.winners.some((w) => w.userName === winner))
  const results = await json("/api/arena/results")
  assert.ok(results.body.results.some((a) => a.id === arenaId))
  log("arena:", arenaId, "listed, scored and archived")

  log("PASS")
} finally {
  relay.kill()
  await once(relay, "exit").catch(() => {})
  rmSync(tempDir, { recursive: true, force: true })
}
