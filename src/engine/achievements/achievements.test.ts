import { describe, expect, it } from 'vitest'
import { dailySeed, dailySetup, todayKey } from '../../features/challenge/daily'
import { advance, autoChoose, createLife, runToEnd } from '../simulation/simulation'
import { ALL_ACHIEVEMENTS, lifeAchievements, unlocked } from './achievements'

describe('achievements', () => {
  it('ids are unique and every life earns only known badges', () => {
    const ids = ALL_ACHIEVEMENTS.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    let total = 0
    for (let i = 0; i < 60; i++) {
      const got = lifeAchievements(runToEnd(createLife(`ach${i}`, { version: 1, mode: i % 2 ? 'world' : 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' })))
      for (const g of got) expect(ids).toContain(g)
      total += got.length
    }
    // Badges are reachable but not handed out for everything.
    expect(total / 60).toBeGreaterThan(1)
    expect(total / 60).toBeLessThan(10)
  })

  it('collection badges look across lives', () => {
    const lives = [
      { seed: 'a', mode: 'mongolia' as const, countryIso: 'MNG', achievements: ['dzud'] },
      { seed: 'b', mode: 'world' as const, countryIso: 'JPN', daily: '2026-12-08' },
    ]
    const u = unlocked(lives)
    expect(u.has('both-worlds')).toBe(true)
    expect(u.has('daily')).toBe(true)
    expect(u.has('dzud')).toBe(true)
    expect(u.has('five-countries')).toBe(false)
  })

  it('the daily challenge gives everyone the same birth on the same date', () => {
    const k = todayKey(new Date(2026, 11, 8))
    expect(k).toBe('2026-12-08')
    const a = createLife(dailySeed(k), dailySetup(k)).character.identity
    const b = createLife(dailySeed(k), dailySetup(k)).character.identity
    expect(a).toEqual(b)
  })

  it('daily lives always get past early childhood', () => {
    for (let d = 1; d <= 20; d++) {
      const k = todayKey(new Date(2027, 0, d))
      let l = createLife(dailySeed(k), dailySetup(k))
      for (let i = 0; i < 12 && l.state.alive; i++) l = l.pending ? autoChoose(l, 'first') : advance(l)
      expect(l.state.alive).toBe(true)
    }
  })
})
