import { ARENA_BASE_URL } from "../network/client/constants"

export function logusage(key: string = "game") {
  if (
    globalThis.location.hostname === "localhost" ||
    globalThis.location.hostname === "127.0.0.1"
  ) {
    console.log("Skipping usage fetch for localhost.")
    return
  }

  const url = `${ARENA_BASE_URL}/api/usage/${key}`

  fetch(url, {
    method: "PUT",
    mode: "cors",
  }).catch(() => {
    // Retry once if the first attempt fails.
    fetch(url, {
      method: "PUT",
      mode: "cors",
    }).catch(() => {
      /* silent */
    })
  })
}
