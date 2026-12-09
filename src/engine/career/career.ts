import { occupationById, type Occupation } from '../../data/occupations/occupations'
import { bossBacking } from '../dialogue/consequences'
import { PERSONALITY_EFFECTS as PE, tz } from '../character/personality'
import { clamp } from '../probability/math'
import type { Rng } from '../rng/rng'
import { b, type Ctx } from '../simulation/context'
import { vary } from '../simulation/texts'
import type { Bilingual, CareerEntry, EventRecord, LifeState } from '../types'
import { LEVELS, makeEmployer } from './employers'

/**
 * Careers (engine v7). A job has an employer, a level and a pay that changes through yearly reviews,
 * promotions, moves to other employers, pay cuts in bad years and layoffs. Every chance below is a
 * MODEL ASSUMPTION, sized so that average pay over a career stays close to the v6 engine (tested in
 * career.test.ts): the game should not make people rich by default.
 */

/** Pay by level relative to the occupation's pay ratio. */
export const LEVEL_PAY = [0.85, 1.0, 1.2, 1.4, 1.6]
const FLAT = new Set(['herder', 'farmer', 'casual'])

export const levelName = (occupationId: string, level: number): Bilingual | null => (FLAT.has(occupationId) ? null : LEVELS[Math.max(0, Math.min(4, level))])

/** How well the year at work goes, roughly N(0, 1): skill, conscientiousness, focus. */
function performance(s: LifeState, ctx: Ctx, occ: Occupation): number {
  const skill = occ.skill ? (s.skills[occ.skill] - 50) / 20 : 0
  const focus = s.yearFocus === 'work' ? 0.6 : s.yearFocus === 'growth' ? 0.3 : s.yearFocus === 'family' || s.yearFocus === 'hobby' ? -0.3 : 0
  return 0.5 * skill + 0.4 * tz(ctx.ch.personality, 'conscientiousness') + focus + (s.career - 50) / 100
}

/** Starting pay for a job at a level, in real terms (before the year's economy and taxes). */
export function startPay(occ: Occupation, level: number, s: LifeState, ctx: Ctx): number {
  const skill = occ.skill ? 1 + (s.skills[occ.skill] - 50) / 250 : 1
  return ctx.W * occ.wage * LEVEL_PAY[level] * skill * s.earningsFactor * Math.exp(PE.wage * tz(ctx.ch.personality, 'conscientiousness'))
}

function closeEntry(s: LifeState, end: CareerEntry['end'], pay?: number) {
  const h = s.careerHistory ?? (s.careerHistory = [])
  const open = h[h.length - 1]
  if (open && open.to === undefined) {
    open.to = s.age
    open.end = end
    if (pay !== undefined) open.pay = Math.round(pay)
  }
}

function hire(s: LifeState, ctx: Ctx, r: Rng, level: number) {
  const occ = occupationById(s.job!.occupationId)
  const lv = FLAT.has(occ.id) ? 1 : level
  s.employment = { occupationId: occ.id, employer: makeEmployer(occ, s.location, ctx.home, r), level: lv, pay: startPay(occ, lv, s, ctx), since: s.age, levelSince: s.age }
  ;(s.careerHistory ?? (s.careerHistory = [])).push({ kind: 'job', occupationId: occ.id, employer: s.employment.employer, level: lv, from: s.age, pay: Math.round(s.employment.pay) })
}

/**
 * Keeps the detailed job record in step with `s.job`, which older rules, events and decisions still set or
 * clear. Call after anything that may have changed the job.
 */
export function reconcile(s: LifeState, ctx: Ctx, r: Rng) {
  const e = s.employment
  if (e && (!s.job || s.job.occupationId !== e.occupationId)) {
    const why: CareerEntry['end'] = s.retired ? 'retired' : s.business ? 'business' : s.studying ? 'study' : s.location.countryIso !== ctx.home && s.job?.abroad ? 'abroad' : 'quit'
    s.lastLevel = e.level
    closeEntry(s, why, e.pay)
    s.employment = undefined
  }
  if (s.job && !s.employment) {
    const first = !(s.careerHistory ?? []).some((h) => h.kind === 'job')
    hire(s, ctx, r, first ? 0 : Math.max(0, (s.lastLevel ?? 0) - 1))
  }
  if (s.business && !(s.careerHistory ?? []).some((h) => h.kind === 'business' && h.to === undefined)) {
    ;(s.careerHistory ?? (s.careerHistory = [])).push({ kind: 'business', occupationId: s.businessKind ?? 'shop', employer: b('Өөрийн бизнес', 'Own business'), level: 0, from: s.age, pay: Math.round(s.business.value) })
  }
  if (!s.business) {
    const open = (s.careerHistory ?? []).find((h) => h.kind === 'business' && h.to === undefined)
    if (open) { open.to = s.age; open.end = 'closed' }
  }
}

/** A move to another employer in the same occupation, with a pay change (`boost`, e.g. 0.15 = +15%). */
export function changeEmployer(s: LifeState, ctx: Ctx, r: Rng, boost: number) {
  const e = s.employment
  if (!e) return
  closeEntry(s, 'moved', e.pay)
  const occ = occupationById(e.occupationId)
  s.employment = { ...e, employer: makeEmployer(occ, s.location, ctx.home, r), pay: e.pay * (1 + boost), since: s.age, levelSince: e.levelSince }
  s.job = { occupationId: occ.id, years: 0, abroad: s.location.countryIso !== ctx.home }
  s.careerHistory!.push({ kind: 'job', occupationId: occ.id, employer: s.employment.employer, level: e.level, from: s.age, pay: Math.round(s.employment.pay) })
}

/** One working year: review, promotion, outside move, pay cut or layoff. Runs on its own random stream. */
export function careerYear(s: LifeState, ctx: Ctx, r: Rng, out: EventRecord[]) {
  const e = s.employment
  if (!e || !s.job || s.retired || e.since === s.age) return
  const occ = occupationById(e.occupationId)
  const perf = performance(s, ctx, occ)
  const flat = FLAT.has(occ.id)
  const yearsIn = s.age - e.since
  const pct = (p: number) => Math.round(p * 100)

  // Layoff: higher in private sectors and in a recession; experience protects a little.
  const sectorRisk = occ.sector === 'public' || occ.sector === 'education' || occ.sector === 'health' ? 0.012 : occ.sector === 'mining' || occ.id === 'casual' ? 0.045 : 0.028
  const pLay = clamp(sectorRisk * (ctx.econ.recession ? 2.6 : 1) * (1 - Math.min(0.4, yearsIn * 0.03)) * (perf < -1 ? 1.4 : 1) * (ctx.balanced ? 0.75 : 1), 0.004, 0.15)
  if (!flat && r.chance(pLay)) {
    s.lastLevel = e.level
    closeEntry(s, 'laidoff', e.pay)
    s.benefit = { months: 6, monthly: e.pay * 0.45 }
    s.employment = undefined
    s.job = null
    s.happiness = clamp(s.happiness - 8)
    out.push({
      id: 'layoff', category: 'career', important: true, title: b('Ажилгүй болов', 'Lost the job'),
      text: vary(r, [
        [`${e.employer.mn} цомхотгол зарлаж, чиний ажлын байр ч тэр жагсаалтад орсон байв. Чи эд зүйлсээ хайрцаглаж гарлаа.`, `${e.employer.en} announced cuts, and your position was on the list. You packed your things into a box and walked out.`],
        [`${e.employer.mn}-ийн захиалга буурч, хэдэн ажилтныг гэрээгээ цуцлахыг хүсэв. Чи тэдний нэг байлаа.`, `Orders at ${e.employer.en} dried up and some contracts were ended. Yours was one of them.`],
      ]),
      why: [b(`Энэ жил ажлаас чөлөөлөгдөх магадлал ~${pct(pLay)}%: салбар, эдийн засаг, туршлагаас хамаарна.`, `Layoff chance this year ~${pct(pLay)}%: sector, economy and experience.`), b('Ажилгүйдлийн тэтгэмж: сүүлийн цалингийн ~45%, 6 сар (загварын таамаг).', 'Unemployment benefit: ~45% of last pay for 6 months (model assumption).')],
    })
    return
  }

  // Promotion: needs two years at the level.
  const pProm = flat || e.level >= 4 || s.age - e.levelSince < 2 ? 0 : clamp(0.09 + 0.05 * perf - e.level * 0.012 + bossBacking(s, ctx), 0.02, 0.27)
  if (pProm > 0 && r.chance(pProm)) {
    const rise = 0.1 + r.next() * 0.08
    e.level++
    e.levelSince = s.age
    e.pay *= 1 + rise
    const h = s.careerHistory![s.careerHistory!.length - 1]
    h.level = e.level
    s.career = clamp(s.career + 8)
    s.happiness = clamp(s.happiness + 4)
    out.push({
      id: 'promotion', category: 'career', important: true, title: b(`Дэвшив: ${LEVELS[e.level].mn}`, `Promoted to ${LEVELS[e.level].en.toLowerCase()}`),
      text: vary(r, [
        [`${e.employer.mn}-д чамайг ${LEVELS[e.level].mn.toLowerCase()} болгож, цалинг чинь ${pct(rise)}% нэмэв. Тэр орой гэр бүлээрээ хуушуур идэж тэмдэглэлээ.`, `${e.employer.en} made you ${LEVELS[e.level].en.toLowerCase()} and raised your pay by ${pct(rise)}%. That night the family celebrated with khuushuur.`],
        [`Олон жилийн шаргуу ажил анзаарагдав: шинэ албан тушаал, ${pct(rise)}% илүү цалин. Шинэ нэрийн хуудсаа ээждээ үзүүлэв.`, `Years of quiet hard work got noticed: a new title and ${pct(rise)}% more pay. You showed your new business card to your mother.`],
      ]),
      why: [b(`Дэвших магадлал ~${pct(pProm)}%: ур чадвар, хичээл зүтгэл, энэ жилийн анхаарал.`, `Promotion chance ~${pct(pProm)}%: skills, diligence and this year's focus.`)],
    })
    return
  }

  // Moving to another employer for better pay.
  const pMove = flat ? 0 : clamp(0.05 + tz(ctx.ch.personality, 'openness') * 0.012 + (s.yearFocus === 'growth' ? 0.03 : 0) + (ctx.econ.boom ? 0.03 : 0) - (ctx.econ.recession ? 0.03 : 0), 0.01, 0.12)
  if (r.chance(pMove)) {
    const boost = 0.06 + r.next() * 0.12
    const from = e.employer
    changeEmployer(s, ctx, r, boost)
    s.career = clamp(s.career + 3)
    out.push({
      id: 'job-change', category: 'career', title: b('Ажлаа сольсон', 'Changed employer'),
      text: b(`${from.mn}-с ${s.employment!.employer.mn} руу шилжиж, цалин ${pct(boost)}% өсөв.`, `Moved from ${from.en} to ${s.employment!.employer.en}, for ${pct(boost)}% more pay.`),
      why: [b(`Өөр газар шилжих магадлал ~${pct(pMove)}%: зан төлөв, эдийн засаг, энэ жилийн анхаарал.`, `Chance of a move ~${pct(pMove)}%: temperament, the economy and this year's focus.`)],
    })
    return
  }

  // Yearly pay review in real terms: often flat (pay just keeps up with prices), sometimes up, cut in bad years.
  if (ctx.econ.recession && r.chance(0.18)) {
    const cut = 0.03 + r.next() * 0.05
    e.pay *= 1 - cut
    out.push({ id: 'pay-cut', category: 'career', title: b('Цалин буурав', 'Pay cut'), text: b(`Хүнд жил тул ${e.employer.mn} бүх ажилтны цалинг ${pct(cut)}% бууруулав.`, `In a hard year ${e.employer.en} cut everyone's pay by ${pct(cut)}%.`), why: [b('Эдийн засгийн уналтын жил.', 'A recession year.')] })
    return
  }
  const pRaise = clamp(0.4 + 0.1 * perf, 0.15, 0.65)
  if (r.chance(pRaise)) {
    const raise = 0.02 + r.next() * 0.05
    e.pay *= 1 + raise
    if (raise >= 0.045) out.push({ id: 'raise', category: 'career', title: b('Цалин нэмэгдэв', 'Pay rise'), text: b(`Жилийн үнэлгээгээр цалин чинь ${pct(raise)}% нэмэгдэв.`, `Your yearly review brought a ${pct(raise)}% rise.`), why: [b(`Үнийн өсөлтөөс давсан цалингийн нэмэгдэл авах магадлал ~${pct(pRaise)}%.`, `Chance of a raise above inflation ~${pct(pRaise)}%.`)] })
  }
  if (occ.skill) s.skills[occ.skill] = clamp(s.skills[occ.skill] + (s.yearFocus === 'growth' ? 1 : 0))
}

/** Gross monthly pay this year: the job's pay, moved by the economy and a little noise. */
export function grossPay(s: LifeState, ctx: Ctx, r: Rng): number {
  const e = s.employment
  if (!e) return 0
  const occ = occupationById(e.occupationId)
  return e.pay * ctx.econ.cycle * Math.exp(r.normal(0, occ.volatility * 0.35))
}
