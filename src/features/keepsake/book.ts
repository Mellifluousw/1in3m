import { ALL_ACHIEVEMENTS, lifeAchievements } from '../../engine/achievements/achievements'
import { who, type Kin } from '../../engine/family/kin'
import { summarize } from '../../engine/simulation/biography'
import type { Bilingual, Life } from '../../engine/types'
import type { Lang } from '../../utils/format'
import { C, FONT, SERIF, happyAlpha, lines, moments, type Ctx } from './draw'
import { chapterIndex, chaptersOf, MOOD } from '../timeline/chapters'
import { blitScaled, lifeSceneAt, momentOf, SCENE } from '../pixel/pixel'
import { makePdf, type PdfPage } from './pdf'

/**
 * The life book: an A5 printable book drawn page by page on canvas and bound into a PDF.
 * Warm paper, serif story text, one chapter per stage of life.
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
  | { k: 'badges'; items: string[] }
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
    blocks.push({ k: 'badges', items: badges.map((a) => `${a.glyph}  ${p(a.title)}`) })
  }
  blocks.push({ k: 'space', h: 40 })
  blocks.push({ k: 'p', text: mn ? `${id.displayName} бол зохиомол хүн. Гэхдээ түүний он жилүүд бодит статистикаас бүтсэн: яг ийм амьдрал хаа нэгтээ, хэн нэгэнд тохиолддог.` : `${id.displayName} is a fictional person. But their years were built from real statistics: a life like this one happens to someone, somewhere.` })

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
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, W)
  g.addColorStop(0, 'rgba(215,139,85,0.28)')
  g.addColorStop(1, 'rgba(215,139,85,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // A ring of years: one arc per year, brighter = happier.
  const n = life.records.length, cx = W / 2, cy = H * 0.36, R = 330
  life.records.forEach((r, i) => {
    const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / n - 0.012
    ctx.strokeStyle = `rgba(215,139,85,${happyAlpha(r.happiness)})`
    ctx.lineWidth = 46
    ctx.beginPath()
    ctx.arc(cx, cy, R, a0, a1)
    ctx.stroke()
  })
  ctx.fillStyle = C.paper
  ctx.textAlign = 'center'
  ctx.font = `600 150px ${FONT}`
  ctx.fillText(String(n - 1), cx, cy + 40)
  ctx.font = `400 40px ${FONT}`
  ctx.fillStyle = C.mist
  ctx.fillText(lang === 'mn' ? 'жил' : 'years', cx, cy + 100)
  ctx.fillStyle = C.paper
  ctx.font = `600 ${cover.name.length > 16 ? 88 : 110}px ${FONT}`
  ctx.fillText(cover.name, cx, H * 0.7)
  ctx.fillStyle = C.ember
  ctx.font = `500 52px ${FONT}`
  ctx.fillText(cover.years, cx, H * 0.7 + 90)
  ctx.fillStyle = C.mist
  ctx.font = `400 36px ${FONT}`
  ctx.fillText(cover.place, cx, H * 0.7 + 150)
  ctx.font = `600 40px ${FONT}`
  ctx.fillStyle = C.paper
  ctx.fillText('1in3M', cx, H - 120)
  ctx.font = `400 28px ${FONT}`
  ctx.fillStyle = C.mist
  ctx.fillText(lang === 'mn' ? 'Амьдралын ном' : 'Book of a life', cx, H - 76)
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
      c.fillRect(M, y - 150, 60, 6)
      c.fillStyle = INK
      c.font = `600 68px ${FONT}`
      for (const l of lines(c, b.title, tw)) {
        c.fillText(l, M, y)
        y += 82
      }
      if (b.sub) {
        c.fillStyle = SOFT
        c.font = `400 34px ${FONT}`
        for (const l of lines(c, b.sub, tw)) {
          c.fillText(l, M, y)
          y += 46
        }
      }
      y += 20
      if (b.sceneAge !== undefined) {
        const scale = Math.floor(tw / SCENE.w)
        blitScaled(c, lifeSceneAt(life, b.sceneAge, momentOf(life.records.filter((r) => chapterIndex(r.age) === chapterIndex(b.sceneAge!)).flatMap((r) => r.events))).buf, M, y, scale)
        y += SCENE.h * scale + 60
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
      for (const l of lines(ctx, b.text, tw)) {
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
      c.fillStyle = C.ember
      c.font = `500 28px ${FONT}`
      c.fillText(b.tag.toUpperCase(), M + 40, y)
      c.beginPath()
      c.arc(M + 10, y - 10, 8, 0, Math.PI * 2)
      c.fill()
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
      ensure(30 + right.length * 46)
      const c = cur.ctx
      c.strokeStyle = RULE
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(M, y - 40)
      c.lineTo(W - M, y - 40)
      c.stroke()
      c.fillStyle = SOFT
      c.font = `400 30px ${FONT}`
      c.fillText(b.left, M, y)
      c.fillStyle = INK
      c.font = `500 34px ${FONT}`
      for (const l of right) {
        c.fillText(l, M + 360, y)
        y += 46
      }
      y += 30
    } else if (b.k === 'map') {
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
        c.fillStyle = `rgba(215,139,85,${happyAlpha(r.happiness)})`
        c.beginPath()
        c.roundRect(M + (i % cols) * (size + gap), cy, size, size, 10)
        c.fill()
        if (r.age % 10 === 0) {
          c.fillStyle = r.happiness > 55 ? '#fff' : INK
          c.font = `600 26px ${FONT}`
          c.fillText(String(r.age), M + (i % cols) * (size + gap) + 14, cy + 38)
        }
      })
      y += rows * (size + gap) + 30
    } else if (b.k === 'badges') {
      const c = cur.ctx
      c.font = `500 30px ${FONT}`
      let x = M
      ensure(70)
      for (const t of b.items) {
        const w = c.measureText(t).width + 44
        if (x + w > W - M) {
          x = M
          y += 70
          ensure(70)
        }
        cur.ctx.strokeStyle = C.ember
        cur.ctx.lineWidth = 2
        cur.ctx.beginPath()
        cur.ctx.roundRect(x, y - 38, w, 54, 27)
        cur.ctx.stroke()
        cur.ctx.fillStyle = INK
        cur.ctx.font = `500 30px ${FONT}`
        cur.ctx.fillText(t, x + 22, y - 2)
        x += w + 14
      }
      y += 80
    } else if (b.k === 'space') {
      y += b.h
    }
  }
  if (y > TOP) pages.push(cur.canvas)

  // Folios on every page but the cover.
  pages.forEach((pg, i) => {
    if (i === 0) return
    const c = pg.getContext('2d')!
    c.fillStyle = SOFT
    c.font = `400 26px ${FONT}`
    c.textAlign = 'left'
    c.fillText(`${cover.name} · 1in3M`, M, H - 80)
    c.textAlign = 'right'
    c.fillText(String(i + 1), W - M, H - 80)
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
