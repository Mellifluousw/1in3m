import { countryByIso } from '../../data/countries/countries'
import { averageMonthlyWage, economyYear, type EconomyYear } from '../finance/economy'
import type { Rng } from '../rng/rng'
import type { Bilingual, Character, LifeState, RecordedDecision } from '../types'

export const b = (mn: string, en: string): Bilingual => ({ mn, en })

export interface Ctx {
  ch: Character
  seed: string
  econ: EconomyYear
  /** Average monthly wage where the character lives, in the engine's money unit. */
  W: number
  home: string
  balanced: boolean
  decisions: RecordedDecision[]
}

/**
 * Average wage at the current location expressed in the HOME money unit:
 * abroad, wages scale by the ratio of GDP per capita (PPP). MODEL ASSUMPTION.
 */
export function wageAt(ch: Character, iso3: string): number {
  const home = ch.identity.birthplace.countryIso
  const Wh = averageMonthlyWage(home)
  if (iso3 === home) return Wh
  return Wh * (countryByIso(iso3).gdpPppPerCapita / countryByIso(home).gdpPppPerCapita)
}

export function makeCtx(ch: Character, s: LifeState, decisions: RecordedDecision[]): Ctx {
  return {
    ch,
    seed: ch.seed,
    econ: economyYear(ch.seed, s.location.countryIso, s.year),
    W: wageAt(ch, s.location.countryIso),
    home: ch.identity.birthplace.countryIso,
    balanced: ch.setup.realism === 'balanced',
    decisions,
  }
}

export const isMongolia = (ctx: Ctx) => ctx.home === 'MNG'
/** Careers, budgets and player actions (engine v7) apply only to lives started under v7 or later. */
export const rulesV7 = (ctx: Pick<Ctx, 'ch'>) => ctx.ch.engineVersion >= 7
/** Family, children and partner as people (engine v8). */
export const rulesV8 = (ctx: Pick<Ctx, 'ch'>) => ctx.ch.engineVersion >= 8
export const rulesV9 = (ctx: Pick<Ctx, 'ch'>) => ctx.ch.engineVersion >= 9
/** Dialogue with recurring characters (engine v10). */
export const rulesV10 = (ctx: Pick<Ctx, 'ch'>) => ctx.ch.engineVersion >= 10
/** Safety and quality rules (engine v11): no repeated loops or texts, calmer childhood illness. */
export const rulesV11 = (ctx: Pick<Ctx, 'ch'>) => ctx.ch.engineVersion >= 11
/** Dating as a choice (engine v13): look for someone, a one-year check-in, gentle break-ups. */
export const rulesV13 = (ctx: Pick<Ctx, 'ch'>) => ctx.ch.engineVersion >= 13
export const decided = (ctx: Ctx, id: string) => ctx.decisions.find((d) => d.decisionId === id)
export type { Rng }
