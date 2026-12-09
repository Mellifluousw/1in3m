import { describe, expect, it } from 'vitest'
import { SMALL_DECISIONS } from '../../engine/decisions/decisions'
import { fingerprint } from '../../engine/simulation/fingerprint'
import { createLife, replay } from '../../engine/simulation/simulation'
import { MAX_FRAME_MS, YEAR_MS, monthOf, tick, type Speed } from './clock'
import { stepLife } from './useLife'

const run = (ms: number, frame: number, speed: Speed) => {
  let st = { progress: 0 }, years = 0
  for (let t = 0; t < ms; t += frame) {
    const r = tick(st, frame, speed)
    st = { progress: r.progress }
    if (r.closed) years++
  }
  return years
}

describe('simulation clock', () => {
  it('1× is 30 seconds per year and each speed doubles it', () => {
    expect(YEAR_MS).toBe(30_000)
    expect(run(30_000 + 16, 16, 1)).toBe(1)
    expect(run(60_000 + 16, 16, 1)).toBe(2)
    expect(run(30_000 + 16, 16, 2)).toBe(2)
    expect(run(30_000 + 15, 15, 16)).toBe(16)
  })

  it('never closes more than one year in a frame, even after a 10-minute stall', () => {
    const r = tick({ progress: 0.99 }, 10 * 60_000, 16)
    expect(r.closed).toBe(true)
    expect(r.progress).toBe(0)
    const r2 = tick({ progress: 0 }, 10 * 60_000, 16)
    expect(r2.closed).toBe(false)
    expect(r2.progress).toBeCloseTo((MAX_FRAME_MS * 16) / YEAR_MS)
  })

  it('ignores bad frame times and shows months 1 to 12', () => {
    expect(tick({ progress: 0.5 }, -50, 4).progress).toBe(0.5)
    expect(tick({ progress: 0.5 }, Number.NaN, 4).progress).toBe(0.5)
    expect(monthOf(0)).toBe(1)
    expect(monthOf(0.999)).toBe(12)
  })
})

describe('who answers decisions', () => {
  const setup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' } as const

  it('big-only mode never stops for a small decision, and the character’s choices are recorded and replay', () => {
    for (let i = 0; i < 12; i++) {
      let l = createLife(`ask-big-${i}`, setup)
      for (let g = 0; g < 200 && l.state.alive; g++) {
        l = stepLife(l, 1, 'big')
        if (l.pending) {
          expect(SMALL_DECISIONS.has(l.pending.id), l.pending.id).toBe(false)
          l = stepLife({ ...l }, 0, 'none')
        }
      }
      expect(fingerprint(replay(l.character.seed, setup, l.decisions, l.character.engineVersion))).toBe(fingerprint(l))
    }
  })

  it('“just watch” plays a whole life without stopping', () => {
    const l = stepLife(createLife('ask-none', setup), 200, 'none')
    expect(l.state.alive).toBe(false)
    expect(l.pending).toBeNull()
    expect(l.decisions.length).toBeGreaterThan(3)
    expect(l.decisions.every((d) => d.auto)).toBe(true)
  })

  it('“every decision” asks small ones too', () => {
    let asked = false
    for (let i = 0; i < 10 && !asked; i++) {
      let l = createLife(`ask-all-${i}`, setup)
      for (let g = 0; g < 40 && l.state.alive && !asked; g++) {
        l = stepLife(l, 1, 'all')
        if (l.pending && SMALL_DECISIONS.has(l.pending.id)) asked = true
        else if (l.pending) l = stepLife(l, 0, 'none')
      }
    }
    expect(asked).toBe(true)
  })
})
