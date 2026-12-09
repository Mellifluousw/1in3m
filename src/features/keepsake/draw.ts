import type { EventRecord, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import type { Buf } from '../pixel/art.js'
import { paint } from '../pixel/pixel'

/** Shared drawing helpers for the keepsake pack (life book, poster, film). Everything is drawn on the device. */
export const C = { ink: '#101114', coal: '#17181c', line: '#26272d', paper: '#f3f0e9', ember: '#d78b55', mist: '#85858a', sand: '#e9e2d4', dusk: '#3a3b42' }
export const FONT = '"Onest", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
export const SERIF = 'Georgia, "Times New Roman", serif'

export type Ctx = CanvasRenderingContext2D

export function lines(ctx: Ctx, text: string, max: number): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > max && line) {
        out.push(line)
        line = w
      } else line = test
    }
    out.push(line)
  }
  return out
}

/** Draws wrapped text and returns the y after it. */
export function wrap(ctx: Ctx, text: string, x: number, y: number, max: number, lh: number, maxLines = 99): number {
  const ls = lines(ctx, text, max)
  const shown = ls.slice(0, maxLines)
  if (ls.length > maxLines) {
    let last = shown[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > max && last.length) last = last.slice(0, -1)
    shown[maxLines - 1] = `${last}…`
  }
  for (const l of shown) {
    ctx.fillText(l, x, y)
    y += lh
  }
  return y
}

export const happyAlpha = (h: number) => 0.12 + Math.max(0, Math.min(1, h / 100)) * 0.88

export interface Moment extends EventRecord {
  age: number
  year: number
}

/** The life's important moments in order, the way the memorial and share card pick them. */
export function moments(life: Life): Moment[] {
  return life.records.flatMap((r) => r.events.filter((e) => e.important).map((e) => ({ ...e, age: r.age, year: r.year })))
}

/** Moments for short formats: drop routine ones, prefer life events over decisions, keep order. */
export function highlights(life: Life, n: number): Moment[] {
  const all = moments(life).filter((e) => !['born', 'school-start'].includes(e.id))
  const death = all.filter((e) => e.id === 'death')
  const rest = all.filter((e) => e.id !== 'death')
  const ranked = [...rest].sort((a, c) => Number(a.category === 'decision') - Number(c.category === 'decision'))
  const picked = ranked.slice(0, Math.max(0, n - death.length))
  return [...rest.filter((e) => picked.includes(e)), ...death]
}

export const yearsWord = (lang: Lang) => (lang === 'mn' ? 'нас' : 'years')

export function brand(ctx: Ctx, x: number, y: number, scale: number, color = C.paper) {
  ctx.fillStyle = C.ember
  ctx.fillRect(x, y - 26 * scale, 22 * scale, 22 * scale)
  ctx.fillStyle = color
  ctx.font = `600 ${40 * scale}px ${FONT}`
  ctx.textAlign = 'left'
  ctx.fillText('1in3M', x + 40 * scale, y)
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export const toBlob = (c: HTMLCanvasElement, type = 'image/png', q?: number) => new Promise<Blob | null>((res) => c.toBlob((b) => res(b), type, q))

// ——— Pixel-identity helpers shared by the poster, the book and the film ———

export const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace'
export const STEPPE = '#7fb59b'
/** Four warmth steps for the year map, so it reads as pixels rather than a smooth gradient. */
export const WARMTH = ['#2c2d33', '#5c4131', '#a0653d', C.ember]
export const warmthStep = (happiness: number) => {
  const h = Math.max(0, Math.min(100, happiness))
  return h < 35 ? 0 : h < 55 ? 1 : h < 75 ? 2 : 3
}

/** A pixel buffer drawn at a whole-number scale, optionally cropped to columns [sx, sx + sw) and rows from sy down. */
export function pixel(ctx: Ctx, buf: Buf, x: number, y: number, scale: number, sx = 0, sw = buf.w, sy = 0) {
  const c = document.createElement('canvas')
  paint(c, buf)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, sx, sy, sw, buf.h - sy, x, y, sw * scale, (buf.h - sy) * scale)
}

/** A square-cornered border of thickness t, with the corners notched like a pixel sprite's. */
export function frame(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x + t, y, w - 2 * t, t)
  ctx.fillRect(x + t, y + h - t, w - 2 * t, t)
  ctx.fillRect(x, y + t, t, h - 2 * t)
  ctx.fillRect(x + w - t, y + t, t, h - 2 * t)
}

/** A small uppercase label in the mono face, letter-spaced. */
export function label(ctx: Ctx, text: string, x: number, y: number, color: string = C.mist, size = 34) {
  ctx.fillStyle = color
  ctx.font = `500 ${size}px ${MONO}`
  ctx.letterSpacing = `${Math.round(size * 0.12)}px`
  ctx.fillText(text.toUpperCase(), x, y)
  ctx.letterSpacing = '0px'
}
