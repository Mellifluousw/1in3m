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
import { isReflectAge, REFLECT_AGES } from '../../engine/simulation/reflection'

/** Reflection pauses at 5, 15, 30, 50 and 70 (roadmap Phase 5): on by default, can be turned off. */
const REFLECT_KEY = '1in3m.reflect.v1'
const SEEN_KEY = '1in3m.reflectSeen.v1'
const loadReflect = () => load<{ v: boolean }>(REFLECT_KEY, { v: true }).v !== false
const loadSeen = () => load<{ seed: string; ages: number[] }>(SEEN_KEY, { seed: '', ages: [] })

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

/**
 * Advance `years`, stopping at decisions and death; surfaces a decision that is due right now.
 * `stops`: ages to stop at once reached (reflection pauses), even in the middle of a +5 or +10 jump.
 */
export function stepLife(cur: Life, years: number, ask: AskMode = 'all', stops: readonly number[] = []): Life {
  let l = autoResolve(cur, ask)
  for (let i = 0; i < years && l.state.alive && !l.pending; i++) {
    l = autoResolve(advance(l), ask)
    if (stops.includes(l.state.age)) break
  }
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
  const [reflect, setReflectState] = useState(loadReflect)
  const [seen, setSeen] = useState(loadSeen)
  const reflectRef = useRef(reflect)
  const seenRef = useRef(seen)
  const setReflect = useCallback((v: boolean) => { save(REFLECT_KEY, { v }); reflectRef.current = v; setReflectState(v) }, [])
  /** Ages still to stop at for this life. */
  const stops = useCallback((seed: string) => (reflectRef.current ? REFLECT_AGES.filter((a) => !(seenRef.current.seed === seed && seenRef.current.ages.includes(a))) : []), [])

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
    setLife((cur) => (cur ? stepLife(cur, years, askRef.current, stops(cur.character.seed)) : cur))
  }, [stops])

  // A reflection is due when the life has just reached one of the ages and it has not been seen yet.
  const reflectAt = life && reflect && life.state.alive && !life.pending && isReflectAge(life.state.age) && life.records.length === life.state.age &&
    !(seen.seed === life.character.seed && seen.ages.includes(life.state.age)) ? life.state.age : null
  const dismissReflect = useCallback(() => {
    if (!life) return
    const prev = seenRef.current.seed === life.character.seed ? seenRef.current.ages : []
    const next = { seed: life.character.seed, ages: [...prev, life.state.age] }
    seenRef.current = next
    save(SEEN_KEY, next)
    setSeen(next)
  }, [life])

  // The clock: elapsed time on animation frames, one year at most per frame, paused for decisions,
  // at the end of life and while the tab is hidden. After a decision it carries on at the same speed.
  const running = playing && !!life && !life.pending && life.state.alive && reflectAt === null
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
      if (r.closed) setLife((cur) => (cur ? stepLife(cur, 1, askRef.current, stops(cur.character.seed)) : cur))
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [running, stops])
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
    // Jumping in exactly at a reflection age is not a moment to look back yet: skip that one.
    const fresh = { seed: l.character.seed, ages: l.records.length > 0 && isReflectAge(l.state.age) ? [l.state.age] : [] }
    seenRef.current = fresh
    save(SEEN_KEY, fresh)
    setSeen(fresh)
    setLife(l)
  }, [setPlaying])

  return { life, error, stale, playing, setPlaying, speed, setSpeed, step, choose, start, act, ask, setAsk, reflect, setReflect, reflectAt, dismissReflect }
}
