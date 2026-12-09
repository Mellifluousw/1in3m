import { describe, expect, it } from 'vitest'
import { COUNTRIES, countryByIso } from '../../data/countries/countries'
import { countryProfile, explorerOrder } from './explore'

describe('Country Explorer', () => {
  it('shows every country from the same sourced numbers the engine uses', () => {
    for (const c of COUNTRIES) {
      const p = countryProfile(c.iso3)
      expect(p.lifeExpectancy).toBe(countryByIso(c.iso3).lifeExpectancy)
      expect(p.unemployment).toBeGreaterThan(0)
      expect(p.takeHome).toBeGreaterThan(0.5)
      expect(p.takeHome).toBeLessThanOrEqual(1)
      expect(p.taxSources.length).toBeGreaterThan(0)
      expect(p.wage).toBeGreaterThan(0)
    }
  })
  it('lists Mongolia first, then the rest by name', () => {
    const o = explorerOrder('en')
    expect(o[0]).toBe('MNG')
    expect(o.length).toBe(COUNTRIES.length)
    const names = o.slice(1).map((i) => countryByIso(i).name.en)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })
  it('Mongolia keeps the ХХОАТ and НДШ take-home: 11.5% social insurance, then 10% tax', () => {
    const p = countryProfile('MNG', 2026)
    expect(p.takeHome).toBeCloseTo(1 - 0.115 - 0.885 * 0.1, 2)
  })
})
