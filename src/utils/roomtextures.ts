import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three"
import { FloorStyle, WallStyle } from "./roomparams"

/**
 * Procedural canvas textures for customised wall and floor styles. Kept in
 * sync with the standalone editor in dist/room.html so the live preview
 * matches what appears in the game.
 */

const SIZE = 512

function toRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
}

function shade(hex: string, amount: number): string {
  const [r, g, b] = toRgb(hex)
  const mix = (c: number) =>
    Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))
      .toString(16)
      .padStart(2, "0")
  return `#${mix(r)}${mix(g)}${mix(b)}`
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = toRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeTexture(
  draw: (ctx: CanvasRenderingContext2D) => void
): CanvasTexture | null {
  if (typeof document === "undefined") return null
  const canvas = document.createElement("canvas")
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  draw(ctx)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  return texture
}

function drawWood(
  ctx: CanvasRenderingContext2D,
  base: string,
  accent: string
): void {
  const rng = mulberry32(17)
  const planks = 8
  const plankH = SIZE / planks
  ctx.fillStyle = base
  ctx.fillRect(0, 0, SIZE, SIZE)

  for (let row = 0; row < planks; row++) {
    const y = row * plankH
    ctx.fillStyle = shade(base, row % 2 === 0 ? 0.04 : -0.04)
    ctx.fillRect(0, y, SIZE, plankH)

    for (let i = 0; i < 24; i++) {
      const gy = y + rng() * plankH
      ctx.strokeStyle =
        rng() > 0.45 ? rgba(accent, 0.14) : rgba("#ffffff", 0.09)
      ctx.lineWidth = 0.5 + rng() * 1.4
      ctx.beginPath()
      ctx.moveTo(0, gy)
      for (let x = 0; x <= SIZE; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.02 + i) * 1.8)
      }
      ctx.stroke()
    }

    // Staggered plank end joints
    const jointX = ((row * 197) % 384) + 64
    ctx.fillStyle = rgba(accent, 0.45)
    ctx.fillRect(jointX, y, 2, plankH)
    ctx.fillStyle = rgba(accent, 0.6)
    ctx.fillRect(0, y, SIZE, 2)
  }
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  base: string,
  grout: string
): void {
  const count = 4
  const step = SIZE / count
  ctx.fillStyle = grout
  ctx.fillRect(0, 0, SIZE, SIZE)
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      const x = col * step + 3
      const y = row * step + 3
      const size = step - 6
      ctx.fillStyle = shade(base, ((row + col) % 2) * 0.04)
      ctx.fillRect(x, y, size, size)
      ctx.fillStyle = rgba("#ffffff", 0.12)
      ctx.fillRect(x, y, size, 3)
      ctx.fillStyle = rgba("#000000", 0.06)
      ctx.fillRect(x, y + size - 3, size, 3)
    }
  }
}

function drawMarble(
  ctx: CanvasRenderingContext2D,
  base: string,
  vein: string
): void {
  const rng = mulberry32(43)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 24; i++) {
    const x = rng() * SIZE
    const y = rng() * SIZE
    ctx.strokeStyle = rgba(vein, 0.12 + rng() * 0.22)
    ctx.lineWidth = 0.6 + rng() * 3
    ctx.beginPath()
    ctx.moveTo(x, y)
    let cx = x
    let cy = y
    for (let s = 0; s < 5; s++) {
      cx += 40 + rng() * 70
      cy += (rng() - 0.5) * 90
      ctx.quadraticCurveTo(cx - 20, cy + (rng() - 0.5) * 50, cx, cy)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 10; i++) {
    const x = rng() * SIZE
    const y = rng() * SIZE
    const r = 40 + rng() * 110
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, rgba("#ffffff", 0.14))
    grad.addColorStop(1, rgba("#ffffff", 0))
    ctx.fillStyle = grad
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

function drawCarpet(
  ctx: CanvasRenderingContext2D,
  base: string,
  fleck: string
): void {
  const rng = mulberry32(71)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 7000; i++) {
    const x = rng() * SIZE
    const y = rng() * SIZE
    const pick = rng()
    if (pick < 0.5) ctx.fillStyle = rgba(fleck, 0.18)
    else if (pick < 0.75) ctx.fillStyle = rgba("#ffffff", 0.08)
    else ctx.fillStyle = rgba("#000000", 0.08)
    ctx.fillRect(x, y, 2, 2)
  }
}

function drawStripes(
  ctx: CanvasRenderingContext2D,
  base: string,
  accent: string
): void {
  const bands = 8
  const bandW = SIZE / bands
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? base : accent
    ctx.fillRect(i * bandW, 0, bandW, SIZE)
    ctx.fillStyle = rgba("#000000", 0.06)
    ctx.fillRect((i + 1) * bandW - 2, 0, 2, SIZE)
  }
}

function drawWainscot(
  ctx: CanvasRenderingContext2D,
  base: string,
  accent: string
): void {
  // Canvas top (v = 1) is the top of the wall; bottom (v = 0) is floor level.
  const railY = Math.round(SIZE * 0.72)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, SIZE, railY)
  ctx.fillStyle = accent
  ctx.fillRect(0, railY, SIZE, SIZE - railY)
  ctx.fillStyle = shade(accent, -0.2)
  ctx.fillRect(0, railY - 5, SIZE, 9)
  ctx.fillStyle = rgba("#ffffff", 0.22)
  ctx.fillRect(0, railY - 8, SIZE, 3)
  ctx.strokeStyle = rgba("#000000", 0.14)
  ctx.lineWidth = 2
  for (let x = 64; x < SIZE; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, railY + 12)
    ctx.lineTo(x, SIZE)
    ctx.stroke()
  }
}

function drawBrick(
  ctx: CanvasRenderingContext2D,
  base: string,
  mortar: string
): void {
  const rng = mulberry32(29)
  const rows = 8
  const cols = 4
  const rowH = SIZE / rows
  const colW = SIZE / cols
  ctx.fillStyle = mortar
  ctx.fillRect(0, 0, SIZE, SIZE)
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : -colW / 2
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset + 3
      const y = row * rowH + 3
      ctx.fillStyle = shade(base, (rng() - 0.5) * 0.16)
      ctx.fillRect(x, y, colW - 6, rowH - 6)
      ctx.fillStyle = rgba("#ffffff", 0.08)
      ctx.fillRect(x, y, colW - 6, 2)
    }
  }
}

export function createFloorTexture(
  style: FloorStyle,
  color: string,
  accent: string
): CanvasTexture | null {
  switch (style) {
    case "wood":
      return makeTexture((ctx) => drawWood(ctx, color, accent))
    case "tile":
      return makeTexture((ctx) => drawTile(ctx, color, accent))
    case "marble":
      return makeTexture((ctx) => drawMarble(ctx, color, accent))
    case "carpet":
      return makeTexture((ctx) => drawCarpet(ctx, color, accent))
    default:
      return null
  }
}

export function createWallTexture(
  style: WallStyle,
  color: string,
  accent: string
): CanvasTexture | null {
  switch (style) {
    case "stripes":
      return makeTexture((ctx) => drawStripes(ctx, color, accent))
    case "wainscot":
      return makeTexture((ctx) => drawWainscot(ctx, color, accent))
    case "brick":
      return makeTexture((ctx) => drawBrick(ctx, color, accent))
    default:
      return null
  }
}
