import { describe, expect, it } from 'vitest'
import { advance, autoChoose, createLife } from '../simulation/simulation'
import type { BirthSetup, Life } from '../types'
import { drawPersonality, TRAITS, traitWords, tz } from './personality'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const until = (l: Life, age: number) => {
  while (l.state.alive && l.state.age < age) l = l.pending ? autoChoose(l, 'random') : advance(l)
  return l
}
const corr = (xs: number[], ys: number[]) => {
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length
  let sxy = 0, sxx = 0, syy = 0
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2 })
  return sxy / Math.sqrt(sxx * syy)
}

describe('personality', () => {
  it('is fixed by the seed and spread like a standard score (mean 50, SD 15)', () => {
    expect(drawPersonality('p-1')).toEqual(drawPersonality('p-1'))
    const all = Array.from({ length: 3000 }, (_, i) => drawPersonality(`p-${i}`))
    for (const t of TRAITS) {
      const v = all.map((p) => p[t])
      const m = v.reduce((a, b) => a + b) / v.length
      const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)
      expect(Math.abs(m - 50)).toBeLessThan(1.5)
      expect(Math.abs(sd - 15)).toBeLessThan(1.5)
      expect(Math.min(...v)).toBeGreaterThanOrEqual(1)
      expect(Math.max(...v)).toBeLessThanOrEqual(99)
    }
  })

  it('every character has one, described in kind words in both languages', () => {
    const ch = createLife('p-words', MN).character
    expect(ch.personality).toEqual(drawPersonality('p-words'))
    const w = traitWords(ch.personality)
    expect(w.mn.length).toBeGreaterThan(3)
    expect(w.en).toMatch(/ and /)
  })

  it('nudges lives in the research direction: diligence helps school, calm helps happiness', () => {
    const lives = Array.from({ length: 220 }, (_, i) => until(createLife(`p-eff-${i}`, MN), 17)).filter((l) => l.state.alive)
    const c = lives.map((l) => tz(l.character.personality, 'conscientiousness'))
    const st = lives.map((l) => tz(l.character.personality, 'stability'))
    expect(corr(c, lives.map((l) => l.state.education))).toBeGreaterThan(0.05)
    const happy = lives.map((l) => l.records.reduce((a, r) => a + r.happiness, 0) / l.records.length)
    expect(corr(st, happy)).toBeGreaterThan(0.05)
    // ...but only nudges: other things matter more.
    expect(corr(c, lives.map((l) => l.state.education))).toBeLessThan(0.6)
  })
})
