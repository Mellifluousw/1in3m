import type { Personality } from './character/personality'
import type { Bilingual } from '../types/provenance'
import type { SkillId } from '../data/occupations/occupations'
import type { Kinship } from './family/kin'

export type { Bilingual, SkillId }

/** Bump when rules change in a way that changes outcomes. Saved lives keep their version. */
export const ENGINE_VERSION = 13
/**
 * Rule sets this build can still replay exactly. New rules are switched on by the life's own engine version
 * (`rulesV7` etc.), so a life started under v6 keeps playing by v6 rules after an update.
 */
export const SUPPORTED_ENGINE_VERSIONS = [6, 7, 8, 9, 10, 11, 12, 13] as const
export const isSupportedVersion = (v: number) => (SUPPORTED_ENGINE_VERSIONS as readonly number[]).includes(v)

export type SimMode = 'mongolia' | 'world'
export type GenderPref = 'random' | 'female' | 'male'
export type DecadePref = 'random' | '1980' | '1990' | '2000' | '2010'
export type Realism = 'realistic' | 'balanced'

export interface BirthSetup {
  version: 1
  mode: SimMode
  gender: GenderPref
  decade: DecadePref
  realism: Realism
  /** Replay: be born in this country (world mode). The usual draw still happens, so the rest of the seed lines up. */
  country?: string
  /** Replay: be born in this year. */
  birthYear?: number
  /** Same-second peers (roadmap Phase 5): be born in this Mongolian aimag. The usual draw still happens. */
  aimag?: string
}

export type Gender = 'female' | 'male'
export type Settlement = 'capital' | 'city' | 'aimagCentre' | 'soumCentre' | 'countryside' | 'urban' | 'rural'

export interface Place {
  countryIso: string
  name: Bilingual
  region?: Bilingual
  settlement: Settlement
}

export interface Money {
  /** Currency the engine counts in. All engine values are REAL (2025 prices) in this unit. */
  code: string
  symbol: string
  label: Bilingual
}

export interface Parent {
  role: 'mother' | 'father'
  occupationId: string
  eduLevel: number
  age: number
}

export interface Character {
  seed: string
  engineVersion: number
  setup: BirthSetup
  identity: {
    givenName: string
    familyName: string
    /** Mongolian: father's given name (овог) shown as an initial. */
    patronymic?: string
    displayName: string
    gender: Gender
    birthDate: string
    birthYear: number
    birthplace: Place
    nationality: Bilingual
  }
  family: {
    mother: Parent
    father: Parent | null
    structure: 'two-parent' | 'single-mother' | 'extended'
    siblings: number
    householdIncomeMonthly: number
    incomePercentile: number
    economic: 'struggling' | 'modest' | 'comfortable' | 'affluent'
  }
  environment: {
    housing: Bilingual
    educationAccess: number
    healthcareAccess: number
    geography: Bilingual
  }
  start: {
    familyResources: number
    health: number
    opportunity: number
    familySupport: number
    environment: number
    /** A gentle, non-graphic starting health note, if any. */
    healthNote?: Bilingual
  }
  /** Big Five traits, 0–100 (engine v5). */
  personality: Personality
  money: Money
  /** Plain-language reasons for the starting point. */
  why: Bilingual[]
}

export type Stage = 'early' | 'child' | 'teen' | 'young' | 'career' | 'established' | 'later' | 'retired'

export interface LifeState {
  age: number
  year: number
  alive: boolean
  location: Place
  stage: Stage
  health: number
  happiness: number
  education: number
  relationships: number
  career: number
  skills: Record<SkillId, number>
  /** 0 none, 1 secondary, 2 vocational, 3 bachelor, 4 master+. */
  eduLevel: number
  studying: null | 'school' | 'vocational' | 'university' | 'masters' | 'abroad'
  studyYearsLeft: number
  examScore?: number
  focus?: SkillId
  job: null | { occupationId: string; years: number; abroad?: boolean }
  everEmployed: boolean
  unemployedYears: number
  business: null | { value: number; years: number }
  retired: boolean
  partner: boolean
  married: boolean
  children: number
  livingWithParents: boolean
  /** Persistent personal earnings factor (talent, luck, connections), drawn at birth. */
  earningsFactor: number
  /** Fraction of disposable income the character tries to save. */
  saveRate: number
  /** Share of savings in risky investments. */
  riskShare: number
  /** Take-home income per month (after employee income tax and social insurance). */
  income: number
  /** Wage before deductions per month (job only). */
  grossWage: number
  /** Deductions from the wage per month: personal income tax and employee social insurance. */
  tax: { income: number; social: number }
  expenses: number
  breakdown: Record<'housing' | 'food' | 'transport' | 'education' | 'health' | 'other' | 'family' | 'debt', number> & { insurance?: number; recurring?: number }
  cash: number
  investments: number
  property: number
  car: number
  debt: number
  netWorth: number
  /** Price level relative to 2025 (for nominal display). */
  priceIndex: number
  inflation: number
  supportingParents: boolean
  /** Current studies are paid by a scholarship. */
  scholarship?: boolean
  /** Named family members who age, fall ill and pass away. */
  kin: Kinship
  /** Keys of story texts this life has already told (engine/simulation/texts.ts). */
  usedTexts: string[]
  /** Missed the university threshold at 18 and may retake the exam at 19. */
  retake?: boolean
  /** Studying on the state teacher-training grant: a teaching job and rural service follow. */
  teacherTrack?: boolean
  /** Age until which a teacher-grant graduate serves in a rural school. */
  serviceUntil?: number
  /** Chose to work abroad; the destination is chosen next (engine v5). */
  planAbroad?: 'work'
  /** Age they moved abroad; cleared when they settle or return. */
  abroadSince?: number
  /** Chose to stay abroad for good. */
  settledAbroad?: boolean
  // ——— engine v7: careers and personal money ———
  employment?: Employment
  careerHistory?: CareerEntry[]
  lifestyle?: Lifestyle
  yearFocus?: YearFocus
  /** Age when each thing was bought (phone, computer); cars and homes keep their value in `car` / `property`. */
  owned?: { phone?: number; computer?: number }
  /** Part of `debt` that is a consumer loan (higher interest). */
  consumerDebt?: number
  /** Unemployment benefit still to be paid, in months, and its monthly amount. */
  benefit?: { months: number; monthly: number }
  /** Last job's level, so a new job can start a step below it. */
  lastLevel?: number
  /** Business type (v7). */
  businessKind?: BusinessKind
  // ——— engine v9: the player's own budget, savings mix, insurance and yearly spending ———
  budget?: import('./finance/budget').Budget
  mix?: import('./finance/budget').Mix
  insurance?: import('./finance/budget').Cover
  recurring?: import('./finance/budget').RecurringId[]
  /** This year's money flows so far (filled by the year's money step; the record adds the rest). */
  flows?: import('./finance/budget').Flow[]
  // ——— engine v10: what the recurring characters remember and how far they trust you ———
  talks?: import('./dialogue/cast').Talks
  // ——— engine v11: safety and quality ———
  /** Age of the character's last childhood health event (illness, smog, broken arm): at most one every 3 years. */
  lastKidHealth?: number
  /** How many partners the character has met. */
  partnersMet?: number
  // ——— engine v13: dating ———
  /** The teenage crush who said yes at 16, remembered so the character can get back in touch later. */
  firstLove?: string
  /** The character already tried to get back in touch with their first love. */
  firstLoveTried?: boolean
  /** "Not now": no chance meetings up to and including this age. */
  notLookingUntil?: number
}

export type BusinessKind = 'shop' | 'cafe' | 'online' | 'construction' | 'camp'

export type Lifestyle = 'thrifty' | 'normal' | 'comfortable'
/** What the character puts first this year (engine v7). Changeable at any time; no question needed. */
export type YearFocus = 'work' | 'balance' | 'family' | 'health' | 'growth' | 'hobby'

/** The current job in detail (engine v7). `s.job` stays the short form the older rules use. */
export interface Employment {
  occupationId: string
  employer: Bilingual
  /** 0 junior, 1 specialist, 2 senior, 3 lead, 4 manager. */
  level: number
  /** Gross monthly pay at the economy's normal level, real terms. */
  pay: number
  since: number
  /** Age of the last promotion or start, for the time-in-level rule. */
  levelSince: number
}

export interface CareerEntry {
  kind: 'job' | 'business'
  occupationId: string
  employer: Bilingual
  level: number
  from: number
  to?: number
  end?: 'promoted' | 'moved' | 'laidoff' | 'quit' | 'closed' | 'retired' | 'study' | 'abroad' | 'business'
  /** Last gross monthly pay (job) or business value (business). */
  pay: number
}

export interface EventRecord {
  id: string
  category: 'education' | 'career' | 'finance' | 'lifestyle' | 'health' | 'family' | 'world' | 'decision' | 'milestone'
  title: Bilingual
  text: Bilingual
  why: Bilingual[]
  important?: boolean
}

export interface YearRecord {
  age: number
  year: number
  place: Bilingual
  activity: Bilingual
  occupation?: Bilingual
  incomeMonthly: number
  /** Wage before tax and social insurance (engine v3+). */
  grossMonthly?: number
  netWorth: number
  priceIndex: number
  health: number
  happiness: number
  education: number
  relationships: number
  career: number
  events: EventRecord[]
  /** Engine v7: employer this year. */
  employer?: Bilingual
  /** Money for the year: monthly take-home and spending, and end-of-year savings and debt. */
  fin?: { income: number; expenses: number; savings: number; debt: number }
  /** Engine v9: why net worth changed this year, by cause. Sums exactly to the change since last year. */
  flows?: import('./finance/budget').Flow[]
}

export interface DecisionOption {
  id: string
  label: Bilingual
  hint: Bilingual
  /** Dialogue (engine v10): what the other person answers. */
  reply?: Bilingual
  /** Never chosen automatically (safety guard: harsh or hurtful options, if any are ever added). */
  harsh?: true
  /** Engine v13: the character picks this on their own only rarely (e.g. ending a happy relationship). */
  rare?: true
}

/** One line of a dialogue scene: the other person speaking, or a short stage note. */
export interface TalkLine {
  who: 'them' | 'narr'
  text: Bilingual
}

export interface TalkMeta {
  cast: string
  name: string
  role: Bilingual
  lines: TalkLine[]
}

export interface DecisionPrompt {
  id: string
  age: number
  title: Bilingual
  text: Bilingual
  options: DecisionOption[]
  /** Dialogue scene (engine v10): who speaks and what they say. */
  talk?: TalkMeta
}

export interface RecordedDecision {
  age: number
  decisionId: string
  optionId: string
  /** The character chose on their own (a small decision while the player only answers big ones). */
  auto?: true
}

export interface Life {
  character: Character
  state: LifeState
  records: YearRecord[]
  decisions: RecordedDecision[]
  pending: DecisionPrompt | null
  /** Events already produced for the current (not yet closed) year, e.g. decision outcomes. */
  carry: EventRecord[]
  deathYear?: number
}
