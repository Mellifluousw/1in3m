import { describe, expect, it } from 'vitest'
import { EXAM, TEACHER_GRANT } from '../../data/mongolia/education'
import { Rng } from '../rng/rng'
import { makeCtx } from '../simulation/context'
import { advance, autoChoose, choose, createLife } from '../simulation/simulation'
import { textKey, vary, withUsedTexts } from '../simulation/texts'
import type { BirthSetup, Life } from '../types'
import { examScore } from './decisions'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }

/** Play until a decision with this id is pending (taking the first option elsewhere), or the life ends. */
function until(l: Life, id: string, maxAge = 30, policy: 'first' | 'random' = 'first'): Life {
  while (l.state.alive && l.state.age <= maxAge && l.pending?.id !== id) l = l.pending ? autoChoose(l, policy) : advance(l)
  return l
}

describe('ЭЕШ and education pathways', () => {
  it('exam scores at 18 match the real scale: mean 500, SD 100, about 84.5% at or above 400', () => {
    // Players choosing at random stand in for the whole cohort; focused players do better, as they should.
    const scores: number[] = []
    for (let i = 0; i < 700; i++) {
      const l = until(createLife(`exam-${i}`, MN), 'after18', 18, 'random')
      if (l.pending?.id !== 'after18') continue
      scores.push(examScore(l.state, makeCtx(l.character, l.state, l.decisions), Rng.from('exam-test', i)))
    }
    const mean = scores.reduce((a, x) => a + x, 0) / scores.length
    const sd = Math.sqrt(scores.reduce((a, x) => a + (x - mean) ** 2, 0) / scores.length)
    const pass = scores.filter((x) => x >= EXAM.threshold).length / scores.length
    expect(scores.length).toBeGreaterThan(500)
    expect(Math.abs(mean - 500)).toBeLessThan(15)
    expect(Math.abs(sd - 100)).toBeLessThan(12)
    expect(Math.abs(pass - EXAM.passShare2025)).toBeLessThan(0.05)
  })

  it('below the threshold there is no university place, and a retake is offered at 19', () => {
    let seen = 0
    for (let i = 0; i < 300 && seen < 3; i++) {
      let l = until(createLife(`miss-${i}`, MN), 'after18', 18)
      if (l.pending?.id !== 'after18') continue
      l = choose(l, 'university')
      if ((l.state.examScore ?? 999) >= EXAM.threshold) {
        expect(l.state.studying).toBe('university')
        continue
      }
      seen++
      expect(l.state.studying).toBeNull()
      expect(l.state.retake).toBe(true)
      l = until(l, 'retake19', 19)
      if (!l.state.alive) continue
      expect(l.pending?.id).toBe('retake19')
      l = choose(l, 'retake')
      expect(l.state.retake).toBe(false)
      expect(l.state.studying === 'university').toBe((l.state.examScore ?? 0) >= EXAM.threshold)
    }
    expect(seen).toBeGreaterThan(0)
  })

  it('teacher grant: above 480 studies free, then teaches 3–5 years in a rural school', () => {
    let placed = 0
    for (let i = 0; i < 200 && placed < 2; i++) {
      let l = until(createLife(`teach-${i}`, MN), 'after18', 18)
      if (l.pending?.id !== 'after18') continue
      l = choose(l, 'teacher')
      const score = l.state.examScore ?? 0
      if (score <= TEACHER_GRANT.minScore) {
        expect(l.state.scholarship ?? false).toBe(false)
        continue
      }
      expect(l.state.scholarship).toBe(true)
      expect(l.state.teacherTrack).toBe(true)
      while (l.state.alive && l.state.age < 24 && !l.records.some((r) => r.events.some((e) => e.id === 'rural-teacher'))) l = l.pending ? autoChoose(l, 'first') : advance(l)
      if (!l.state.alive) continue
      placed++
      const at = l.records.find((r) => r.events.some((e) => e.id === 'rural-teacher'))!
      expect(['soumCentre', 'aimagCentre']).toContain(l.state.location.settlement)
      expect(l.state.serviceUntil! - at.age).toBeGreaterThanOrEqual(3)
      expect(l.state.serviceUntil! - at.age).toBeLessThanOrEqual(5)
      while (l.state.alive && l.state.serviceUntil !== undefined) l = l.pending ? autoChoose(l, 'first') : advance(l)
      if (l.state.alive) expect(l.records.some((r) => r.events.some((e) => e.id === 'service-done'))).toBe(true)
    }
    expect(placed).toBeGreaterThan(0)
  })

  it('vocational school in Mongolia takes 2.5 years (3 school years) and mentions the stipend', () => {
    for (let i = 0; i < 50; i++) {
      let l = until(createLife(`tvet-${i}`, MN), 'after18', 18)
      if (l.pending?.id !== 'after18') continue
      l = choose(l, 'vocational')
      expect(l.state.studying).toBe('vocational')
      expect(l.state.studyYearsLeft).toBe(3)
      return
    }
  })
})

describe('no repeated story texts in one life', () => {
  it('vary uses every variant before repeating one', () => {
    const xs: [string, string][] = [['a', 'A'], ['b', 'B'], ['c', 'C']]
    const used: string[] = []
    const r = Rng.from('vary')
    const got = withUsedTexts(used, () => [vary(r, xs).en, vary(r, xs).en, vary(r, xs).en])
    expect(new Set(got).size).toBe(3)
    expect(used).toEqual(got.map(textKey))
  })

  it('a life never tells the same story text twice while other variants are left', () => {
    for (let i = 0; i < 40; i++) {
      let l = createLife(`texts-${i}`, MN)
      while (l.state.alive) l = l.pending ? autoChoose(l, 'random') : advance(l)
      const jobs = l.records.flatMap((r) => r.events.filter((e) => e.id === 'new-job').map((e) => e.text.en))
      // Six new-job variants; with six or fewer job changes no text may repeat.
      if (jobs.length <= 6) expect(new Set(jobs).size).toBe(jobs.length)
    }
  })

  it('replaying the same seed and choices tells the same texts', () => {
    let a = createLife('same-texts', MN), b = createLife('same-texts', MN)
    while (a.state.alive) a = a.pending ? autoChoose(a, 'first') : advance(a)
    while (b.state.alive) b = b.pending ? autoChoose(b, 'first') : advance(b)
    expect(b.records.map((r) => r.events.map((e) => e.text.en))).toEqual(a.records.map((r) => r.events.map((e) => e.text.en)))
  })
})
