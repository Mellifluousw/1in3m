import { describe, expect, it } from 'vitest'
import { averageMonthlyWage } from '../finance/economy'
import { ACTIONS, actionById } from '../finance/actions'
import { makeCtx } from '../simulation/context'
import { fingerprint } from '../simulation/fingerprint'
import { act, advance, autoChoose, createLife, replay, runToEnd } from '../simulation/simulation'
import type { BirthSetup, Life } from '../types'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]

/** Play a life with a fixed habit: every year, take the listed actions if they are open. */
function playWith(seed: string, setup: BirthSetup, habit: (l: Life) => [string, string][]): Life {
  let l = createLife(seed, setup)
  for (let i = 0; i < 200 && l.state.alive; i++) {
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

describe('careers (engine v7)', () => {
  it('keeps a consistent job history with employers, levels and no overlaps', () => {
    for (let i = 0; i < 60; i++) {
      const l = runToEnd(createLife(`career-${i}`, i % 2 ? MN : WORLD), 'random')
      const h = l.state.careerHistory ?? []
      for (let k = 1; k < h.length; k++) {
        expect(h[k - 1].to, 'earlier jobs are closed').toBeDefined()
        expect(h[k].from).toBeGreaterThanOrEqual(h[k - 1].from)
      }
      for (const e of h) {
        expect(e.level).toBeGreaterThanOrEqual(0)
        expect(e.level).toBeLessThanOrEqual(4)
        expect(e.employer.mn.length && e.employer.en.length).toBeTruthy()
        expect(e.pay).toBeGreaterThanOrEqual(0)
      }
      for (const r of l.records) if (r.occupation && r.activity.en === 'Working') expect(r.employer, `${l.character.seed} age ${r.age}`).toBeDefined()
    }
  })

  it('does not make people rich by default: pay and wealth stay in a realistic band', () => {
    const nw45: number[] = [], gross40: number[] = []
    for (let i = 0; i < 160; i++) {
      const l = runToEnd(createLife(`band-${i}`, i % 2 ? MN : WORLD), 'random')
      const W = averageMonthlyWage(l.character.identity.birthplace.countryIso)
      const r40 = l.records.find((r) => r.age === 40)
      const r45 = l.records.find((r) => r.age === 45)
      if (r40?.grossMonthly) gross40.push(r40.grossMonthly / W)
      if (r45) nw45.push(r45.netWorth / W)
    }
    // Median gross pay at 40 near the average wage; median net worth at 45 a year or two of wages.
    expect(median(gross40)).toBeGreaterThan(0.9)
    expect(median(gross40)).toBeLessThan(1.6)
    expect(median(nw45)).toBeGreaterThan(2)
    expect(median(nw45)).toBeLessThan(30)
  })

  it('choices matter: thrifty saving beats borrowing for a comfortable life, on average', () => {
    let careful = 0, spender = 0, n = 0
    for (let i = 0; i < 40; i++) {
      const seed = `habit-${i}`
      const a = playWith(seed, MN, (l) => (l.state.age === 22 ? [['save', 'high'], ['fun', 'low'], ['focus', 'work']] : []))
      const b = playWith(seed, MN, (l) => (l.state.age === 22 ? [['fun', 'high'], ['save', 'low'], ['focus', 'hobby']] : l.state.age % 3 === 0 ? [['loan', 'take'], ['travel', 'abroad'], ['phone', 'buy']] : []))
      const ra = a.records.find((r) => r.age === 50), rb = b.records.find((r) => r.age === 50)
      if (!ra || !rb) continue
      n++
      careful += ra.netWorth
      spender += rb.netWorth
    }
    expect(n).toBeGreaterThan(20)
    expect(careful / n).toBeGreaterThan(spender / n)
  })
})

describe('player actions (engine v7)', () => {
  it('cost what they say, are refused when unaffordable, and replay exactly after a reload', () => {
    let l = createLife('actions-1', MN)
    while (l.state.age < 24 && l.state.alive) l = l.pending ? autoChoose(l, 'first') : advance(l)
    l = { ...l, state: { ...l.state, cash: 0 } }
    expect(() => act(l, 'phone', 'buy')).toThrow()
    let k = createLife('actions-2', WORLD)
    while (k.state.age < 30 && k.state.alive) k = k.pending ? autoChoose(k, 'first') : advance(k)
    if (k.pending) k = autoChoose(k, 'first')
    const W = makeCtx(k.character, k.state, k.decisions).W
    k = { ...k, state: { ...k.state, cash: W * 20 } }
    const before = k.state.cash
    k = act(k, 'phone', 'buy')
    expect(before - k.state.cash).toBeCloseTo(W * 0.6)
    k = act(k, 'focus', 'growth')
    expect(k.state.yearFocus).toBe('growth')
    expect(k.decisions.slice(-2).map((d) => d.decisionId)).toEqual(['act:phone', 'act:focus'])
  })

  it('a life with actions replays to the same fingerprint from its record', () => {
    const l = playWith('actions-replay', MN, (x) => (x.state.age === 20 ? [['focus', 'growth']] : x.state.age === 26 ? [['course', 'tech'], ['save', 'high']] : x.state.age === 30 ? [['invest', 'half']] : []))
    const again = replay('actions-replay', MN, l.decisions, l.character.engineVersion)
    expect(fingerprint(again)).toBe(fingerprint(l))
  })

  it('every action has both languages and closes for small children', () => {
    const baby = createLife('actions-baby', MN)
    const ctx = makeCtx(baby.character, baby.state, [])
    for (const a of ACTIONS) {
      expect(a.title.mn && a.title.en).toBeTruthy()
      expect(a.closed(baby.state, ctx), a.id).not.toBeNull()
    }
  })
})
