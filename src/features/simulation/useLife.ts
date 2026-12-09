import { useCallback, useEffect, useRef, useState } from 'react'
import { lifeAchievements } from '../../engine/achievements/achievements'
import { summarize } from '../../engine/simulation/biography'
import { dailyDate } from '../challenge/daily'
import { act as engineAct, advance, choose as engineChoose, createLife, settle } from '../../engine/simulation/simulation'
import { isSupportedVersion, type Life } from '../../engine/types'
import { addHistory, runKey, loadCurrent, saveCurrent, type SavedLife } from './lifeStore'

export const SPEEDS = [1, 2, 4, 8, 16] as const
export type Speed = (typeof SPEEDS)[number]
const BASE_MS = 1100 // one simulated year at 1×

/** Advance `years`, stopping at decisions and death; surfaces a decision that is due right now. */
export function stepLife(cur: Life, years: number): Life {
  let l = cur
  for (let i = 0; i < years && l.state.alive && !l.pending; i++) l = advance(l)
  return settle(l)
}

/**
 * Rebuild a saved life by replaying its seed and decisions up to the saved age. A life saved under older
 * engine rules can't be replayed exactly; it is returned as `stale` so the player can start again as the
 * same person. Finished lives in the history are never touched.
 */
export function restoreFrom(saved: SavedLife | null): { life: Life | null; error?: 'version'; stale?: SavedLife } {
  if (!saved) return { life: null }
  if (!isSupportedVersion(saved.engineVersion)) return { life: null, error: 'version', stale: saved }
  let life = createLife(saved.seed, saved.setup, saved.engineVersion)
  let guard = 0
  while (life.records.length < saved.years && life.state.alive && guard++ < 400) {
    life = advance(life, saved.decisions)
    if (life.pending) break
  }
  if (life.records.length > 0) life = settle(life, saved.decisions)
  return { life }
}

const restore = () => restoreFrom(loadCurrent())

export function useLife() {
  const [{ life: initial, error, stale }] = useState(restore)
  const [life, setLife] = useState<Life | null>(initial)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const saved = useRef<string | null>(null)

  useEffect(() => {
    if (!life) return
    saveCurrent({ seed: life.character.seed, setup: life.character.setup, decisions: life.decisions, engineVersion: life.character.engineVersion, years: life.records.length })
    if (!life.state.alive && saved.current !== runKey({ seed: life.character.seed, setup: life.character.setup, decisions: life.decisions })) {
      saved.current = runKey({ seed: life.character.seed, setup: life.character.setup, decisions: life.decisions })
      const s = summarize(life)
      addHistory({
        seed: life.character.seed,
        setup: life.character.setup,
        decisions: life.decisions,
        engineVersion: life.character.engineVersion,
        name: life.character.identity.displayName,
        birthplace: life.character.identity.birthplace.name,
        birthYear: life.character.identity.birthYear,
        yearsLived: s.yearsLived,
        finishedAt: new Date().toISOString().slice(0, 10),
        countryIso: life.character.identity.birthplace.countryIso,
        achievements: lifeAchievements(life),
        daily: dailyDate(life.character.seed),
      })
    }
  }, [life])

  const step = useCallback((years: number) => setLife((cur) => (cur ? stepLife(cur, years) : cur)), [])

  // Autoplay stops for decisions and at the end of life.
  useEffect(() => {
    if (!playing) return
    if (!life || life.pending || !life.state.alive) {
      const t = window.setTimeout(() => setPlaying(false), 0)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => step(1), BASE_MS / speed)
    return () => window.clearTimeout(t)
  }, [playing, life, speed, step])

  const choose = useCallback((optionId: string) => setLife((cur) => (cur && cur.pending ? stepLife(engineChoose(cur, optionId), 0) : cur)), [])
  /** A player action (engine v7): applied now, saved with the life, replayed on reload. */
  const act = useCallback((id: string, option: string) => setLife((cur) => {
    if (!cur || cur.pending || !cur.state.alive) return cur
    try {
      return engineAct(cur, id, option)
    } catch {
      return cur
    }
  }), [])
  const start = useCallback((l: Life) => {
    setPlaying(false)
    setLife(l)
  }, [])

  return { life, error, stale, playing, setPlaying, speed, setSpeed, step, choose, start, act }
}
