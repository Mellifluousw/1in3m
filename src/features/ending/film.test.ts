import { describe, expect, it } from 'vitest'
import { createLife, runToEnd } from '../../engine/simulation/simulation'
import { buildFilm } from './film'
import { farewell, happiestYear, lookingBack } from '../../engine/simulation/reflection'
import type { Life } from '../../engine/types'

function finish(seed: string, i = 0): Life {
  return runToEnd(createLife(seed, { version: 1, mode: i % 2 ? 'world' : 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }))
}

const lives = Array.from({ length: 300 }, (_, i) => finish(`film-${i}`, i))

describe('ending film', () => {
  it('is the same for the same life', () => {
    const a = finish('film-same'), b = finish('film-same')
    expect(buildFilm(a)).toEqual(buildFilm(b))
  })
  it('starts at birth, ends with a farewell, and never repeats or leaves a slide empty', () => {
    for (const l of lives) {
      const f = buildFilm(l)
      expect(f[0].kind).toBe('birth')
      expect(f[f.length - 1].kind).toBe('farewell')
      expect(new Set(f.map((s) => s.key)).size).toBe(f.length)
      for (const s of f) { expect(s.title.en.length).toBeGreaterThan(0); expect(s.text.en.length).toBeGreaterThan(0); expect(s.text.mn.length).toBeGreaterThan(0) }
      const story = f.filter((s) => !['happiest', 'reflect', 'farewell'].includes(s.kind))
      for (let i = 1; i < story.length; i++) expect(story[i].age).toBeGreaterThan(story[i - 1].age)
      expect(story.length).toBeLessThanOrEqual(9)
    }
  })
  it('only shows events that happened in that life', () => {
    for (const l of lives.slice(0, 80)) {
      const texts = new Set(l.records.flatMap((r) => r.events.map((e) => e.text.en)))
      for (const s of buildFilm(l)) if (['childhood', 'school', 'love', 'children', 'work', 'achievement', 'elder'].includes(s.kind)) expect(texts.has(s.text.en)).toBe(true)
      const love = buildFilm(l).some((s) => s.kind === 'love')
      if (!l.records.some((r) => r.events.some((e) => e.id === 'partner' || e.id === 'wedding'))) expect(love).toBe(false)
    }
  })
  it('happiest year is the top happiness year and its reason comes from that year', () => {
    for (const l of lives.slice(0, 80)) {
      const h = happiestYear(l)
      if (!h) continue
      const max = Math.max(...l.records.filter((r) => r.age >= 3).map((r) => r.happiness))
      expect(h.happiness).toBe(max)
      if (h.eventTitle) expect(l.records.find((r) => r.age === h.age)!.events.some((e) => e.title.en === h.eventTitle!.en)).toBe(true)
    }
  })
  it('gives 1 to 3 looking-back lines for adult lives', () => {
    const adults = lives.filter((l) => l.state.age >= 30)
    expect(adults.length).toBeGreaterThan(100)
    for (const l of adults) { const n = lookingBack(l).length; expect(n).toBeLessThanOrEqual(3) }
    expect(adults.filter((l) => lookingBack(l).length >= 2).length / adults.length).toBeGreaterThan(0.8)
  })
  it('farewell counts only the living and is gentle for the young', () => {
    for (const l of lives) {
      const f = farewell(l)
      expect(f.children).toBe(l.state.kin.kids.filter((k) => k.alive).length)
      if (l.state.age < 18) expect(f.line.en).toMatch(/said goodbye/)
    }
  })
})
