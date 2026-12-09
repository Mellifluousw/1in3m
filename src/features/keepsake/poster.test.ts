import { describe, expect, it } from 'vitest'
import type { BirthSetup } from '../../engine/types'
import { createLife, runToEnd } from '../../engine/simulation/simulation'
import { posterMoments, warmthStep } from './poster'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }

describe('keepsake poster', () => {
  it('maps happiness to four warmth steps', () => {
    expect([0, 34, 35, 54, 55, 74, 75, 100, -5, 140].map(warmthStep)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 0, 3])
  })

  it('picks at most four moments, in order, never the death', () => {
    for (const seed of ['poster-1', 'poster-2', 'poster-3', 'poster-4', 'poster-5']) {
      const life = runToEnd(createLife(seed, MN))
      const ms = posterMoments(life)
      expect(ms.length).toBeLessThanOrEqual(4)
      expect(ms.some((m) => m.id === 'death')).toBe(false)
      expect(new Set(ms).size).toBe(ms.length)
      ms.forEach((m, i) => i && expect(m.age).toBeGreaterThanOrEqual(ms[i - 1].age))
    }
  })
})
