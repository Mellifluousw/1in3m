import { describe, expect, it } from 'vitest'
import { advance, choose, createLife, decideForCharacter, settle } from '../simulation/simulation'
import { KAZAKH_MN, MONGOLIAN_V12, MORE_GIVEN, MORE_KAZAKH_MN, WORLD_NAMES } from '../../data/names/names'
import { DATING_AGES, DATING_GAP, DATING_MAX_ASKS } from './dating'
import type { BirthSetup, DecisionPrompt, Life } from '../types'

const setup = (i: number): BirthSetup => ({ version: 1, mode: i % 2 ? 'world' : 'mongolia', gender: 'random', decade: 'random', realism: i % 3 ? 'realistic' : 'balanced' })

/** Play a whole life; `pick` answers each decision. Every prompt is kept. */
function play(seed: string, i: number, pick: (l: Life) => Life = decideForCharacter) {
  let l = createLife(seed, setup(i))
  const prompts: DecisionPrompt[] = []
  for (let g = 0; g < 700 && l.state.alive; g++) {
    if (l.pending) { prompts.push(l.pending); l = settle(pick(l)) } else l = advance(l)
  }
  return { life: l, prompts }
}

/** Always say yes to looking (first non-"not now" option), to stress the dating rules. */
const eager = (l: Life) => {
  const p = l.pending!
  if (p.id === 'dating') return choose(l, p.options.find((o) => o.id !== 'notNow')!.id)
  return decideForCharacter(l)
}

const all = (sex: 'male' | 'female') => new Set([
  ...MONGOLIAN_V12[sex], ...KAZAKH_MN[sex], ...MORE_KAZAKH_MN[sex],
  ...Object.values(WORLD_NAMES).flatMap((p) => p[sex]), ...Object.values(MORE_GIVEN).flatMap((p) => p[sex]),
])

describe('dating as a choice (engine v13)', () => {
  const runs = Array.from({ length: 160 }, (_, i) => play(`date-${i}`, i, i % 2 ? eager : decideForCharacter))

  it('is asked only to single adults, at most 4 times, at least 4 years apart, and never at school', () => {
    let asked = 0
    for (const { life } of runs) {
      const ages = life.decisions.filter((d) => d.decisionId === 'dating').map((d) => d.age)
      asked += ages.length
      expect(ages.length, life.character.seed).toBeLessThanOrEqual(DATING_MAX_ASKS)
      for (const a of ages) expect(a, life.character.seed).toBeGreaterThanOrEqual(DATING_AGES[0])
      for (const a of ages) expect(a, life.character.seed).toBeLessThanOrEqual(DATING_AGES[1])
      for (let k = 1; k < ages.length; k++) expect(ages[k] - ages[k - 1], life.character.seed).toBeGreaterThanOrEqual(DATING_GAP)
    }
    expect(asked).toBeGreaterThan(100)
  })

  it('nothing romantic before 16: the only teen moment is the gentle crush at 16', () => {
    const romantic = new Set(['dating', 'together', 'proposal', 'crush16'])
    for (const { life } of runs) for (const d of life.decisions) if (romantic.has(d.decisionId)) expect(d.age, `${life.character.seed} ${d.decisionId}`).toBeGreaterThanOrEqual(16)
    for (const { life } of runs) for (const r of life.records) if (r.age < 18) {
      expect(r.events.some((e) => ['partner', 'wedding', 'breakup', 'together'].includes(e.id)), `${life.character.seed} age ${r.age}`).toBe(false)
    }
  })

  it('looking can lead to a relationship, a break-up or a marriage, and the one-year question comes once per partner', () => {
    let met = 0, wed = 0, parted = 0
    for (const { life } of runs) {
      const recs = life.records
      met += recs.filter((r) => r.events.some((e) => e.id === 'partner' && e.category === 'family' && e.title.en.startsWith('You have a'))).length
      wed += life.state.married || recs.some((r) => r.events.some((e) => e.id === 'wedding' || e.id === 'proposal' && e.title.en === 'Got married')) ? 1 : 0
      parted += recs.filter((r) => r.events.some((e) => e.id === 'breakup' || (e.id === 'together' && e.title.en === 'Separate ways'))).length
      // Each 'together' answer belongs to a different partner: between two answers a new partner was met.
      const tAges = life.decisions.filter((d) => d.decisionId === 'together').map((d) => d.age)
      const metAges = recs.filter((r) => r.events.some((e) => e.id === 'partner')).map((r) => r.age)
      for (let k = 1; k < tAges.length; k++) expect(metAges.some((a) => a >= tAges[k - 1] && a < tAges[k]), life.character.seed).toBe(true)
    }
    expect(met).toBeGreaterThan(20)
    expect(wed).toBeGreaterThan(40)
    expect(parted).toBeGreaterThan(5)
  })

  it('no wedding in the first two years of a relationship', () => {
    for (const { life } of runs) {
      let since = -99
      for (const r of life.records) {
        if (r.events.some((e) => e.id === 'partner')) since = r.age
        if (r.events.some((e) => e.id === 'wedding' || (e.id === 'proposal' && e.title.en === 'Got married'))) expect(r.age - since, life.character.seed).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('a partner’s name and the girlfriend/boyfriend wording follow the partner’s sex', () => {
    const female = all('female'), male = all('male')
    let n = 0
    for (const { life, prompts } of runs) {
      const g = life.character.identity.gender
      for (const p of prompts.filter((x) => x.id === 'dating')) expect(p.title.en, life.character.seed).toBe(g === 'male' ? 'Look for a girlfriend?' : 'Look for a boyfriend?')
      for (const r of life.records) for (const e of r.events) if (e.id === 'partner' && e.title.en.startsWith('You have a')) {
        expect(e.title.en).toBe(g === 'male' ? 'You have a girlfriend' : 'You have a boyfriend')
        expect(e.title.mn).toBe(g === 'male' ? 'Найз охинтой боллоо' : 'Найз залуутай боллоо')
      }
      const P = life.state.kin.partner
      if (P) {
        n++
        expect((g === 'male' ? female : male).has(P.name), `${life.character.seed}: ${P.name}`).toBe(true)
      }
    }
    expect(n).toBeGreaterThan(20)
  })

  it('a first love who said yes at 16 can be written to once, as an adult', () => {
    let offered = 0
    for (const { life, prompts } of runs) {
      const fl = prompts.filter((p) => p.id === 'dating' && p.options.some((o) => o.id === 'firstLove'))
      offered += fl.length
      if (fl.length) expect(life.decisions.some((d) => d.decisionId === 'crush16' && d.optionId === 'ask'), life.character.seed).toBe(true)
      expect(life.decisions.filter((d) => d.optionId === 'firstLove').length).toBeLessThanOrEqual(1)
    }
    expect(offered).toBeGreaterThan(0)
  })
})
