import { useCallback, useEffect, useRef, useState } from 'react'
import { lifeAchievements } from '../../engine/achievements/achievements'
import { summarize } from '../../engine/simulation/biography'
import { dailyDate } from '../challenge/daily'
import { act as engineAct, advance, choose as engineChoose, createLife, decideForCharacter, settle } from '../../engine/simulation/simulation'
import { SMALL_DECISIONS } from '../../engine/decisions/decisions'
import { load, save } from '../../utils/storage'
import { clockStore, tick, type Speed } from './clock'
import { isSupportedVersion, type Life } from '../../engine/types'
import { addHistory, runKey, loadCurrent, saveCurrent, type SavedLife } from './lifeStore'

export { SPEEDS, type Speed } from './clock'

/** Which decisions stop the game to ask the player (upgrade Phase E). */
export type AskMode = 'big' | 'all' | 'none'
const ASK_KEY = '1in3m.ask.v1'
const loadAsk = (): AskMode => {
  const v = load<{ v: string }>(ASK_KEY, { v: 'big' }).v
  return v === 'all' || v === 'none' ? v : 'big'
}
const isAuto = (id: string, ask: AskMode) => ask === 'none' || (ask === 'big' && SMALL_DECISIONS.has(id))

/** Lets the character answer the decisions the player does not want to be asked. */
export function autoResolve(l: Life, ask: AskMode): Life {
  let cur = l
  for (let g = 0; g < 40 && cur.pending && isAuto(cur.pending.id, ask); g++) cur = settle(decideForCharacter(cur))
  return cur
}

/** Advance `years`, stopping at decisions and death; surfaces a decision that is due right now. */
export function stepLife(cur: Life, years: number, ask: AskMode = 'all'): Life {
  let l = autoResolve(cur, ask)
  for (let i = 0; i < years && l.state.alive && !l.pending; i++) l = autoResolve(advance(l), ask)
  return autoResolve(settle(l), ask)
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
  const [life, setLife] = useState<Life | null>(() => (initial ? autoResolve(initial, loadAsk()) : initial))
  // Play state and speed live in the clock store, so leaving the page and coming back keeps them.
  const [playing, setPlayingState] = useState(clockStore.playing)
  const [speed, setSpeedState] = useState<Speed>(clockStore.loadSpeed)
  const [ask, setAskState] = useState<AskMode>(loadAsk)
  const askRef = useRef(ask)
  const speedRef = useRef(speed)
  const setPlaying = useCallback((p: boolean) => { clockStore.setPlaying(p); setPlayingState(p) }, [])
  const setSpeed = useCallback((v: Speed) => { clockStore.setSpeed(v); speedRef.current = v; setSpeedState(v) }, [])
  const setAsk = useCallback((v: AskMode) => { save(ASK_KEY, { v }); askRef.current = v; setAskState(v) }, [])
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

  /** Skip ahead by whole years (the +1 / +5 buttons); the year in progress starts over. */
  const step = useCallback((years: number) => {
    clockStore.setProgress(0)
    setLife((cur) => (cur ? stepLife(cur, years, askRef.current) : cur))
  }, [])

  // The clock: elapsed time on animation frames, one year at most per frame, paused for decisions,
  // at the end of life and while the tab is hidden. After a decision it carries on at the same speed.
  const running = playing && !!life && !life.pending && life.state.alive
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const onVis = () => { last = performance.now() }
    document.addEventListener('visibilitychange', onVis)
    const frame = (now: number) => {
      const dt = document.hidden ? 0 : now - last
      last = now
      const r = tick({ progress: clockStore.progress() }, dt, speedRef.current)
      clockStore.setProgress(r.progress)
      if (r.closed) setLife((cur) => (cur ? stepLife(cur, 1, askRef.current) : cur))
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [running])
  useEffect(() => {
    if (life && !life.state.alive && playing) {
      const t = window.setTimeout(() => setPlaying(false), 0)
      return () => window.clearTimeout(t)
    }
  }, [life, playing, setPlaying])

  const choose = useCallback((optionId: string) => setLife((cur) => (cur && cur.pending ? stepLife(engineChoose(cur, optionId), 0, askRef.current) : cur)), [])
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
    clockStore.setProgress(0)
    setLife(l)
  }, [setPlaying])

  return { life, error, stale, playing, setPlaying, speed, setSpeed, step, choose, start, act, ask, setAsk }
}
