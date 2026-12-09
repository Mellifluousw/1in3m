import { ALL_ACHIEVEMENTS, lifeAchievements } from '../../engine/achievements/achievements'
import { who, type Kin } from '../../engine/family/kin'
import { summarize } from '../../engine/simulation/biography'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import { farewell, happiestYear, lookingBack } from '../../engine/simulation/reflection'
import { C, FONT, MONO, SERIF, STEPPE, WARMTH, frame, label, lines, moments, pixel, warmthStep, type Ctx } from './draw'
import { chapterIndex, chaptersOf, MOOD } from '../timeline/chapters'
import { lifeSceneAt, momentOf, portraitOf, SCENE } from '../pixel/pixel'
import { makePdf, type PdfPage } from './pdf'

/**
 * The life book: an A5 printable book drawn page by page on canvas and bound into a PDF.
 * Warm paper, serif story text, one chapter per stage of life, in the same pixel identity as the poster:
 * a night cover with the first home, mono labels, framed pixel scenes and a stepped year map.
 */
const W = 1240, H = 1748, M = 130, TOP = 170, BOTTOM = H - 160
const INK = '#1d1b18', SOFT = '#6b655c', PAPER = '#f6f1e7', RULE = '#d9cfbe'

type Block =
  | { k: 'chapter'; title: string; sub?: string; sceneAge?: number }
  | { k: 'h'; text: string }
  | { k: 'p'; text: string }
  | { k: 'event'; tag: string; title: string; text: string }
  | { k: 'row'; left: string; right: string }
  | { k: 'map' }
  | { k: 'badges'; items: { glyph: string; title: string }[] }
  | { k: 'quote'; tag: string; text: string; steppe?: boolean }
  | { k: 'space'; h: number }

/** Routine moments that read as repeats when told again. Personal ones (a child, a loss) are always told in full. */
const MERGEABLE = new Set(['new-job', 'promotion', 'layoff', 'unemployed', 'travel', 'healthy-habit', 'volunteer', 'buy-car', 'recession', 'inflation-spike', 'mining-boom', 'smog-winter', 'dzud', 'scam'])

/** The same routine moment told once per chapter: the first telling, plus the ages it happened again. */
export function mergeRepeats<T extends { id: string; age: number }>(evs: T[]): { first: T; ages: number[] }[] {
  const out: { first: T; ages: number[] }[] = []
  for (const e of evs) {
    const g = MERGEABLE.has(e.id) ? out.find((x) => x.first.id === e.id) : undefined
    if (g) g.ages.push(e.age)
    else out.push({ first: e, ages: [e.age] })
  }
  return out
}

export function bookBlocks(life: Life, lang: Lang): { cover: { name: string; years: string; place: string }; blocks: Block[] } {
  const s = summarize(life)
  const p = (x: Bilingual) => x[lang]
  const mn = lang === 'mn'
  const id = life.character.identity
  const blocks: Block[] = []

  blocks.push({ k: 'chapter', title: mn ? 'Түүний түүх' : 'A life, told', sub: `${s.birthDate.slice(0, 4)} — ${s.deathYear}` })
  for (const para of s.biography) blocks.push({ k: 'p', text: p(para) })
  blocks.push({ k: 'p', text: mn ? `${id.displayName} бол зохиомол хүн. Гэхдээ түүний он жилүүд бодит статистикаас бүтсэн: яг ийм амьдрал хаа нэгтээ, хэн нэгэнд тохиолддог.` : `${id.displayName} is a fictional person. But their years were built from real statistics: a life like this one happens to someone, somewhere.` })
  blocks.push({ k: 'space', h: 30 })
  const facts: [string, string][] = [
    [mn ? 'Төрсөн газар' : 'Born in', p(s.birthplace)],
    [mn ? 'Сүүлд амьдарсан' : 'Last home', p(s.finalPlace)],
    [mn ? 'Боловсрол' : 'Education', p(s.education)],
    [mn ? 'Ажил' : 'Work', p(s.career)],
    [mn ? 'Гэр бүл' : 'Family', p(s.family)],
    [mn ? 'Санхүү' : 'Money', p(s.finance)],
  ]
  for (const [l, r] of facts) blocks.push({ k: 'row', left: l, right: r })

  // One book chapter per life chapter, each opening on a pixel scene of the home at the chapter's end.
  const all = moments(life)
  for (const c of [...chaptersOf(life)].reverse()) {
    const evs = all.filter((e) => e.age >= c.from && e.age <= c.to)
    if (!evs.length) continue
    const yrs = c.records
    blocks.push({ k: 'chapter', title: `${c.index + 1}. ${p(c.title)}`, sub: `${yrs[0].year} — ${yrs[yrs.length - 1].year} · ${p(MOOD[c.mood])}`, sceneAge: c.to })
    for (const g of mergeRepeats(evs)) {
      const e = g.first
      const more = g.ages.slice(1)
      const text = more.length ? `${p(e.text)} ${mn ? `Дараа нь дахин ${more.length} удаа (${more.join(', ')} насандаа).` : `Then ${more.length} more time${more.length > 1 ? 's' : ''} (at ${more.join(', ')}).`}` : p(e.text)
      blocks.push({ k: 'event', tag: `${e.age} ${mn ? 'нас' : e.age === 1 ? 'year' : 'years'} · ${e.year}`, title: p(e.title), text })
    }
  }

  const k = life.state.kin
  const people: Kin[] = [k.mother, ...(k.father ? [k.father] : []), ...k.grandparents, ...k.siblings, ...(k.partner ? [k.partner] : []), ...k.kids]
  if (people.length) {
    blocks.push({ k: 'chapter', title: mn ? 'Ойр байсан хүмүүс' : 'The people around them' })
    for (const r of people) {
      const role = p(who(r, life.character))
      const note = r.alive
        ? mn ? 'түүнийг үдсэн' : 'was there at the end'
        : r.diedAtYourAge !== undefined ? (mn ? `түүнийг ${r.diedAtYourAge} настай байхад таалал төгссөн` : `passed away when they were ${r.diedAtYourAge}`) : mn ? 'өмнө нь таалал төгссөн' : 'passed away earlier'
      blocks.push({ k: 'row', left: `${r.name}`, right: `${role[0].toUpperCase()}${role.slice(1)} · ${note}` })
    }
    if (k.pet) blocks.push({ k: 'row', left: k.pet.name, right: mn ? ({ dog: 'нохой', cat: 'муур', horse: 'морь' } as const)[k.pet.kind] : k.pet.kind })
  }

  blocks.push({ k: 'chapter', title: mn ? 'Амьдралын зураг' : 'The life map', sub: mn ? 'Нэг дөрвөлжин бол нэг жил. Тод байх тусам аз жаргалтай жил.' : 'One square is one year. Brighter squares were happier years.' })
  blocks.push({ k: 'map' })
  const badges = lifeAchievements(life).map((b) => ALL_ACHIEVEMENTS.find((a) => a.id === b)).filter((a): a is NonNullable<typeof a> => !!a)
  if (badges.length) {
    blocks.push({ k: 'h', text: mn ? 'Энэ амьдралын тэмдгүүд' : 'Badges from this life' })
    blocks.push({ k: 'badges', items: badges.map((a) => ({ glyph: a.glyph, title: p(a.title) })) })
  }
  // Closing pages: the happiest year, looking back, and who was there at the end.
  const hy = happiestYear(life)
  const back = lookingBack(life)
  blocks.push({ k: 'chapter', title: mn ? 'Эргэн харахад' : 'Looking back' })
  if (hy) blocks.push({ k: 'quote', tag: mn ? `Хамгийн аз жаргалтай он · ${hy.age} нас · ${hy.year}` : `The happiest year · age ${hy.age} · ${hy.year}`, text: p(hy.reason), steppe: true })
  for (const t of back) blocks.push({ k: 'quote', tag: '', text: p(t) })
  blocks.push({ k: 'space', h: 30 })
  blocks.push({ k: 'quote', tag: mn ? 'Үдэлт' : 'Farewell', text: p(farewell(life).line) })

  return { cover: { name: id.displayName, years: `${s.birthDate.slice(0, 4)} — ${s.deathYear}`, place: `${p(s.birthplace)} · ${s.yearsLived} ${mn ? 'нас' : 'years'}` }, blocks }
}

function newPage(): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  ctx.textBaseline = 'alphabetic'
  return { canvas, ctx }
}

function drawCover(life: Life, cover: { name: string; years: string; place: string }, lang: Lang): HTMLCanvasElement {
  const { canvas, ctx } = newPage()
  const mn = lang === 'mn'
  const ch = life.character
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.6)
  g.addColorStop(0, 'rgba(58,59,66,0.6)')
  g.addColorStop(1, 'rgba(58,59,66,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) {
    const a = (Math.imul(i + 3, 2654435761) >>> 0) / 4294967296
    const b = (Math.imul(i + 17, 2246822519) >>> 0) / 4294967296
    ctx.fillStyle = `rgba(243,240,233,${0.05 + ((i * 7) % 10) / 100})`
    ctx.fillRect(Math.round((a * W) / 6) * 6, Math.round((b * 200) / 6) * 6, 6, 6)
  }
  label(ctx, mn ? 'Амьдралын ном' : 'Book of a life', M, 210, C.mist, 28)
  ctx.textAlign = 'right'
  label(ctx, '1in3M', W - M, 210, C.mist, 28)
  ctx.textAlign = 'left'

  // The first home, with the family the child was born into.
  const tw = W - M * 2
  const scale = Math.floor(tw / SCENE.w)
  const sw = SCENE.w * scale, sh = SCENE.h * scale, sx = (W - sw) / 2, sy = 300
  pixel(ctx, lifeSceneAt(life, 0, null).buf, sx, sy, scale)
  frame(ctx, sx - 12, sy - 12, sw + 24, sh + 24, 8, C.dusk)

  // Portrait at the end of life, set over the scene's lower edge.
  const last = life.records[life.records.length - 1]
  const por = portraitOf(ch, last.age)
  const ps = Math.floor(260 / por.w), pw = por.w * ps, ph = por.h * ps
  const px = (W - pw) / 2, py = sy + sh + 120
  ctx.fillStyle = '#2a2b31'
  ctx.fillRect(px, py, pw, ph)
  pixel(ctx, por, px, py, ps)
  frame(ctx, px - 12, py - 12, pw + 24, ph + 24, 8, C.ember)

  ctx.textAlign = 'center'
  ctx.fillStyle = C.paper
  let size = 104
  ctx.font = `700 ${size}px ${SERIF}`
  while (ctx.measureText(cover.name).width > tw && size > 60) ctx.font = `700 ${(size -= 6)}px ${SERIF}`
  ctx.fillText(cover.name, W / 2, py + ph + 170)
  ctx.font = `500 40px ${MONO}`
  ctx.letterSpacing = '6px'
  ctx.fillStyle = C.ember
  ctx.fillText(cover.years, W / 2, py + ph + 250)
  ctx.letterSpacing = '0px'
  ctx.fillStyle = C.mist
  ctx.font = `400 36px ${FONT}`
  ctx.fillText(lines(ctx, cover.place, tw)[0], W / 2, py + ph + 316)

  // A strip of the years at the foot of the cover: one pixel square per year, warmer when happier.
  const n = life.records.length, cell = Math.min(14, Math.floor((tw + 4) / n) - 4)
  let x = (W - n * (cell + 4) + 4) / 2
  for (const r of life.records) {
    ctx.fillStyle = WARMTH[warmthStep(r.happiness)]
    ctx.fillRect(x, H - 200, cell, cell * 2)
    x += cell + 4
  }
  ctx.fillStyle = C.mist
  ctx.font = `400 26px ${FONT}`
  ctx.fillText(mn ? 'Зохиомол дүр · бодит статистикт тулгуурласан симуляци' : 'A fictional character · a simulation built on real statistics', W / 2, H - 100)
  ctx.textAlign = 'left'
  return canvas
}

/** Lays the blocks out over as many pages as they need. */
export function drawBook(life: Life, lang: Lang): HTMLCanvasElement[] {
  const { cover, blocks } = bookBlocks(life, lang)
  const pages: HTMLCanvasElement[] = [drawCover(life, cover, lang)]
  let cur = newPage()
  let y = TOP
  const tw = W - M * 2
  const flush = () => {
    pages.push(cur.canvas)
    cur = newPage()
    y = TOP
  }
  const fits = (h: number) => y + h <= BOTTOM
  const ensure = (h: number) => {
    if (!fits(h) && y > TOP) flush()
  }

  for (const b of blocks) {
    const ctx = cur.ctx
    if (b.k === 'chapter') {
      if (y > TOP) flush()
      const c = cur.ctx
      y = TOP + 120
      c.fillStyle = C.ember
      c.fillRect(M, y - 150, 18, 18)
      c.fillRect(M + 26, y - 150, 18, 18)
      c.fillRect(M + 52, y - 150, 18, 18)
      c.fillStyle = INK
      c.font = `700 68px ${SERIF}`
      for (const l of lines(c, b.title, tw)) {
        c.fillText(l, M, y)
        y += 82
      }
      if (b.sub) {
        c.font = `500 26px ${MONO}`
        for (const l of lines(c, b.sub.toUpperCase(), tw - 40)) {
          label(c, l, M, y, SOFT, 26)
          y += 44
        }
      }
      y += 20
      if (b.sceneAge !== undefined) {
        const scale = Math.floor(tw / SCENE.w)
        const sw = SCENE.w * scale, sh = SCENE.h * scale, sx = M + (tw - sw) / 2
        c.fillStyle = C.ink
        c.fillRect(sx - 12, y - 12, sw + 24, sh + 24)
        pixel(c, lifeSceneAt(life, b.sceneAge, momentOf(life.records.filter((r) => chapterIndex(r.age) === chapterIndex(b.sceneAge!)).flatMap((r) => r.events))).buf, sx, y, scale)
        frame(c, sx - 12, y - 12, sw + 24, sh + 24, 6, '#3a3b42')
        y += sh + 70
      } else y += 30
    } else if (b.k === 'h') {
      ensure(120)
      const c = cur.ctx
      y += 30
      c.fillStyle = INK
      c.font = `600 40px ${FONT}`
      c.fillText(b.text, M, y)
      y += 60
    } else if (b.k === 'p') {
      ctx.font = `400 38px ${SERIF}`
      const ls = lines(ctx, b.text, tw)
      // Keep short paragraphs whole rather than leaving a line or two alone on the next page.
      if (ls.length <= 5) ensure(ls.length * 56)
      for (const l of ls) {
        ensure(56)
        cur.ctx.font = `400 38px ${SERIF}`
        cur.ctx.fillStyle = INK
        cur.ctx.fillText(l, M, y)
        y += 56
      }
      y += 26
    } else if (b.k === 'event') {
      ctx.font = `400 34px ${SERIF}`
      const body = lines(ctx, b.text, tw - 40)
      ctx.font = `600 40px ${FONT}`
      const head = lines(ctx, b.title, tw - 40)
      ensure(44 + head.length * 52 + Math.min(body.length, 3) * 48)
      const c = cur.ctx
      label(c, b.tag, M + 40, y, '#b8693a', 26)
      c.fillStyle = C.ember
      c.fillRect(M + 2, y - 20, 16, 16)
      y += 50
      c.fillStyle = INK
      c.font = `600 40px ${FONT}`
      for (const l of head) {
        c.fillText(l, M + 40, y)
        y += 52
      }
      for (const l of body) {
        ensure(48)
        cur.ctx.fillStyle = SOFT
        cur.ctx.font = `400 34px ${SERIF}`
        cur.ctx.fillText(l, M + 40, y)
        y += 48
      }
      y += 40
    } else if (b.k === 'row') {
      ctx.font = `500 34px ${FONT}`
      const right = lines(ctx, b.right, tw - 360)
      ctx.font = `500 24px ${MONO}`
      ensure(30 + right.length * 46)
      const c = cur.ctx
      c.strokeStyle = RULE
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(M, y - 40)
      c.lineTo(W - M, y - 40)
      c.stroke()
      c.font = `500 24px ${MONO}`
      label(c, lines(c, b.left.toUpperCase(), 330)[0], M, y - 2, SOFT, 24)
      c.fillStyle = INK
      c.font = `500 34px ${FONT}`
      for (const l of right) {
        c.fillText(l, M + 360, y)
        y += 46
      }
      y += 30
    } else if (b.k === 'map') {
      const hyAge = happiestYear(life)?.age
      const cols = 10, gap = 14, size = (tw - gap * (cols - 1)) / cols
      const rows = Math.ceil(life.records.length / cols)
      ensure(Math.min(rows * (size + gap), BOTTOM - TOP))
      life.records.forEach((r, i) => {
        const row = Math.floor(i / cols)
        let cy = y + row * (size + gap)
        if (cy + size > BOTTOM) {
          // Rare: very long lives spill onto the next page.
          flush()
          y = TOP - row * (size + gap)
          cy = y + row * (size + gap)
        }
        const c = cur.ctx
        const cx = M + (i % cols) * (size + gap)
        c.fillStyle = WARMTH[warmthStep(r.happiness)]
        c.fillRect(cx, cy, size, size)
        if (r.events.some((e) => e.important && e.id !== 'born')) {
          c.fillStyle = PAPER
          c.fillRect(cx + size / 2 - 7, cy + size / 2 - 7, 14, 14)
        }
        if (hyAge === r.age) frame(c, cx - 8, cy - 8, size + 16, size + 16, 6, STEPPE)
        if (r.age % 10 === 0) {
          c.font = `600 22px ${MONO}`
          c.fillStyle = PAPER
          c.fillText(String(r.age), cx + 8, cy + 28)
        }
      })
      y += rows * (size + gap) + 30
    } else if (b.k === 'badges') {
      const c = cur.ctx
      c.font = `500 30px ${FONT}`
      let x = M
      ensure(76)
      for (const t of b.items) {
        const w = c.measureText(t.title).width + 120
        if (x + w > W - M) {
          x = M
          y += 76
          ensure(76)
        }
        const k = cur.ctx
        frame(k, x, y - 44, w, 62, 4, RULE)
        k.fillStyle = C.ember
        k.fillRect(x + 12, y - 32, 62, 38)
        k.fillStyle = PAPER
        k.font = `700 22px ${MONO}`
        k.textAlign = 'center'
        k.fillText(t.glyph.slice(0, 3), x + 43, y - 6)
        k.textAlign = 'left'
        k.fillStyle = INK
        k.font = `500 30px ${FONT}`
        k.fillText(t.title, x + 90, y - 2)
        x += w + 14
      }
      y += 84
    } else if (b.k === 'quote') {
      ctx.font = `italic 400 40px ${SERIF}`
      const ls = lines(ctx, b.text, tw - 60)
      ensure((b.tag ? 50 : 0) + ls.length * 58 + 30)
      const c = cur.ctx
      if (b.tag) {
        label(c, b.tag, M, y, b.steppe ? '#4f8a6e' : '#b8693a', 26)
        y += 54
      }
      c.fillStyle = C.ember
      c.fillRect(M, y - 36, 10, ls.length * 58 - 10)
      c.fillStyle = INK
      c.font = `italic 400 40px ${SERIF}`
      for (const l of ls) {
        c.fillText(l, M + 50, y)
        y += 58
      }
      y += 36
    } else if (b.k === 'space') {
      y += b.h
    }
  }
  if (y > TOP) pages.push(cur.canvas)

  // Folios on every page but the cover.
  pages.forEach((pg, i) => {
    if (i === 0) return
    const c = pg.getContext('2d')!
    c.fillStyle = RULE
    c.fillRect(M, H - 120, W - M * 2, 3)
    c.fillStyle = C.ember
    c.fillRect(M, H - 92, 14, 14)
    c.textAlign = 'left'
    label(c, `${cover.name} · 1in3M`, M + 28, H - 78, SOFT, 24)
    c.textAlign = 'right'
    label(c, String(i + 1).padStart(2, '0'), W - M, H - 78, SOFT, 24)
    c.textAlign = 'left'
  })
  return pages
}

export async function bookPdf(life: Life, lang: Lang): Promise<Blob> {
  const pages = drawBook(life, lang)
  const out: PdfPage[] = []
  for (const c of pages) {
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.9))
    if (!blob) throw new Error('page')
    out.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height })
  }
  return makePdf(out)
}
