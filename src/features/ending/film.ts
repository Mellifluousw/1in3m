import { bestEvent, farewell, happiestYear, isHard, lookingBack } from '../../engine/simulation/reflection'
import type { Bilingual, EventRecord, Life, YearRecord } from '../../engine/types'

/**
 * The ending film: a short, step-through recap of a finished life, built only from its saved records.
 * The same life always gives the same film. A chapter with nothing to show is left out, never invented.
 */

export type SlideKind = 'birth' | 'childhood' | 'school' | 'love' | 'children' | 'work' | 'hardship' | 'achievement' | 'elder' | 'happiest' | 'reflect' | 'farewell'

export interface Slide {
  key: string
  kind: SlideKind
  /** Age the slide shows (the scene is drawn for this age). */
  age: number
  kicker: Bilingual
  title: Bilingual
  text: Bilingual
  /** Extra lines (Looking back). */
  lines?: Bilingual[]
}

const b = (mn: string, en: string): Bilingual => ({ mn, en })
const ageLabel = (a: number) => b(`${a} нас`, `Age ${a}`)

const in_ = (lo: number, hi: number) => (r: YearRecord) => r.age >= lo && r.age <= hi

export const MAX_LIFE_SLIDES = 9

const CHAPTERS: { kind: SlideKind; kicker: Bilingual; years: (r: YearRecord) => boolean; pick: (e: EventRecord) => boolean }[] = [
  { kind: 'childhood', kicker: b('Бага нас', 'Childhood'), years: in_(1, 12), pick: (e) => e.category !== 'decision' },
  { kind: 'school', kicker: b('Сургууль ба залуу нас', 'School and youth'), years: in_(13, 24), pick: (e) => e.category === 'education' || e.category === 'milestone' || ['olympiad', 'sports-win', 'art-show', 'coding-project', 'best-friend'].includes(e.id) },
  { kind: 'love', kicker: b('Хайр', 'Love'), years: in_(14, 120), pick: (e) => e.id === 'partner' || e.id === 'wedding' },
  { kind: 'children', kicker: b('Гэр бүл', 'Family'), years: in_(16, 120), pick: (e) => e.id === 'child' },
  { kind: 'work', kicker: b('Ажил амьдрал', 'Working life'), years: in_(16, 75), pick: (e) => e.category === 'career' },
  { kind: 'achievement', kicker: b('Бахархал', 'Something to be proud of'), years: in_(18, 120), pick: (e) => ['homeowner', 'business-5', 'promotion', 'graduate', 'olympiad', 'buy-car', 'volunteer', 'travel', 'art-show', 'sports-win'].includes(e.id) || (e.category === 'finance' && !!e.important) },
  { kind: 'elder', kicker: b('Өндөр нас', 'Later years'), years: in_(58, 130), pick: (e) => e.id === 'retire' || e.id === 'grandchild' || e.category === 'family' },
]

/** The hardest adult year, shown only when the next years show it was overcome. */
function hardship(life: Life, used: Set<string>): Slide | null {
  const recs = life.records.filter((r) => r.age >= 16)
  if (recs.length < 8) return null
  const mean = recs.reduce((a, r) => a + r.happiness, 0) / recs.length
  const hard = recs.reduce((a, r) => (r.happiness < a.happiness ? r : a), recs[0])
  const ev = hard.events.find((e) => isHard(e) && e.id !== 'death')
  const back = life.records.find((r) => r.age > hard.age && r.age <= hard.age + 8 && r.happiness >= mean)
  if (!ev || !back) return null
  used.add(`${hard.age}|${ev.id}|${ev.title.en}`)
  return {
    key: `hard-${hard.age}`, kind: 'hardship', age: hard.age, kicker: b('Хүнд үе', 'A hard time'), title: ev.title,
    text: b(`${ev.text.mn} ${back.age - hard.age} жилийн дараа амьдрал дахин гэрэлтэв.`, `${ev.text.en} ${back.age - hard.age} years later, life was bright again.`),
  }
}

export function buildFilm(life: Life): Slide[] {
  const recs = life.records
  if (!recs.length) return []
  const ch = life.character
  const used = new Set<string>()
  const lifeSlides: Slide[] = []

  const born = recs[0].events.find((e) => e.id === 'born')
  lifeSlides.push({
    key: 'birth', kind: 'birth', age: 0, kicker: b('Төрсөн өдөр', 'The day it began'),
    title: b(`${ch.identity.displayName}, ${ch.identity.birthYear}`, `${ch.identity.displayName}, ${ch.identity.birthYear}`),
    text: born ? born.text : b(`${ch.identity.birthplace.name.mn}-д төрөв.`, `Born in ${ch.identity.birthplace.name.en}.`),
  })
  if (born) used.add(`0|born|${born.title.en}`)

  for (const c of CHAPTERS) {
    const hit = bestEvent(recs.filter(c.years), used, (e) => c.pick(e))
    if (!hit) continue
    used.add(`${hit.r.age}|${hit.e.id}|${hit.e.title.en}`)
    lifeSlides.push({ key: `${c.kind}-${hit.r.age}`, kind: c.kind, age: hit.r.age, kicker: { mn: `${c.kicker.mn} · ${ageLabel(hit.r.age).mn}`, en: `${c.kicker.en} · ${ageLabel(hit.r.age).en}` }, title: hit.e.title, text: hit.e.text })
  }
  const h = hardship(life, used)
  if (h) lifeSlides.push({ ...h, kicker: { mn: `${h.kicker.mn} · ${ageLabel(h.age).mn}`, en: `${h.kicker.en} · ${ageLabel(h.age).en}` } })

  // Chronological, one slide per age at most, capped.
  const byAge = new Map<number, Slide>()
  for (const s of lifeSlides.sort((x, y) => x.age - y.age)) if (!byAge.has(s.age)) byAge.set(s.age, s)
  const story = [...byAge.values()].slice(0, MAX_LIFE_SLIDES)

  const out = [...story]
  const hy = happiestYear(life)
  if (hy) {
    const seen = story.some((s) => s.age === hy.age && hy.eventTitle && s.title.en === hy.eventTitle.en)
    const name = ch.identity.displayName
    const text = seen && hy.eventTitle
      ? b(`${hy.eventTitle.mn}: энэ жил ${name} амьдралынхаа хамгийн их инээсэн. Бусад бүх жилээс илүү сэтгэл дүүрэн байв.`, `${hy.eventTitle.en}: that was the year ${name} laughed the most, more content than in any other year.`)
      : hy.reason
    out.push({ key: 'happiest', kind: 'happiest', age: hy.age, kicker: b('Хамгийн аз жаргалтай жил', 'The happiest year'), title: b(`${hy.age} нас · ${hy.year} он`, `Age ${hy.age} · ${hy.year}`), text })
  }
  const lb = lookingBack(life)
  if (lb.length) out.push({ key: 'reflect', kind: 'reflect', age: life.state.age, kicker: b('Эргэн харахад', 'Looking back'), title: b('Энэ амьдрал юуг сонгосон бэ', 'What this life chose'), text: lb[0], lines: lb })
  const fw = farewell(life)
  out.push({
    key: 'farewell', kind: 'farewell', age: life.state.age, kicker: b('Үдэлт', 'Farewell'),
    title: b(`${ch.identity.displayName} · ${ch.identity.birthYear} – ${ch.identity.birthYear + life.state.age}`, `${ch.identity.displayName} · ${ch.identity.birthYear} – ${ch.identity.birthYear + life.state.age}`),
    text: fw.line,
  })
  return out
}
