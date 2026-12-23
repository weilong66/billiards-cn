import {
  DEFAULT_ROOM_PARAMS,
  roomParamsFromCustom,
} from "../../src/utils/roomparams"

describe("roomparams", () => {
  it("falls back to defaults for an empty record", () => {
    expect(roomParamsFromCustom({})).toEqual(DEFAULT_ROOM_PARAMS)
  })

  it("maps a complete custom.room.* record", () => {
    expect(
      roomParamsFromCustom({
        "room.wallStyle": "wainscot",
        "room.wallColor": "#1F3A5F",
        "room.wallAccent": "#D2B48C",
        "room.floorStyle": "wood",
        "room.floorColor": "#6E2F1F",
        "room.floorAccent": "#2B2F36",
      })
    ).toEqual({
      wallStyle: "wainscot",
      wallColor: "#1f3a5f",
      wallAccent: "#d2b48c",
      floorStyle: "wood",
      floorColor: "#6e2f1f",
      floorAccent: "#2b2f36",
    })
  })

  it("ignores invalid styles, colours and unrelated keys", () => {
    expect(
      roomParamsFromCustom({
        "room.wallStyle": "banana",
        "room.wallColor": "red",
        "room.floorStyle": "",
        "room.floorAccent": "#12345g",
        "cue.buttColour": "#ff0000",
      })
    ).toEqual(DEFAULT_ROOM_PARAMS)
  })
})
