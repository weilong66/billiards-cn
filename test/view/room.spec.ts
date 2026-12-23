import { Color, Mesh, MeshLambertMaterial } from "three"
import { Room } from "../../src/view/room"
import { Session } from "../../src/network/client/session"
import {
  DEFAULT_ROOM_PARAMS,
  PASTEL_WALL_COLORS,
} from "../../src/utils/roomparams"

// jsdom only provides a 2D context when the optional native `canvas` package
// is installed and built; skip texture assertions on hosts without it.
const hasCanvas2d = !!document.createElement("canvas").getContext("2d")
const itCanvas = hasCanvas2d ? it : it.skip

describe("Room", () => {
  const session = Session.getInstance()

  const originalTournamentId = session.tournamentId

  afterEach(() => {
    session.customParams = {}
    ;(session as { tournamentId?: string }).tournamentId = originalTournamentId
  })

  function meshes(): Mesh[] {
    return new Room().generateRoom().children as Mesh[]
  }

  function wallColors(): number[] {
    return meshes()
      .slice(1)
      .map((m) => (m.material as MeshLambertMaterial).color.getHex())
  }

  it("uses the pastel walls and checkerboard floor by default", () => {
    const list = meshes()
    expect(list).toHaveLength(5)
    const floor = list[0]
    const colors = floor.geometry.getAttribute("color")
    expect(colors.count).toBeGreaterThan(0)
    expect(floor.geometry.getAttribute("uv").count).toBe(colors.count)
    expect((floor.material as MeshLambertMaterial).vertexColors).toBe(true)
    expect(wallColors()).toEqual(
      PASTEL_WALL_COLORS.map((hex) => parseInt(hex.slice(1), 16))
    )
  })

  it("applies custom solid wall and floor colours", () => {
    session.customParams = {
      "room.wallStyle": "solid",
      "room.wallColor": "#123456",
      "room.floorStyle": "solid",
      "room.floorColor": "#abcdef",
    }
    const list = meshes()
    expect(wallColors()).toEqual([0x123456, 0x123456, 0x123456, 0x123456])
    const expected = new Color("#abcdef")
    const colors = list[0].geometry.getAttribute("color")
    for (let i = 0; i < colors.count; i++) {
      expect(colors.getX(i)).toBeCloseTo(expected.r, 5)
      expect(colors.getY(i)).toBeCloseTo(expected.g, 5)
      expect(colors.getZ(i)).toBeCloseTo(expected.b, 5)
    }
  })

  it("applies two-tone walls", () => {
    session.customParams = {
      "room.wallStyle": "two-tone",
      "room.wallColor": "#112233",
      "room.wallAccent": "#445566",
    }
    expect(wallColors()).toEqual([0x112233, 0x445566, 0x112233, 0x445566])
  })

  itCanvas("generates textures for patterned styles", () => {
    session.customParams = {
      "room.wallStyle": "stripes",
      "room.wallColor": "#f2c9c9",
      "room.wallAccent": "#c9d6f2",
      "room.floorStyle": "wood",
      "room.floorColor": "#d2b48c",
      "room.floorAccent": "#2b2f36",
    }
    const list = meshes()
    expect((list[0].material as MeshLambertMaterial).map).toBeTruthy()
    for (const wall of list.slice(1)) {
      expect((wall.material as MeshLambertMaterial).map).toBeTruthy()
    }
  })

  it("keeps tournament rooms dark", () => {
    ;(session as { tournamentId?: string }).tournamentId = "arena-1"
    session.customParams = { "room.wallStyle": "solid" }
    expect(wallColors()).toEqual([0, 0, 0, 0])
  })

  it("ignores unknown custom keys", () => {
    session.customParams = { "cue.buttColour": "#ff0000" }
    expect(wallColors()).toEqual(
      PASTEL_WALL_COLORS.map((hex) => parseInt(hex.slice(1), 16))
    )
    expect(DEFAULT_ROOM_PARAMS.wallStyle).toBe("pastel")
  })
})
