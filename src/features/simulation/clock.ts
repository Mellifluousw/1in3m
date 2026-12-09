import { load, save } from '../../utils/storage'

/**
 * The simulation clock (upgrade Phase E). One simulated year lasts YEAR_MS / speed of real time:
 * 30 s at 1×, 1.9 s at 16×. It runs on elapsed time with an accumulator, not on stacked timers:
 *  - at most one year closes per frame,
 *  - after a lag spike (a frame longer than MAX_FRAME_MS) the extra time is dropped, so a slow phone or a
 *    debugger pause never skips years,
 *  - time while the tab is hidden is ignored (the caller resets the frame clock on visibility change).
 */
export const YEAR_MS = 30_000
export const MAX_FRAME_MS = 250
export const SPEEDS = [1, 2, 4, 8, 16] as const
export type Speed = (typeof SPEEDS)[number]
export const isSpeed = (v: unknown): v is Speed => (SPEEDS as readonly unknown[]).includes(v)

/** Progress through the current year, 0 ≤ progress < 1. */
export interface ClockState {
  progress: number
}

/** Advance by `dtMs` of real time at `speed`. Returns the new progress and whether a year just closed. */
export function tick(state: ClockState, dtMs: number, speed: Speed): { progress: number; closed: boolean } {
  const dt = Math.max(0, Math.min(MAX_FRAME_MS, Number.isFinite(dtMs) ? dtMs : 0))
  const p = state.progress + (dt * speed) / YEAR_MS
  // The leftover beyond the year end is dropped: the next year starts at its first month.
  return p >= 1 ? { progress: 0, closed: true } : { progress: p, closed: false }
}

/** Month of the year (1–12) for the progress bar. */
export const monthOf = (progress: number) => Math.min(12, Math.floor(progress * 12) + 1)

// ——— a tiny store so only the progress bar re-renders every frame, and state survives page changes ———

type Listener = () => void
const listeners = new Set<Listener>()
let progress = 0
let playing = false
const SPEED_KEY = '1in3m.speed.v1'
let speed: Speed = 1

export const clockStore = {
  subscribe(l: Listener) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  progress: () => progress,
  setProgress(p: number) {
    progress = p
    listeners.forEach((l) => l())
  },
  /** Kept in memory while the app is open, so leaving the life page and coming back keeps playing. */
  playing: () => playing,
  setPlaying(p: boolean) {
    playing = p
  },
  speed: () => speed,
  setSpeed(s: Speed) {
    speed = s
    save(SPEED_KEY, { v: s })
  },
  /** Saved speed from earlier visits; 1× for a first visit. */
  loadSpeed(): Speed {
    const v = load<{ v: unknown }>(SPEED_KEY, { v: 1 }).v
    speed = isSpeed(v) ? v : 1
    return speed
  },
}
