import { countryByIso, INDICATORS } from '../../data/countries/countries'
import { MN_ECONOMY } from '../../data/mongolia/places'
import { averageMonthlyWage, ASSUMPTIONS } from '../finance/economy'
import type { Bilingual, BirthSetup, Life } from '../types'

/**
 * A finished life set beside its birth country's sourced averages. Every average carries its source;
 * every place where the life's own number is an approximation says so in `note`.
 */
export interface Benchmark {
  id: 'lifespan' | 'schooling' | 'children' | 'wage'
  label: Bilingual
  you: number
  average: number
  unit: Bilingual
  /** You minus average, signed, for a "more / less" word. */
  diff: number
  source: { name: string; url: string; year?: number }
  note: Bilingual
}

const b = (mn: string, en: string): Bilingual => ({ mn, en })

/**
 * Approximate years in formal education by highest level reached. MODEL ASSUMPTION:
 * 12 years of school (Mongolia's 12-year system), +2.5 vocational, +4 bachelor, +2 master.
 * Level 0 = left school early: school years actually lived (from age 6), capped at 9.
 */
export const SCHOOL_YEARS = [NaN, 12, 14.5, 16, 18] as const

export function schoolingYears(life: Life): number {
  const s = life.state
  if (s.eduLevel >= 1) return SCHOOL_YEARS[s.eduLevel]
  return Math.max(0, Math.min(9, s.age - 6))
}

const median = (xs: number[]) => {
  if (!xs.length) return 0
  const a = [...xs].sort((x, y) => x - y)
  const m = a.length >> 1
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

/** Median monthly wage before tax over the years with a wage, in the engine's money unit (real, 2025 prices). */
export function medianWage(life: Life): number {
  return median(life.records.map((r) => r.grossMonthly ?? 0).filter((w) => w > 0))
}

export function benchmarks(life: Life): Benchmark[] {
  const iso = life.character.identity.birthplace.countryIso
  const c = countryByIso(iso)
  const s = life.state
  const out: Benchmark[] = [
    {
      id: 'lifespan',
      label: b('Насласан нас', 'Years lived'),
      you: s.age,
      average: c.lifeExpectancy,
      unit: INDICATORS.lifeExpectancy.unit,
      diff: s.age - c.lifeExpectancy,
      source: { ...INDICATORS.lifeExpectancy.source, year: INDICATORS.lifeExpectancy.dataYear },
      note: b(
        'Дундаж нь тухайн жилд төрсөн хүүхдийн хүлээгдэж буй наслалт. Энэ нь нэг хүний хувь заяа биш, дундаж.',
        'The average is life expectancy at birth for that data year. It is an average, not anyone’s fate.',
      ),
    },
    {
      id: 'schooling',
      label: b('Сурсан жил', 'Years in education'),
      you: schoolingYears(life),
      average: c.facts.schooling,
      unit: INDICATORS.schooling.unit,
      diff: schoolingYears(life) - c.facts.schooling,
      source: { ...INDICATORS.schooling.source, year: INDICATORS.schooling.dataYear },
      note: b(
        'Таны тоо ойролцоо: дунд сургууль 12, МСҮТ +2.5, бакалавр +4, магистр +2 жил гэж тооцов (загварын таамаглал).',
        'Your number is approximate: school 12 years, vocational +2.5, bachelor +4, master +2 (model assumption).',
      ),
    },
  ]
  if (s.age >= 45) {
    out.push({
      id: 'children',
      label: b('Хүүхэд', 'Children'),
      you: s.children,
      average: c.fertility,
      unit: INDICATORS.fertility.unit,
      diff: s.children - c.fertility,
      source: { ...INDICATORS.fertility.source, year: INDICATORS.fertility.dataYear },
      note: b(
        'Дундаж нь нэг эмэгтэйд ногдох төрөлт (нэгтгэсэн коэффициент). Хүүхэдгүй байх нь ч бүрэн амьдрал.',
        'The average is births per woman (total fertility rate). A life without children is a full life too.',
      ),
    })
  }
  const wage = medianWage(life)
  if (wage > 0) {
    const avg = averageMonthlyWage(iso)
    out.push({
      id: 'wage',
      label: b('Цалин (дундаж утга, татварын өмнө)', 'Wage (median, before tax)'),
      you: wage / avg,
      average: 1,
      unit: b('× улсын дундаж цалин', '× national average wage'),
      diff: wage / avg - 1,
      source:
        iso === 'MNG'
          ? { name: MN_ECONOMY.averageMonthlyWage.source.name, url: MN_ECONOMY.averageMonthlyWage.source.url }
          : { ...INDICATORS.gdpPppPerCapita.source, year: INDICATORS.gdpPppPerCapita.dataYear },
      note:
        iso === 'MNG'
          ? b('Ажилласан жилүүдийн дундаж (медиан) цалинг 2025 оны үнээр ҮСХ-ны дундаж цалинтай харьцуулав. Гадаадад ажилласан жил ч орно.', 'Median wage over working years, at 2025 prices, against the NSO average wage. Years abroad count too.')
          : b(
              `Улсын дундаж цалинг нэг хүнд ногдох ДНБ-ий ${Math.round(ASSUMPTIONS.worldWageShareOfGdp * 100)}% гэж тооцов (загварын таамаглал).`,
              `National average wage taken as ${Math.round(ASSUMPTIONS.worldWageShareOfGdp * 100)}% of GDP per capita (model assumption).`,
            ),
    })
  }
  return out
}

/** Replay setups. "Another country" keeps the seed, year and sex, so only the birthplace changes. */
export function sameLifeSetup(life: Life): BirthSetup {
  return life.character.setup
}

export function otherCountrySetup(life: Life, iso3: string): BirthSetup {
  const id = life.character.identity
  return { ...life.character.setup, mode: 'world', country: iso3, birthYear: id.birthYear, gender: id.gender }
}
