/**
 * Environment customisation for the procedural room (walls and floor).
 *
 * The lobby editor (dist/room.html) writes `custom.room` into the shared
 * `localStorage.custom` dict. The lobby flattens that dict into
 * `custom.room.<param>` URL params, which Session.applyUrlParams turns into
 * keys like `room.wallStyle` in Session.customParams. This module parses and
 * validates those keys so malformed URLs can never break the scene.
 */

export const WALL_STYLES = [
  "pastel",
  "solid",
  "two-tone",
  "stripes",
  "wainscot",
  "brick",
  "dark",
] as const

export const FLOOR_STYLES = [
  "checker",
  "solid",
  "wood",
  "tile",
  "marble",
  "carpet",
] as const

export type WallStyle = (typeof WALL_STYLES)[number]
export type FloorStyle = (typeof FLOOR_STYLES)[number]

export type RoomParams = {
  wallStyle: WallStyle
  wallColor: string
  wallAccent: string
  floorStyle: FloorStyle
  floorColor: string
  floorAccent: string
}

export const PASTEL_WALL_COLORS = [
  "#f2c9c9",
  "#c9d6f2",
  "#cdeccd",
  "#f2e8c9",
] as const

export const TOURNAMENT_WALL_COLOR = "#000000"
export const TOURNAMENT_FLOOR_COLORS = ["#000000", "#003b3b"] as const

export const DEFAULT_ROOM_PARAMS: Required<RoomParams> = {
  wallStyle: "pastel",
  wallColor: "#f2c9c9",
  wallAccent: "#c9d6f2",
  floorStyle: "checker",
  floorColor: "#e6e2d8",
  floorAccent: "#d4cfc3",
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i

function hexOrDefault(value: string | undefined, fallback: string): string {
  return value !== undefined && HEX_COLOR.test(value)
    ? value.toLowerCase()
    : fallback
}

/**
 * Maps a dotted `room.*` params record (as produced by Session.applyUrlParams
 * from `custom.room.*` URL params) to a validated RoomParams object.
 * Unknown keys and invalid styles/colours fall back to the defaults.
 */
export function roomParamsFromCustom(
  custom: Record<string, string>
): Required<RoomParams> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(custom)) {
    if (key.startsWith("room.")) {
      out[key.slice("room.".length)] = value
    }
  }

  const wallStyle = WALL_STYLES.includes(out.wallStyle as WallStyle)
    ? (out.wallStyle as WallStyle)
    : DEFAULT_ROOM_PARAMS.wallStyle
  const floorStyle = FLOOR_STYLES.includes(out.floorStyle as FloorStyle)
    ? (out.floorStyle as FloorStyle)
    : DEFAULT_ROOM_PARAMS.floorStyle

  return {
    wallStyle,
    wallColor: hexOrDefault(out.wallColor, DEFAULT_ROOM_PARAMS.wallColor),
    wallAccent: hexOrDefault(out.wallAccent, DEFAULT_ROOM_PARAMS.wallAccent),
    floorStyle,
    floorColor: hexOrDefault(out.floorColor, DEFAULT_ROOM_PARAMS.floorColor),
    floorAccent: hexOrDefault(out.floorAccent, DEFAULT_ROOM_PARAMS.floorAccent),
  }
}
