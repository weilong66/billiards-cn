import { AudioListener, Audio, AudioLoader, MathUtils } from "three"

type VolumeChannel = "music" | "sfx" | "voice"

/** localStorage keys, kept short but specific enough not to clash. */
const VOLUME_STORAGE_KEYS: Record<VolumeChannel, string> = {
  music: "musicVolume",
  sfx: "sfxVolume",
  voice: "voiceVolume",
}

/** Music sits under the effects; speech and effects default to full scale. */
const DEFAULT_VOLUMES: Record<VolumeChannel, number> = {
  music: 0.35,
  sfx: 1,
  voice: 1,
}

/** Background music, looped. Place the file in dist/sounds/. */
const MUSIC_SOURCES = [
  { src: "sounds/bgm.ogg", type: "audio/ogg" },
  { src: "sounds/bgm.mp3", type: "audio/mpeg" },
]

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }
  return Math.min(1, Math.max(0, value))
}

function readVolume(channel: VolumeChannel): number {
  try {
    const raw = globalThis.localStorage?.getItem(VOLUME_STORAGE_KEYS[channel])
    if (raw === null || raw === undefined) {
      return DEFAULT_VOLUMES[channel]
    }
    const value = Number.parseFloat(raw)
    return Number.isFinite(value) ? clampVolume(value) : DEFAULT_VOLUMES[channel]
  } catch {
    return DEFAULT_VOLUMES[channel]
  }
}

function saveVolume(channel: VolumeChannel, value: number): void {
  try {
    globalThis.localStorage?.setItem(VOLUME_STORAGE_KEYS[channel], `${value}`)
  } catch {
    // localStorage may be unavailable (private mode / sandbox).
  }
}

const SAGU_VOICE = [
  "start",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "20",
  "21",
  "22",
  "23",
  "24",
  "25",
  "foul",
  "cushion",
  "three_cushion",
  "win",
]

export class Sound {
  listener: AudioListener
  audioLoader: AudioLoader

  ballcollision
  cue
  cushion
  pot
  success
  music?: HTMLAudioElement

  musicVolume = readVolume("music")
  sfxVolume = readVolume("sfx")
  voiceVolume = readVolume("voice")
  private musicGestureArmed = false

  lastOutcomeTime = 0
  lastOutcomeIndex = 0
  lastOutcomesRef: any[] | null = null
  loadAssets
  voice?: Map<string, Audio>
  private voiceQueue: string[] = []
  private voicePlaying = false
  private voiceWaiting = false

  constructor(loadAssets, ruletype = "") {
    this.loadAssets = loadAssets
    if (!loadAssets) {
      return
    }
    this.listener = new AudioListener()
    this.audioLoader = new AudioLoader()

    this.ballcollision = new Audio(this.listener)
    this.load("sounds/ballcollision.ogg", this.ballcollision)

    this.cue = new Audio(this.listener)
    this.load("sounds/cue.ogg", this.cue)

    this.cushion = new Audio(this.listener)
    this.load("sounds/cushion.ogg", this.cushion)

    this.pot = new Audio(this.listener)
    this.load("sounds/pot.ogg", this.pot)

    this.success = new Audio(this.listener)
    this.load("sounds/success.ogg", this.success)

    this.setupMusic()

    if (ruletype === "sagu") {
      this.voice = new Map()
      for (const id of SAGU_VOICE) {
        const audio = new Audio(this.listener)
        // Set before any play(): three binds source.onended from this property
        // when play() runs, so a handler assigned afterwards never fires.
        audio.onEnded = () => {
          Audio.prototype.onEnded.call(audio)
          this.voicePlaying = false
          this.playNextVoice()
        }
        this.voice.set(id, audio)
        this.load(`tts/${id}.ogg`, audio, () => this.playNextVoice())
      }
    }
  }

  /**
   * Background music is HTMLAudio rather than a three.js Audio node: it is not
   * positional, so it should not follow the camera the way the cushion and
   * ball effects do. A missing file simply leaves the game silent.
   */
  private setupMusic() {
    // Only the full game page carries the volume dialog; embeds stay silent.
    if (!document.getElementById("musicVolume")) {
      return
    }
    const music = document.createElement("audio")
    music.loop = true
    // Muted players should not even buffer the track.
    music.preload = this.musicVolume > 0 ? "auto" : "none"
    music.volume = this.musicVolume
    for (const { src, type } of MUSIC_SOURCES) {
      const source = document.createElement("source")
      source.src = src
      source.type = type
      music.append(source)
    }
    this.music = music
    this.tryPlayMusic()
  }

  private tryPlayMusic() {
    if (!this.music || this.musicVolume === 0) {
      return
    }
    const started = this.music.play() as Promise<void> | undefined
    // Autoplay is blocked until the first gesture; retry once it happens.
    started?.catch(() => this.armMusicGesture())
  }

  private armMusicGesture() {
    if (this.musicGestureArmed) {
      return
    }
    this.musicGestureArmed = true
    const resume = () => {
      this.musicGestureArmed = false
      this.tryPlayMusic()
    }
    globalThis.addEventListener("pointerdown", resume, {
      once: true,
      capture: true,
    })
    globalThis.addEventListener("keydown", resume, {
      once: true,
      capture: true,
    })
  }

  setMusicVolume(value: number) {
    this.musicVolume = clampVolume(value)
    if (this.music) {
      this.music.volume = this.musicVolume
      if (this.musicVolume === 0) {
        // volume=0 only silences the output; the element keeps decoding, so
        // pause it to release the audio pipeline.
        this.music.pause()
      } else if (this.music.paused) {
        this.music.preload = "auto"
        this.tryPlayMusic()
      }
    }
    saveVolume("music", this.musicVolume)
  }

  setSfxVolume(value: number) {
    this.sfxVolume = clampVolume(value)
    saveVolume("sfx", this.sfxVolume)
  }

  setVoiceVolume(value: number) {
    this.voiceVolume = clampVolume(value)
    saveVolume("voice", this.voiceVolume)
  }

  addCameraToListener(camera) {
    camera.add(this.listener)
  }

  load(path, audio, onLoaded?: () => void) {
    this.audioLoader.load(
      path,
      (buffer) => {
        audio.setBuffer(buffer)
        audio.setLoop(false)
        onLoaded?.()
      },
      (_) => {},
      (_) => {}
    )
  }

  play(audio: Audio, volume, detune = 0, channel: "sfx" | "voice" = "sfx") {
    if (!this.loadAssets) {
      return false
    }
    const context = this.listener.context
    if (context?.state === "suspended") {
      if (navigator?.userActivation?.hasBeenActive) {
        context.resume()
      }
      return false
    }
    const channelVolume =
      channel === "voice" ? this.voiceVolume : this.sfxVolume
    audio.setVolume(volume * channelVolume)
    if (audio.isPlaying) {
      audio.stop()
    }
    audio.play(MathUtils.randFloat(0, 0.01))
    audio.setDetune(detune)
    return true
  }

  outcomeToSound(outcome) {
    if (outcome.type === "Collision") {
      this.play(
        this.ballcollision,
        outcome.incidentSpeed / 80,
        outcome.incidentSpeed * 5
      )
    }
    if (outcome.type === "Pot") {
      this.play(
        this.pot,
        outcome.incidentSpeed / 10,
        -1000 + outcome.incidentSpeed * 10
      )
    }
    if (outcome.type === "Cushion") {
      this.play(this.cushion, outcome.incidentSpeed / 70)
    }
    if (outcome.type === "Hit") {
      this.play(this.cue, outcome.incidentSpeed / 30)
    }
    if (outcome.type === "Proximity") {
      // tbd
    }
  }

  processOutcomes(outcomes) {
    // Optimize processOutcomes to avoid scanning from index 0 every frame.
    // We cache the last checked outcomes array reference and track the next outcome index.
    if (
      this.lastOutcomeTime === -1 ||
      outcomes !== this.lastOutcomesRef ||
      this.lastOutcomeIndex > outcomes.length
    ) {
      this.lastOutcomeIndex = 0
      this.lastOutcomesRef = outcomes
    }
    for (let i = this.lastOutcomeIndex; i < outcomes.length; i++) {
      const outcome = outcomes[i]
      if (outcome.timestamp > this.lastOutcomeTime) {
        this.lastOutcomeTime = outcome.timestamp
        this.lastOutcomeIndex = i + 1
        this.outcomeToSound(outcome)
        break
      }
    }
  }

  playNotify() {
    // Shared with pot.ogg, but pots are mixed around 0.1-0.5; a full-gain
    // placement confirmation sounds like a glitch.
    this.play(this.pot, 0.2)
  }

  playSuccess(pitch) {
    this.play(this.success, 0.1, pitch * 100 - 2200)
  }

  playVoice(id) {
    this.speak([id])
  }

  /**
   * Queues sagu voice lines so a break number and the three-cushion warning
   * for the same shot are spoken in order instead of talking over each other.
   * Ids are kept until their sample has loaded and the audio context is
   * running, so the first line of a game is not lost to either.
   */
  speak(ids: string[]) {
    if (!this.loadAssets || !this.voice) {
      return
    }
    this.voiceQueue.push(...ids)
    this.playNextVoice()
  }

  private playNextVoice() {
    if (this.voicePlaying) {
      return
    }
    while (this.voiceQueue.length > 0) {
      const audio = this.voice?.get(this.voiceQueue[0])
      if (!audio) {
        // No tts sample for this id (e.g. a break above 25).
        this.voiceQueue.shift()
        continue
      }
      if (!audio.buffer) {
        // Still downloading; load() calls back here once it is ready.
        return
      }
      const context = this.listener.context
      if (context?.state === "suspended") {
        if (navigator?.userActivation?.hasBeenActive) {
          void context.resume()
        }
        this.waitForContext()
        return
      }
      this.voicePlaying = true
      if (!this.play(audio, 0.3, 0, "voice")) {
        this.voicePlaying = false
        this.waitForContext()
        return
      }
      this.voiceQueue.shift()
      return
    }
  }

  private waitForContext() {
    if (this.voiceWaiting) {
      return
    }
    this.voiceWaiting = true
    const context = this.listener.context
    // The browser only allows the audio context to start inside a user
    // gesture, and a sagu game begins before the player clicks anything.
    const resumeOnGesture = () => {
      void context.resume()
    }
    const stopListeningForGesture = () => {
      globalThis.removeEventListener("pointerdown", resumeOnGesture, true)
      globalThis.removeEventListener("keydown", resumeOnGesture, true)
    }
    context.addEventListener(
      "statechange",
      () => {
        this.voiceWaiting = false
        stopListeningForGesture()
        this.playNextVoice()
      },
      { once: true }
    )
    globalThis.addEventListener("pointerdown", resumeOnGesture, {
      once: true,
      capture: true,
    })
    globalThis.addEventListener("keydown", resumeOnGesture, {
      once: true,
      capture: true,
    })
  }
}
