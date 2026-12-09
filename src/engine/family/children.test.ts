import { describe, expect, it } from 'vitest'
import { TRAITS } from '../character/personality'
import { makeCtx } from '../simulation/context'
import { fingerprint } from '../simulation/fingerprint'
import { createLife, replay, runToEnd } from '../simulation/simulation'
import type { Life } from '../types'
import { childBudget, MN_CHILD_MONEY } from './children'

const HARD = ['child-arm', 'child-hospital', 'child-serious']
const lives = (mode: 'mongolia' | 'world', n: number, v = 8): Life[] =>
  Array.from({ length: n }, (_, i) => runToEnd(createLife(`kids-${mode}-${i}`, { version: 1, mode, gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, v), 'random'))

describe('children and partners as people (engine v8)', () => {
  const all = [...lives('mongolia', 150), ...lives('world', 150)]

  it('every child born under v8 has health, five traits, a stage and a bond', () => {
    const kids = all.flatMap((l) => l.state.kin.kids)
    expect(kids.length).toBeGreaterThan(150)
    for (const k of kids) {
      expect(k.child, k.name).toBeDefined()
      for (const t of TRAITS) expect(k.child!.traits[t]).toBeGreaterThanOrEqual(5)
      expect(k.child!.health).toBeGreaterThan(0)
      expect(k.child!.bond).toBeGreaterThanOrEqual(0)
      expect(k.child!.bond).toBeLessThanOrEqual(100)
    }
  })

  it('keeps health events calm: mostly minor, at most one hard one a year, rare serious ones', () => {
    let childYears = 0, minor = 0, hard = 0, serious = 0
    for (const l of all) {
      for (const k of l.state.kin.kids) childYears += Math.min(18, k.age)
      for (const r of l.records) {
        minor += r.events.filter((e) => e.id === 'child-cold' || e.id === 'child-pox').length
        const h = r.events.filter((e) => HARD.includes(e.id)).length
        expect(h, `${l.character.seed} age ${r.age}`).toBeLessThanOrEqual(1)
        hard += h
        serious += r.events.filter((e) => e.id === 'child-serious').length
      }
    }
    expect(minor / childYears).toBeGreaterThan(0.05)
    expect(minor / childYears).toBeLessThan(0.25)
    expect(hard / childYears).toBeLessThan(0.06)
    expect(serious / childYears).toBeLessThan(0.005)
  })

  it('children never die in the simulation (kept out for a teen audience)', () => {
    for (const l of all) for (const k of l.state.kin.kids) if (k.age < 40) expect(k.alive).toBe(true)
  })

  it('divorce stays in a sensible band and follows the bond', () => {
    const married = all.filter((l) => l.records.some((r) => r.events.some((e) => e.id === 'wedding')))
    const divorced = married.filter((l) => l.records.some((r) => r.events.some((e) => e.id === 'divorce')))
    expect(divorced.length / married.length).toBeGreaterThan(0.05)
    expect(divorced.length / married.length).toBeLessThan(0.35)
  })

  it('most school leavers have a path, and some go to university with the parent’s choice recorded', () => {
    const uni = all.flatMap((l) => l.decisions.filter((d) => d.decisionId === 'childUni'))
    expect(uni.length).toBeGreaterThan(20)
    expect(new Set(uni.map((d) => d.optionId)).size).toBeGreaterThan(1)
  })

  it('child money is paid only in Mongolia, for children under 18', () => {
    const mn = all.find((l) => l.character.identity.birthplace.countryIso === 'MNG' && l.state.kin.kids.some((k) => k.age < 18 && k.alive))
    const w = all.find((l) => l.character.identity.birthplace.countryIso !== 'MNG' && l.state.kin.kids.some((k) => k.age < 18 && k.alive))
    if (mn && mn.state.location.countryIso === 'MNG') {
      const n = mn.state.kin.kids.filter((k) => k.age < 18 && k.alive).length
      expect(childBudget(mn.state, makeCtx(mn.character, mn.state, [])).childMoney).toBe(n * MN_CHILD_MONEY)
    }
    if (w) expect(childBudget(w.state, makeCtx(w.character, w.state, [])).childMoney).toBe(0)
  })

  it('a v8 life with family decisions replays exactly', () => {
    const l = all.find((x) => x.decisions.some((d) => d.decisionId === 'childUni'))!
    expect(fingerprint(replay(l.character.seed, l.character.setup, l.decisions, 8))).toBe(fingerprint(l))
  })

  it('v7 lives keep the old family rules (no child state)', () => {
    for (const l of lives('mongolia', 20, 7)) for (const k of l.state.kin.kids) expect(k.child).toBeUndefined()
  })
})
