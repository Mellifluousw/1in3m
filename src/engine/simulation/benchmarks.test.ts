import { describe, expect, it } from 'vitest'
import { countryByIso } from '../../data/countries/countries'
import { runKey } from '../../features/simulation/lifeStore'
import type { BirthSetup } from '../types'
import { benchmarks, otherCountrySetup, schoolingYears, SCHOOL_YEARS } from './benchmarks'
import { createLife, replay, runToEnd } from './simulation'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }

describe('memorial benchmarks', () => {
  it('compares a finished life with its birth country’s sourced numbers', () => {
    const life = runToEnd(createLife('bench-1', MN))
    const rows = benchmarks(life)
    const c = countryByIso('MNG')
    const life_ = rows.find((r) => r.id === 'lifespan')!
    expect(life_.you).toBe(life.state.age)
    expect(life_.average).toBe(c.lifeExpectancy)
    expect(rows.find((r) => r.id === 'schooling')!.average).toBe(c.facts.schooling)
    for (const r of rows) {
      expect(r.source.url).toMatch(/^https:\/\//)
      expect(r.note.mn.length).toBeGreaterThan(10)
      expect(r.note.en.length).toBeGreaterThan(10)
      expect(Number.isFinite(r.you)).toBe(true)
      expect(r.diff).toBeCloseTo(r.you - r.average, 6)
    }
  })

  it('only compares children for lives that reached 45, and wages for lives that earned one', () => {
    for (let i = 0; i < 40; i++) {
      const life = runToEnd(createLife(`bench-k-${i}`, WORLD))
      const ids = benchmarks(life).map((r) => r.id)
      expect(ids.includes('children')).toBe(life.state.age >= 45)
      expect(ids.includes('wage')).toBe(life.records.some((r) => (r.grossMonthly ?? 0) > 0))
    }
  })

  it('maps education levels to years and never counts school before age 6', () => {
    const life = runToEnd(createLife('bench-2', MN))
    const y = schoolingYears(life)
    if (life.state.eduLevel >= 1) expect(y).toBe(SCHOOL_YEARS[life.state.eduLevel])
    else expect(y).toBe(Math.max(0, Math.min(9, life.state.age - 6)))
  })
})

describe('replay setups', () => {
  it('the same seed in another country keeps year and sex, changes the birthplace, and replays exactly', () => {
    const a = createLife('replay-1', MN)
    const setup = otherCountrySetup(a, 'JPN')
    const b = createLife('replay-1', setup)
    expect(b.character.identity.birthplace.countryIso).toBe('JPN')
    expect(b.character.identity.birthYear).toBe(a.character.identity.birthYear)
    expect(b.character.identity.gender).toBe(a.character.identity.gender)
    const done = runToEnd(b)
    const again = replay('replay-1', setup, done.decisions)
    expect(again.records.length).toBe(done.records.length)
    expect(again.state.netWorth).toBe(done.state.netWorth)
  })

  it('without overrides, generation is unchanged (old saves still replay)', () => {
    const a = createLife('replay-2', WORLD)
    const b = createLife('replay-2', { ...WORLD })
    expect(b.character).toEqual(a.character)
  })

  it('history keeps different runs of the same seed apart', () => {
    const a = runToEnd(createLife('replay-3', MN), 'first')
    const b = runToEnd(createLife('replay-3', MN), 'random')
    const k = (l: typeof a) => runKey({ seed: l.character.seed, setup: l.character.setup, decisions: l.decisions })
    expect(k(a)).toBe(k(runToEnd(createLife('replay-3', MN), 'first')))
    if (JSON.stringify(a.decisions) !== JSON.stringify(b.decisions)) expect(k(a)).not.toBe(k(b))
    expect(k(a)).not.toBe(runKey({ seed: 'replay-3', setup: otherCountrySetup(a, 'KOR'), decisions: a.decisions }))
  })
})
