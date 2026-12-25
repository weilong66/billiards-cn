import type { Sound } from "./sound"
import { getButton, getInput } from "../utils/dom"

/**
 * Wires the three volume sliders in the settings dialog to the Sound instance.
 * Values are stored as 0-100 in the DOM and as 0-1 in Sound/localStorage.
 */
export class AudioSettings {
  private readonly dialog: HTMLDialogElement | null
  private readonly trigger: HTMLButtonElement | null
  private readonly closeButton: HTMLButtonElement | null
  private readonly sliders: (() => void)[] = []

  constructor(sound: Sound) {
    this.dialog = document.getElementById(
      "audioSettings"
    ) as HTMLDialogElement | null
    this.trigger = getButton("settings")
    this.closeButton = getButton("audioSettingsClose")

    if (!this.dialog) {
      return
    }
    const dialog = this.dialog

    this.bindSlider(
      "musicVolume",
      "musicVolumeValue",
      () => sound.musicVolume,
      (v) => sound.setMusicVolume(v)
    )
    this.bindSlider(
      "sfxVolume",
      "sfxVolumeValue",
      () => sound.sfxVolume,
      (v) => sound.setSfxVolume(v)
    )
    this.bindSlider(
      "voiceVolume",
      "voiceVolumeValue",
      () => sound.voiceVolume,
      (v) => sound.setVoiceVolume(v)
    )

    this.trigger?.addEventListener("click", () => this.open())
    this.closeButton?.addEventListener("click", () => dialog.close())
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) {
        return
      }
      const rect = dialog.getBoundingClientRect()
      const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      if (outside) {
        dialog.close()
      }
    })
  }

  private bindSlider(
    inputId: string,
    outputId: string,
    read: () => number,
    write: (value: number) => void
  ) {
    const input = getInput(inputId)
    if (!input) {
      return
    }
    const output = document.getElementById(outputId)
    const render = (volume: number) => {
      const percent = Math.round(volume * 100)
      input.value = `${percent}`
      if (output) {
        output.textContent = `${percent}%`
      }
    }
    const sync = () => render(read())
    sync()
    this.sliders.push(sync)
    input.addEventListener("input", () => {
      const percent = Number.parseFloat(input.value)
      const volume = Number.isFinite(percent) ? percent / 100 : 0
      write(volume)
      render(volume)
    })
  }

  private open() {
    if (!this.dialog) {
      return
    }
    this.sliders.forEach((sync) => sync())
    const menu = document.getElementById("menuDropdown") as HTMLDetailsElement
    if (menu) {
      menu.open = false
    }
    this.dialog.showModal()
  }
}
