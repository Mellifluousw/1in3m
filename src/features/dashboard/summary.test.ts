import { describe, expect, it } from 'vitest'
import { countryByIso } from '../../data/countries/countries'
import { advance, autoChoose, createLife } from '../../engine/simulation/simulation'
import type { Life } from '../../engine/types'
import { backgroundDots, homeOf, lifeMap, roleOf, savingsOf, workingYears } from './summary'

const setup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' } as const

function liveTo(seed: string, age: number): Life {
  let l = createLife(seed, setup)
  for (let i = 0; i < 200 && l.state.alive && l.state.age < age; i++) l = l.pending ? autoChoose(l, 'first') : advance(l)
  return l
}

describe('dashboard read-outs', () => {
  it('only reports values that come from the life state', () => {
    for (const seed of ['dash-a', 'dash-b', 'dash-c', 'dash-d']) {
      const l = liveTo(seed, 35)
      const s = l.state
      expect(savingsOf(s)).toBeCloseTo(s.cash + s.investments)
      expect(workingYears(l)).toBe(l.records.filter((r) => r.occupation).length)
      expect(backgroundDots(l)).toBeGreaterThanOrEqual(1)
      expect(backgroundDots(l)).toBeLessThanOrEqual(4)
      const home = homeOf(s)
      if (s.livingWithParents) expect(home).toBe('parents')
      else if (s.property > 0) expect(home).toBe('own')
      if (s.job) expect(roleOf(l).title.en).not.toBe('Looking for work')
    }
  })

  it('a newborn lives with parents and is a young child', () => {
    const l = liveTo('dash-baby', 1)
    expect(homeOf(l.state)).toBe('parents')
    expect(roleOf(l).title.en).toBe('Young child')
  })

  it('the life map has one cell per lived year and reaches the sourced life expectancy', () => {
    const l = liveTo('dash-map', 30)
    const cells = lifeMap(l)
    const exp = Math.round(countryByIso(l.character.identity.birthplace.countryIso).lifeExpectancy)
    expect(cells.length % 10).toBe(0)
    expect(cells.length).toBeGreaterThan(exp)
    expect(cells.filter((c) => c.happiness !== null).length).toBe(l.records.length)
    expect(cells.filter((c) => c.expected).map((c) => c.age)).toEqual([exp])
    expect(cells.filter((c) => c.current)).toHaveLength(1)
    for (const c of cells) {
      const r = l.records.find((x) => x.age === c.age)
      if (r) expect(c.happiness).toBe(r.happiness)
    }
  })
})
