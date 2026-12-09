import { ALL_ACHIEVEMENTS, lifeAchievements } from '../../engine/achievements/achievements'
import { summarize } from '../../engine/simulation/biography'
import { farewell, happiestYear, lookingBack } from '../../engine/simulation/reflection'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import { C, FONT, SERIF, highlights, lines, wrap, type Ctx, type Moment } from './draw'
import { lifeSceneAt, momentOf, paint, portraitOf, SCENE } from '../pixel/pixel'
import type { Buf } from '../pixel/art.js'

/**
 * The poster: a print-size (A4 proportion, 2480 × 3508 px ≈ 300 dpi) picture of one life, drawn in the
 * game's pixel-art identity. A pixel panorama of the last home, an identity card with a portrait and a seal,
 * a map of every year lived, the happiest year and up to three reflections, four pixel moments, and a farewell.
 */
export const POSTER = { w: 2480, h: 3508 }

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace'
const PAD = 160
const STEPPE = '#7fb59b'
/** Four warmth steps for the year map, so it reads as pixels rather than a smooth gradient. */
const WARMTH = ['#2c2d33', '#5c4131', '#a0653d', C.ember]
export const warmthStep = (happiness: number) => {
  const h = Math.max(0, Math.min(100, happiness))
  return h < 35 ? 0 : h < 55 ? 1 : h < 75 ? 2 : 3
}

/** A pixel buffer drawn at a whole-number scale, optionally cropped to columns [sx, sx + sw) and rows from sy down. */
function pixel(ctx: Ctx, buf: Buf, x: number, y: number, scale: number, sx = 0, sw = buf.w, sy = 0) {
  const c = document.createElement('canvas')
  paint(c, buf)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, sx, sy, sw, buf.h - sy, x, y, sw * scale, (buf.h - sy) * scale)
}

/** Sky rows trimmed off the top of every scene on the poster: the stars and clouds start lower down. */
const SKY_TRIM = 12

/** A square-cornered border of thickness t, with the corners notched like a pixel sprite's. */
function frame(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x + t, y, w - 2 * t, t)
  ctx.fillRect(x + t, y + h - t, w - 2 * t, t)
  ctx.fillRect(x, y + t, t, h - 2 * t)
  ctx.fillRect(x + w - t, y + t, t, h - 2 * t)
}

/** A small uppercase label in the mono face, letter-spaced. */
function label(ctx: Ctx, text: string, x: number, y: number, color: string = C.mist, size = 34) {
  ctx.fillStyle = color
  ctx.font = `500 ${size}px ${MONO}`
  ctx.letterSpacing = `${Math.round(size * 0.12)}px`
  ctx.fillText(text.toUpperCase(), x, y)
  ctx.letterSpacing = '0px'
}

/** The round seal on the identity card: text set around a double ring, years lived in the middle. */
function seal(ctx: Ctx, cx: number, cy: number, r: number, ring: string, mid: string, sub: string) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.14)
  ctx.strokeStyle = C.ember
  ctx.fillStyle = C.ember
  ctx.globalAlpha = 0.92
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, r - 58, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = `600 26px ${MONO}`
  ctx.textAlign = 'center'
  const chars = [...ring]
  const step = (Math.PI * 2) / chars.length
  chars.forEach((c, i) => {
    ctx.save()
    ctx.rotate(i * step)
    ctx.fillText(c, 0, -(r - 22))
    ctx.restore()
  })
  ctx.font = `700 76px ${FONT}`
  ctx.fillText(mid, 0, 18)
  ctx.font = `500 24px ${MONO}`
  ctx.fillText(sub, 0, 54)
  ctx.restore()
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'
}

/** Up to four moments spread across the life; the death is left to the farewell line. */
export function posterMoments(life: Life): Moment[] {
  const ms = highlights(life, 12).filter((m) => m.id !== 'death')
  if (ms.length <= 4) return ms
  return [0, 1, 2, 3].map((i) => ms[Math.round((i * (ms.length - 1)) / 3)])
}

export function drawPoster(canvas: HTMLCanvasElement, life: Life, lang: Lang) {
  const { w: W, h: H } = POSTER
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const s = summarize(life)
  const p = (x: Bilingual) => x[lang]
  const mn = lang === 'mn'
  const ch = life.character
  const id = ch.identity
  const recs = life.records
  const last = recs[recs.length - 1]
  const inner = W - PAD * 2

  // Background: ink, a dusk wash at the top and a sparse field of square "stars".
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createLinearGradient(0, 0, 0, 1400)
  g.addColorStop(0, 'rgba(58,59,66,0.6)')
  g.addColorStop(1, 'rgba(58,59,66,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, 1400)
  for (let i = 0; i < 140; i++) {
    const a = (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296
    const b = (Math.imul(i + 11, 2246822519) >>> 0) / 4294967296
    ctx.fillStyle = `rgba(243,240,233,${0.05 + ((i * 7) % 10) / 100})`
    ctx.fillRect(Math.round((a * W) / 8) * 8, Math.round((b * 260) / 8) * 8, 8, 8)
  }

  // Header.
  label(ctx, mn ? 'Нэгэн амьдралын дурсамж' : 'A life, remembered', PAD, 220, C.mist, 36)
  ctx.textAlign = 'right'
  label(ctx, `${id.birthYear} — ${s.deathYear}`, W - PAD, 220, C.mist, 36)
  ctx.textAlign = 'left'

  // 1. Pixel panorama of the last home, with whoever was there at the end.
  const scale = Math.floor(inner / SCENE.w)
  const sw = SCENE.w * scale, sh = (SCENE.h - SKY_TRIM) * scale
  const sx = (W - sw) / 2, sy = 290
  frame(ctx, sx - 20, sy - 20, sw + 40, sh + 40, 10, C.dusk)
  pixel(ctx, lifeSceneAt(life, last.age, null).buf, sx, sy, scale, 0, SCENE.w, SKY_TRIM)
  const fw = farewell(life)
  const people = [
    fw.partner && (mn ? 'хань' : 'partner'),
    fw.children && (mn ? `${fw.children} хүүхэд` : `${fw.children} ${fw.children === 1 ? 'child' : 'children'}`),
    fw.grandchildren && (mn ? `${fw.grandchildren} ач зээ` : `${fw.grandchildren} grandchildren`),
  ].filter(Boolean)
  ctx.fillStyle = C.mist
  ctx.font = `400 38px ${FONT}`
  const cap = `${p(s.finalPlace)}${people.length ? ` · ${mn ? 'хажууд нь' : 'with'} ${people.join(', ')}` : ''}`
  ctx.fillText(lines(ctx, cap, sw)[0], sx, sy + sh + 84)

  // 2. Identity card: ember strip, pixel portrait, name, facts and the seal.
  const cy = sy + sh + 140, cardH = 600
  ctx.fillStyle = C.coal
  ctx.fillRect(PAD, cy, inner, cardH)
  ctx.fillStyle = C.ember
  ctx.fillRect(PAD, cy, inner, 76)
  label(ctx, mn ? `Амьдралын бүртгэл · ${id.birthplace.countryIso}` : `Life record · ${id.birthplace.countryIso}`, PAD + 44, cy + 51, C.ink, 32)
  ctx.textAlign = 'right'
  label(ctx, '1in3M', PAD + inner - 44, cy + 51, C.ink, 32)
  ctx.textAlign = 'left'

  const por = portraitOf(ch, last.age)
  const pScale = Math.floor(340 / por.w)
  const pw = por.w * pScale, ph = por.h * pScale
  const px = PAD + 70, py = cy + 76 + 60
  ctx.fillStyle = '#2a2b31'
  ctx.fillRect(px, py, pw, ph)
  pixel(ctx, por, px, py, pScale)
  frame(ctx, px - 12, py - 12, pw + 24, ph + 24, 8, C.dusk)
  label(ctx, mn ? `${last.age} настайдаа` : `at ${last.age}`, px, py + ph + 70, C.mist, 26)

  const tx = px + pw + 100
  const textW = PAD + inner - tx - 360
  ctx.fillStyle = C.paper
  let nameSize = 116
  ctx.font = `700 ${nameSize}px ${SERIF}`
  while (ctx.measureText(id.displayName).width > textW && nameSize > 64) ctx.font = `700 ${(nameSize -= 6)}px ${SERIF}`
  ctx.fillText(id.displayName, tx, py + 92)
  const facts: [string, string][] = [
    [mn ? 'Төрсөн' : 'Born', `${p(s.birthplace)}, ${id.birthYear}`],
    [mn ? 'Боловсрол' : 'Education', p(s.education)],
    [mn ? 'Ажил' : 'Work', p(s.career)],
    [mn ? 'Гэр бүл' : 'Family', p(s.family).replace(/\.$/, '')],
    [mn ? 'Сүүлийн гэр' : 'Last home', p(s.finalPlace)],
  ]
  let fy = py + 170
  for (const [k, v] of facts) {
    label(ctx, k, tx, fy, C.mist, 28)
    ctx.fillStyle = C.paper
    ctx.font = `500 38px ${FONT}`
    ctx.fillText(lines(ctx, v, textW + 160 - 270)[0], tx + 270, fy)
    fy += 64
  }
  seal(ctx, PAD + inner - 210, cy + 76 + 190, 150, mn ? '· НЭГЭН АМЬДРАЛ · 3 САЯЫН НЭГ ' : '· ONE LIFE · ONE IN THREE MILLION ', String(s.yearsLived), mn ? 'ЖИЛ' : 'YEARS')

  // Lay out from the bottom up (footer, badges, farewell, moments), so the year map takes what is left.
  const by = H - 196 - 56 - 68
  ctx.font = `italic 400 50px ${SERIF}`
  const fl = lines(ctx, `“${p(fw.line)}”`, inner - 240).slice(0, 2)
  const fwY = by - 76 - (fl.length - 1) * 68
  const cols = 4, mGap = 52
  const colW = (inner - mGap * (cols - 1)) / cols
  const mScale = 4, crop = Math.min(SCENE.w - Math.round(SCENE.w * 0.3), Math.floor((colW - 20) / mScale))
  const imgW = crop * mScale, imgH = (SCENE.h - SKY_TRIM / 2) * mScale
  const mY = fwY - imgH - 340

  // 3. Map of the years: one square per year lived, a decade per row, warmer when happier.
  const my = cy + cardH + 110
  label(ctx, mn ? 'Он жил бүр' : 'Every year', PAD, my, C.mist, 34)
  const rows = Math.ceil((last.age + 1) / 10)
  const gap = 10
  const cell = Math.min(66, Math.floor((mY - 110 - (my + 50) - 60 - (rows - 1) * gap) / rows))
  const gx = PAD + 96, gy = my + 50
  const hy = happiestYear(life)
  for (const r of recs) {
    const x = gx + (r.age % 10) * (cell + gap), y = gy + Math.floor(r.age / 10) * (cell + gap)
    ctx.fillStyle = WARMTH[warmthStep(r.happiness)]
    ctx.fillRect(x, y, cell, cell)
    if (r.events.some((e) => e.important && e.id !== 'born')) {
      const d = Math.max(8, Math.round(cell / 4 / 2) * 2)
      ctx.fillStyle = C.paper
      ctx.fillRect(x + (cell - d) / 2, y + (cell - d) / 2, d, d)
    }
    if (hy && r.age === hy.age) frame(ctx, x - 9, y - 9, cell + 18, cell + 18, 6, STEPPE)
  }
  ctx.textAlign = 'right'
  for (let d = 0; d < rows; d++) label(ctx, String(d * 10), gx - 26, gy + d * (cell + gap) + cell / 2 + 11, C.mist, 28)
  ctx.textAlign = 'left'
  const legY = gy + rows * (cell + gap) + 44
  let lx = gx
  WARMTH.forEach((c) => {
    ctx.fillStyle = c
    ctx.fillRect(lx, legY - 24, 24, 24)
    lx += 30
  })
  label(ctx, mn ? 'аз жаргал' : 'happiness', lx + 12, legY - 2, C.mist, 24)
  lx += 230
  ctx.fillStyle = C.paper
  ctx.fillRect(lx + 4, legY - 20, 16, 16)
  label(ctx, mn ? 'гол үйл явдал' : 'big moment', lx + 36, legY - 2, C.mist, 24)

  // Right of the map: the happiest year, then looking back.
  const rx = PAD + 980, rw = PAD + inner - rx
  let ry = my
  if (hy) {
    label(ctx, mn ? 'Хамгийн аз жаргалтай он' : 'The happiest year', rx, ry, STEPPE, 32)
    ctx.fillStyle = C.paper
    ctx.font = `600 88px ${FONT}`
    ctx.fillText(mn ? `${hy.age} нас · ${hy.year}` : `Age ${hy.age} · ${hy.year}`, rx, ry + 116)
    ctx.fillStyle = C.sand
    ctx.font = `500 42px ${FONT}`
    ry = wrap(ctx, p(hy.eventTitle ?? hy.reason), rx, ry + 186, rw, 56, 2) + 60
  }
  const back = lookingBack(life)
  if (back.length) {
    label(ctx, mn ? 'Эргэн харахад' : 'Looking back', rx, ry, C.ember, 32)
    ry += 76
    for (const t of back) {
      if (ry + 54 * 2 > mY - 110) break
      ctx.fillStyle = C.ember
      ctx.fillRect(rx, ry - 28, 14, 14)
      ctx.fillStyle = C.paper
      ctx.font = `italic 400 40px ${SERIF}`
      ry = wrap(ctx, p(t), rx + 42, ry, rw - 42, 54, 3) + 24
    }
  }

  // 4. Four moments, each in its year's pixel scene, cropped to the family and the props.
  label(ctx, mn ? 'Мартагдашгүй мөчүүд' : 'Moments to keep', PAD, mY, C.mist, 34)
  const ms = posterMoments(life)
  const cropX = Math.round(SCENE.w * 0.3)
  ms.forEach((m, i) => {
    const x = PAD + i * (colW + mGap), y = mY + 50
    const rec = recs.find((r) => r.age === m.age)
    const kind = momentOf([m]) ?? (rec ? momentOf(rec.events) : null)
    frame(ctx, x, y, imgW + 20, imgH + 20, 10, C.dusk)
    pixel(ctx, lifeSceneAt(life, m.age, kind).buf, x + 10, y + 10, mScale, cropX, crop, SKY_TRIM / 2)
    label(ctx, mn ? `${m.age} нас · ${m.year}` : `Age ${m.age} · ${m.year}`, x, y + imgH + 84, C.ember, 28)
    ctx.fillStyle = C.paper
    ctx.font = `600 42px ${FONT}`
    wrap(ctx, p(m.title), x, y + imgH + 144, colW, 52, 2)
  })

  // 5. Farewell, badges and the brand line.
  ctx.textAlign = 'center'
  ctx.fillStyle = C.paper
  ctx.font = `italic 400 50px ${SERIF}`
  fl.forEach((l, i) => ctx.fillText(l, W / 2, fwY + i * 68))
  ctx.textAlign = 'left'

  const badges = lifeAchievements(life).map((b) => ALL_ACHIEVEMENTS.find((a) => a.id === b)).filter((a): a is NonNullable<typeof a> => !!a)
  ctx.font = `500 32px ${FONT}`
  const chips = badges.slice(0, 6).map((a) => ({ t: p(a.title), g: a.glyph, w: ctx.measureText(p(a.title)).width + 130 }))
  let total = 0
  const shown = chips.filter((c) => (total + c.w + 20 <= inner ? ((total += c.w + 20), true) : false))
  let bx = (W - (total - 20)) / 2
  for (const c of shown) {
    ctx.fillStyle = C.coal
    ctx.fillRect(bx, by, c.w, 68)
    frame(ctx, bx, by, c.w, 68, 4, C.dusk)
    ctx.fillStyle = C.ember
    ctx.fillRect(bx + 16, by + 16, 60, 36)
    ctx.fillStyle = C.ink
    ctx.font = `700 24px ${MONO}`
    ctx.textAlign = 'center'
    ctx.fillText(c.g.slice(0, 3), bx + 46, by + 43)
    ctx.textAlign = 'left'
    ctx.fillStyle = C.paper
    ctx.font = `500 32px ${FONT}`
    ctx.fillText(c.t, bx + 94, by + 45)
    bx += c.w + 20
  }

  ctx.fillStyle = C.line
  ctx.fillRect(PAD, H - 196, inner, 4)
  ctx.fillStyle = C.ember
  ctx.fillRect(PAD, H - 128, 24, 24)
  ctx.fillStyle = C.paper
  ctx.font = `700 52px ${FONT}`
  ctx.fillText('1in3M', PAD + 44, H - 104)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.mist
  ctx.font = `400 32px ${FONT}`
  ctx.fillText(mn ? 'Зохиомол дүр · бодит статистикт тулгуурласан симуляци · 1in3m.online' : 'A fictional character · a simulation built on real statistics · 1in3m.online', W - PAD, H - 110)
  ctx.textAlign = 'left'
}
