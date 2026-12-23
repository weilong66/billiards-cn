import { ControllerBase } from "../../src/controller/controllerbase"
import { Input } from "../../src/events/input"
import { Container } from "../../src/container/container"

class TestController extends ControllerBase {
  handleInput() {
    return this
  }
}

describe("ControllerBase Z key camera cycling", () => {
  const cycleMode = jest.fn()
  const hide = jest.fn()
  let controller: TestController

  beforeEach(() => {
    cycleMode.mockClear()
    hide.mockClear()
    controller = new TestController({
      table: { proximityIndicator: { hide } },
      view: { camera: { cycleMode } },
    } as unknown as Container)
  })

  it("does not cycle camera modes while Z is held", () => {
    for (let i = 0; i < 10; i++) {
      expect(controller.commonKeyHandler(new Input(i * 16, "KeyZ"))).toBe(false)
    }
    expect(cycleMode).not.toHaveBeenCalled()
  })

  it("cycles camera mode exactly once when Z is released", () => {
    expect(controller.commonKeyHandler(new Input(16, "KeyZUp"))).toBe(true)
    expect(cycleMode).toHaveBeenCalledTimes(1)
  })

  it("cycles once for a full key press of any duration", () => {
    for (let i = 0; i < 20; i++) {
      controller.commonKeyHandler(new Input(i * 16, "KeyZ"))
    }
    expect(controller.commonKeyHandler(new Input(320, "KeyZUp"))).toBe(true)
    expect(cycleMode).toHaveBeenCalledTimes(1)
  })
})
