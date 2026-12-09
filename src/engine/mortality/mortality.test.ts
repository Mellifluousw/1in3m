import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../../data/countries/countries'
import { calibrate, lifeExpectancyOf, qx } from './mortality'

describe('mortality model', () => {
  it.each(COUNTRIES.map((c) => [c.iso3, c.lifeExpectancy] as const))('%s calibrates to its life expectancy', (_iso, le) => {
    const m = calibrate(le)
    expect(lifeExpectancyOf(m)).toBeCloseTo(le, 1)
  })
  it('hazard rises with adult age', () => {
    const m = calibrate(72)
    expect(qx(m, 70)).toBeGreaterThan(qx(m, 50))
    expect(qx(m, 50)).toBeGreaterThan(qx(m, 30))
  })
  it('lower life expectancy means higher risk at every adult age', () => {
    const a = calibrate(54), b = calibrate(84)
    for (const x of [20, 40, 60, 80]) expect(qx(a, x)).toBeGreaterThan(qx(b, x))
  })
})
