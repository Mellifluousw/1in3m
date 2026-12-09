import { countryByIso } from '../../data/countries/countries'
import type { Bilingual, EventRecord, Life, YearRecord } from '../types'

/**
 * Reading a finished life back: its happiest year and why, a few honest "looking back" lines and who said
 * goodbye. Everything here is derived from the life's own saved records, so it is deterministic per seed
 * and never invents an event that did not happen.
 */

const b = (mn: string, en: string): Bilingual => ({ mn, en })

/** Event ids that mark a hard moment (never used as the reason a year was happy). */
export const HARD_IDS = new Set([
  'bullied', 'broken-arm', 'child-illness', 'death', 'disaster', 'divorce', 'dropout', 'dzud', 'health-challenge',
  'inflation-spike', 'kin-ill', 'layoff', 'parent-job-loss', 'parents-split', 'pay-cut', 'pet-gone', 'recession',
  'scam', 'smog-winter', 'unemployed', 'business-closed', 'grief',
])

export const isHard = (e: Pick<EventRecord, 'id' | 'category'>) => HARD_IDS.has(e.id) || e.category === 'health'

/** How strongly an event reads as a good memory: big life moments first. */
const GOOD_RANK: Record<string, number> = {
  child: 10, wedding: 9, grandchild: 9, partner: 8, graduate: 8, olympiad: 7, promotion: 7, homeowner: 7,
  'business-5': 7, 'sports-win': 6, 'art-show': 6, 'naadam-race': 6, 'best-friend': 5, travel: 5, raise: 5,
  'sibling-born': 5, 'school-start': 4, pet: 4, retire: 4, reunion: 4, 'grandparents-summer': 4, 'buy-car': 3,
}
export const goodScore = (e: EventRecord) => (isHard(e) ? -1 : (GOOD_RANK[e.id] ?? (e.category === 'decision' ? 1 : 2)) + (e.important ? 2 : 0))

export interface HappiestYear {
  age: number
  year: number
  happiness: number
  /** What made it special: the year's best event, or a plain line if the year had none. */
  reason: Bilingual
  eventTitle?: Bilingual
}

/** The year with the highest happiness (from age 3, when memories start); ties go to the earlier year. */
export function happiestYear(life: Life): HappiestYear | null {
  const recs = life.records.filter((r) => r.age >= 3)
  if (!recs.length) return null
  let best = recs[0]
  for (const r of recs) if (r.happiness > best.happiness) best = r
  const ev = [...best.events].filter((e) => goodScore(e) > 0).sort((x, y) => goodScore(y) - goodScore(x))[0]
  const name = life.character.identity.displayName
  const reason = ev
    ? b(`${best.age} нас: ${ev.title.mn}. ${ev.text.mn}`, `Age ${best.age}: ${ev.title.en}. ${ev.text.en}`)
    : b(
        `${best.age} нас онцгой үйл явдалгүй, тайван жил байв. Ойр дотны хүмүүс хажууд нь, ${name} өдөр бүрдээ сэтгэл хангалуун байсан.`,
        `Nothing big happened at ${best.age}. It was a calm year, the people who mattered were close, and ${name} was content most days.`,
      )
  return { age: best.age, year: best.year, happiness: best.happiness, reason, eventTitle: ev?.title }
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0)

/**
 * Two or three reflections built from real trade-offs in the life. Each rule fires only when the records
 * support it; the strongest are kept, in a fixed order.
 */
export function lookingBack(life: Life): Bilingual[] {
  const recs = life.records
  const s = life.state
  const out: { w: number; t: Bilingual }[] = []
  if (s.age < 18 || recs.length < 18) {
    if (s.age >= 1) out.push({ w: 1, t: b('Богино ч гэсэн жинхэнэ амьдрал байв: хайртай хүмүүс нь түүнийг мартахгүй.', 'Short, but a real life: the people who loved this child will not forget.') })
    return out.map((o) => o.t)
  }
  const adult = recs.filter((r) => r.age >= 25)
  const rel = avg(adult.map((r) => r.relationships))
  const peakNW = Math.max(...recs.map((r) => r.netWorth))
  const peakPay = recs.reduce((a, r) => (r.incomeMonthly > a.incomeMonthly ? r : a), recs[0])
  const happy = recs.filter((r) => r.age >= 3).reduce((a, r) => (r.happiness > a.happiness ? r : a), recs[0])
  const firstNW = recs[0].netWorth

  // Money against people.
  if (peakNW > 0 && peakNW > Math.abs(firstNW) * 4 && rel < 55)
    out.push({ w: 3, t: b('Хөрөнгө чинээ хуримтлуулсан ч ойр дотны хүмүүсээсээ холдсон он жилүүд олон байв.', 'Built up real wealth, but many of those years kept the closest people at a distance.') })
  else if (rel >= 70)
    out.push({ w: 3, t: b('Мөнгө хэзээ ч гол зүйл байгаагүй: хамгийн их хөрөнгө нь эргэн тойрныхоо хүмүүс байв.', 'Money was never the point: the real wealth was the people around.') })

  // Best-paid year is not the happiest year.
  if (peakPay.incomeMonthly > 0 && Math.abs(peakPay.age - happy.age) >= 5)
    out.push({ w: 2, t: b(`Хамгийн их цалинтай жил нь ${peakPay.age} нас, харин хамгийн аз жаргалтай жил нь ${happy.age} нас байв.`, `The best-paid year was at ${peakPay.age}; the happiest was at ${happy.age}.`) })

  // Health habits against lifespan.
  const le = countryByIso(life.character.identity.birthplace.countryIso).lifeExpectancy
  const diff = Math.round(s.age - le)
  if (!s.alive && diff >= 5) out.push({ w: 2, t: b(`Тухайн орны дундаж наслалтаас ${diff} жил илүү амьдарсан.`, `Lived ${diff} years beyond the average life expectancy where they were born.`) })
  else if (!s.alive && diff <= -10) out.push({ w: 2, t: b(`Тухайн орны дундаж наслалтаас ${-diff} жилээр эрт явсан. Үлдсэн цаг нь хайртай хүмүүст нь дурсамж болон үлдэв.`, `Left ${-diff} years before the average life expectancy there; the unlived years stayed with the people who loved them as memories.`) })

  // The hardest year and whether life came back.
  const hard = adult.reduce((a, r) => (r.happiness < a.happiness ? r : a), adult[0] ?? recs[0])
  const after = recs.filter((r) => r.age > hard.age && r.age <= hard.age + 8)
  const back = after.find((r) => r.happiness >= avg(recs.map((x) => x.happiness)))
  if (hard && back) out.push({ w: 2, t: b(`Хамгийн хүнд жил нь ${hard.age} нас байсан ч ${back.age - hard.age} жилийн дараа инээд дахин эргэж ирэв.`, `The hardest year was at ${hard.age}, and ${back.age - hard.age} years later the laughter came back.`) })

  // Where life was lived.
  const moved = recs.some((r) => r.events.some((e) => e.id === 'move-abroad' || e.id === 'settled-abroad'))
  const back2 = recs.some((r) => r.events.some((e) => e.id === 'return-countryside' || e.id === 'return-home'))
  if (moved) out.push({ w: 1, t: b('Хол газар амьдралаа зорьсон ч төрсөн нутгаа үргэлж дурсдаг байв.', 'Went far away to build a life, and never stopped thinking of home.') })
  else if (back2) out.push({ w: 1, t: b('Хотын амьдралыг туулсны эцэст төрсөн нутаг руугаа буцсан.', 'After the city years, came back to the place they started.') })

  return out
    .map((o, i) => ({ ...o, i }))
    .sort((x, y) => y.w - x.w || x.i - y.i)
    .slice(0, 3)
    .sort((x, y) => x.i - y.i)
    .map((o) => o.t)
}

export interface Farewell {
  partner?: string
  children: number
  grandchildren: number
  siblings: number
  friend?: string
  /** A gentle, age-appropriate closing line. */
  line: Bilingual
}

/** Who was there at the end. Only living people are counted. */
export function farewell(life: Life): Farewell {
  const k = life.state.kin
  const kids = k.kids.filter((x) => x.alive)
  const grand = kids.reduce((a, x) => a + (x.child?.grandkids ?? 0), 0)
  const partner = k.partner?.alive ? k.partner.name : undefined
  const sib = k.siblings.filter((x) => x.alive).length
  const young = life.state.age < 18
  const who: [string, string][] = []
  if (young) {
    who.push(['Ээж аав нь', 'Their parents'])
    if (sib) who.push(['ах эгч, дүү нар нь', 'their brothers and sisters'])
  } else {
    if (partner) who.push([`хань ${partner}`, `their partner ${partner}`])
    if (kids.length) who.push([`${kids.length} хүүхэд нь`, `${kids.length} ${kids.length === 1 ? 'child' : 'children'}`])
    if (grand) who.push([`${grand} ач зээ нь`, `${grand} ${grand === 1 ? 'grandchild' : 'grandchildren'}`])
    if (sib) who.push(['ах дүү нар нь', 'brothers and sisters'])
    who.push([`хуучин найз ${k.friend}`, `an old friend, ${k.friend}`])
  }
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
  const mn = cap(who.map((w) => w[0]).join(', '))
  const en = who.map((w) => w[1]).join(', ')
  const line = young
    ? b(`${mn} түүнийг үдэв. Богинохон ч гэсэн, энэ хорвоод үнэхээр байсан амьдрал.`, `${en} said goodbye. A short life, but one that was truly here.`)
    : b(`${mn} түүнийг сүүлчийн замд нь үдэв.`, `${cap(en)} came to say goodbye.`)
  return { partner, children: kids.length, grandchildren: grand, siblings: sib, friend: young ? undefined : k.friend, line }
}

/** Highest-scoring good event in a set of years, skipping event keys already used. */
export function bestEvent(recs: YearRecord[], used: Set<string>, pred: (e: EventRecord, r: YearRecord) => boolean = () => true) {
  let best: { e: EventRecord; r: YearRecord; s: number } | null = null
  for (const r of recs)
    for (const e of r.events) {
      const key = `${r.age}|${e.id}|${e.title.en}`
      if (used.has(key) || !pred(e, r)) continue
      const s = goodScore(e)
      if (s > 0 && (!best || s > best.s)) best = { e, r, s }
    }
  return best
}

// ——— Reflection pauses (roadmap Phase 5) ———

/** Ages at which the game stops for a moment to look back. Players can turn this off. */
export const REFLECT_AGES = [5, 15, 30, 50, 70] as const
export const isReflectAge = (age: number) => (REFLECT_AGES as readonly number[]).includes(age)

const STAT_WORD: Record<'health' | 'happiness' | 'education' | 'relationships' | 'career', Bilingual> = {
  health: b('эрүүл мэнд', 'health'),
  happiness: b('аз жаргал', 'happiness'),
  education: b('боловсрол', 'education'),
  relationships: b('харилцаа', 'relationships'),
  career: b('карьер', 'career'),
}

/** The chapter that ends at a reflection age: from the previous stop (or birth) to the year before. */
export function chapterSpan(age: number): [number, number] {
  const i = REFLECT_AGES.indexOf(age as (typeof REFLECT_AGES)[number])
  return [i > 0 ? REFLECT_AGES[i - 1] : 0, age - 1]
}

/**
 * Two or three lines about the chapter just lived, from its own records: its best year and why, the moment
 * that mattered most, and what changed the most. Never invents anything.
 */
export function chapterReflection(life: Life, age: number): Bilingual[] {
  const [from, to] = chapterSpan(age)
  const recs = life.records.filter((r) => r.age >= from && r.age <= to)
  if (!recs.length) return []
  const out: Bilingual[] = []
  const happy = recs.filter((r) => r.age >= Math.max(from, 2)).reduce<YearRecord | null>((a, r) => (!a || r.happiness > a.happiness ? r : a), null)
  if (happy) {
    const ev = happy.events.filter((e) => goodScore(e) > 0).sort((x, y) => goodScore(y) - goodScore(x))[0]
    out.push(ev
      ? b(`Энэ үеийн хамгийн аз жаргалтай жил нь ${happy.age} нас байв: ${ev.title.mn.toLowerCase()}.`, `The happiest year of this stretch was age ${happy.age}: ${ev.title.en.charAt(0).toLowerCase() + ev.title.en.slice(1)}.`)
      : b(`Энэ үеийн хамгийн аз жаргалтай жил нь ${happy.age} нас байв: онцгой юм болоогүй ч тайван, дулаахан жил.`, `The happiest year of this stretch was age ${happy.age}: nothing special happened, just a calm, warm year.`))
  }
  // The moment that mattered most: the most important event that was not this year's happy one.
  const moments = recs.flatMap((r) => r.events.filter((e) => e.important && e.id !== 'born').map((e) => ({ r, e })))
  const key = moments.find(({ e }) => e.category === 'decision' || e.id.startsWith('talk-')) ?? moments[moments.length - 1]
  if (key && key.r !== happy) out.push(b(`Санаанд үлдэх мөч: ${key.r.age} насанд — ${key.e.title.mn.toLowerCase()}.`, `A moment to remember: at ${key.r.age}, ${key.e.title.en.charAt(0).toLowerCase() + key.e.title.en.slice(1)}.`))
  // What changed the most.
  if (recs.length >= 3) {
    const first = recs[0], last = recs[recs.length - 1]
    const keys = (age <= 5 ? ['health', 'happiness'] : age <= 15 ? ['education', 'happiness', 'relationships', 'health'] : ['career', 'relationships', 'health', 'happiness', 'education']) as (keyof typeof STAT_WORD)[]
    const k = keys.reduce((a, x) => (Math.abs(last[x] - first[x]) > Math.abs(last[a] - first[a]) ? x : a), keys[0])
    const d = last[k] - first[k]
    if (Math.abs(d) >= 8) out.push(d > 0
      ? b(`Хамгийн их өссөн нь ${STAT_WORD[k].mn}: ${first[k]} байсан бол ${last[k]} болов.`, `What grew the most was your ${STAT_WORD[k].en}: from ${first[k]} to ${last[k]}.`)
      : b(`Хамгийн их буурсан нь ${STAT_WORD[k].mn}: ${first[k]} байсан бол ${last[k]} болов. Дараагийн үед анхаарах зүйл.`, `What fell the most was your ${STAT_WORD[k].en}: from ${first[k]} to ${last[k]}. Something to look after next.`))
  }
  return out.slice(0, 3)
}
