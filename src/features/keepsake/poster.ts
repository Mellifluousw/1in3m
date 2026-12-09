import { ALL_ACHIEVEMENTS, lifeAchievements } from '../../engine/achievements/achievements'
import { summarize } from '../../engine/simulation/biography'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import { C, FONT, SERIF, happyAlpha, highlights, lines, wrap } from './draw'
import { chaptersOf } from '../timeline/chapters'

/**
 * The poster: a print-size (A3 proportion, 2480 × 3508 px ≈ 300 dpi A4 / 210 dpi A3) picture of one life.
 * A ring of years at the heart, the happiness and health curves beneath it, and the big moments around.
 */
export const POSTER = { w: 2480, h: 3508 }

export function drawPoster(canvas: HTMLCanvasElement, life: Life, lang: Lang) {
  const { w: W, h: H } = POSTER
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const s = summarize(life)
  const p = (x: Bilingual) => x[lang]
  const mn = lang === 'mn'
  const pad = 180
  const recs = life.records
  const n = recs.length

  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createRadialGradient(W / 2, 1150, 0, W / 2, 1150, 1500)
  g.addColorStop(0, 'rgba(215,139,85,0.20)')
  g.addColorStop(1, 'rgba(215,139,85,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // Title block.
  ctx.textAlign = 'center'
  ctx.fillStyle = C.mist
  ctx.font = `500 54px ${FONT}`
  ctx.fillText(mn ? 'НЭГЭН АМЬДРАЛ' : 'ONE LIFE', W / 2, 300)
  ctx.fillStyle = C.paper
  const name = life.character.identity.displayName
  ctx.font = `600 ${name.length > 16 ? 170 : 210}px ${FONT}`
  ctx.fillText(name, W / 2, 520)
  ctx.fillStyle = C.ember
  ctx.font = `500 90px ${FONT}`
  ctx.fillText(`${s.birthDate.slice(0, 4)} — ${s.deathYear}`, W / 2, 650)

  // Ring of years with decade ticks.
  const cx = W / 2, cy = 1300, R = 470
  recs.forEach((r, i) => {
    const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / n - 0.01
    ctx.strokeStyle = `rgba(215,139,85,${happyAlpha(r.happiness)})`
    ctx.lineWidth = 110
    ctx.beginPath()
    ctx.arc(cx, cy, R, a0, a1)
    ctx.stroke()
    if (r.age % 10 === 0 && r.age > 0) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2
      ctx.fillStyle = C.mist
      ctx.font = `500 40px ${FONT}`
      ctx.fillText(String(r.age), cx + Math.cos(a) * (R + 110), cy + Math.sin(a) * (R + 110) + 14)
    }
  })
  ctx.fillStyle = C.paper
  ctx.font = `600 260px ${FONT}`
  ctx.fillText(String(s.yearsLived), cx, cy + 70)
  ctx.fillStyle = C.mist
  ctx.font = `400 60px ${FONT}`
  ctx.fillText(mn ? 'жил амьдарсан' : 'years lived', cx, cy + 160)

  // Curves: happiness (ember) and health (paper).
  const top = 1990, ch = 300, left = pad, right = W - pad
  const xs = (i: number) => left + (i / Math.max(1, n - 1)) * (right - left)
  ctx.strokeStyle = C.line
  ctx.lineWidth = 3
  for (const v of [0, 50, 100]) {
    const y = top + ch - (v / 100) * ch
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    ctx.stroke()
  }
  const curve = (key: 'happiness' | 'health', color: string, width: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineJoin = 'round'
    ctx.beginPath()
    recs.forEach((r, i) => {
      const y = top + ch - (Math.max(0, Math.min(100, r[key])) / 100) * ch
      if (i) ctx.lineTo(xs(i), y)
      else ctx.moveTo(xs(i), y)
    })
    ctx.stroke()
  }
  curve('health', 'rgba(243,240,233,0.5)', 6)
  curve('happiness', C.ember, 9)
  ctx.textAlign = 'left'
  ctx.font = `500 40px ${FONT}`
  ctx.fillStyle = C.ember
  ctx.fillText(mn ? '— аз жаргал' : '— happiness', left, top - 40)
  ctx.fillStyle = 'rgba(243,240,233,0.7)'
  ctx.fillText(mn ? '— эрүүл мэнд' : '— health', left + 420, top - 40)

  // Life chapters as a band under the curves: alternating tones, titled where they fit, numbered where not.
  const band = top + ch + 40
  ctx.font = `500 30px ${FONT}`
  for (const c of [...chaptersOf(life)].reverse()) {
    const i0 = recs.findIndex((r) => r.age === c.from)
    const i1 = recs.findIndex((r) => r.age === c.to)
    if (i0 < 0) continue
    const x0 = xs(i0), x1 = i1 > i0 ? xs(i1) : x0 + 6
    ctx.fillStyle = c.index % 2 ? 'rgba(215,139,85,0.85)' : 'rgba(243,240,233,0.45)'
    ctx.fillRect(x0, band, Math.max(6, x1 - x0 - 4), 14)
    const label = p(c.title)
    ctx.fillStyle = C.mist
    ctx.fillText(ctx.measureText(label).width < x1 - x0 - 10 ? label : String(c.index + 1), x0, band + 56)
  }

  // Moments, two columns.
  const ms = highlights(life, 8)
  const colW = (W - pad * 2 - 120) / 2
  let y0 = 2450
  const colY = [y0, y0]
  ms.forEach((e, i) => {
    const col = i % 2
    const x = pad + col * (colW + 120)
    let y = colY[col]
    if (y > 3060) return
    ctx.fillStyle = C.ember
    ctx.font = `600 40px ${FONT}`
    ctx.fillText(`${e.age} ${mn ? 'нас' : ''}`.trim() + ` · ${e.year}`, x, y)
    y += 70
    ctx.fillStyle = C.paper
    ctx.font = `600 54px ${FONT}`
    y = wrap(ctx, p(e.title), x, y, colW, 66, 2)
    ctx.fillStyle = C.mist
    ctx.font = `400 40px ${SERIF}`
    y = wrap(ctx, p(e.text), x, y + 4, colW, 54, 2)
    colY[col] = y + 60
  })
  y0 = Math.max(...colY)

  // Badges and footer.
  const badges = lifeAchievements(life).map((b) => ALL_ACHIEVEMENTS.find((a) => a.id === b)).filter((a): a is NonNullable<typeof a> => !!a)
  ctx.font = `500 40px ${FONT}`
  let bx = pad, by = Math.max(y0 + 10, 3170)
  for (const a of badges.slice(0, 6)) {
    const t = `${a.glyph}  ${p(a.title)}`
    const w = ctx.measureText(t).width + 60
    if (bx + w > W - pad) break
    ctx.strokeStyle = C.ember
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(bx, by - 54, w, 76, 38)
    ctx.stroke()
    ctx.fillStyle = C.paper
    ctx.fillText(t, bx + 30, by)
    bx += w + 20
  }
  ctx.fillStyle = C.mist
  ctx.font = `400 38px ${FONT}`
  const foot = lines(ctx, `${p(s.birthplace)} → ${p(s.finalPlace)}`, W - pad * 2 - 400)[0]
  ctx.fillText(foot, pad, H - 130)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.paper
  ctx.font = `600 54px ${FONT}`
  ctx.fillText('1in3M', W - pad, H - 130)
  ctx.textAlign = 'left'
  ctx.fillStyle = C.mist
  ctx.font = `400 32px ${FONT}`
  ctx.fillText(mn ? 'Зохиомол дүр · бодит статистикт тулгуурласан симуляци' : 'A fictional character · a simulation built on real statistics', pad, H - 75)
}
