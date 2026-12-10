import { summarize } from '../../engine/simulation/biography'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import { C, FONT, SERIF, WARMTH, brand, frame, highlights, label, warmthStep, wrap, type Ctx, type Moment } from './draw'
import { lifeSceneAt, momentOf, paint, portraitOf } from '../pixel/pixel'
import { playScore, score } from './music'

/**
 * The short film: a ~30 second vertical (9:16) recap drawn frame by frame and recorded on the device
 * with MediaRecorder. Calm fades, an age counter, the life map filling in. No imagery of death.
 */
export const FILM = { w: 1080, h: 1920, intro: 3.5, title: 4, per: 2.8, outro: 5 }

export interface FilmPlan {
  life: Life
  lang: Lang
  name: string
  years: string
  place: string
  lived: number
  moments: Moment[]
  duration: number
  /** Pixel scenes, drawn once: birth, one per moment, and portraits at birth and at the end. */
  birth: HTMLCanvasElement
  scenes: HTMLCanvasElement[]
  babyFace: HTMLCanvasElement
  oldFace: HTMLCanvasElement
}

const canvasOf = (buf: Parameters<typeof paint>[1]) => {
  const c = document.createElement('canvas')
  paint(c, buf)
  return c
}

export function planFilm(life: Life, lang: Lang): FilmPlan {
  const s = summarize(life)
  const p = (x: Bilingual) => x[lang]
  const ms = highlights(life, 7)
  return {
    life,
    lang,
    name: life.character.identity.displayName,
    years: `${s.birthDate.slice(0, 4)} — ${s.deathYear}`,
    place: p(s.birthplace),
    lived: s.yearsLived,
    moments: ms,
    duration: FILM.intro + FILM.title + ms.length * FILM.per + FILM.outro,
    birth: canvasOf(lifeSceneAt(life, 0).buf),
    scenes: ms.map((e) => {
      const at = Math.min(e.age, life.state.age)
      const rec = life.records.find((r) => r.age === at)
      return canvasOf(lifeSceneAt(life, at, e.id === 'death' ? null : (momentOf([e]) ?? (rec ? momentOf(rec.events) : null))).buf)
    }),
    babyFace: canvasOf(portraitOf(life.character, 0)),
    oldFace: canvasOf(portraitOf(life.character, life.state.age)),
  }
}

const ease = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3)
/** 0→1→0 envelope over a scene of length d with fades of f seconds. */
const env = (t: number, d: number, f = 0.6) => Math.max(0, Math.min(1, t / f, (d - t) / f))

function lifeMap(ctx: Ctx, plan: FilmPlan, upToAge: number, y: number, alpha: number, bottom = 120) {
  const recs = plan.life.records
  // Fit the whole life between y and the footer, whatever its length.
  const cols = recs.length > 72 ? 15 : 12, gap = 10, availH = FILM.h - bottom - y
  const rows = Math.ceil(recs.length / cols)
  const size = Math.min((FILM.w - 220 - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows)
  const pad = (FILM.w - (size * cols + gap * (cols - 1))) / 2
  recs.forEach((r, i) => {
    const shown = r.age <= upToAge
    const x = pad + (i % cols) * (size + gap), cy = y + Math.floor(i / cols) * (size + gap)
    ctx.globalAlpha = alpha * (shown ? 1 : 0.3)
    ctx.fillStyle = shown ? WARMTH[warmthStep(r.happiness)] : C.line
    ctx.fillRect(x, cy, size, size)
    if (shown && r.events.some((e) => e.important && e.id !== 'born')) {
      const d = Math.max(6, Math.round(size / 8) * 2)
      ctx.fillStyle = C.paper
      ctx.fillRect(x + (size - d) / 2, cy + (size - d) / 2, d, d)
    }
  })
  ctx.globalAlpha = 1
}

/** Draws a pixel canvas scaled by a whole number, centred, with a thin frame. */
function pix(ctx: Ctx, c: HTMLCanvasElement, cy: number, scale: number, alpha = 1) {
  const w = c.width * scale, h = c.height * scale, x = Math.round((FILM.w - w) / 2)
  ctx.globalAlpha = alpha
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, x, cy, w, h)
  frame(ctx, x - 12, cy - 12, w + 24, h + 24, 8, C.dusk)
  ctx.globalAlpha = 1
  return cy + h
}

export function drawFrame(ctx: Ctx, plan: FilmPlan, t: number) {
  const { w: W, h: H } = FILM
  const mn = plan.lang === 'mn'
  const p = (x: Bilingual) => x[plan.lang]
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  // Dusk at the top and a field of square stars that twinkle slowly, as on the poster.
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.55)
  g.addColorStop(0, 'rgba(58,59,66,0.65)')
  g.addColorStop(1, 'rgba(58,59,66,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 46; i++) {
    const a = (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296
    const b = (Math.imul(i + 11, 2246822519) >>> 0) / 4294967296
    ctx.fillStyle = `rgba(243,240,233,${0.06 + 0.1 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.7))})`
    ctx.fillRect(Math.round((a * W) / 8) * 8, Math.round((b * 380) / 8) * 8, 8, 8)
  }
  ctx.textAlign = 'left'
  label(ctx, mn ? 'Нэгэн амьдрал' : 'One life', 80, 110, C.mist, 28)
  ctx.textAlign = 'right'
  label(ctx, '1in3M', W - 80, 110, C.mist, 28)
  ctx.textAlign = 'center'

  let at = t
  // 1. Intro.
  if (at < FILM.intro) {
    const a = env(at, FILM.intro)
    pix(ctx, plan.birth, 700, 5, a)
    ctx.globalAlpha = a
    ctx.fillStyle = C.paper
    ctx.font = `500 64px ${FONT}`
    ctx.fillText(mn ? 'Сая боломжийн нэг нь' : 'One of a million chances', W / 2, 520)
    ctx.fillStyle = C.mist
    ctx.font = `400 40px ${FONT}`
    ctx.fillText(mn ? 'нэгэн амьдралыг эхлүүлэв' : 'began a life', W / 2, 590)
    ctx.globalAlpha = 1
    return
  }
  at -= FILM.intro

  // 2. Title: name, years, place.
  if (at < FILM.title) {
    const a = env(at, FILM.title)
    ctx.globalAlpha = a
    const rise = (1 - ease(at / 1.2)) * 40
    pix(ctx, plan.babyFace, 420 + rise, 14, a)
    ctx.globalAlpha = a
    ctx.fillStyle = C.paper
    ctx.font = `600 ${plan.name.length > 16 ? 96 : 120}px ${FONT}`
    ctx.fillText(plan.name, W / 2, 900 + rise)
    ctx.fillStyle = C.ember
    ctx.font = `500 56px ${FONT}`
    ctx.fillText(plan.years.split(' — ')[0], W / 2, 990 + rise)
    ctx.fillStyle = C.mist
    ctx.font = `400 42px ${FONT}`
    wrap(ctx, plan.place, W / 2, 1060 + rise, W - 200, 54, 2)
    ctx.globalAlpha = 1
    return
  }
  at -= FILM.title

  // 3. Moments.
  const total = plan.moments.length * FILM.per
  if (at < total) {
    const i = Math.min(plan.moments.length - 1, Math.floor(at / FILM.per))
    const e = plan.moments[i]
    const prevAge = i ? plan.moments[i - 1].age : 0
    const local = at - i * FILM.per
    const age = Math.round(prevAge + (e.age - prevAge) * ease(local / 0.9))
    // Age counter stays; text fades per moment.
    ctx.fillStyle = C.ember
    ctx.font = `600 200px ${FONT}`
    ctx.fillText(String(age), W / 2, 470)
    label(ctx, mn ? `нас · ${e.year}` : `years old · ${e.year}`, W / 2, 545, C.mist, 34)
    const a = env(local, FILM.per, 0.45)
    pix(ctx, plan.scenes[i], 600, 5, a)
    ctx.globalAlpha = a
    ctx.fillStyle = C.paper
    ctx.font = `600 60px ${FONT}`
    let y = wrap(ctx, p(e.title), W / 2, 1010 + (1 - ease(local / 0.6)) * 20, W - 180, 72, 2)
    ctx.fillStyle = 'rgba(243,240,233,0.75)'
    ctx.font = `400 40px ${SERIF}`
    y = wrap(ctx, p(e.text), W / 2, y + 20, W - 200, 54, 4)
    ctx.globalAlpha = 1
    lifeMap(ctx, plan, age, 1500, 1)
    return
  }
  at -= total

  // 4. Outro.
  const a = env(at, FILM.outro + 1, 0.8)
  lifeMap(ctx, plan, 999, 800, Math.max(0.35, a), 280)
  pix(ctx, plan.oldFace, 160, 10, a)
  ctx.globalAlpha = a
  ctx.fillStyle = C.paper
  ctx.font = `600 84px ${FONT}`
  ctx.fillText(plan.name, W / 2, 530)
  ctx.fillStyle = C.ember
  ctx.font = `500 52px ${FONT}`
  ctx.fillText(plan.years, W / 2, 610)
  ctx.fillStyle = C.mist
  ctx.font = `400 44px ${SERIF}`
  wrap(ctx, mn ? `${plan.lived} жил. Нэг л удаа.` : `${plan.lived} years. Only once.`, W / 2, 700, W - 200, 60, 2)
  ctx.globalAlpha = 1
  brand(ctx, W / 2 - 90, H - 140, 1.4)
  ctx.textAlign = 'center'
  ctx.fillStyle = C.mist
  ctx.font = `400 30px ${FONT}`
  ctx.fillText(mn ? 'Зохиомол дүр · бодит статистик' : 'A fictional character · real statistics', W / 2, H - 70)
  ctx.textAlign = 'left'
}

/** The best recording format this browser has, preferring ones that carry the music track. */
export function recorderType(): { mime: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null
  for (const [mime, ext] of [
    ['video/mp4;codecs=avc1,mp4a.40.2', 'mp4'],
    ['video/mp4;codecs=avc1,opus', 'mp4'],
    ['video/webm;codecs=vp9,opus', 'webm'],
    ['video/webm;codecs=vp8,opus', 'webm'],
    ['video/mp4;codecs=avc1', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9', 'webm'],
    ['video/webm', 'webm'],
  ] as const)
    if (MediaRecorder.isTypeSupported(mime)) return { mime, ext }
  return null
}

/** An audio context for the film's music, or null where Web Audio is missing (the film is then silent). */
function musicContext(): AudioContext | null {
  const AC = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  try {
    return AC ? new AC() : null
  } catch {
    return null
  }
}

/** Plays the film on the canvas in real time while recording it, with its music. Resolves with the video file. */
export function recordFilm(canvas: HTMLCanvasElement, plan: FilmPlan, onProgress: (x: number) => void): Promise<{ blob: Blob; ext: string }> {
  const type = recorderType()
  if (!type || !canvas.captureStream) return Promise.reject(new Error('unsupported'))
  canvas.width = FILM.w
  canvas.height = FILM.h
  const ctx = canvas.getContext('2d')!
  const stream = canvas.captureStream(30)
  // Music: composed on the device and recorded with the picture. Called from a click, so audio may start.
  const ac = musicContext()
  const out = ac?.createMediaStreamDestination()
  if (ac && out) {
    void ac.resume()
    for (const track of out.stream.getAudioTracks()) stream.addTrack(track)
  }
  let stopMusic = () => {}
  const rec = new MediaRecorder(stream, { mimeType: type.mime, videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 160_000 })
  const parts: Blob[] = []
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data)
  return new Promise((resolve, reject) => {
    const done = () => {
      stopMusic()
      void ac?.close()
    }
    rec.onstop = () => {
      done()
      resolve({ blob: new Blob(parts, { type: type.mime.split(';')[0] }), ext: type.ext })
    }
    rec.onerror = () => {
      done()
      reject(new Error('record'))
    }
    drawFrame(ctx, plan, 0)
    rec.start(500)
    if (ac && out) stopMusic = playScore(ac, out, score(plan.life.character.seed, plan.duration), plan.duration)
    const t0 = performance.now()
    const tick = () => {
      const t = (performance.now() - t0) / 1000
      drawFrame(ctx, plan, Math.min(t, plan.duration))
      onProgress(Math.min(1, t / plan.duration))
      if (t < plan.duration) requestAnimationFrame(tick)
      else rec.stop()
    }
    requestAnimationFrame(tick)
  })
}
