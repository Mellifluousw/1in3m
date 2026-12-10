import { describe, expect, it } from 'vitest'
import { masterAt, score } from './music'

describe('film music', () => {
  it('is the same for the same life and differs between lives', () => {
    expect(score('a', 30)).toEqual(score('a', 30))
    expect(score('a', 30).filter((n) => n.voice === 'pluck')).not.toEqual(score('b', 30).filter((n) => n.voice === 'pluck'))
  })

  it('stays inside the film, quiet enough, and in tune', () => {
    for (const seed of ['m1', 'm2', 'm3']) {
      const notes = score(seed, 31.6)
      expect(notes.some((n) => n.voice === 'drone')).toBe(true)
      expect(notes.some((n) => n.voice === 'pluck')).toBe(true)
      for (const n of notes) {
        expect(n.t).toBeGreaterThanOrEqual(0)
        expect(n.t).toBeLessThan(31.6)
        expect(n.v).toBeGreaterThan(0)
        expect(n.v).toBeLessThanOrEqual(0.2)
        expect(n.f).toBeGreaterThan(60)
        expect(n.f).toBeLessThan(1400)
        // Every note sits on the equal-tempered scale from D.
        const semi = 12 * Math.log2(n.f / 146.83)
        expect(Math.abs(semi - Math.round(semi))).toBeLessThan(1e-6)
      }
    }
  })

  it('fades in and out', () => {
    expect(masterAt(0, 30)).toBe(0)
    expect(masterAt(15, 30)).toBeCloseTo(0.5)
    expect(masterAt(30, 30)).toBe(0)
  })
})
