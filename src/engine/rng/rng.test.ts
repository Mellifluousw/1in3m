import { describe, expect, it } from 'vitest'
import { Rng, hash } from './rng'
import { probit, lognormalAt } from '../probability/math'

describe('Rng', () => {
  it('is deterministic for a seed', () => {
    const a = Rng.from('seed', 1), b = Rng.from('seed', 1)
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next())
  })
  it('differs across labels', () => {
    expect(Rng.from('seed', 1).next()).not.toBe(Rng.from('seed', 2).next())
    expect(hash('a', 'bc')).not.toBe(hash('ab', 'c'))
  })
  it('is roughly uniform', () => {
    const r = new Rng(42), bins = new Array(10).fill(0)
    for (let i = 0; i < 100_000; i++) bins[Math.floor(r.next() * 10)]++
    for (const b of bins) expect(Math.abs(b - 10_000)).toBeLessThan(500)
  })
  it('weighted() follows weights', () => {
    const r = new Rng(7), n = 60_000
    let a = 0
    for (let i = 0; i < n; i++) if (r.weighted([{ value: 'a', weight: 3 }, { value: 'b', weight: 1 }]) === 'a') a++
    expect(a / n).toBeCloseTo(0.75, 1)
  })
  it('normal() has the right mean and sd', () => {
    const r = new Rng(9), xs = Array.from({ length: 50_000 }, () => r.normal(10, 2))
    const m = xs.reduce((s, x) => s + x, 0) / xs.length
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length)
    expect(m).toBeCloseTo(10, 1)
    expect(sd).toBeCloseTo(2, 1)
  })
  it('int() stays in range', () => {
    const r = new Rng(3)
    for (let i = 0; i < 1000; i++) {
      const x = r.int(2, 5)
      expect(x).toBeGreaterThanOrEqual(2)
      expect(x).toBeLessThanOrEqual(5)
    }
  })
})

describe('probability math', () => {
  it('probit inverts the normal CDF at known points', () => {
    expect(probit(0.5)).toBeCloseTo(0, 6)
    expect(probit(0.975)).toBeCloseTo(1.959964, 4)
    expect(probit(0.01)).toBeCloseTo(-2.326348, 4)
  })
  it('lognormalAt returns the median at p=0.5', () => {
    expect(lognormalAt(1000, 0.6, 0.5)).toBeCloseTo(1000, 6)
    expect(lognormalAt(1000, 0.6, 0.9)).toBeGreaterThan(2000)
  })
})
