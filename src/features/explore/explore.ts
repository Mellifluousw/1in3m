import { COUNTRIES, countryByIso } from '../../data/countries/countries'
import { UNEMPLOYMENT } from '../../data/sources/labour'
import { taxRule } from '../../data/sources/tax'
import { averageMonthlyWage } from '../../engine/finance/economy'
import { payslip } from '../../engine/finance/tax'

/** One country, as the Explorer shows it. Every number comes from the sourced data the engine uses. */
export interface CountryProfile {
  iso3: string
  lifeExpectancy: number
  schooling: number
  fertility: number
  unemployment: number
  lifeSatisfaction: number
  /** Model average wage per month, local currency at 2025 prices. */
  wage: number
  /** Share of the average wage kept after employee income tax and social insurance (0–1), 2026 rules. */
  takeHome: number
  taxSources: { name: string; url: string }[]
}

export function countryProfile(iso3: string, year = 2026): CountryProfile {
  const c = countryByIso(iso3)
  const wage = averageMonthlyWage(iso3)
  const t = payslip(iso3, wage, wage, year)
  return {
    iso3,
    lifeExpectancy: c.lifeExpectancy,
    schooling: c.facts.schooling,
    fertility: c.fertility,
    unemployment: UNEMPLOYMENT[iso3],
    lifeSatisfaction: c.facts.lifeSatisfaction,
    wage,
    takeHome: 1 - (t.income + t.social) / wage,
    taxSources: taxRule(iso3).sources,
  }
}

/** Countries sorted by name in the current language, Mongolia first (Mongolia mode is the home of 1in3M). */
export function explorerOrder(lang: 'mn' | 'en'): string[] {
  return [...COUNTRIES].sort((a, b) => (a.iso3 === 'MNG' ? -1 : b.iso3 === 'MNG' ? 1 : a.name[lang].localeCompare(b.name[lang]))).map((c) => c.iso3)
}
