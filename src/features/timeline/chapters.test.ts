import { describe, expect, it } from 'vitest'
import { advance, autoChoose, createLife, runToEnd } from '../../engine/simulation/simulation'
import type { BirthSetup, YearRecord } from '../../engine/types'
import { CHAPTERS, chapterIndex, chaptersOf, momentsOf, moodOf, placesLine, placesOf } from './chapters'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const rec = (age: number, happiness: number, place = 'Darkhan'): YearRecord => ({
  age, year: 2000 + age, place: { mn: place, en: place }, activity: { mn: 'a', en: 'a' }, incomeMonthly: 0, netWorth: 0, priceIndex: 1,
  health: 80, happiness, education: 50, relationships: 50, career: 0, events: [],
})

describe('life chapters', () => {
  it('cover every age from 0 to 200 with no gaps or overlaps', () => {
    for (let a = 0; a <= 200; a++) expect(CHAPTERS.filter((c) => a >= c.from && a <= c.to)).toHaveLength(1)
    expect(chapterIndex(15)).toBe(2)
    expect(chapterIndex(18)).toBe(2)
  })

  it('split a finished life into chapters, newest first, holding every year once', () => {
    const life = runToEnd(createLife('chapters-1', MN), 'first')
    const ch = chaptersOf(life)
    expect(ch.length).toBeGreaterThan(0)
    expect(ch.map((c) => c.index)).toEqual([...ch.map((c) => c.index)].sort((a, b) => b - a))
    expect(ch.flatMap((c) => c.records).length).toBe(life.records.length)
    expect(ch.every((c) => c.done)).toBe(true)
    for (const c of ch) {
      expect(c.records[0].age).toBe(c.from)
      expect(c.records.at(-1)!.age).toBe(c.to)
      expect(c.moments.every((e) => e.id !== 'born')).toBe(true)
    }
  })

  it('mark only the chapter being lived as not done', () => {
    let life = createLife('chapters-2', MN)
    while (life.state.alive && life.state.age < 20) life = life.pending ? autoChoose(life, 'first') : advance(life)
    if (!life.state.alive) return // a child death is allowed by the model
    const ch = chaptersOf(life)
    expect(ch[0].done).toBe(false)
    expect(ch[0].index).toBe(chapterIndex(life.state.age))
    expect(ch.slice(1).every((c) => c.done)).toBe(true)
  })

  it('give the mood from average happiness', () => {
    expect(moodOf([rec(1, 80), rec(2, 70)])).toBe('bright')
    expect(moodOf([rec(1, 50)])).toBe('steady')
    expect(moodOf([rec(1, 30), rec(2, 40)])).toBe('hard')
  })

  it('name each place once, in the order it was lived in', () => {
    const places = placesOf([rec(1, 50, 'Darkhan'), rec(2, 50, 'Ulaanbaatar'), rec(3, 50, 'Darkhan')])
    expect(places.map((p) => p.en)).toEqual(['Darkhan', 'Ulaanbaatar'])
    expect(placesLine(places)).toEqual({ mn: 'Darkhan, дараа нь Ulaanbaatar', en: 'Darkhan, then Ulaanbaatar' })
  })
  it('show important moments first, everyday events when there are none, and call a chapter quiet only when nothing happened', () => {
    const ev = (id: string, important = false) => ({ id, category: 'career' as const, title: { mn: id, en: id }, text: { mn: '', en: '' }, why: [], important })
    const a = { ...rec(1, 50), events: [ev('born', true), ev('promotion')] }
    const b = { ...rec(2, 50), events: [ev('wedding', true)] }
    expect(momentsOf([a, b]).map((e) => e.id)).toEqual(['wedding'])
    expect(momentsOf([a]).map((e) => e.id)).toEqual(['promotion'])
    expect(momentsOf([rec(3, 50)])).toEqual([])
  })
})
