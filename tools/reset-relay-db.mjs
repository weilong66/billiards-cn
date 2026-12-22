#!/usr/bin/env node
/**
 * Remove the local relay's SQLite database so the lobby starts from scratch.
 * Stop the relay first: an open database file cannot be deleted on Windows.
 */
import { rmSync } from "node:fs"
import { fileURLToPath } from "node:url"

const base = fileURLToPath(new URL("../data/relay.sqlite", import.meta.url))
let failed = false
for (const suffix of ["", "-wal", "-shm"]) {
  try {
    rmSync(base + suffix, { force: true })
    console.log(`[reset-relay-db] removed ${base + suffix}`)
  } catch (error) {
    failed = true
    console.error(
      `[reset-relay-db] could not remove ${base + suffix}: ${error.message}`
    )
  }
}
if (failed) {
  console.error("[reset-relay-db] stop the relay and try again")
  process.exitCode = 1
}
