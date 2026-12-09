import { US_DEFLATOR_2021_TO_2025, countryByIso } from '../../data/countries/countries'
import { MN_ECONOMY } from '../../data/mongolia/places'
import { Rng } from '../rng/rng'
import type { Bilingual, Money } from '../types'

/**
 * Economy anchors. Mongolia counts in MNT at 2025 prices, anchored to the NSO average wage.
 * World mode counts in each country's own currency at 2025 prices:
 * GDP per capita (2021 international $) × US deflator 2021→2025 × PPP factor for private consumption (2025).
 */
export const ASSUMPTIONS = {
  /** World mode: average wage ≈ 60% of GDP per capita (PPP). Labour-share style approximation. */
  worldWageShareOfGdp: 0.6,
  /** World mode inflation spread, percentage points (assumption). Centre comes from sourced data. */
  worldInflationSd: 2,
  mnInflationSd: 4,
  recessionChance: 0.1,
  boomChance: 0.08,
} as const

const CURRENCY_NAMES: Record<string, Bilingual> = {
  KRW: { mn: 'вон', en: 'won' }, JPY: { mn: 'иен', en: 'yen' }, CNY: { mn: 'юань', en: 'yuan' }, USD: { mn: 'ам. доллар', en: 'US dollars' },
  GBP: { mn: 'фунт стерлинг', en: 'pounds' }, EUR: { mn: 'евро', en: 'euros' }, AUD: { mn: 'австрали доллар', en: 'Australian dollars' },
  CAD: { mn: 'канад доллар', en: 'Canadian dollars' }, INR: { mn: 'рупи', en: 'rupees' }, RUB: { mn: 'рубль', en: 'roubles' },
  KZT: { mn: 'тэнгэ', en: 'tenge' }, THB: { mn: 'бат', en: 'baht' }, SGD: { mn: 'сингапур доллар', en: 'Singapore dollars' },
  VND: { mn: 'донг', en: 'dong' }, BRL: { mn: 'реал', en: 'reais' }, NGN: { mn: 'найра', en: 'naira' },
  SEK: { mn: 'швед крон', en: 'Swedish kronor' }, NOK: { mn: 'норвеги крон', en: 'Norwegian kroner' },
}

export function moneyFor(iso3: string): Money {
  if (iso3 === 'MNG') return { code: 'MNT', symbol: '₮', label: { mn: 'төгрөг, 2025 оны үнээр', en: 'tugrik, 2025 prices' } }
  const c = countryByIso(iso3)
  const n = CURRENCY_NAMES[c.currency.code] ?? { mn: c.currency.code, en: c.currency.code }
  return { code: c.currency.code, symbol: c.currency.symbol, label: { mn: `${n.mn}, 2025 оны үнээр`, en: `${n.en}, 2025 prices` } }
}

/** One 2021 international $ expressed in the country's currency at 2025 prices. */
export const localPerIntl2021 = (iso3: string) => US_DEFLATOR_2021_TO_2025 * countryByIso(iso3).facts.pppPrivate

/** Average monthly wage in the engine's unit (home currency, 2025 prices). */
export function averageMonthlyWage(iso3: string): number {
  if (iso3 === 'MNG') return MN_ECONOMY.averageMonthlyWage.value
  return (countryByIso(iso3).gdpPppPerCapita * ASSUMPTIONS.worldWageShareOfGdp * localPerIntl2021(iso3)) / 12
}

/** Inflation centre: Mongolia's long-run NSO average; elsewhere the mean of the 2015 and 2024 CPI values. */
export function inflationCentre(iso3: string): number {
  if (iso3 === 'MNG') return MN_ECONOMY.inflationLongRunAvg.value
  const f = countryByIso(iso3).facts
  return (f.inflation2015 + f.inflation2024) / 2
}

export interface EconomyYear {
  inflation: number
  /** Multiplier on wages and hiring this year. */
  cycle: number
  recession: boolean
  boom: boolean
}

/** Country-level economy for a calendar year, deterministic per (seed, country, year). */
export function economyYear(seed: string, iso3: string, year: number): EconomyYear {
  const r = Rng.from(seed, 'economy', iso3, year)
  const recession = r.chance(ASSUMPTIONS.recessionChance)
  const boom = !recession && r.chance(ASSUMPTIONS.boomChance)
  const mean = inflationCentre(iso3)
  const sd = iso3 === 'MNG' ? ASSUMPTIONS.mnInflationSd : ASSUMPTIONS.worldInflationSd + Math.abs(mean) / 4
  const inflation = Math.max(-1, r.normal(mean + (recession ? 2 : 0), sd))
  const cycle = recession ? 0.92 : boom ? 1.06 : 1 + r.normal(0, 0.015)
  return { inflation, cycle, recession, boom }
}

/** Price level relative to 2025 for any year (simulated path, = 1 in 2025). */
export function priceIndex(seed: string, iso3: string, year: number): number {
  let p = 1
  if (year >= 2025) for (let y = 2026; y <= year; y++) p *= 1 + economyYear(seed, iso3, y).inflation / 100
  else for (let y = 2025; y > year; y--) p /= 1 + economyYear(seed, iso3, y).inflation / 100
  return p
}
