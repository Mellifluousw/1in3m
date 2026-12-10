import { describe, expect, it } from 'vitest'
import { restoreFrom } from '../../features/simulation/useLife'
import { ENGINE_VERSION } from '../types'
import { KAZAKH_MN, MONGOLIAN } from '../../data/names/names'
import fixture from './__fixtures__/v6-lives.json'
import fixture7 from './__fixtures__/v7-lives.json'
import fixture8 from './__fixtures__/v8-lives.json'
import fixture9 from './__fixtures__/v9-lives.json'
import fixture10 from './__fixtures__/v10-lives.json'
import fixture11 from './__fixtures__/v11-lives.json'
import fixture12 from './__fixtures__/v12-lives.json'
import { fingerprint, playWithActs } from './fingerprint'
import { act, advance, autoChoose, createLife, replay, runToEnd } from './simulation'

/**
 * Saved lives must keep working after an update. The fixture was recorded with the v6 engine before any v7
 * rule existed; a life created as v6 must still play out exactly the same, choice for choice.
 */
describe('engine compatibility', () => {
  it('v6 lives replay exactly as they did under the v6 engine', () => {
    for (const [seed, fp] of Object.entries(fixture as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const life = runToEnd(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 6), i % 3 === 0 ? 'first' : 'random')
      expect(fingerprint(life), seed).toBe(fp)
    }
  })

  it('v7 lives (with player actions) replay exactly as they did under the v7 engine', () => {
    let withActs = 0
    for (const [seed, fp] of Object.entries(fixture7 as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const policy = i % 3 === 0 ? 'first' : 'random'
      const life = playWithActs(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 7), policy, advance, (l) => autoChoose(l, policy), act)
      if (life.decisions.some((d) => d.decisionId.startsWith('act:'))) withActs++
      expect(fingerprint(life), seed).toBe(fp)
      expect(fingerprint(replay(seed, life.character.setup, life.decisions, 7)), seed).toBe(fp)
    }
    expect(withActs).toBeGreaterThan(20)
  })

  it('v8 lives (with player actions) replay exactly as they did under the v8 engine', () => {
    for (const [seed, fp] of Object.entries(fixture8 as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const policy = i % 3 === 0 ? 'first' : 'random'
      const life = playWithActs(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 8), policy, advance, (l) => autoChoose(l, policy), act)
      expect(fingerprint(life), seed).toBe(fp)
      expect(fingerprint(replay(seed, life.character.setup, life.decisions, 8)), seed).toBe(fp)
    }
  })

  it('v9 lives (budget, insurance, savings mix) replay exactly as they did under the v9 engine', () => {
    for (const [seed, fp] of Object.entries(fixture9 as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const policy = i % 3 === 0 ? 'first' : 'random'
      const life = playWithActs(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 9), policy, advance, (l) => autoChoose(l, policy), act)
      expect(fingerprint(life), seed).toBe(fp)
      expect(fingerprint(replay(seed, life.character.setup, life.decisions, 9)), seed).toBe(fp)
    }
  })

  it('v10 lives (with conversations) replay exactly as they did under the v10 engine', () => {
    for (const [seed, fp] of Object.entries(fixture10 as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const policy = i % 3 === 0 ? 'first' : 'random'
      const life = playWithActs(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 10), policy, advance, (l) => autoChoose(l, policy), act)
      expect(fingerprint(life), seed).toBe(fp)
      expect(fingerprint(replay(seed, life.character.setup, life.decisions, 10)), seed).toBe(fp)
    }
  })

  it('v11 lives (safety fixes) replay exactly as they did under the v11 engine, with their old names', () => {
    for (const [seed, fp] of Object.entries(fixture11 as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const policy = i % 3 === 0 ? 'first' : 'random'
      const life = playWithActs(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 11), policy, advance, (l) => autoChoose(l, policy), act)
      expect(fingerprint(life), seed).toBe(fp)
      expect(fingerprint(replay(seed, life.character.setup, life.decisions, 11)), seed).toBe(fp)
    }
    const old = createLife('v11-names', { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' }, 11)
    if (!KAZAKH_MN.male.includes(old.character.identity.patronymic ?? '')) expect(MONGOLIAN.male).toContain(old.character.identity.patronymic)
  })

  it('v12 lives (names by sex) replay exactly as they did under the v12 engine, before dating became a choice', () => {
    for (const [seed, fp] of Object.entries(fixture12 as Record<string, string>)) {
      const [, mode, n] = seed.split('-')
      const i = Number(n)
      const policy = i % 3 === 0 ? 'first' : 'random'
      const life = playWithActs(createLife(seed, { version: 1, mode: mode as 'mongolia' | 'world', gender: 'random', decade: 'random', realism: i % 2 ? 'balanced' : 'realistic' }, 12), policy, advance, (l) => autoChoose(l, policy), act)
      expect(fingerprint(life), seed).toBe(fp)
      expect(fingerprint(replay(seed, life.character.setup, life.decisions, 12)), seed).toBe(fp)
      expect(life.decisions.some((d) => d.decisionId === 'dating' || d.decisionId === 'together'), seed).toBe(false)
    }
  })

  it('a v6 save in progress restores under v6 rules, and replay() accepts it', () => {
    const setup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' } as const
    const done = runToEnd(createLife('compat-1', setup, 6), 'first')
    const again = replay('compat-1', setup, done.decisions, 6)
    expect(fingerprint(again)).toBe(fingerprint(done))
    const { life, error } = restoreFrom({ seed: 'compat-1', setup, decisions: done.decisions.filter((d) => d.age < 30), engineVersion: 6, years: 30 })
    expect(error).toBeUndefined()
    expect(life?.character.engineVersion).toBe(6)
    expect(life?.records.length).toBe(30)
  })

  it('new lives use the current engine and unknown versions are refused', () => {
    const setup = { version: 1, mode: 'world', gender: 'random', decade: 'random', realism: 'balanced' } as const
    expect(createLife('compat-2', setup).character.engineVersion).toBe(ENGINE_VERSION)
    expect(restoreFrom({ seed: 'x', setup, decisions: [], engineVersion: 5, years: 3 }).error).toBe('version')
  })
})
