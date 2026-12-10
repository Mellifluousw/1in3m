import { describe, expect, it } from 'vitest'
import { MONGOLIAN, MONGOLIAN_V12, mongolianPool } from './names'
import { createLife, runToEnd } from '../../engine/simulation/simulation'

const MN = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' } as const
const FEMALE_ROLES = new Set(['mother', 'grandmother', 'sister', 'daughter'])
const MALE_ROLES = new Set(['father', 'grandfather', 'brother', 'son'])

describe('Mongolian names by sex (1212.mn, engine v12)', () => {
  it('no name is in both the boys and the girls list, and none repeats', () => {
    const m = new Set(MONGOLIAN_V12.male)
    const f = new Set(MONGOLIAN_V12.female)
    expect(m.size).toBe(MONGOLIAN_V12.male.length)
    expect(f.size).toBe(MONGOLIAN_V12.female.length)
    expect([...m].filter((n) => f.has(n))).toEqual([])
    expect(f.has('Хүслэн')).toBe(true)
    expect(m.has('Хүслэн')).toBe(false)
  })

  it('older lives keep their old pool', () => {
    expect(mongolianPool(11)).toBe(MONGOLIAN)
    expect(mongolianPool(12)).toBe(MONGOLIAN_V12)
  })

  it('a v12 life names the character and the whole family by the right sex', () => {
    let checked = 0
    for (let i = 0; i < 60; i++) {
      const life = runToEnd(createLife(`names-${i}`, MN), 'random')
      const id = life.character.identity
      if (id.patronymic && !MONGOLIAN_V12.male.includes(id.patronymic)) continue // Kazakh family
      const list = id.gender === 'female' ? MONGOLIAN_V12.female : MONGOLIAN_V12.male
      expect(list, id.givenName).toContain(id.givenName)
      const K = life.state.kin
      const all = [K.mother, K.father, ...K.grandparents, ...K.siblings, ...K.kids].filter((k): k is NonNullable<typeof k> => !!k)
      for (const k of all) {
        if (FEMALE_ROLES.has(k.role)) expect(MONGOLIAN_V12.female, `${k.role} ${k.name}`).toContain(k.name)
        if (MALE_ROLES.has(k.role)) expect(MONGOLIAN_V12.male, `${k.role} ${k.name}`).toContain(k.name)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(100)
  })
})
