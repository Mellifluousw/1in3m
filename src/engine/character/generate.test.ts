import { describe, expect, it } from 'vitest'
import { generateCharacter } from './generate'
import type { BirthSetup } from '../types'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }

describe('birth generator', () => {
  it('is reproducible from its seed', () => {
    expect(generateCharacter('abc', MN)).toEqual(generateCharacter('abc', MN))
  })
  it('respects optional preferences only', () => {
    const c = generateCharacter('x1', { ...MN, gender: 'female', decade: '2000' })
    expect(c.identity.gender).toBe('female')
    // Every new life is born in 2026, whatever an old saved decade preference says.
    expect(c.identity.birthYear).toBe(2026)
    expect(generateCharacter('x2', { ...MN, mode: 'world' }).identity.birthYear).toBe(2026)
    // A replay can still pin another year.
    expect(generateCharacter('x1', { ...MN, birthYear: 1999 }).identity.birthYear).toBe(1999)
  })
  it('Mongolia mode is always born in Mongolia with MNT, and UB share is near its census share', () => {
    let ub = 0
    for (let i = 0; i < 3000; i++) {
      const c = generateCharacter(`mn${i}`, MN)
      expect(c.identity.birthplace.countryIso).toBe('MNG')
      expect(c.money.code).toBe('MNT')
      if (c.identity.birthplace.settlement === 'capital') ub++
    }
    // 1,539,810 / 3,296,866 ≈ 46.7% in the 2020 census
    expect(ub / 3000).toBeGreaterThan(0.43)
    expect(ub / 3000).toBeLessThan(0.5)
  })
  it('world mode covers many countries', () => {
    const set = new Set<string>()
    for (let i = 0; i < 2000; i++) set.add(generateCharacter(`w${i}`, WORLD).identity.birthplace.countryIso)
    expect(set.size).toBeGreaterThanOrEqual(15)
  })
  it('rural births are not automatically poor', () => {
    let rural = 0, ruralComfortable = 0
    for (let i = 0; i < 3000; i++) {
      const c = generateCharacter(`r${i}`, MN)
      if (c.identity.birthplace.settlement === 'countryside') {
        rural++
        if (c.family.incomePercentile >= 55) ruralComfortable++
      }
    }
    expect(rural).toBeGreaterThan(100)
    expect(ruralComfortable / rural).toBeGreaterThan(0.12)
  })
  it('keeps all attributes in range', () => {
    for (let i = 0; i < 500; i++) {
      const c = generateCharacter(`k${i}`, i % 2 ? MN : WORLD)
      for (const v of Object.values(c.start)) {
        if (typeof v !== 'number') continue
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(100)
      }
      expect(c.family.householdIncomeMonthly).toBeGreaterThan(0)
      expect(c.identity.displayName.length).toBeGreaterThan(1)
    }
  })
})
