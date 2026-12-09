import { describe, expect, it } from 'vitest'
import { actionById } from './actions'
import { INSURANCE, medicalBill, MIXES, mixReturn } from './budget'
import { makeCtx } from '../simulation/context'
import { fingerprint } from '../simulation/fingerprint'
import { act, advance, autoChoose, createLife, replay, runToEnd } from '../simulation/simulation'
import { Rng } from '../rng/rng'
import type { BirthSetup, Life } from '../types'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)

function playWith(seed: string, setup: BirthSetup, habit: (l: Life) => [string, string][], stopAt = 200): Life {
  let l = createLife(seed, setup)
  for (let i = 0; i < 600 && l.state.alive && l.state.age <= stopAt; i++) {
    if (l.pending) { l = autoChoose(l, 'first'); continue }
    for (const [id, o] of habit(l)) {
      const ctx = makeCtx(l.character, l.state, l.decisions)
      const a = actionById(id)
      const opt = a.options(l.state, ctx).find((x) => x.id === o)
      if (!a.closed(l.state, ctx) && opt && !opt.blocked && !opt.current) l = act(l, id, o)
    }
    l = advance(l)
  }
  return l
}

describe('personal finance (engine v9)', () => {
  it('explains every year: the flows add up exactly to the change in net worth', () => {
    let checked = 0
    for (let i = 0; i < 120; i++) {
      const l = runToEnd(createLife(`flows-${i}`, i % 2 ? MN : WORLD))
      let prev = 0
      for (const r of l.records) {
        expect(r.flows, `${i} age ${r.age}`).toBeDefined()
        expect(r.flows!.reduce((a, f) => a + f.amount, 0), `${i} age ${r.age}`).toBe(r.netWorth - prev)
        prev = r.netWorth
        if (r.flows!.length) checked++
      }
    }
    expect(checked).toBeGreaterThan(3000)
  })

  it('names the big causes: take-home pay in, living costs out, for a working adult', () => {
    const l = runToEnd(createLife('flows-adult', MN))
    const r = l.records.find((x) => x.age === 35 && x.incomeMonthly > 0)
    if (!r) return
    const ids = r.flows!.map((f) => f.id)
    expect(ids).toContain('earned')
    expect(ids).toContain('food')
    expect(r.flows!.find((f) => f.id === 'earned')!.amount).toBeGreaterThan(0)
    expect(r.flows!.find((f) => f.id === 'food')!.amount).toBeLessThan(0)
  })

  it('budget choices have real consequences: better food → better health, more fun → happier but less saved', () => {
    const health = { good: [] as number[], basic: [] as number[] }
    const happy = { high: [] as number[], low: [] as number[] }
    const saved = { high: [] as number[], low: [] as number[] }
    for (let i = 0; i < 40; i++) {
      for (const k of ['good', 'basic'] as const) {
        const l = playWith(`food-${i}`, MN, (x) => (x.state.age >= 20 ? [['food', k]] : []), 60)
        const r = l.records.find((x) => x.age === 50); if (r) health[k].push(r.health)
      }
      for (const k of ['high', 'low'] as const) {
        const l = playWith(`fun-${i}`, MN, (x) => (x.state.age >= 20 ? [['fun', k]] : []), 46)
        const r = l.records.find((x) => x.age === 40); if (r) { happy[k].push(r.happiness); saved[k].push(r.fin!.savings) }
      }
    }
    expect(mean(health.good)).toBeGreaterThan(mean(health.basic) + 3)
    expect(mean(happy.high)).toBeGreaterThan(mean(happy.low) + 3)
    expect(mean(saved.low)).toBeGreaterThan(mean(saved.high))
  })

  it('insurance costs a premium every year, cuts medical bills, and life cover pays the family', () => {
    const l = createLife('ins', MN)
    const ctx = makeCtx(l.character, l.state, l.decisions)
    expect(medicalBill(l.state, ctx, 100)).toBe(100)
    expect(medicalBill({ ...l.state, insurance: 'health' }, ctx, 100)).toBeCloseTo(100 * INSURANCE.health.billShare)
    const old = createLife('ins', MN, 8)
    expect(medicalBill({ ...old.state, insurance: 'health' }, makeCtx(old.character, old.state, old.decisions), 100)).toBe(100)
    const cov = playWith('ins-premium', MN, (x) => (x.state.age >= 18 ? [['insurance', 'full']] : []), 40)
    const r = cov.records.find((x) => x.age === 30)!
    expect(r.flows!.find((f) => f.id === 'insurance')!.amount).toBeLessThan(0)
    let paid = 0
    for (let i = 0; i < 80 && !paid; i++) {
      const d = playWith(`ins-life-${i}`, { ...MN, realism: 'realistic' }, (x) => (x.state.age >= 18 ? [['insurance', 'full']] : []))
      if (d.state.age < 70 && d.state.age >= 18) { expect(d.records.at(-1)!.events.some((e) => e.id === 'life-cover')).toBe(true); paid++ }
    }
    expect(paid).toBe(1)
  })

  it('savings mixes: riskier mixes grow more on average and swing more', () => {
    const draw = (mix: 'safe' | 'cautious' | 'growth') => {
      const r = Rng.from('mix', mix)
      return Array.from({ length: 4000 }, () => mixReturn(mix, false, false, (m, s) => r.normal(m, s)))
    }
    const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))) }
    const c = draw('cautious'), g = draw('growth')
    expect(mean(g)).toBeGreaterThan(mean(c))
    expect(sd(g)).toBeGreaterThan(sd(c) * 2)
    expect(mean(c)).toBeGreaterThan(0)
    expect(Math.min(...g)).toBeLessThan(-0.15)
    expect(MIXES.safe.risk).toBe(0)
  })

  it('moving savings keeps their total and is recorded; yearly spending toggles on and off', () => {
    const l = playWith('mix-move', MN, (x) => (x.state.age === 30 && !x.decisions.some((d) => d.age === 30 && d.decisionId === 'act:recurring') ? [['mix', 'growth'], ['recurring', 'checkup'], ['recurring', 'trip']] : x.state.age === 35 && !x.decisions.some((d) => d.age === 35 && d.decisionId === 'act:recurring') ? [['recurring', 'trip']] : []), 40)
    if (!l.decisions.some((d) => d.decisionId === 'act:mix')) return
    expect(l.state.mix).toBe('growth')
    expect(l.state.recurring).toEqual(['checkup'])
    const r31 = l.records.find((x) => x.age === 31)!
    expect(r31.flows!.find((f) => f.id === 'recurring')!.amount).toBeLessThan(0)
    expect(fingerprint(replay('mix-move', MN, l.decisions))).toBe(fingerprint(runTo(l)))
  })

  it('older lives keep the old lifestyle action; v9 lives use the budget', () => {
    const v8 = createLife('old-style', MN, 8)
    let a = v8
    for (let i = 0; i < 25 && a.state.alive; i++) a = a.pending ? autoChoose(a, 'first') : advance(a)
    expect(() => act(a, 'food', 'good')).toThrow()
    expect(a.records.every((r) => r.flows === undefined)).toBe(true)
  })
})

function runTo(l: Life) { return l }
