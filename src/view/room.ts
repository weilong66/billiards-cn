import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Euler,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Vector3,
} from "three"
import { TableGeometry } from "./tablegeometry"
import { Session } from "../network/client/session"
import {
  DEFAULT_ROOM_PARAMS,
  PASTEL_WALL_COLORS,
  RoomParams,
  TOURNAMENT_FLOOR_COLORS,
  TOURNAMENT_WALL_COLOR,
  roomParamsFromCustom,
} from "../utils/roomparams"
import { createFloorTexture, createWallTexture } from "../utils/roomtextures"

/**
 * Procedural, low-poly room that replaces dist/models/background.gltf. It is
 * sized so there is roughly 2m of clearance between the table edge and each
 * wall, with a checkerboard tiled floor (or a player-selected pattern), a hole
 * under the table, and one pastel colour per wall by default.
 *
 * Walls and floor can be customised via the lobby's "环境" editor, which
 * persists `custom.room.*` URL params into Session.customParams.
 */
const FLOOR_Z = -0.75
const WALL_HEIGHT = 4
const WALL_PATTERN_SIZE = 2.5

type WallSpec = {
  x: number
  y: number
  w: number
  h: number
  rx: number
  ry: number
  color: string
}

function wallColorsFor(params: Required<RoomParams>): readonly string[] {
  if (params.wallStyle === "pastel") return PASTEL_WALL_COLORS
  if (params.wallStyle === "dark") {
    return [
      TOURNAMENT_WALL_COLOR,
      TOURNAMENT_WALL_COLOR,
      TOURNAMENT_WALL_COLOR,
      TOURNAMENT_WALL_COLOR,
    ]
  }
  if (params.wallStyle === "two-tone") {
    return [
      params.wallColor,
      params.wallAccent,
      params.wallColor,
      params.wallAccent,
    ]
  }
  return [params.wallColor, params.wallColor, params.wallColor, params.wallColor]
}

/**
 * Derives UVs from world coordinates so wall patterns keep a consistent scale
 * and orientation across all four walls.
 */
function applyWallUVs(
  geometry: PlaneGeometry,
  wall: WallSpec,
  z: number,
  fullHeight: boolean
): void {
  const position = geometry.getAttribute("position")
  const uv = geometry.getAttribute("uv")
  const euler = new Euler(wall.rx, wall.ry, 0)
  const vertex = new Vector3()
  for (let k = 0; k < position.count; k++) {
    vertex
      .set(position.getX(k), position.getY(k), position.getZ(k))
      .applyEuler(euler)
    const horizontal = wall.ry !== 0 ? vertex.y + wall.y : vertex.x + wall.x
    const vertical = vertex.z + z - FLOOR_Z
    uv.setXY(
      k,
      horizontal / WALL_PATTERN_SIZE,
      vertical / (fullHeight ? WALL_HEIGHT : WALL_PATTERN_SIZE)
    )
  }
  uv.needsUpdate = true
}

export class Room {
  private static readonly clearance = 2
  private static readonly floorZ = FLOOR_Z
  private static readonly wallHeight = WALL_HEIGHT

  /** World size (m) covered by one repeat of a procedural pattern texture. */
  private static readonly floorPatternSize = 2

  private static readonly textureCache: Map<string, CanvasTexture> = new Map()

  // Wall-plane distances from the room centre, computed once at construction
  // from the already-configured table geometry so the room (and anything
  // hanging on its walls) tracks the current table size.
  readonly xWall: number
  readonly yWall: number

  private readonly tile: number
  private readonly cols: number
  private readonly rows: number

  constructor() {
    // Square tile ~= 1/3 of the table's short side, so the table footprint is
    // exactly 6 tiles long (X) by 3 tiles wide (Y).
    this.tile = TableGeometry.X / 3
    // Whole tiles from the centre line to each X wall. The 6-tile footprint is
    // even, so a tile boundary sits on the centre line.
    this.cols = Math.round((TableGeometry.X + Room.clearance) / this.tile)
    // Whole tiles across half the Y axis. The 3-tile footprint is odd, so a
    // tile is centred on the centre line and the walls land on a half-tile edge.
    this.rows = Math.round((TableGeometry.Y + Room.clearance) / this.tile - 0.5)
    this.xWall = this.cols * this.tile
    this.yWall = (this.rows + 0.5) * this.tile
  }

  private static params(): Required<RoomParams> {
    const session = Session.getInstance()
    // Tournament / arena games keep their distinctive dark look.
    if (session.tournamentId) {
      return {
        ...DEFAULT_ROOM_PARAMS,
        wallStyle: "dark",
        floorStyle: "checker",
        floorColor: TOURNAMENT_FLOOR_COLORS[0],
        floorAccent: TOURNAMENT_FLOOR_COLORS[1],
      }
    }
    return roomParamsFromCustom(session.customParams)
  }

  private static cachedTexture(
    key: string,
    create: () => CanvasTexture | null
  ): CanvasTexture | null {
    const existing = Room.textureCache.get(key)
    if (existing) return existing
    const texture = create()
    if (texture) Room.textureCache.set(key, texture)
    return texture
  }

  generateRoom(): Group {
    const params = Room.params()
    const room = new Group()
    this.addFloor(room, params)
    this.addWalls(room, params)
    return room
  }

  private addFloor(room: Group, params: Required<RoomParams>) {
    // Merge every surviving tile into a single indexed geometry with per-vertex
    // colours and UVs, so the whole floor is one mesh and one draw call
    // (instead of one mesh per tile). The hole under the table is kept to avoid
    // shading fragments the table will cover anyway.
    const positions: number[] = []
    const colors: number[] = []
    const normals: number[] = []
    const uvs: number[] = []
    const indices: number[] = []
    const color = new Color()
    const checker = params.floorStyle === "checker"
    const floorColors = [
      params.floorColor,
      checker ? params.floorAccent : params.floorColor,
    ]
    const half = this.tile / 2
    const invPattern = 1 / Room.floorPatternSize

    for (let i = -this.cols; i < this.cols; i++) {
      const x = (i + 0.5) * this.tile
      for (let j = -this.rows; j <= this.rows; j++) {
        const y = j * this.tile
        if (Math.abs(x) < TableGeometry.X && Math.abs(y) < TableGeometry.Y) {
          continue // hole under the table
        }
        color.set(floorColors[Math.abs(i + j) % 2])
        const base = positions.length / 3
        // Four corners of the tile, counter-clockwise viewed from +Z.
        positions.push(
          x - half,
          y - half,
          Room.floorZ,
          x + half,
          y - half,
          Room.floorZ,
          x + half,
          y + half,
          Room.floorZ,
          x - half,
          y + half,
          Room.floorZ
        )
        for (const [px, py] of [
          [x - half, y - half],
          [x + half, y - half],
          [x + half, y + half],
          [x - half, y + half],
        ]) {
          colors.push(color.r, color.g, color.b)
          normals.push(0, 0, 1)
          uvs.push(
            (px + this.xWall) * invPattern,
            (py + this.yWall) * invPattern
          )
        }
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
      }
    }

    const geometry = new BufferGeometry()
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(positions), 3)
    )
    geometry.setAttribute(
      "color",
      new BufferAttribute(new Float32Array(colors), 3)
    )
    geometry.setAttribute(
      "normal",
      new BufferAttribute(new Float32Array(normals), 3)
    )
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2))
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()

    const key = `${params.floorStyle}:${params.floorColor}:${params.floorAccent}`
    const texture = Room.cachedTexture(key, () =>
      createFloorTexture(
        params.floorStyle,
        params.floorColor,
        params.floorAccent
      )
    )
    const material = texture
      ? new MeshLambertMaterial({ map: texture })
      : new MeshLambertMaterial({ vertexColors: true })
    room.add(new Mesh(geometry, material))
  }

  private addWalls(room: Group, params: Required<RoomParams>) {
    const z = Room.floorZ + Room.wallHeight / 2
    const wallColors = wallColorsFor(params)
    // Each wall is a single-sided plane whose front face (its +Z normal after
    // rotation) points inward. For the ±X walls the plane's width axis ends up
    // vertical, so the geometry args are (wallHeight, horizontal extent).
    const walls = [
      {
        x: -this.xWall,
        y: 0,
        w: Room.wallHeight,
        h: 2 * this.yWall,
        rx: 0,
        ry: Math.PI / 2,
        color: wallColors[0],
      },
      {
        x: this.xWall,
        y: 0,
        w: Room.wallHeight,
        h: 2 * this.yWall,
        rx: 0,
        ry: -Math.PI / 2,
        color: wallColors[1],
      },
      {
        x: 0,
        y: -this.yWall,
        w: 2 * this.xWall,
        h: Room.wallHeight,
        rx: -Math.PI / 2,
        ry: 0,
        color: wallColors[2],
      },
      {
        x: 0,
        y: this.yWall,
        w: 2 * this.xWall,
        h: Room.wallHeight,
        rx: Math.PI / 2,
        ry: 0,
        color: wallColors[3],
      },
    ]

    const key = `${params.wallStyle}:${params.wallColor}:${params.wallAccent}`
    const texture = Room.cachedTexture(key, () =>
      createWallTexture(params.wallStyle, params.wallColor, params.wallAccent)
    )
    const fullHeight =
      params.wallStyle === "wainscot" || params.wallStyle === "stripes"

    for (const wall of walls) {
      const geometry = new PlaneGeometry(wall.w, wall.h)
      if (texture) applyWallUVs(geometry, wall, z, fullHeight)
      const material = texture
        ? new MeshLambertMaterial({ map: texture })
        : new MeshLambertMaterial({ color: wall.color })
      const mesh = new Mesh(geometry, material)
      mesh.rotation.set(wall.rx, wall.ry, 0)
      mesh.position.set(wall.x, wall.y, z)
      room.add(mesh)
    }
  }
}
