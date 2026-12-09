import { describe, expect, it } from 'vitest'
import { ALL_STATISTICS, PEOPLE_PER_MONGOLIAN } from './statistics'

const DATE = /^\d{4}-\d{2}-\d{2}$/

describe('statistics provenance', () => {
  it.each(ALL_STATISTICS.map((s) => [s.id, s] as const))('%s has complete provenance', (_id, s) => {
    expect(Number.isFinite(s.value)).toBe(true)
    expect(s.source.name.length).toBeGreaterThan(3)
    expect(s.source.url).toMatch(/^(https:\/\/|#)/)
    expect(s.dataYear).toBeGreaterThan(1990)
    expect(s.retrieved).toMatch(DATE)
    if (s.lastUpdated !== null) expect(s.lastUpdated).toMatch(DATE)
    expect(s.unit.mn && s.unit.en).toBeTruthy()
    expect(s.label.mn && s.label.en).toBeTruthy()
    expect(s.coverage).toMatch(/^[A-Z]{3}$/)
  })

  it('has unique ids', () => {
    const ids = ALL_STATISTICS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('marks derived values and lists their inputs', () => {
    for (const s of ALL_STATISTICS.filter((x) => x.derived)) {
      expect(s.derivedFrom?.length).toBeGreaterThan(0)
      for (const ref of s.derivedFrom!) expect(ALL_STATISTICS.some((x) => x.id === ref)).toBe(true)
    }
    expect(PEOPLE_PER_MONGOLIAN.value).toBe(2298)
  })
})

import { MONGOLIA_CITY_SHARE, MONGOLIA_URBANISATION_SPLIT } from './statistics'
describe('urbanisation split', () => {
  it('matches the headline share and sums to ~100%', () => {
    const s = MONGOLIA_URBANISATION_SPLIT
    expect(s.city).toBe(MONGOLIA_CITY_SHARE.value)
    expect(Math.abs(s.city + s.town + s.rural - 100)).toBeLessThan(0.2)
  })
})
