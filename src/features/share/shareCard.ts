import { ALL_ACHIEVEMENTS } from '../../engine/achievements/achievements'
import type { LifeSummary } from '../../engine/simulation/biography'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'

/**
 * Share cards drawn on a canvas: 4:5 (feed) and 9:16 (stories). Only the fictional character
 * appears; nothing about the player. Brand palette only.
 */
export type CardFormat = 'feed' | 'story'
const C = { ink: '#101114', coal: '#17181c', line: '#26272d', paper: '#f3f0e9', ember: '#d78b55', mist: '#85858a' }
const FONT = '"Onest", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, maxLines = 99): number {
  const lines: string[] = []
  let line = ''
  for (const w of text.split(/\s+/)) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > max && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  const shown = lines.slice(0, maxLines)
  if (lines.length > maxLines) {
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

export function drawShareCard(canvas: HTMLCanvasElement, life: Life, s: LifeSummary, achievements: string[], lang: Lang, format: CardFormat) {
  const W = 1080, H = format === 'feed' ? 1350 : 1920
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const p = (x: Bilingual) => x[lang]
  const pad = 90

  // Ground with a soft ember glow at the top.
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.9)
  g.addColorStop(0, 'rgba(215,139,85,0.22)')
  g.addColorStop(1, 'rgba(215,139,85,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H * 0.6)

  // Brand.
  let y = format === 'feed' ? 120 : 200
  ctx.fillStyle = C.ember
  ctx.beginPath()
  ctx.arc(pad + 12, y - 14, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = C.paper
  ctx.font = `600 40px ${FONT}`
  ctx.fillText('1in3M', pad + 40, y)
  ctx.fillStyle = C.mist
  ctx.font = `400 28px ${FONT}`
  ctx.textAlign = 'right'
  ctx.fillText(lang === 'mn' ? 'Нэг амьдрал. Сая боломж.' : 'One life. A million chances.', W - pad, y)
  ctx.textAlign = 'left'

  // Name and years.
  y += format === 'feed' ? 140 : 220
  ctx.fillStyle = C.paper
  ctx.font = `600 ${life.character.identity.displayName.length > 18 ? 76 : 96}px ${FONT}`
  ctx.fillText(life.character.identity.displayName, pad, y)
  y += 70
  ctx.fillStyle = C.ember
  ctx.font = `500 44px ${FONT}`
  ctx.fillText(`${s.birthDate.slice(0, 4)} — ${s.deathYear} · ${s.yearsLived} ${lang === 'mn' ? 'нас' : 'years'}`, pad, y)
  y += 56
  ctx.fillStyle = C.mist
  ctx.font = `400 34px ${FONT}`
  y = wrap(ctx, `${p(s.birthplace)} → ${p(s.finalPlace)}`, pad, y, W - pad * 2, 44, 2)

  // Facts.
  y += 30
  const facts: [string, string][] = [
    [lang === 'mn' ? 'Боловсрол' : 'Education', p(s.education)],
    [lang === 'mn' ? 'Ажил' : 'Work', p(s.career)],
    [lang === 'mn' ? 'Гэр бүл' : 'Family', p(s.family)],
  ]
  for (const [k, v] of facts) {
    ctx.strokeStyle = C.line
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(pad, y)
    ctx.lineTo(W - pad, y)
    ctx.stroke()
    y += 52
    ctx.fillStyle = C.mist
    ctx.font = `400 28px ${FONT}`
    ctx.fillText(k, pad, y)
    ctx.fillStyle = C.paper
    ctx.font = `500 34px ${FONT}`
    y = wrap(ctx, v, pad + 230, y, W - pad * 2 - 230, 42, 2) + 6
  }

  // Life map: one square per year, brighter = happier.
  y += 40
  ctx.fillStyle = C.mist
  ctx.font = `400 28px ${FONT}`
  ctx.fillText(lang === 'mn' ? 'Амьдралын зураг · 1 дөрвөлжин = 1 жил' : 'Life map · 1 square = 1 year', pad, y)
  y += 26
  const cols = 20, gap = 8, size = (W - pad * 2 - gap * (cols - 1)) / cols
  life.records.forEach((r, i) => {
    const cx = pad + (i % cols) * (size + gap), cy = y + Math.floor(i / cols) * (size + gap)
    const t = Math.max(0, Math.min(1, r.happiness / 100))
    ctx.fillStyle = `rgba(215,139,85,${0.12 + t * 0.88})`
    ctx.beginPath()
    ctx.roundRect(cx, cy, size, size, 6)
    ctx.fill()
  })
  y += Math.ceil(life.records.length / cols) * (size + gap) + 30

  // Badges first (they must fit), then story moments in the space left (story format).
  const badges = achievements.map((id) => ALL_ACHIEVEMENTS.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a)
  const footerTop = H - 130
  ctx.font = `500 28px ${FONT}`
  const rowsOf = () => {
    const rows: { label: string; w: number }[][] = [[]]
    let x = pad
    for (const a of badges) {
      const label = `${a.glyph}  ${p(a.title)}`
      const w = ctx.measureText(label).width + 44
      if (x + w > W - pad) {
        rows.push([])
        x = pad
      }
      rows[rows.length - 1].push({ label, w })
      x += w + 14
    }
    return badges.length ? rows : []
  }
  const room = format === 'feed' ? Math.max(0, Math.floor((footerTop - y - 10) / 64)) : 3
  const badgeRows = rowsOf().slice(0, Math.min(format === 'feed' ? 2 : 3, room))
  const badgeH = badgeRows.length * 64
  const badgeTop = format === 'feed' ? y + 10 : footerTop - badgeH - 30

  if (format === 'story') {
    const ranked = [...s.milestones.filter((e) => !['born', 'death', 'school-start'].includes(e.id))].sort((a, c) => Number(a.category === 'decision') - Number(c.category === 'decision'))
    const picked = ranked.slice(0, 6).sort((a, c) => s.milestones.indexOf(a) - s.milestones.indexOf(c))
    y += 20
    for (const e of picked) {
      if (y + 140 > badgeTop) break
      ctx.fillStyle = C.paper
      ctx.font = `600 34px ${FONT}`
      ctx.fillText(p(e.title), pad, y)
      y += 44
      ctx.fillStyle = C.mist
      ctx.font = `400 30px ${FONT}`
      y = wrap(ctx, p(e.text), pad, y, W - pad * 2, 40, 2) + 18
    }
  }

  ctx.font = `500 28px ${FONT}`
  badgeRows.forEach((row, i) => {
    let x = pad
    const by = badgeTop + i * 64
    for (const { label, w } of row) {
      ctx.strokeStyle = C.ember
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(x, by, w, 50, 25)
      ctx.stroke()
      ctx.fillStyle = C.paper
      ctx.fillText(label, x + 22, by + 34)
      x += w + 14
    }
  })

  // Footer.
  ctx.fillStyle = C.mist
  ctx.font = `400 26px ${FONT}`
  const foot = lang === 'mn' ? 'Зохиомол дүр · бодит статистикт тулгуурласан симуляци' : 'A fictional character · a simulation built on real statistics'
  ctx.fillText(foot, pad, H - 70)
}

export function cardBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'))
}
