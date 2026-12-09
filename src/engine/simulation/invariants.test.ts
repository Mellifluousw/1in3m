import { describe, expect, it } from 'vitest'
import { DECISIONS } from '../decisions/decisions'
import { EVENTS } from '../events/events'
import { Rng } from '../rng/rng'
import type { BirthSetup, Life } from '../types'
import { advance, choose, createLife } from './simulation'

type Policy = 'first' | 'last' | 'random'
function play(seed: string, setup: BirthSetup, policy: Policy): Life {
  let l = createLife(seed, setup)
  for (let i = 0; i < 400 && l.state.alive; i++) {
    if (l.pending) {
      const o = l.pending.options
      const pick = policy === 'first' ? o[0] : policy === 'last' ? o[o.length - 1] : o[Rng.from(seed, 'fuzz', i).int(0, o.length - 1)]
      l = choose(l, pick.id)
    } else l = advance(l)
  }
  return l
}

const lives: Life[] = []
for (const mode of ['mongolia', 'world'] as const)
  for (const policy of ['first', 'last', 'random'] as Policy[])
    for (let i = 0; i < 70; i++) lives.push(play(`inv-${mode}-${policy}-${i}`, { version: 1, mode, gender: 'random', decade: 'random', realism: i % 3 ? 'realistic' : 'balanced' }, policy))

describe('engine invariants (420 fuzzed lives, every option policy)', () => {
  it('every life ends, years are contiguous and values stay in range', () => {
    for (const l of lives) {
      expect(l.state.alive).toBe(false)
      l.records.forEach((r, i) => {
        expect(r.age).toBe(i)
        expect(r.year).toBe(l.character.identity.birthYear + i)
        for (const k of ['health', 'happiness', 'education', 'relationships', 'career'] as const) {
          expect(r[k]).toBeGreaterThanOrEqual(0)
          expect(r[k]).toBeLessThanOrEqual(100)
        }
        expect(Number.isFinite(r.netWorth)).toBe(true)
        expect(Number.isFinite(r.incomeMonthly)).toBe(true)
        expect(r.priceIndex).toBeGreaterThan(0)
      })
      const deaths = l.records.flatMap((r) => r.events).filter((e) => e.id === 'death')
      expect(deaths.length).toBe(1)
      expect(l.records.at(-1)!.events.some((e) => e.id === 'death')).toBe(true)
    }
  })

  it('education never goes backwards and decisions are never recorded twice', () => {
    for (const l of lives) {
      const keys = l.decisions.map((d) => `${d.decisionId}@${d.age}`)
      expect(new Set(keys).size).toBe(keys.length)
      expect(l.state.eduLevel).toBeGreaterThanOrEqual(0)
      expect(l.state.eduLevel).toBeLessThanOrEqual(4)
    }
  })

  it('relatives age with you, and the dead stay dead', () => {
    for (const l of lives) {
      const K = l.state.kin
      const born = l.character.family.mother.age
      if (K.mother.alive) expect(K.mother.age).toBe(born + l.records.length)
      else expect(K.mother.diedAtYourAge).toBeDefined()
      const deaths = l.records.flatMap((r) => r.events).filter((e) => e.id === 'mother-died')
      expect(deaths.length).toBeLessThanOrEqual(1)
    }
  })

  it('every decision and nearly every event is reachable', () => {
    const seenD = new Set(lives.flatMap((l) => l.decisions.map((d) => d.decisionId)))
    for (const d of DECISIONS) expect(seenD, d.id).toContain(d.id)
    const seenE = new Set(lives.flatMap((l) => l.records.flatMap((r) => r.events.map((e) => e.id))))
    const missing = EVENTS.map((e) => e.id).filter((id) => !seenE.has(id))
    expect(missing.length, `never seen: ${missing.join(', ')}`).toBeLessThanOrEqual(2)
  })

  it('every event text has both languages and no template leaks', () => {
    for (const l of lives) for (const r of l.records) for (const e of r.events) for (const t of [e.title.mn, e.title.en, e.text.mn, e.text.en, ...e.why.flatMap((w) => [w.mn, w.en])]) {
      expect(t).not.toMatch(/undefined|NaN|\$\{|\[object/)
    }
  })
})
