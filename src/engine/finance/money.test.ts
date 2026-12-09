import { describe, expect, it } from 'vitest'
import { MN_ECONOMY } from '../../data/mongolia/places'
import { UNEMPLOYMENT } from '../../data/sources/labour'
import { UB_HOME_M2, homePrice } from '../decisions/decisions'
import { makeCtx } from '../simulation/context'
import { advance, autoChoose, createLife, runToEnd, wageTax } from '../simulation/simulation'
import { ENGINE_VERSION, type BirthSetup } from '../types'
import { JOB_LOSS_RATE, jobFindChance } from './labour'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }

describe('money realism (engine v3)', () => {
  it('runs engine version 3 or later', () => {
    expect(ENGINE_VERSION).toBeGreaterThanOrEqual(3)
    expect(createLife('v3', MN).character.engineVersion).toBe(ENGINE_VERSION)
  })

  it('working years carry the wage, income tax and social insurance, all below the wage', () => {
    let checked = 0
    for (let i = 0; i < 20; i++) {
      let l = createLife(`net-${i}`, MN)
      while (l.state.alive && l.state.age < 45) {
        l = l.pending ? autoChoose(l, 'first') : advance(l)
        const s = l.state
        // (Mongolian rates themselves are tested in tax.test.ts; a move later in the year can change the country.)
        if (s.grossWage > 0) {
          expect(s.tax.income + s.tax.social).toBeGreaterThan(0)
          expect(s.tax.income + s.tax.social).toBeLessThan(s.grossWage * 0.6)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('records the wage before deductions next to take-home income', () => {
    const l = runToEnd(createLife('records', MN), 'first')
    const working = l.records.filter((r) => (r.grossMonthly ?? 0) > 0)
    expect(working.length).toBeGreaterThan(0)
    expect(l.records.every((r) => typeof r.grossMonthly === 'number')).toBe(true)
  })

  it('taxes a wage abroad by the rules of the country where it is earned', () => {
    // Russia (13% flat, no employee contributions) vs Germany (38.7% at the average wage).
    const ru = wageTax(1000, 'RUS', 1000, 2026)
    const de = wageTax(1000, 'DEU', 1000, 2026)
    expect((ru.income + ru.social) / 1000).toBeCloseTo(0.13)
    expect((de.income + de.social) / 1000).toBeCloseTo(0.387)
  })

  it('job-finding chance reproduces each country’s unemployment rate in the steady state', () => {
    for (const [iso, u] of Object.entries(UNEMPLOYMENT)) {
      const p = jobFindChance(iso)
      expect(p).toBeGreaterThanOrEqual(0.25)
      expect(p).toBeLessThanOrEqual(0.95)
      if (p > 0.25 && p < 0.95) expect((JOB_LOSS_RATE / (JOB_LOSS_RATE + p)) * 100).toBeCloseTo(u, 5)
    }
    // Higher unemployment → harder to find work.
    expect(jobFindChance('SWE')).toBeLessThan(jobFindChance('MNG'))
    expect(jobFindChance('MNG')).toBeLessThan(jobFindChance('JPN'))
  })

  it('an Ulaanbaatar home costs the sourced price per m² × the assumed size', () => {
    const l = createLife('home', MN)
    const s = { ...l.state, location: { ...l.state.location, countryIso: 'MNG', settlement: 'capital' as const } }
    expect(homePrice(s, makeCtx(l.character, s, []))).toBe(MN_ECONOMY.ubApartmentPricePerM2.value * UB_HOME_M2)
    const rural = { ...s, location: { ...s.location, settlement: 'countryside' as const } }
    const ctx = makeCtx(l.character, rural, [])
    expect(homePrice(rural, ctx)).toBeCloseTo(ctx.W * 40)
  })
})
