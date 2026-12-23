import { spawn } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// Self-contained check for the local club-points API: starts the relay with a
// throwaway SQLite database so the real data/relay.sqlite is never touched.
const PORT = Number(process.env.SMOKE_CLUBS_PORT ?? 18080)
const BASE = `http://127.0.0.1:${PORT}`
const dir = mkdtempSync(join(tmpdir(), "billiards-clubs-"))
const child = spawn(
  process.execPath,
  ["tools/local-relay.mjs", "--port", String(PORT)],
  {
    env: { ...process.env, RELAY_DB_PATH: join(dir, "relay.sqlite") },
    stdio: "ignore",
  }
)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const get = async (path) => (await fetch(BASE + path)).json()
const post = (body) =>
  fetch(BASE + "/api/match-results", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

try {
  let ready = false
  for (let i = 0; i < 50; i++) {
    try {
      const response = await fetch(`${BASE}/health`)
      if (response.ok) {
        ready = true
        break
      }
    } catch {
      // Relay is still starting up.
    }
    await wait(100)
  }
  if (!ready) throw new Error("local relay did not start")

  const empty = await get("/api/clubs/points")
  if (JSON.stringify(empty) !== '{"clubs":{}}')
    throw new Error("expected empty clubs payload")

  const results = [
    {
      winner: "A",
      loser: "B",
      winnerScore: 8,
      loserScore: 3,
      ruleType: "eightball",
      club: "刘洋台球俱乐部",
    },
    {
      winner: "A",
      loser: "B",
      winnerScore: 5,
      loserScore: 2,
      ruleType: "snooker",
      club: "刘洋台球俱乐部",
    },
    {
      winner: "C",
      winnerScore: 11,
      ruleType: "eightball",
      club: "东亚桌球中心(九龙城广场店)",
    },
    { winner: "D", loser: "E", winnerScore: 7, loserScore: 4 },
  ]
  for (const body of results) {
    const response = await post(body)
    if (response.status !== 201)
      throw new Error(`match result failed: ${response.status}`)
  }

  const { clubs } = await get("/api/clubs/points")
  if (Object.keys(clubs).length !== 2)
    throw new Error("expected exactly two clubs")
  const first = clubs["刘洋台球俱乐部"]
  const second = clubs["东亚桌球中心(九龙城广场店)"]
  if (first?.points !== 13 || first?.visits !== 2)
    throw new Error("club points/visits aggregation mismatch")
  if (second?.points !== 11 || second?.visits !== 1)
    throw new Error("single-player club result mismatch")
  console.log("[smoke] PASS /api/clubs/points")
} finally {
  child.kill()
  await wait(200)
  rmSync(dir, { recursive: true, force: true })
}
