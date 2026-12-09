import { describe, expect, it } from 'vitest'
import { createLife, runToEnd } from '../../engine/simulation/simulation'
import type { BirthSetup } from '../../engine/types'
import { splitPoint } from './compare'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }

describe('splitPoint', () => {
  it('finds the first different choice of the same person', () => {
    let found = 0
    for (let i = 0; i < 10; i++) {
      const a = runToEnd(createLife(`split-${i}`, MN), 'first')
      const b = runToEnd(createLife(`split-${i}`, MN), 'random')
      const sp = splitPoint(a, b)
      const k = a.decisions.findIndex((d, j) => !b.decisions[j] || d.optionId !== b.decisions[j].optionId || d.decisionId !== b.decisions[j].decisionId)
      if (k < 0 || k >= b.decisions.length) continue
      found++
      expect(sp).not.toBeNull()
      expect(sp!.age).toBe(Math.min(a.decisions[k].age, b.decisions[k].age))
      // Everything before the split is identical.
      const before = (l: typeof a) => l.records.filter((r) => r.age < sp!.age).map((r) => r.netWorth)
      expect(before(a)).toEqual(before(b))
    }
    expect(found).toBeGreaterThan(3)
  })

  it('is null for different people or identical choices', () => {
    const a = runToEnd(createLife('split-x', MN), 'first')
    expect(splitPoint(a, runToEnd(createLife('split-x', MN), 'first'))).toBeNull()
    expect(splitPoint(a, runToEnd(createLife('split-y', MN), 'random'))).toBeNull()
  })
})
