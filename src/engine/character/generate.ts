import { drawPersonality } from './personality'
import { COUNTRIES, countryByIso, type Country } from '../../data/countries/countries'
import { AIMAGS, SETTLEMENT_SPLIT } from '../../data/mongolia/places'
import { KAZAKH_MN, WORLD_NAMES, mongolianPool } from '../../data/names/names'
import { OCCUPATIONS, occupationById } from '../../data/occupations/occupations'
import { clamp } from '../probability/math'
import { averageMonthlyWage, moneyFor } from '../finance/economy'
import { Rng } from '../rng/rng'
import { ENGINE_VERSION, type Bilingual, type BirthSetup, type Character, type Gender, type Parent, type Place, type Settlement } from '../types'

/**
 * Birth generator. Everything here is drawn from weighted distributions; the player cannot steer it.
 * Labelled MODEL ASSUMPTIONS are collected in GENERATOR_ASSUMPTIONS so the UI can list them.
 */
export const GENERATOR_ASSUMPTIONS: Bilingual[] = [
  { mn: 'Дэлхийн горимд улсыг "хүн ам × төрөлтийн коэффициент"-оор жинлэж сонгоно.', en: 'World mode picks a country weighted by population × fertility rate.' },
  { mn: 'Аймгийн доторх төв/сум/хөдөөгийн хуваарь (38/30/32%) нь загварын таамаг.', en: 'The aimag centre / soum / countryside split (38/30/32%) is a model assumption.' },
  { mn: 'Гэр бүлийн бүтэц, орон сууцны төрөл, эцэг эхийн ажлын магадлал нь загварын таамаг.', en: 'Family structure, housing type and parents’ job probabilities are model assumptions.' },
  { mn: 'Гэр бүлийн орлогын хувийн хэлбэлзэл нь суурьшлаас үл хамаарна: хөдөө гэдэг нь ядуу гэсэн үг биш.', en: 'The household income factor is independent of settlement: rural does not mean poor.' },
]

/** Every new life is born this year: the player starts life now and lives into the future. */
export const BIRTH_YEAR = 2026

const DECADE_START: Record<Exclude<BirthSetup['decade'], 'random'>, number> = { '1980': 1980, '1990': 1990, '2000': 2000, '2010': 2010 }

type Weighted<T> = { value: T; weight: number }[]

const PARENT_JOBS: Record<Settlement, Weighted<string>> = {
  capital: [['teacher', 6], ['engineer', 5], ['developer', 3], ['accountant', 6], ['civil-servant', 7], ['police', 3], ['driver', 8], ['construction', 8], ['electrician', 4], ['cook', 5], ['cashier', 9], ['sales', 7], ['designer', 2], ['doctor', 3], ['nurse', 4], ['factory', 5], ['mining-engineer', 1], ['miner', 2], ['researcher', 1]].map(([v, w]) => ({ value: v as string, weight: w as number })),
  city: [['teacher', 6], ['engineer', 4], ['accountant', 4], ['civil-servant', 6], ['police', 3], ['driver', 7], ['construction', 6], ['electrician', 4], ['cook', 4], ['cashier', 8], ['sales', 4], ['doctor', 2], ['nurse', 4], ['factory', 8], ['miner', 8], ['mining-engineer', 3]].map(([v, w]) => ({ value: v as string, weight: w as number })),
  aimagCentre: [['teacher', 8], ['civil-servant', 8], ['accountant', 3], ['police', 3], ['driver', 8], ['construction', 5], ['electrician', 3], ['cook', 4], ['cashier', 9], ['nurse', 5], ['doctor', 2], ['herder', 6], ['miner', 4]].map(([v, w]) => ({ value: v as string, weight: w as number })),
  soumCentre: [['teacher', 8], ['civil-servant', 6], ['driver', 6], ['cashier', 7], ['nurse', 4], ['herder', 22], ['cook', 3], ['electrician', 2], ['miner', 3]].map(([v, w]) => ({ value: v as string, weight: w as number })),
  countryside: [['herder', 80], ['teacher', 3], ['driver', 4], ['miner', 4], ['construction', 3]].map(([v, w]) => ({ value: v as string, weight: w as number })),
  urban: [['teacher', 6], ['engineer', 5], ['developer', 4], ['accountant', 5], ['civil-servant', 6], ['police', 3], ['driver', 7], ['construction', 7], ['electrician', 4], ['cook', 5], ['cashier', 9], ['sales', 7], ['designer', 3], ['doctor', 3], ['nurse', 5], ['factory', 8], ['researcher', 1], ['translator', 1]].map(([v, w]) => ({ value: v as string, weight: w as number })),
  rural: [['farmer', 40], ['teacher', 5], ['driver', 7], ['construction', 8], ['cashier', 6], ['factory', 8], ['nurse', 3], ['cook', 4], ['electrician', 3], ['miner', 2]].map(([v, w]) => ({ value: v as string, weight: w as number })),
}

const HOUSING: Record<Settlement, Weighted<Bilingual>> = {
  capital: [
    { value: { mn: 'Орон сууц', en: 'Apartment' }, weight: 40 },
    { value: { mn: 'Гэр хорооллын байшин', en: 'House in a ger district' }, weight: 35 },
    { value: { mn: 'Гэр хорооллын гэр', en: 'Ger in a ger district' }, weight: 25 },
  ],
  city: [
    { value: { mn: 'Орон сууц', en: 'Apartment' }, weight: 55 },
    { value: { mn: 'Хашаа байшин', en: 'Detached house' }, weight: 30 },
    { value: { mn: 'Гэр', en: 'Ger' }, weight: 15 },
  ],
  aimagCentre: [
    { value: { mn: 'Орон сууц', en: 'Apartment' }, weight: 30 },
    { value: { mn: 'Хашаа байшин', en: 'Detached house' }, weight: 40 },
    { value: { mn: 'Гэр', en: 'Ger' }, weight: 30 },
  ],
  soumCentre: [
    { value: { mn: 'Хашаа байшин', en: 'Detached house' }, weight: 45 },
    { value: { mn: 'Гэр', en: 'Ger' }, weight: 55 },
  ],
  countryside: [
    { value: { mn: 'Гэр (улирлын нүүдэлтэй)', en: 'Ger (moves with the seasons)' }, weight: 95 },
    { value: { mn: 'Өвөлжөөний байшин', en: 'Winter-camp house' }, weight: 5 },
  ],
  urban: [
    { value: { mn: 'Орон сууц', en: 'Apartment' }, weight: 60 },
    { value: { mn: 'Хувийн байшин', en: 'House' }, weight: 40 },
  ],
  rural: [
    { value: { mn: 'Хувийн байшин', en: 'House' }, weight: 80 },
    { value: { mn: 'Түрээсийн байр', en: 'Rented rooms' }, weight: 20 },
  ],
}

const ACCESS: Record<Settlement, number> = { capital: 80, city: 72, aimagCentre: 64, soumCentre: 55, countryside: 45, urban: 0, rural: 0 }

const GEO: Record<Settlement, Bilingual> = {
  capital: { mn: 'Нийслэл: өвөл хүйтэн, утаатай; ажил, сургууль ойр.', en: 'Capital: cold, smoggy winters; jobs and schools nearby.' },
  city: { mn: 'Аж үйлдвэрийн хот: уурхай, үйлдвэр ойр.', en: 'Industrial city: mines and factories nearby.' },
  aimagCentre: { mn: 'Аймгийн төв: эмнэлэг, ахлах сургуультай жижиг хот.', en: 'Aimag centre: a small town with a hospital and high school.' },
  soumCentre: { mn: 'Сумын төв: цөөн айл, сургууль, эмнэлэг; хот хол.', en: 'Soum centre: a few hundred families, a school and clinic; cities far away.' },
  countryside: { mn: 'Хөдөө: мал аж ахуй, улирлын нүүдэл, зудын эрсдэл.', en: 'Countryside: herding, seasonal moves and the risk of dzud winters.' },
  urban: { mn: 'Хот орчин: ажил, үйлчилгээ ойр, амьжиргаа өндөр.', en: 'Urban: jobs and services close, living costs higher.' },
  rural: { mn: 'Хөдөө орчин: газар тариалан, жижиг суурин.', en: 'Rural: farming and small towns.' },
}

/** Map GDP per capita (PPP) to a 0–100 access score. */
const gdpScore = (gdp: number) => clamp(25 + 55 * (Math.log(gdp / 3000) / Math.log(140000 / 3000)), 10, 90)

function pickCountry(r: Rng, setup: BirthSetup): Country {
  if (setup.mode === 'mongolia') return countryByIso('MNG')
  const drawn = r.weighted(COUNTRIES.map((c) => ({ value: c, weight: c.population * c.fertility })))
  return setup.country ? countryByIso(setup.country) : drawn
}

function pickPlace(r: Rng, country: Country, aimag?: string): { place: Place; aimagId?: string } {
  if (country.iso3 === 'MNG') {
    const drawn = r.weighted(AIMAGS.map((a) => ({ value: a, weight: a.population2020 })))
    const ag = (aimag && AIMAGS.find((a) => a.id === aimag)) || drawn
    if (ag.city) {
      return { aimagId: ag.id, place: { countryIso: 'MNG', name: ag.centre, region: ag.name, settlement: ag.id === 'ub' ? 'capital' : 'city' } }
    }
    const s = r.weighted([
      { value: 'aimagCentre' as const, weight: SETTLEMENT_SPLIT.aimagCentre },
      { value: 'soumCentre' as const, weight: SETTLEMENT_SPLIT.soumCentre },
      { value: 'countryside' as const, weight: SETTLEMENT_SPLIT.countryside },
    ])
    const name: Bilingual =
      s === 'aimagCentre' ? ag.centre : s === 'soumCentre' ? { mn: `${ag.name.mn} аймгийн сум`, en: `a soum in ${ag.name.en}` } : { mn: `${ag.name.mn} аймгийн хөдөө`, en: `the countryside of ${ag.name.en}` }
    return { aimagId: ag.id, place: { countryIso: 'MNG', name, region: ag.name, settlement: s } }
  }
  const urban = r.chance(country.urbanShare / 100)
  return {
    place: {
      countryIso: country.iso3,
      name: urban ? { mn: `${country.name.mn}, хот`, en: `a city in ${country.name.en}` } : { mn: `${country.name.mn}, хөдөө`, en: `rural ${country.name.en}` },
      region: country.name,
      settlement: urban ? 'urban' : 'rural',
    },
  }
}

function makeName(r: Rng, country: Country, gender: Gender, aimagId: string | undefined, engineVersion: number) {
  if (country.iso3 === 'MNG') {
    const kazakh = aimagId === 'bayanolgii' && r.chance(0.8)
    const pool = kazakh ? KAZAKH_MN : mongolianPool(engineVersion)
    const given = r.pick(gender === 'female' ? pool.female : pool.male)
    const father = r.pick(pool.male)
    return { givenName: given, familyName: '', patronymic: father, displayName: `${father.charAt(0)}. ${given}` }
  }
  const pool = WORLD_NAMES[country.iso3]
  const given = r.pick(gender === 'female' ? pool.female : pool.male)
  let family = r.pick(pool.family)
  if (gender === 'female' && pool.femaleFamilySuffix) family += pool.femaleFamilySuffix
  return { givenName: given, familyName: family, displayName: country.familyNameFirst ? `${family} ${given}` : `${given} ${family}` }
}

function makeParent(r: Rng, role: Parent['role'], settlement: Settlement, iso3: string): Parent {
  const jobs = PARENT_JOBS[settlement].filter((j) => {
    const o = occupationById(j.value)
    return !o.only || o.only === iso3
  })
  const occupationId = r.weighted(jobs)
  const o = OCCUPATIONS.find((x) => x.id === occupationId)!
  const eduLevel = Math.min(4, o.minEdu + (r.chance(0.2) ? 1 : 0))
  return { role, occupationId, eduLevel, age: r.int(20, 38) }
}

export function generateCharacter(seed: string, setup: BirthSetup, engineVersion: number = ENGINE_VERSION): Character {
  const r = Rng.from(seed, 'birth')
  const country = pickCountry(r, setup)
  const { place, aimagId } = pickPlace(r, country, setup.aimag)
  const gender: Gender =
    setup.gender === 'random' ? (r.chance(country.sexRatioAtBirth / (100 + country.sexRatioAtBirth)) ? 'male' : 'female') : setup.gender
  const decade = setup.decade === 'random' ? r.pick([1980, 1990, 2000, 2010]) : DECADE_START[setup.decade]
  // The decade draw still happens so the rest of the seed lines up; every life is now born in BIRTH_YEAR (engine v6).
  void (decade + r.int(0, 9))
  const birthYear = setup.birthYear ?? BIRTH_YEAR
  const month = r.int(1, 12)
  const day = r.int(1, month === 2 ? 28 : [4, 6, 9, 11].includes(month) ? 30 : 31)
  const birthDate = `${birthYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const structure = r.weighted([
    { value: 'two-parent' as const, weight: 78 },
    { value: 'single-mother' as const, weight: 14 },
    { value: 'extended' as const, weight: 8 },
  ])
  const mother = makeParent(r, 'mother', place.settlement, country.iso3)
  const father = structure === 'single-mother' ? null : makeParent(r, 'father', place.settlement, country.iso3)
  // Siblings ~ around fertility − 1, never negative.
  let siblings = 0
  const meanSib = Math.max(0, country.fertility - 1)
  for (let i = 0; i < 8; i++) if (r.chance(meanSib / 8)) siblings++

  // Household income: parents' wages × a persistent household factor that ignores settlement.
  const W = averageMonthlyWage(country.iso3)
  const factor = Math.exp(r.normal(0, 0.45))
  const parentPay = (p: Parent | null) => (p ? W * occupationById(p.occupationId).wage * (r.chance(0.85) ? 1 : 0) : 0)
  let household = (parentPay(mother) + parentPay(father)) * factor
  if (structure === 'extended') household += W * 0.4 * factor
  if ([mother, father].some((p) => p?.occupationId === 'herder')) household *= 1.15 // in-kind food and livestock
  household = Math.max(household, W * 0.25)
  const perPerson = household / (2 + siblings + (structure === 'two-parent' ? 0 : -0.5))
  // Percentile against a reference log-normal: median per person ≈ 0.45 W, σ ≈ 0.75 (assumption).
  const z = Math.log(perPerson / (0.45 * W)) / 0.75
  const incomePercentile = clamp(Math.round(100 * (0.5 * (1 + erf(z / Math.SQRT2)))), 1, 99)
  const economic = incomePercentile < 25 ? 'struggling' : incomePercentile < 55 ? 'modest' : incomePercentile < 85 ? 'comfortable' : 'affluent'

  let housingWeights = HOUSING[place.settlement]
  if (incomePercentile > 60 && (place.settlement === 'capital' || place.settlement === 'city'))
    housingWeights = housingWeights.map((h) => ({ ...h, weight: h.value.en === 'Apartment' ? h.weight * 2 : h.weight }))
  const housing = r.weighted(housingWeights)

  const isMN = country.iso3 === 'MNG'
  const base = isMN ? ACCESS[place.settlement] : gdpScore(country.gdpPppPerCapita) + (place.settlement === 'urban' ? 6 : -8)
  const educationAccess = Math.round(clamp(base + r.normal(0, 6), 5, 98))
  const healthBase = isMN ? ACCESS[place.settlement] - 4 : clamp(20 + (country.lifeExpectancy - 50) * 2, 10, 95) + (place.settlement === 'urban' ? 4 : -6)
  const healthcareAccess = Math.round(clamp(healthBase + r.normal(0, 6), 5, 98))

  let health = Math.round(clamp(r.normal(80, 7), 55, 98))
  let healthNote: Bilingual | undefined
  if (r.chance(0.05)) {
    health = Math.round(clamp(health - r.int(12, 22), 40, 90))
    healthNote = { mn: 'Бага наснаасаа байнгын эмчилгээ, хяналт шаардсан эрүүл мэндийн байдалтай.', en: 'Has a health condition that needs regular care from early childhood.' }
  }
  const familySupport = Math.round(clamp(r.normal(66, 14), 15, 98)) // deliberately independent of wealth
  const familyResources = incomePercentile
  const opportunity = Math.round(clamp(0.45 * educationAccess + 0.35 * familyResources + 0.2 * familySupport + r.normal(0, 5), 5, 98))
  const environment = Math.round(clamp((educationAccess + healthcareAccess) / 2 + r.normal(0, 5), 5, 98))

  const name = makeName(r, country, gender, aimagId, engineVersion)
  const why: Bilingual[] = [
    isMN
      ? { mn: `Төрсөн аймаг/хот (${place.region?.mn ?? ''}) нь 2020 оны тооллогын хүн амаар жинлэгдэж сонгогдсон.`, en: `The chance of being born in ${place.region?.en ?? ''} follows its 2020 census population.` }
      : { mn: `Төрсөн улс (${country.name.mn}) нь хүн ам, төрөлтөөр жинлэгдэж сонгогдсон.`, en: `The chance of being born in ${country.name.en} is weighted by population and fertility.` },
    {
      mn: `Гэр бүлийн орлого: эцэг эхийн ажил, хувийн хэлбэлзлээс хамаарсан ${incomePercentile}-р хувь.`,
      en: `Household income: ${ordinal(incomePercentile)} percentile, from parents’ jobs and a personal factor.`,
    },
    {
      mn: 'Гэр бүлийн дэмжлэг нь орлогоос хамааралгүй тодорхойлогдсон: мөнгө ба халамж нэг зүйл биш.',
      en: 'Family support was drawn independently of income: money and care are not the same thing.',
    },
  ]

  return {
    seed,
    engineVersion,
    setup,
    identity: {
      ...name,
      gender,
      birthDate,
      birthYear,
      birthplace: place,
      nationality: isMN ? { mn: 'Монгол', en: 'Mongolian' } : country.name,
    },
    family: { mother, father, structure, siblings, householdIncomeMonthly: Math.round(household), incomePercentile, economic },
    environment: { housing, educationAccess, healthcareAccess, geography: isMN ? GEO[place.settlement] : GEO[place.settlement] },
    start: { familyResources, health, opportunity, familySupport, environment, healthNote },
    personality: drawPersonality(seed),
    money: moneyFor(country.iso3),
    why,
  }
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

/** Abramowitz–Stegun erf approximation. */
function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return x >= 0 ? y : -y
}
