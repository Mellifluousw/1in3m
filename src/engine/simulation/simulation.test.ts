import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../../data/countries/countries'
import type { BirthSetup } from '../types'
import { advance, autoChoose, choose, createLife, replay, runToEnd } from './simulation'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }

describe('simulation', () => {
  it('advances one year at a time and records each year', () => {
    let l = createLife('one', MN)
    l = advance(l)
    expect(l.records).toHaveLength(1)
    expect(l.records[0].age).toBe(0)
    expect(l.state.age).toBe(1)
    expect(l.records[0].events.some((e) => e.id === 'born')).toBe(true)
  })

  it('pauses for the age-15 decision and resumes after a choice', () => {
    let l = createLife('focus', { ...MN, realism: 'balanced' })
    while (l.state.alive && l.pending?.id !== 'focus15') l = l.pending ? autoChoose(l, 'first') : advance(l)
    if (!l.state.alive) return // died in childhood: allowed by the model
    expect(l.pending?.id).toBe('focus15')
    expect(l.pending?.options.length).toBe(6)
    l = choose(l, 'tech')
    expect(l.pending).toBeNull()
    expect(l.decisions.at(-1)).toEqual({ age: 15, decisionId: 'focus15', optionId: 'tech' })
    l = advance(l)
    expect(l.state.age).toBe(16)
  })

  it('replays a life exactly from seed + decisions', () => {
    const done = runToEnd(createLife('replay-me', MN))
    const again = replay('replay-me', MN, done.decisions)
    expect(again.records).toEqual(done.records)
    expect(again.state).toEqual(done.state)
  })

  it('different choices lead to different lives', () => {
    const base = createLife('fork', { ...MN, realism: 'balanced' })
    let a = base, c = base
    while (a.state.alive && !a.pending) a = advance(a)
    if (!a.state.alive || a.pending?.id !== 'focus15') return
    c = a
    a = runToEnd(choose(a, 'study'), 'first')
    c = runToEnd(choose(c, 'sport'), 'first')
    expect(JSON.stringify(a.records)).not.toEqual(JSON.stringify(c.records))
  })

  it('every life ends, with values always in range', () => {
    for (let i = 0; i < 120; i++) {
      const l = runToEnd(createLife(`end${i}`, i % 2 ? MN : WORLD))
      expect(l.state.alive).toBe(false)
      for (const r of l.records) {
        for (const k of ['health', 'happiness', 'education', 'relationships', 'career'] as const) {
          expect(r[k]).toBeGreaterThanOrEqual(0)
          expect(r[k]).toBeLessThanOrEqual(100)
        }
        expect(Number.isFinite(r.netWorth)).toBe(true)
        expect(r.incomeMonthly).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('average simulated lifespan tracks the country life expectancy', () => {
    const n = 400
    let sum = 0
    for (let i = 0; i < n; i++) sum += runToEnd(createLife(`le${i}`, MN)).state.age
    const le = COUNTRIES.find((c) => c.iso3 === 'MNG')!.lifeExpectancy
    expect(Math.abs(sum / n - le)).toBeLessThan(6)
    // 400 whole lives: about 2 s locally, over 5 s on a shared CI runner, so the default 5 s timeout is too tight.
  }, 30_000)

  it('no single strategy always wins (education choice does not guarantee wealth)', () => {
    let studyRicher = 0, total = 0
    for (let i = 0; i < 120; i++) {
      let a = createLife(`ns${i}`, MN)
      while (a.state.alive && a.pending?.id !== 'focus15') a = a.pending ? autoChoose(a, 'first') : advance(a)
      if (!a.state.alive || a.pending?.id !== 'focus15') continue
      const x = runToEnd(choose(a, 'study'))
      const y = runToEnd(choose(a, 'trade'))
      const nx = x.records.find((r) => r.age === 40)?.netWorth, ny = y.records.find((r) => r.age === 40)?.netWorth
      if (nx === undefined || ny === undefined) continue
      total++
      if (nx > ny) studyRicher++
    }
    expect(total).toBeGreaterThan(30)
    expect(studyRicher / total).toBeGreaterThan(0.1)
    expect(studyRicher / total).toBeLessThan(0.9)
  })

  it('autoChoose only picks offered options', () => {
    let l = createLife('auto', WORLD)
    for (let i = 0; i < 300 && l.state.alive; i++) {
      if (l.pending) {
        const ids = l.pending.options.map((o) => o.id)
        l = autoChoose(l)
        expect(ids).toContain(l.decisions[l.decisions.length - 1].optionId)
      } else l = advance(l)
    }
  })
})

import { summarize } from './biography'
describe('biography', () => {
  it('summarises a finished life in both languages', () => {
    const l = runToEnd(createLife('bio', MN))
    const s = summarize(l)
    expect(s.yearsLived).toBe(l.state.age)
    expect(s.biography.length).toBeGreaterThanOrEqual(4)
    for (const p of s.biography) expect(p.mn.length && p.en.length).toBeTruthy()
  })
})

describe('childhood finances', () => {
  it('children at home never accumulate personal debt', () => {
    for (let i = 0; i < 60; i++) {
      const l = runToEnd(createLife(`kid${i}`, MN))
      for (const r of l.records.filter((x) => x.age < 15)) expect(r.netWorth).toBe(0)
    }
  })
})

describe('family and stories', () => {
  it('relatives age and pass away; texts never leak undefined or NaN', () => {
    let parentLoss = 0, n = 0
    for (let i = 0; i < 80; i++) {
      for (const mode of ['mongolia', 'world'] as const) {
        const l = runToEnd(createLife(`fam${i}`, { ...MN, mode }))
        n++
        const ev = l.records.flatMap((r) => r.events)
        if (ev.some((e) => e.id === 'mother-died' || e.id === 'father-died')) parentLoss++
        for (const e of ev) for (const t of [e.title.mn, e.title.en, e.text.mn, e.text.en]) {
          expect(t).not.toMatch(/undefined|NaN|null/)
          expect(t.length).toBeGreaterThan(2)
        }
      }
    }
    // Most people who live into adulthood outlive at least one parent.
    expect(parentLoss / n).toBeGreaterThan(0.5)
  })

  it('lives with family decisions replay exactly', () => {
    for (let i = 0; i < 20; i++) {
      const l = runToEnd(createLife(`rp${i}`, MN))
      const again = runToEnd(replay(`rp${i}`, MN, l.decisions))
      expect(again.records.map((r) => r.events.map((e) => e.text.en).join('|'))).toEqual(l.records.map((r) => r.events.map((e) => e.text.en).join('|')))
    }
  })
})
