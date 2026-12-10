import { ALL_ACHIEVEMENTS } from '../../engine/achievements/achievements'
import type { LifeSummary } from '../../engine/simulation/biography'
import { farewell, happiestYear, lookingBack } from '../../engine/simulation/reflection'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import { C, FONT, MONO, SERIF, STEPPE, WARMTH, frame, highlights, label, lines, pixel, warmthStep, wrap, type Ctx, type Moment } from '../keepsake/draw'
import { lifeSceneAt, momentOf, portraitOf, SCENE } from '../pixel/pixel'

/**
 * Share cards drawn on a canvas, in the keepsake poster's pixel identity: 4:5 (feed) and 9:16 (stories).
 * A pixel scene of the happiest year, the character's pixel portrait and seal, a map of every year, and a
 * call to play. Only the fictional character appears; nothing about the player. Brand palette only.
 */
export type CardFormat = 'feed' | 'story'

const W = 1080
const PAD = 60
const INNER = W - PAD * 2
/** Sky rows trimmed off the top of scenes on the card. */
const SKY_TRIM = 12

/** A round seal with text set around a double ring and the years lived in the middle. */
function seal(ctx: Ctx, cx: number, cy: number, r: number, ring: string, mid: string, sub: string) {
  const k = r / 150
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.14)
  ctx.strokeStyle = C.ember
  ctx.fillStyle = C.ember
  ctx.lineWidth = 8 * k
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 3 * k
  ctx.beginPath()
  ctx.arc(0, 0, r - 58 * k, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = `600 ${Math.round(26 * k)}px ${MONO}`
  ctx.textAlign = 'center'
  const chars = [...ring]
  const step = (Math.PI * 2) / chars.length
  chars.forEach((c, i) => {
    ctx.save()
    ctx.rotate(i * step)
    ctx.fillText(c, 0, -(r - 22 * k))
    ctx.restore()
  })
  ctx.font = `700 ${Math.round((mid.length > 2 ? 64 : 76) * k)}px ${FONT}`
  ctx.fillText(mid, 0, 20 * k)
  ctx.font = `500 ${Math.round(24 * k)}px ${MONO}`
  ctx.fillText(sub, 0, 56 * k)
  ctx.restore()
  ctx.textAlign = 'left'
}

/** Square "stars" across the top band, placed by a fixed hash so every card looks the same. */
function stars(ctx: Ctx, h: number) {
  for (let i = 0; i < 70; i++) {
    const a = (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296
    const b = (Math.imul(i + 11, 2246822519) >>> 0) / 4294967296
    ctx.fillStyle = `rgba(243,240,233,${0.05 + ((i * 7) % 10) / 100})`
    ctx.fillRect(Math.round((a * W) / 6) * 6, Math.round((b * h) / 6) * 6, 6, 6)
  }
}

/** Width of a tag's box for the given text. */
function tagWidth(ctx: Ctx, text: string) {
  ctx.font = `600 22px ${MONO}`
  ctx.letterSpacing = '3px'
  const w = ctx.measureText(text.toUpperCase()).width + 32
  ctx.letterSpacing = '0px'
  return w
}

/** A small filled tag (coloured block, ink mono text) sitting on top of a scene. */
function tag(ctx: Ctx, text: string, x: number, y: number, bg: string) {
  const w = tagWidth(ctx, text)
  ctx.fillStyle = bg
  ctx.fillRect(x, y, w, 42)
  ctx.fillStyle = C.ink
  ctx.font = `600 22px ${MONO}`
  ctx.letterSpacing = '3px'
  ctx.fillText(text.toUpperCase(), x + 16, y + 29)
  ctx.letterSpacing = '0px'
}

/** Two moments spread across the life, for the story format. */
export function storyMoments(life: Life): Moment[] {
  const ms = highlights(life, 12).filter((m) => m.id !== 'death')
  if (ms.length <= 2) return ms
  return [ms[Math.floor(ms.length / 4)], ms[Math.floor((ms.length * 3) / 4)]]
}

export function drawShareCard(canvas: HTMLCanvasElement, life: Life, s: LifeSummary, achievements: string[], lang: Lang, format: CardFormat) {
  const story = format === 'story'
  const H = story ? 1920 : 1350
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const p = (x: Bilingual) => x[lang]
  const mn = lang === 'mn'
  const ch = life.character
  const id = ch.identity
  const recs = life.records
  const last = recs[recs.length - 1]
  const hy = happiestYear(life)

  // Ground: ink, a dusk wash and stars at the top.
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  const washH = story ? 760 : 520
  const g = ctx.createLinearGradient(0, 0, 0, washH)
  g.addColorStop(0, 'rgba(58,59,66,0.7)')
  g.addColorStop(1, 'rgba(58,59,66,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, washH)
  stars(ctx, story ? 200 : 110)

  // Header: brand on the left. Stories keep clear of the app's own top bar.
  let y = story ? 150 : 86
  ctx.fillStyle = C.ember
  ctx.fillRect(PAD, y - 24, 22, 22)
  ctx.fillStyle = C.paper
  ctx.font = `700 38px ${FONT}`
  ctx.fillText('1in3M', PAD + 36, y)
  ctx.textAlign = 'right'
  label(ctx, mn ? 'Нэгэн амьдрал' : 'One life', W - PAD, y - 4, C.mist, 24)
  ctx.textAlign = 'left'

  // 1. The happiest year's pixel scene (the last home if there is none), with a tag.
  const at = hy?.age ?? last.age
  const rec = recs.find((r) => r.age === at)
  const kind = rec ? momentOf(rec.events) : null
  const scale = Math.floor(INNER / SCENE.w)
  const sw = SCENE.w * scale, sh = (SCENE.h - SKY_TRIM) * scale
  const sx = (W - sw) / 2, sy = y + 40
  frame(ctx, sx - 14, sy - 14, sw + 28, sh + 28, 8, C.dusk)
  pixel(ctx, lifeSceneAt(life, at, kind).buf, sx, sy, scale, 0, SCENE.w, SKY_TRIM)
  if (hy) {
    const t = mn ? `Хамгийн аз жаргалтай он · ${hy.year}` : `Happiest year · ${hy.year}`
    tag(ctx, t, sx + sw - tagWidth(ctx, t) - 16, sy + 16, STEPPE)
  }
  const sceneBottom = sy + sh

  // 2. Identity: pixel portrait overlapping the scene, name, years, and the seal.
  const por = portraitOf(ch, last.age)
  const pScale = Math.floor((story ? 216 : 168) / por.w)
  const pw = por.w * pScale
  const px = PAD + 28, py = sceneBottom - Math.round(pw * 0.42)
  ctx.fillStyle = C.ink
  ctx.fillRect(px - 16, py - 16, pw + 32, pw + 32)
  frame(ctx, px - 16, py - 16, pw + 32, pw + 32, 8, C.ember)
  pixel(ctx, por, px, py, pScale)

  const sealR = story ? 112 : 92
  const tx = px + pw + 52
  const textW = W - PAD - sealR * 2 - 24 - tx
  let ny = sceneBottom + (story ? 92 : 78)
  let nameSize = story ? 84 : 72
  ctx.fillStyle = C.paper
  ctx.font = `700 ${nameSize}px ${SERIF}`
  while (ctx.measureText(id.displayName).width > textW && nameSize > 44) ctx.font = `700 ${(nameSize -= 4)}px ${SERIF}`
  ctx.fillText(id.displayName, tx, ny)
  ny += story ? 62 : 54
  label(ctx, `${id.birthYear} — ${s.deathYear}`, tx, ny, C.ember, story ? 30 : 26)
  ny += story ? 50 : 42
  ctx.fillStyle = C.mist
  ctx.font = `400 ${story ? 32 : 28}px ${FONT}`
  wrap(ctx, `${p(s.birthplace)} → ${p(s.finalPlace)}`, tx, ny, textW, 46, 1)
  if (story) wrap(ctx, p(s.family).replace(/\.$/, ''), tx, ny + 46, textW, 46, 1)
  seal(ctx, W - PAD - sealR - 4, sceneBottom + sealR + (story ? 34 : 24), sealR, mn ? '· НЭГЭН АМЬДРАЛ · 3 САЯЫН НЭГ ' : '· ONE LIFE · ONE IN THREE MILLION ', String(s.yearsLived), mn ? 'ЖИЛ' : 'YEARS')

  // Feed: facts on a coal panel with an ember edge. The story shows moments in that space instead.
  y = Math.max(py + pw + 16, sceneBottom + sealR * 2 + 24) + (story ? 64 : 36)
  if (!story) {
    const facts: [string, string][] = [
      [mn ? 'Ажил' : 'Work', p(s.career)],
      [mn ? 'Гэр бүл' : 'Family', p(s.family).replace(/\.$/, '')],
    ]
    const rowH = 56
    const fh = facts.length * rowH + 28
    ctx.fillStyle = C.coal
    ctx.fillRect(PAD, y, INNER, fh)
    ctx.fillStyle = C.ember
    ctx.fillRect(PAD, y, 8, fh)
    let fy = y + 14 + rowH / 2 + 10
    for (const [k, v] of facts) {
      label(ctx, k, PAD + 40, fy, C.mist, 22)
      ctx.fillStyle = C.paper
      ctx.font = `500 30px ${FONT}`
      ctx.fillText(lines(ctx, v, INNER - 260)[0], PAD + 230, fy)
      fy += rowH
    }
    y += fh + 60
  }

  // Bottom-up: footer, call to play, badges. The year map and the right column take what is left.
  const footY = H - (story ? 190 : 44)
  const ctaH = story ? 104 : 88
  const ctaY = footY - ctaH - (story ? 40 : 28)
  const badges = (story ? [] : achievements).map((b) => ALL_ACHIEVEMENTS.find((a) => a.id === b)).filter((a): a is NonNullable<typeof a> => !!a)
  ctx.font = `500 26px ${FONT}`
  const chips = badges.slice(0, 4).map((a) => ({ t: p(a.title), g: a.glyph, w: ctx.measureText(p(a.title)).width + 100 }))
  let total = 0
  const shown = chips.filter((c) => (total + c.w + 14 <= INNER ? ((total += c.w + 14), true) : false))
  const chipY = ctaY - 56 - (story ? 36 : 24)
  let bottom = shown.length ? chipY - 30 : ctaY - (story ? 40 : 30)

  // Story only: two pixel moments above the call to play.
  if (story) {
    const ms = storyMoments(life)
    if (ms.length) {
      const gap = 40
      const colW = (INNER - gap) / 2
      const mScale = 3
      const crop = Math.min(SCENE.w, Math.floor((colW - 16) / mScale))
      const cropX = Math.max(0, Math.round((SCENE.w - crop) * 0.6))
      const imgH = (SCENE.h - SKY_TRIM / 2) * mScale
      const mTop = bottom - 10 - (imgH + 16) - 100
      label(ctx, mn ? 'Мартагдашгүй мөчүүд' : 'Moments to keep', PAD, mTop - 30, C.mist, 24)
      ms.forEach((m, i) => {
        const x = PAD + i * (colW + gap)
        const r = recs.find((q) => q.age === m.age)
        const mk = momentOf([m]) ?? (r ? momentOf(r.events) : null)
        frame(ctx, x, mTop, crop * mScale + 16, imgH + 16, 8, C.dusk)
        pixel(ctx, lifeSceneAt(life, m.age, mk).buf, x + 8, mTop + 8, mScale, cropX, crop, SKY_TRIM / 2)
        label(ctx, mn ? `${m.age} нас · ${m.year}` : `Age ${m.age} · ${m.year}`, x, mTop + imgH + 56, C.ember, 22)
        ctx.fillStyle = C.paper
        ctx.font = `600 32px ${FONT}`
        wrap(ctx, p(m.title), x, mTop + imgH + 98, colW, 40, 1)
      })
      bottom = mTop - 80
    }
  }

  // 3. Every year: one square per year, a decade per row, warmer when happier; the happiest year ringed.
  label(ctx, mn ? 'Он жил бүр' : 'Every year', PAD, y, C.mist, 24)
  const gy = y + 30
  const rows = Math.ceil((last.age + 1) / 10)
  const gap = story ? 8 : 6
  const gx = PAD + 52
  const mapW = story ? 470 : 430
  const cell = Math.max(14, Math.min(Math.floor((mapW - 9 * gap) / 10), Math.floor((bottom - gy - 20 - (rows - 1) * gap) / rows)))
  for (const r of recs) {
    const x = gx + (r.age % 10) * (cell + gap), yy = gy + Math.floor(r.age / 10) * (cell + gap)
    ctx.fillStyle = WARMTH[warmthStep(r.happiness)]
    ctx.fillRect(x, yy, cell, cell)
    if (r.events.some((e) => e.important && e.id !== 'born')) {
      const d = Math.max(6, Math.round(cell / 4 / 2) * 2)
      ctx.fillStyle = C.paper
      ctx.fillRect(x + (cell - d) / 2, yy + (cell - d) / 2, d, d)
    }
    if (hy && r.age === hy.age) frame(ctx, x - 6, yy - 6, cell + 12, cell + 12, 4, STEPPE)
  }
  ctx.textAlign = 'right'
  for (let d = 0; d < rows; d++) label(ctx, String(d * 10), gx - 16, gy + d * (cell + gap) + cell / 2 + 8, C.mist, 20)
  ctx.textAlign = 'left'

  // Right of the map: the happiest year, then one line looking back.
  const rx = gx + 10 * (cell + gap) + (story ? 44 : 40)
  const rw = W - PAD - rx
  let ry = y
  if (hy) {
    label(ctx, mn ? 'Хамгийн аз жаргалтай' : 'Happiest year', rx, ry, STEPPE, 22)
    ctx.fillStyle = C.paper
    ctx.font = `700 ${story ? 64 : 56}px ${FONT}`
    ctx.fillText(mn ? `${hy.age} нас` : `Age ${hy.age}`, rx, ry + (story ? 76 : 66))
    ctx.fillStyle = C.sand
    ctx.font = `500 ${story ? 32 : 28}px ${FONT}`
    ry = wrap(ctx, p(hy.eventTitle ?? hy.reason), rx, ry + (story ? 126 : 108), rw, story ? 40 : 36, 2) + (story ? 40 : 30)
  }
  // The feed looks back (the first line that fits whole); the story ends on the farewell line.
  ctx.font = `italic 400 ${story ? 32 : 28}px ${SERIF}`
  const lh = story ? 42 : 38
  const maxL = Math.min(story ? 5 : 4, Math.floor((bottom - ry) / lh))
  const pool = story ? [farewell(life).line] : lookingBack(life)
  const back = pool.find((t) => lines(ctx, p(t), rw - 30).length <= maxL) ?? pool[0]
  if (back && maxL >= 1) {
    ctx.fillStyle = C.ember
    ctx.fillRect(rx, ry - 20, 12, 12)
    ctx.fillStyle = C.paper
    wrap(ctx, p(back), rx + 30, ry, rw - 30, lh, maxL)
  }

  // Badges, in the poster's chip style.
  let bx = (W - (total - 14)) / 2
  for (const c of shown) {
    ctx.fillStyle = C.coal
    ctx.fillRect(bx, chipY, c.w, 56)
    frame(ctx, bx, chipY, c.w, 56, 4, C.dusk)
    ctx.fillStyle = C.ember
    ctx.fillRect(bx + 12, chipY + 12, 50, 32)
    ctx.fillStyle = C.ink
    ctx.font = `700 20px ${MONO}`
    ctx.textAlign = 'center'
    ctx.fillText(c.g.slice(0, 3), bx + 37, chipY + 35)
    ctx.textAlign = 'left'
    ctx.fillStyle = C.paper
    ctx.font = `500 26px ${FONT}`
    ctx.fillText(c.t, bx + 76, chipY + 37)
    bx += c.w + 14
  }

  // 4. Call to play: an ember bar with the question and the address, corners notched like a sprite.
  ctx.fillStyle = C.ember
  ctx.fillRect(PAD, ctaY, INNER, ctaH)
  ctx.fillStyle = C.ink
  for (const [cx, cy] of [[PAD, ctaY], [PAD + INNER - 8, ctaY], [PAD, ctaY + ctaH - 8], [PAD + INNER - 8, ctaY + ctaH - 8]]) ctx.fillRect(cx, cy, 8, 8)
  ctx.font = `700 ${story ? 38 : 34}px ${FONT}`
  ctx.fillText(mn ? 'Чиний амьдрал ямар байх бол?' : 'What would your life be?', PAD + 32, ctaY + ctaH / 2 + 12)
  ctx.textAlign = 'right'
  label(ctx, '1in3m.online →', PAD + INNER - 32, ctaY + ctaH / 2 + 9, C.ink, story ? 26 : 24)
  ctx.textAlign = 'left'

  ctx.fillStyle = C.mist
  ctx.font = `400 22px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(mn ? 'Зохиомол дүр · бодит статистикт тулгуурласан симуляци' : 'A fictional character · a simulation built on real statistics', W / 2, footY)
  ctx.textAlign = 'left'
}

export function cardBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'))
}
