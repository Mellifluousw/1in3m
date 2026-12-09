import { describe, expect, it } from 'vitest'
import { advance, createLife } from '../../engine/simulation/simulation'
import { ENGINE_VERSION, type BirthSetup } from '../../engine/types'
import { restoreFrom } from './useLife'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'balanced' }

describe('restoring a saved life', () => {
  it('replays a life saved with the current engine to the same age', () => {
    let l = createLife('restore-me', MN)
    for (let i = 0; i < 6; i++) l = advance(l)
    const r = restoreFrom({ seed: 'restore-me', setup: MN, decisions: l.decisions, engineVersion: ENGINE_VERSION, years: l.records.length })
    expect(r.error).toBeUndefined()
    expect(r.life?.records.length).toBe(l.records.length)
    expect(r.life?.character.identity.displayName).toBe(l.character.identity.displayName)
  })

  it('hands back a life from rules this build no longer has (v5) so the player can start again as the same person', () => {
    const saved = { seed: 'old-one', setup: MN, decisions: [], engineVersion: 5, years: 12 }
    const r = restoreFrom(saved)
    expect(r.life).toBeNull()
    expect(r.error).toBe('version')
    expect(r.stale).toEqual(saved)
    expect(createLife(r.stale!.seed, r.stale!.setup).character.seed).toBe('old-one')
  })

  it('returns nothing when there is no saved life', () => {
    expect(restoreFrom(null)).toEqual({ life: null })
  })
})
