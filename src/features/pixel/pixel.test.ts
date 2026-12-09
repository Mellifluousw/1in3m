import { describe, expect, it } from 'vitest'
import { createLife, runToEnd } from '../../engine/simulation/simulation'
import type { BirthSetup } from '../../engine/types'
import { ROW_BUDGET, familyAt, fitRow, homeKind, memberWidth } from './pixel'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' }

describe('pixel family row', () => {
  it('puts a family horse beside the home, never in the row as another animal', () => {
    const l = createLife('horse-test', MN)
    const kin = { ...l.state.kin, pet: { name: 'Хүрэн', kind: 'horse' as const, age: 4 } }
    const f = familyAt(l.character, kin, 10, 10)
    expect(f.horse).toBe(true)
    expect(f.members.some((m) => m.kind === 'pet')).toBe(false)
  })

  it('keeps dogs and cats in the row', () => {
    const l = createLife('dog-test', MN)
    const kin = { ...l.state.kin, pet: { name: 'Банхар', kind: 'dog' as const, age: 2 } }
    const f = familyAt(l.character, kin, 10, 10)
    expect(f.horse).toBe(false)
    expect(f.members.filter((m) => m.kind === 'pet')).toHaveLength(1)
  })

  it('picks the home from the housing type', () => {
    expect(homeKind('MNG', 'countryside', 'Ger (moves with the seasons)')).toBe('ger-steppe')
    expect(homeKind('MNG', 'capital', 'Ger in a ger district')).toBe('ger-district')
    expect(homeKind('MNG', 'capital', 'Apartment')).toBe('apartment')
  })

  it('fits even very big families beside the home, keeping the character and the closest people', () => {
    for (let i = 0; i < 60; i++) {
      const l = runToEnd(createLife(`big-${i}`, MN), 'first')
      for (let at = 0; at <= l.state.age; at += 5) {
        const f = familyAt(l.character, l.state.kin, l.state.age, at)
        const width = f.members.reduce((a, m) => a + memberWidth(m), 0)
        expect(width, `life ${i} at ${at}`).toBeLessThanOrEqual(ROW_BUDGET)
        expect(f.members.some((m) => m.me)).toBe(true)
      }
    }
  })

  it('drops grandparents before children when the row is full', () => {
    const p = (role: string) => ({ role, stage: 'adult' as const, gender: 'male' as const, seed: 1 })
    const row = [p('grandfather'), p('grandmother'), p('mother'), p('me'), p('son'), p('daughter')]
    expect(fitRow(row, 12 * 4).map((m) => m.role)).toEqual(['mother', 'me', 'son', 'daughter'])
  })
})

describe('moment scenes', () => {
  it('picks the most memorable moment of a year', async () => {
    const { momentOf } = await import('./pixel')
    expect(momentOf([{ id: 'promotion' }])).toBeNull()
    expect(momentOf([{ id: 'university' }, { id: 'wedding' }])).toBe('wedding')
    expect(momentOf([{ id: 'move-abroad' }, { id: 'retire' }])).toBe('abroad')
    expect(momentOf([{ id: 'child' }, { id: 'graduate' }])).toBe('newborn')
  })

  it('draws the prop behind the family and changes the scene', async () => {
    const { lifeSceneAt } = await import('./pixel')
    const { createLife, runToEnd } = await import('../../engine/simulation/simulation')
    const life = runToEnd(createLife('moment-px', { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }))
    const at = Math.min(30, life.state.age)
    const plain = lifeSceneAt(life, at).buf.px
    for (const k of ['wedding', 'newborn', 'graduation', 'abroad', 'business', 'home', 'retire', 'study'] as const) {
      const px = lifeSceneAt(life, at, k).buf.px
      expect(px.some((v, i) => v !== plain[i]), k).toBe(true)
    }
    // Same inputs, same picture (replays look the same).
    expect(lifeSceneAt(life, at, 'wedding').buf.px).toEqual(lifeSceneAt(life, at, 'wedding').buf.px)
  })
})

describe('who is in the picture', () => {
  it('never draws grandparents: only parents, siblings, partner, children and the character', async () => {
    const { familyAt } = await import('./pixel')
    for (let i = 0; i < 40; i++) {
      const life = runToEnd(createLife(`fam-only-${i}`, { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }))
      for (const at of [0, 8, 20, 40]) {
        if (at > life.state.age) continue
        const roles = familyAt(life.character, life.state.kin, life.state.age, at).members.map((m) => (m as { role?: string }).role).filter(Boolean)
        expect(roles.some((r) => r === 'grandmother' || r === 'grandfather')).toBe(false)
      }
    }
  })
})
