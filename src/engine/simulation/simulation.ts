import { PERSONALITY_EFFECTS as PE, tz } from '../character/personality'
import { countryByIso } from '../../data/countries/countries'
import { OCCUPATIONS, occupationById, type Occupation } from '../../data/occupations/occupations'
import { generateCharacter } from '../character/generate'
import { DECISIONS, decisionById } from '../decisions/decisions'
import { EVENTS, countryFertility } from '../events/events'
import { initialKin, kinYear } from '../family/kin'
import { averageMonthlyWage, priceIndex } from '../finance/economy'
import { payslip } from '../finance/tax'
import { jobFindChance } from '../finance/labour'
import { MAX_AGE, calibrate, individualQ } from '../mortality/mortality'
import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import { ENGINE_VERSION, type BirthSetup, type Character, type EventRecord, type Life, type LifeState, type RecordedDecision, type SkillId, type Stage } from '../types'
import { b, isMongolia, makeCtx, type Ctx } from './context'
import { vary, withUsedTexts } from './texts'
import { TEACHER_GRANT } from '../../data/mongolia/education'
import { AIMAGS } from '../../data/mongolia/places'
import { birthStory, deathText, firstJob, graduate, retireText, schoolStart } from './narrative'

/**
 * The simulation engine. Pure TypeScript, no UI. A life is fully determined by
 * (seed, setup, recorded decisions, ENGINE_VERSION).
 */

export const stageOf = (age: number): Stage =>
  age <= 5 ? 'early' : age <= 12 ? 'child' : age <= 18 ? 'teen' : age <= 24 ? 'young' : age <= 35 ? 'career' : age <= 50 ? 'established' : age <= 65 ? 'later' : 'retired'

function initialState(ch: Character): LifeState {
  const r = Rng.from(ch.seed, 'init')
  const skill = () => Math.round(clamp(r.normal(35, 8), 5, 70))
  return {
    age: 0,
    year: ch.identity.birthYear,
    alive: true,
    location: { ...ch.identity.birthplace },
    stage: 'early',
    health: ch.start.health,
    happiness: Math.round(clamp(55 + (ch.start.familySupport - 60) / 3 + r.normal(0, 5))),
    education: 0,
    relationships: Math.round(clamp(45 + (ch.start.familySupport - 60) / 4 + r.normal(0, 6))),
    career: 0,
    skills: { study: skill(), tech: skill(), english: skill(), sport: skill(), art: skill(), trade: skill() },
    eduLevel: 0,
    studying: null,
    studyYearsLeft: 0,
    job: null,
    everEmployed: false,
    unemployedYears: 0,
    business: null,
    retired: false,
    partner: false,
    married: false,
    children: 0,
    livingWithParents: true,
    earningsFactor: Math.exp(r.normal(0, 0.22)),
    saveRate: 0.1,
    riskShare: 0.1,
    income: 0,
    grossWage: 0,
    tax: { income: 0, social: 0 },
    expenses: 0,
    breakdown: { housing: 0, food: 0, transport: 0, education: 0, health: 0, other: 0, family: 0, debt: 0 },
    cash: 0,
    investments: 0,
    property: 0,
    car: 0,
    debt: 0,
    netWorth: 0,
    priceIndex: priceIndex(ch.seed, ch.identity.birthplace.countryIso, ch.identity.birthYear),
    inflation: 0,
    supportingParents: false,
    kin: initialKin(ch),
    usedTexts: [],
  }
}

export function createLife(seed: string, setup: BirthSetup): Life {
  const character = generateCharacter(seed, setup)
  return { character, state: initialState(character), records: [], decisions: [], pending: null, carry: [] }
}

// ——— yearly mechanics ———

function education(s: LifeState, ctx: Ctx, r: Rng, out: EventRecord[]) {
  const access = ctx.ch.environment.educationAccess / 100
  const support = ctx.ch.start.familySupport / 100
  if (s.age === 6) {
    s.studying = 'school'
    out.push({ id: 'school-start', category: 'education', title: b('Сургуульд орлоо', 'Started school'), text: schoolStart(r, isMongolia(ctx)), why: [] })
  }
  if (s.studying === 'school') {
    s.education = clamp(s.education + access * 4.5 + support * 2 + (s.focus === 'study' ? 2.5 : 0) + tz(ctx.ch.personality, 'conscientiousness') * PE.studyPerYear + r.normal(0, 1.5))
    s.skills.study = clamp(s.skills.study + 1 + (s.focus === 'study' ? 2 : 0))
    if (s.age >= 15 && s.focus) s.skills[s.focus] = clamp(s.skills[s.focus] + 4)
    if (s.age === 17) s.eduLevel = Math.max(s.eduLevel, 1)
    // Dropout risk: low access and low resources raise it. Never deterministic.
    const drop = s.age >= 14 ? clamp(0.015 + (0.5 - access) * 0.04 + (40 - ctx.ch.start.familyResources) / 3000, 0, 0.06) : 0
    if (s.age >= 14 && r.chance(drop)) {
      s.studying = null
      s.eduLevel = Math.max(s.eduLevel, s.age >= 16 ? 1 : 0)
      out.push({ id: 'dropout', category: 'education', title: b('Сургуулиа орхив', 'Left school early'), text: b('Гэр бүлдээ туслахын тулд сургуулиа орхиж ажилд гарлаа.', 'Left school early to help the family.'), why: [b('Боловсролын хүртээмж, гэр бүлийн нөөц бага байхад энэ эрсдэл өсдөг.', 'More likely where school access and family resources are low.')], important: true })
    }
    return
  }
  if (s.studying) {
    s.education = clamp(s.education + 3)
    s.skills.study = clamp(s.skills.study + 2)
    if (s.studying === 'abroad') s.skills.english = clamp(s.skills.english + 6)
    s.studyYearsLeft--
    if (s.studyYearsLeft <= 0) {
      const lvl = s.studying === 'vocational' ? 2 : s.studying === 'masters' ? 4 : s.eduLevel >= 3 ? 4 : 3
      s.eduLevel = Math.max(s.eduLevel, lvl)
      const what = s.studying
      s.studying = null
      s.scholarship = false
      s.happiness = clamp(s.happiness + 5)
      const names = { vocational: b('мэргэжлийн сургууль', 'vocational school'), university: b('их сургууль', 'university'), masters: b('магистр', 'master’s degree'), abroad: b('гадаад дахь сургууль', 'studies abroad') }
      const n = names[what as keyof typeof names]
      out.push({ id: 'graduate', category: 'education', title: b('Төгсөв', 'Graduated'), text: graduate(n, r), why: [], important: true })
      if (s.teacherTrack) teacherPlacement(s, ctx, r, out)
    }
  }
  // End of rural service for teacher-grant graduates: stay, or go back to the city.
  if (s.serviceUntil !== undefined && s.age >= s.serviceUntil) {
    s.serviceUntil = undefined
    const stay = r.chance(0.45 + (s.relationships - 50) / 200) // MODEL ASSUMPTION
    if (!stay) s.location = { countryIso: 'MNG', name: b('Улаанбаатар', 'Ulaanbaatar'), region: b('Улаанбаатар', 'Ulaanbaatar'), settlement: 'capital' }
    out.push({
      id: 'service-done', category: 'career', important: true,
      title: stay ? b('Хөдөөдөө үлдэхээр шийдэв', 'Chose to stay in the countryside') : b('Хөдөөгийн ажлаа дуусгав', 'Finished rural service'),
      text: stay
        ? vary(r, [['Гэрээ дууссан ч чи явсангүй. Анх заасан сурагчид чинь одоо ахлах ангид орж, чамайг "манай багш" гэж дууддаг.', 'The contract ended but you stayed. Your first pupils are in the senior classes now and call you "our teacher".']])
        : vary(r, [['Сүүлийн хичээлийн дараа сурагчид чинь самбар дээр "Баярлалаа, багш аа" гэж бичжээ. Чи хотын автобусанд суухдаа цонхоор удаан харав.', 'After the last lesson your pupils had written "Thank you, teacher" on the board. On the bus to the city you watched out of the window for a long time.']]),
      why: [b('Төрийн тэтгэлгээр багшаар сурсан хүмүүс 3–5 жил хөдөө ажиллах үүрэгтэй.', 'Teachers trained on the state grant serve 3–5 years in rural schools.')],
    })
  }
}

/** A teacher-grant graduate starts teaching in a rural school for 3–5 years (data/mongolia/education.ts). */
function teacherPlacement(s: LifeState, ctx: Ctx, r: Rng, out: EventRecord[]) {
  s.teacherTrack = false
  if (ctx.home !== 'MNG') return
  const [lo, hi] = TEACHER_GRANT.ruralYears
  s.serviceUntil = s.age + r.int(lo, hi)
  const aimag = r.pick(AIMAGS.filter((a) => !a.city))
  const soum = r.chance(0.5)
  s.location = { countryIso: 'MNG', name: soum ? b(`${aimag.name.mn} аймгийн нэгэн сум`, `a soum in ${aimag.name.en}`) : aimag.centre, region: aimag.name, settlement: soum ? 'soumCentre' : 'aimagCentre' }
  s.job = { occupationId: 'teacher', years: 0 }
  s.everEmployed = true
  s.livingWithParents = false
  out.push({
    id: 'rural-teacher', category: 'career', important: true,
    title: b('Хөдөөгийн сургуульд багшилж эхлэв', 'Began teaching in a rural school'),
    text: vary(r, [[`Шинэ ажлын газар: ${s.location.name.mn}. Анхны хичээл дээр ангид 28 хүүхэд байсан бөгөөд нэг нь "Багш аа, та хотоос ирсэн үү?" гэж асуув.`, `You taught your first lesson in ${s.location.name.en}. There were 28 children, and one asked: "Did you come from the city?"`]]),
    why: [b(`Тэтгэлгийн нөхцлөөр ${s.serviceUntil - s.age} жил хөдөө ажиллана.`, `The grant's terms: ${s.serviceUntil - s.age} years in a rural school.`)],
  })
}

function eligibleJobs(s: LifeState, ctx: Ctx): Occupation[] {
  return OCCUPATIONS.filter((o) => o.minEdu <= s.eduLevel && (!o.only || o.only === s.location.countryIso) && (o.id !== 'herder' || s.location.settlement === 'countryside' || s.location.settlement === 'soumCentre'))
    .filter((o) => o.sector !== 'agri' || s.location.settlement !== 'capital')
    .filter(() => !!ctx)
}

function work(s: LifeState, ctx: Ctx, r: Rng, out: EventRecord[]) {
  const adult = s.age >= 18 || (s.age >= 16 && s.studying === null)
  if (!adult || s.studying || s.retired) return
  if (s.business) {
    s.business.years++
    const fail = clamp(0.1 - s.business.years * 0.01 + (ctx.econ.recession ? 0.08 : 0) - (s.skills.trade - 50) / 800, 0.02, 0.25)
    if (r.chance(fail)) {
      out.push({ id: 'business-closed', category: 'career', title: b('Бизнесээ хаав', 'Closed the business'), text: b('Зах зээл хүнд байж бизнес хаагдлаа.', 'Hard market conditions closed the business.'), why: [b(`Энэ жил бүтэлгүйтэх магадлал ~${Math.round(fail * 100)}%.`, `Failure chance this year ~${Math.round(fail * 100)}%.`)], important: true })
      s.cash += s.business.value * 0.2
      s.business = null
      s.happiness = clamp(s.happiness - 8)
    } else {
      s.business.value *= Math.max(0.3, 1 + r.normal(0.05 + (ctx.econ.boom ? 0.08 : 0), 0.25))
      if (s.business.years === 5) out.push({ id: 'business-5', category: 'career', title: b('Бизнес 5 жил', 'Business turns five'), text: b('Таван жил тэсч үлдсэн нь өөрөө амжилт.', 'Surviving five years is an achievement in itself.'), why: [] })
    }
  }
  if (!s.job && !s.business) {
    // Base chance from the country's real unemployment rate (engine/finance/labour.ts); the economy year,
    // education, English and being a newcomer abroad shift it (MODEL ASSUMPTIONS, centred on a secondary education).
    const p = clamp(jobFindChance(s.location.countryIso) * ctx.econ.cycle + (s.eduLevel - 1) * 0.05 + (s.skills.english - 50) / 500 + (s.location.countryIso !== ctx.home ? -0.15 : 0), 0.15, 0.95)
    if (r.chance(p)) {
      const opts = eligibleJobs(s, ctx)
      const occ = r.weighted(opts.map((o) => ({ value: o, weight: 1 + (o.skill ? s.skills[o.skill] / 25 : 0) + o.minEdu * 0.5 + (o.id === 'herder' && s.location.settlement === 'countryside' ? 8 : 0) })))
      const first = !s.everEmployed
      s.job = { occupationId: occ.id, years: 0, abroad: s.location.countryIso !== ctx.home }
      s.everEmployed = true
      s.unemployedYears = 0
      s.livingWithParents = false
      out.push({
        id: first ? 'first-job' : 'new-job', category: 'career', important: first,
        title: first ? b('Анхны ажил', 'First job') : b('Шинэ ажил', 'New job'),
        text: firstJob(occ.name, r, first),
        why: [b(`Ажил олох магадлал ~${Math.round(p * 100)}%: тухайн улсын ажилгүйдлийн бодит түвшин, боловсрол, хэл, эдийн засгийн нөхцөлөөс хамаарна.`, `Job-finding chance ~${Math.round(p * 100)}%: the country's real unemployment rate, education, language and the economy.`), b('Ажлын төрлийг ур чадвар, боловсролын түвшинд тулгуурлан сонгосон.', 'The type of work follows skills and qualifications.')],
      })
    } else {
      s.unemployedYears++
      s.happiness = clamp(s.happiness - 4)
      if (s.unemployedYears === 1) out.push({ id: 'unemployed', category: 'career', title: b('Ажил хайж байна', 'Looking for work'), text: b('Энэ жил ажил олдсонгүй.', 'No job this year.'), why: [b(`Ажил олох магадлал ~${Math.round(p * 100)}% байсан.`, `Chance was ~${Math.round(p * 100)}%.`)] })
    }
  } else if (s.job) {
    s.job.years++
    const occ = occupationById(s.job.occupationId)
    s.career = clamp(s.career + 2 + (occ.skill ? s.skills[occ.skill] / 60 : 0))
    if (occ.skill) s.skills[occ.skill] = clamp(s.skills[occ.skill] + 1)
  }
}

/**
 * Employee tax and social insurance on a wage given in the engine's money unit. The wage is placed in the
 * local currency by its ratio to the local average wage (W), taxed by local rules, and converted back.
 */
export function wageTax(gross: number, iso3: string, W: number, year: number): LifeState['tax'] {
  const local = averageMonthlyWage(iso3)
  const k = local / W
  const t = payslip(iso3, gross * k, local, year)
  return { income: t.income / k, social: t.social / k }
}

function money(s: LifeState, ctx: Ctx, r: Rng) {
  const W = ctx.W
  // Children living at home: the household pays; the character has no personal accounts yet.
  if (s.age < 18 && s.livingWithParents && !s.job) {
    s.income = 0
    s.grossWage = 0
    s.tax = { income: 0, social: 0 }
    s.expenses = 0
    for (const k of Object.keys(s.breakdown) as (keyof LifeState['breakdown'])[]) s.breakdown[k] = 0
    s.netWorth = s.cash + s.investments + s.property + s.car + (s.business?.value ?? 0) - s.debt
    return
  }
  // Income (monthly, real). Wages are taxed where the character works, by that country's rules.
  let m = 0
  s.grossWage = 0
  s.tax = { income: 0, social: 0 }
  if (s.job) {
    const occ = occupationById(s.job.occupationId)
    const exp = 1 + Math.min(0.6, 0.025 * s.job.years)
    const skill = occ.skill ? 1 + (s.skills[occ.skill] - 50) / 250 : 1
    s.grossWage = W * occ.wage * exp * skill * s.earningsFactor * Math.exp(PE.wage * tz(ctx.ch.personality, 'conscientiousness')) * ctx.econ.cycle * Math.exp(r.normal(0, occ.volatility * 0.5))
    s.tax = wageTax(s.grossWage, s.location.countryIso, W, s.year)
    m += s.grossWage - s.tax.income - s.tax.social
  }
  if (s.business) m += (s.business.value * clamp(r.normal(0.18, 0.12), -0.1, 0.6)) / 12
  if (s.retired) m += W * 0.38 // pension: MODEL ASSUMPTION ≈ 38% of the average wage
  if (s.married) m += W * 0.75 * ctx.econ.cycle // partner's contribution (assumption)
  // Students: part-time work plus family help that scales with family resources (assumption).
  if (s.studying && s.studying !== 'school' && !s.livingWithParents) m += W * (0.15 + 0.35 * (ctx.ch.start.familyResources / 100))
  s.income = Math.max(0, m)

  // Expenses (monthly, real). Shares of the local average wage are MODEL ASSUMPTIONS.
  const rentShare = { capital: 0.25, city: 0.18, aimagCentre: 0.12, soumCentre: 0.07, countryside: 0.03, urban: 0.28, rural: 0.12 }[s.location.settlement]
  const bk = { housing: 0, food: 0, transport: 0, education: 0, health: 0, other: 0, family: 0, debt: 0 }
  // Debt service: real interest + ~8% of the balance repaid per year (assumption).
  const debtRate = ctx.home === 'MNG' ? 0.05 : 0.03
  bk.debt = s.debt > 0 ? (s.debt * (debtRate + 0.08)) / 12 : 0
  if (!s.livingWithParents) {
    // Students mostly live in dorms or with relatives (assumption).
    bk.housing = s.property > 0 ? W * 0.05 : s.studying && s.studying !== 'abroad' ? W * 0.06 : W * rentShare
    bk.food = W * ((s.studying ? 0.12 : 0.16) + (s.married ? 0.12 : 0) + 0.07 * s.children)
    bk.transport = W * (0.05 + (s.car > 0 ? 0.05 : 0))
    bk.family = W * (0.1 * s.children + (s.supportingParents ? 0.08 : 0))
  }
  if (s.studying === 'university' || s.studying === 'masters' || s.studying === 'vocational') bk.education = s.scholarship ? 0 : W * (s.studying === 'vocational' ? 0.06 : 0.12)
  if (s.studying === 'abroad') bk.education = s.scholarship ? 0 : W * 0.5
  bk.health = W * (0.02 + ((100 - s.health) / 100) * 0.06 * (1 - ctx.ch.environment.healthcareAccess / 200))
  const essentials = Object.values(bk).reduce((a, x) => a + x, 0)
  const disposable = s.income - essentials
  let saved: number
  if (disposable > 0) {
    saved = disposable * s.saveRate
    bk.other = disposable - saved
  } else saved = disposable
  s.breakdown = bk
  s.expenses = essentials + bk.other

  // Annual balance sheet (real terms). Scheduled repayments come out of essentials above.
  const annual = saved * 12
  if (s.debt > 0) s.debt = Math.max(0, s.debt * (1 + debtRate) - bk.debt * 12)
  if (annual > 0) {
    s.investments += annual * s.riskShare
    s.cash += annual * (1 - s.riskShare)
  } else s.cash += annual
  if (s.cash < 0) {
    s.debt += -s.cash
    s.cash = 0
  }
  // Returns are uncertain and can be negative. Never guaranteed.
  const cashReal = ctx.home === 'MNG' ? r.normal(0.02, 0.04) : r.normal(-0.005, 0.015)
  s.cash *= 1 + cashReal
  s.investments *= Math.max(0.4, 1 + r.normal(ctx.econ.recession ? -0.08 : 0.045, 0.16))
  s.property *= 1 + r.normal(0.01, 0.06)
  s.car *= 0.88
  if (s.car < W) s.car = 0
  s.netWorth = s.cash + s.investments + s.property + s.car + (s.business?.value ?? 0) - s.debt
  if (s.debt > W * 24 && disposable < 0) s.happiness = clamp(s.happiness - 3)
}

function wellbeing(s: LifeState, ctx: Ctx, r: Rng) {
  const access = ctx.ch.environment.healthcareAccess / 100
  let dh = s.age < 30 ? 0.4 : s.age < 50 ? -0.4 : s.age < 65 ? -0.9 : -1.4
  if (s.job) dh -= occupationById(s.job.occupationId).strain * 1.2
  dh += (s.skills.sport - 50) / 120 + (access - 0.6) * 1.2 + (s.happiness - 55) / 120
  if (s.location.settlement === 'capital') dh -= 0.2 // winter air pollution (assumption)
  s.health = clamp(s.health + dh + r.normal(0, 1))

  if (s.age >= 6) s.relationships = clamp(s.relationships + (55 + (s.partner ? 12 : 0) + Math.min(12, s.children * 4) + tz(ctx.ch.personality, 'extraversion') * PE.relExtraversion + tz(ctx.ch.personality, 'agreeableness') * PE.relAgreeableness - s.relationships) * 0.12 + r.normal(0, 1.5))
  const wealth = s.age >= 18 ? Math.tanh((s.netWorth + s.income * 6) / (ctx.W * 60)) * 8 : 0
  const target =
    55 + tz(ctx.ch.personality, 'stability') * PE.happyStability + tz(ctx.ch.personality, 'extraversion') * PE.happyExtraversion + (s.relationships - 50) / 4 + (s.health - 65) / 5 + wealth +
    (s.age >= 20 && !s.job && !s.studying && !s.retired && !s.business ? -8 : 0) +
    (ctx.ch.start.familySupport - 60) / (s.age < 18 ? 4 : 10) +
    (s.kin.griefAge !== undefined && s.age - s.kin.griefAge < 2 ? -6 : 0)
  s.happiness = clamp(s.happiness + (target - s.happiness) * 0.3 + r.normal(0, 2))
  if (!s.job && !s.business) s.career = clamp(s.career - (s.retired ? 0 : 1.5))
}

/** Run one calendar year at the current age. Returns the closed year's events. */
function runYear(life: Life): Life {
  const s = structuredClone(life.state)
  return withUsedTexts(s.usedTexts, () => runYearOn(life, s))
}

function runYearOn(life: Life, s: LifeState): Life {
  const ch = life.character
  const ctx = makeCtx(ch, s, life.decisions)
  const r = Rng.from(ch.seed, 'year', s.age)
  const out: EventRecord[] = [...life.carry]
  s.stage = stageOf(s.age)
  s.inflation = ctx.econ.inflation
  s.priceIndex = priceIndex(ch.seed, ctx.home, s.year)

  if (s.age === 0) out.push({ id: 'born', category: 'milestone', important: true, title: b('Мэндэлсэн', 'Born'), text: birthStory(ch, s), why: ch.why })
  education(s, ctx, r, out)
  work(s, ctx, r, out)
  money(s, ctx, r)

  const er = Rng.from(ch.seed, 'events', s.age)
  for (const e of EVENTS) {
    let p = e.p(s, ctx)
    if (e.severe && ctx.balanced) p *= 0.5
    if (p > 0 && er.chance(p)) {
      const res = e.apply(s, ctx, er)
      out.push({ id: e.id, category: e.category, ...res })
    }
  }
  kinYear(s, ch, ctx.balanced, countryFertility(ctx), out)
  wellbeing(s, ctx, r)
  if (s.age === 65 && !s.retired) {
    s.retired = true
    s.job = null
    out.push({ id: 'retire', category: 'milestone', important: true, title: b('Тэтгэвэрт гарлаа', 'Retired'), text: retireText(r), why: [] })
  }

  // Mortality: calibrated to the life expectancy of where the person lives.
  const le = countryByIso(s.location.countryIso).lifeExpectancy
  const q = individualQ(calibrate(le), s.age, s.health, ctx.balanced)
  const dies = s.age >= MAX_AGE || Rng.from(ch.seed, 'mortality', s.age).chance(q)

  const occ = s.job ? occupationById(s.job.occupationId).name : undefined
  const activity =
    s.age < 6 ? b('Бага нас', 'Early childhood')
      : s.studying === 'school' ? b('Сургуульд сурч байна', 'At school')
      : s.studying ? b('Суралцаж байна', 'Studying')
      : s.retired ? b('Тэтгэвэрт', 'Retired')
      : s.business ? b('Бизнес эрхэлж байна', 'Running a business')
      : s.job ? b('Ажиллаж байна', 'Working')
      : s.age < 18 ? b('Гэртээ', 'At home')
      : b('Ажил хайж байна', 'Looking for work')

  if (dies) {
    s.alive = false
    out.push({ id: 'death', category: 'milestone', important: true, title: b('Амьдралын төгсгөл', 'The end of a life'), text: deathText(s, Rng.from(ch.seed, 'death-text')), why: [b('Нас баралтын эрсдэл нь нас, эрүүл мэнд, амьдарч буй улсын дундаж наслалтаар тохируулсан загвараас гарсан.', 'Mortality risk comes from a model calibrated to age, health and the life expectancy where they lived.')] })
  }

  const record = {
    age: s.age,
    year: s.year,
    place: s.location.name,
    activity,
    occupation: occ,
    incomeMonthly: Math.round(s.income),
    grossMonthly: Math.round(s.grossWage),
    netWorth: Math.round(s.netWorth),
    priceIndex: s.priceIndex,
    health: Math.round(s.health),
    happiness: Math.round(s.happiness),
    education: Math.round(s.education),
    relationships: Math.round(s.relationships),
    career: Math.round(s.career),
    events: out,
  }
  if (s.alive) {
    s.age++
    s.year++
  }
  return { ...life, state: s, records: [...life.records, record], carry: [], deathYear: dies ? s.year : life.deathYear }
}

/** Decision due now, if any, that has not been recorded at this age. */
function dueDecision(life: Life) {
  const ctx = makeCtx(life.character, life.state, life.decisions)
  return DECISIONS.find((d) => !life.decisions.some((x) => x.decisionId === d.id && x.age === life.state.age) && d.due(life.state, ctx))
}

function applyDecision(life: Life, decisionId: string, optionId: string): Life {
  const s = structuredClone(life.state)
  const ctx = makeCtx(life.character, s, life.decisions)
  const d = decisionById(decisionId)
  const valid = d.options(s, ctx).some((o) => o.id === optionId)
  if (!valid) throw new Error(`Option ${optionId} is not available for ${decisionId}`)
  const rec = withUsedTexts(s.usedTexts, () => d.apply(s, ctx, optionId, Rng.from(life.character.seed, 'decision', decisionId, s.age)))
  const decisions: RecordedDecision[] = [...life.decisions, { age: s.age, decisionId, optionId }]
  return { ...life, state: s, decisions, pending: null, carry: [...life.carry, rec] }
}

/**
 * Resolve decisions due at the current age without running the year: recorded ones are applied,
 * the first unrecorded one becomes `pending`.
 */
export function settle(life: Life, recorded: RecordedDecision[] = []): Life {
  if (!life.state.alive || life.pending) return life
  let cur = life
  for (let guard = 0; guard < 6; guard++) {
    const d = dueDecision(cur)
    if (!d) return cur
    const prior = recorded.find((x) => x.decisionId === d.id && x.age === cur.state.age)
    if (prior) {
      cur = applyDecision(cur, prior.decisionId, prior.optionId)
      continue
    }
    const ctx = makeCtx(cur.character, cur.state, cur.decisions)
    return { ...cur, pending: { id: d.id, age: cur.state.age, title: d.title(cur.state, ctx), text: d.text(cur.state, ctx), options: d.options(cur.state, ctx) } }
  }
  return cur
}

/**
 * Advance one year. If a decision is due it is returned as `pending` and the year does not run.
 * `recorded` supplies decisions from a saved life for exact replay.
 */
export function advance(life: Life, recorded: RecordedDecision[] = []): Life {
  if (!life.state.alive || life.pending) return life
  const cur = settle(life, recorded)
  if (cur.pending) return cur
  return runYear(cur)
}

export function choose(life: Life, optionId: string): Life {
  if (!life.pending) throw new Error('No decision pending')
  return applyDecision({ ...life, pending: null }, life.pending.id, optionId)
}

/** Rebuild a life exactly from its seed, setup and recorded decisions. */
export function replay(seed: string, setup: BirthSetup, decisions: RecordedDecision[], engineVersion = ENGINE_VERSION): Life {
  if (engineVersion !== ENGINE_VERSION) throw new Error(`This life was made with engine v${engineVersion}; this build runs v${ENGINE_VERSION}.`)
  let life = createLife(seed, setup)
  for (let i = 0; i < 200 && life.state.alive; i++) {
    life = advance(life, decisions)
    if (life.pending) break
  }
  return life
}

/** Choose automatically (tests, Random Life). */
export function autoChoose(life: Life, policy: 'random' | 'first' = 'random'): Life {
  if (!life.pending) return life
  const opts = life.pending.options
  const pick = policy === 'first' ? opts[0] : opts[Rng.from(life.character.seed, 'auto', life.pending.id, life.pending.age).int(0, opts.length - 1)]
  return choose(life, pick.id)
}

export function runToEnd(life: Life, policy: 'random' | 'first' = 'random'): Life {
  let l = life
  for (let i = 0; i < 400 && l.state.alive; i++) l = l.pending ? autoChoose(l, policy) : advance(l)
  return l
}

export type { SkillId }
