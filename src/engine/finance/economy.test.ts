import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../../data/countries/countries'
import { formatMoney } from '../../utils/money'
import { averageMonthlyWage, inflationCentre, localPerIntl2021, moneyFor } from './economy'

describe('local currencies', () => {
  it('every country has a currency, a positive wage and an inflation centre', () => {
    for (const c of COUNTRIES) {
      const m = moneyFor(c.iso3)
      expect(m.code).toBe(c.currency.code)
      expect(averageMonthlyWage(c.iso3)).toBeGreaterThan(0)
      expect(Number.isFinite(inflationCentre(c.iso3))).toBe(true)
    }
  })

  it('Mongolia stays anchored to the NSO wage in tugrik', () => {
    expect(moneyFor('MNG').code).toBe('MNT')
    expect(averageMonthlyWage('MNG')).toBe(3026600)
  })

  it('US wages convert 1:1 apart from the deflator, and purchasing power matches across currencies', () => {
    expect(localPerIntl2021('USA')).toBeCloseTo(128.885 / 110.13, 6)
    // Same real income in intl $ → wage ratio equals GDP ratio after removing the PPP factor.
    const usa = averageMonthlyWage('USA') / localPerIntl2021('USA')
    const jpn = averageMonthlyWage('JPN') / localPerIntl2021('JPN')
    const gdp = COUNTRIES.find((c) => c.iso3 === 'JPN')!.gdpPppPerCapita / COUNTRIES.find((c) => c.iso3 === 'USA')!.gdpPppPerCapita
    expect(jpn / usa).toBeCloseTo(gdp, 6)
  })

  it('formats local symbols', () => {
    expect(formatMoney(2_500_000, moneyFor('KOR'), 'en')).toBe('₩2.5 million')
    expect(formatMoney(25_000, moneyFor('SWE'), 'en')).toMatch(/25,000 kr$/)
    expect(formatMoney(1234, moneyFor('GBR'), 'en')).toBe('£1,234')
  })
})
