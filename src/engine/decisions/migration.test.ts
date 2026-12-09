import { describe, expect, it } from 'vitest'
import { advance, autoChoose, choose, createLife, replay } from '../simulation/simulation'
import type { BirthSetup, Life } from '../types'
import { RETURN_QUESTION_AFTER } from './migration'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }

function until(l: Life, id: string, maxAge = 80): Life {
  while (l.state.alive && l.state.age <= maxAge && l.pending?.id !== id) l = l.pending ? autoChoose(l, 'first') : advance(l)
  return l
}
/** Find a life that reaches the age-25 choice, then choose to work abroad. */
function goingAbroad(setup: BirthSetup, tag: string): Life {
  for (let i = 0; i < 30; i++) {
    const l = until(createLife(`${tag}-${i}`, setup), 'age25', 25)
    if (l.pending?.id === 'age25') return advance(choose(l, 'abroad'))
  }
  throw new Error('no life reached 25')
}

describe('migration', () => {
  it('asks where to go: Korea and Japan first for Mongolians, plus a way to stay', () => {
    const l = goingAbroad(MN, 'mig-mn')
    expect(l.pending?.id).toBe('destination')
    const ids = l.pending!.options.map((o) => o.id)
    expect(ids.slice(0, 2)).toEqual(['KOR', 'JPN'])
    expect(ids).toContain('stay')
    expect(l.pending!.options[0].hint.en).toMatch(/EPS-TOPIK/)
  })

  it('moves to the chosen country, then asks after five years whether to stay or return', () => {
    let l = goingAbroad(MN, 'mig-mn')
    const at = l.state.age
    l = choose(l, 'JPN')
    expect(l.state.location.countryIso).toBe('JPN')
    expect(l.state.abroadSince).toBe(at)
    l = until(l, 'returnHome', at + RETURN_QUESTION_AFTER + 3)
    if (!l.state.alive) return
    expect(l.pending?.id).toBe('returnHome')
    expect(l.state.age).toBe(at + RETURN_QUESTION_AFTER)
    const home = choose(l, 'return')
    expect(home.state.location.countryIso).toBe('MNG')
    expect(home.state.abroadSince).toBeUndefined()
    const stay = choose(l, 'stay')
    expect(stay.state.location.countryIso).toBe('JPN')
    expect(stay.state.settledAbroad).toBe(true)
    // Settling ends the question for good.
    expect(until(advance(stay), 'returnHome', at + 20).pending?.id).not.toBe('returnHome')
  })

  it('"stay after all" keeps the life at home', () => {
    const l = choose(goingAbroad(WORLD, 'mig-w'), 'stay')
    expect(l.state.location.countryIso).toBe(l.character.identity.birthplace.countryIso)
    expect(l.state.planAbroad).toBeUndefined()
  })

  it('world lives are offered three richer countries, the same ones on replay', () => {
    const l = goingAbroad(WORLD, 'mig-w2')
    const opts = l.pending!.options.filter((o) => o.id !== 'stay').map((o) => o.id)
    expect(new Set(opts).size).toBe(3)
    expect(opts).not.toContain(l.character.identity.birthplace.countryIso)
    const again = replay(l.character.seed, l.character.setup, l.decisions)
    expect(again.pending?.options.map((o) => o.id)).toEqual(l.pending!.options.map((o) => o.id))
  })
})
