import { MessagingClient } from "@tailuge/messaging"

const BASE = process.env.RELAY_BASE_URL ?? "http://localhost:18765"
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const timeout = (promise, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`timeout: ${label}`)), 8000)
    ),
  ])
const log = (...a) => console.log("[smoke]", ...a)

const http = await fetch(`${BASE}/health`)
log("health:", http.status, await http.text())

const a = new MessagingClient({ baseUrl: BASE })
const b = new MessagingClient({ baseUrl: BASE })
a.start()
b.start()

let usersA = [],
  usersB = []
const joinA = await a.joinLobby({
  messageType: "presence",
  type: "join",
  userId: "alice",
  userName: "Alice",
})
const joinB = await b.joinLobby({
  messageType: "presence",
  type: "join",
  userId: "bob",
  userName: "Bob",
})
joinA.onUsersChange((u) => {
  usersA = u
})
joinB.onUsersChange((u) => {
  usersB = u
})
await wait(300)
log(
  "presence snapshot:",
  (await (await fetch(`${BASE}/api/online/presence?s=1`)).json()).names
)

const tableId = `t-${Date.now()}`
const messages = []
let aJoined, bJoined
const bothA = new Promise((r) => {
  aJoined = r
})
const bothB = new Promise((r) => {
  bJoined = r
})

const tableA = await a.joinTable(tableId, "alice", {
  onMessage: (m) => messages.push(["A", m.type, m.data]),
  onBothJoined: () => aJoined?.(),
})
await b.joinTable(tableId, "bob", {
  onMessage: (m) => messages.push(["B", m.type, m.data]),
  onBothJoined: () => bJoined?.(),
})
await timeout(Promise.all([bothA, bothB]), "bothJoined")
log("both joined:", tableId)

await tableA.publish("PING", { value: 42 })
await wait(400)
log("received:", JSON.stringify(messages))
if (!messages.some(([, type, data]) => type === "PING" && data.value === 42)) {
  throw new Error("table message did not arrive")
}

log("users A/B:", usersA.length, usersB.length)
await a.stop()
await b.stop()
log("PASS")
process.exit(0)
