import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { useI18n } from '../../app/i18n'
import { clockStore, monthOf, SPEEDS, type Speed } from './clock'
import type { AskMode } from './useLife'

/** A thin bar for how far through the current year the clock is (month 1–12). Only this re-renders per frame. */
export function YearProgress({ year }: { year: number }) {
  const { t } = useI18n()
  const p = useSyncExternalStore(clockStore.subscribe, clockStore.progress, () => 0)
  const m = monthOf(p)
  return (
    <div className="flex items-center gap-2 text-[0.75rem] text-mist">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-paper/10" role="progressbar" aria-label={t.dash.yearProgress} aria-valuemin={1} aria-valuemax={12} aria-valuenow={m} aria-valuetext={`${year} · ${m}/12`}>
        <div className="h-full bg-ember" style={{ width: `${p * 100}%` }} />
      </div>
      <span className="w-16 shrink-0 text-right tabular-nums">{m}/12 {t.dash.month}</span>
    </div>
  )
}

/** Which decisions stop the game to ask. */
export function AskPicker({ ask, setAsk }: { ask: AskMode; setAsk: (a: AskMode) => void }) {
  const { t } = useI18n()
  const d = t.dash
  return (
    <label className="flex items-center gap-2 text-label text-mist">
      <span>{d.ask}</span>
      <select value={ask} onChange={(e) => setAsk(e.target.value as AskMode)} className="min-h-11 cursor-pointer rounded-full border border-line bg-ink px-3 text-label text-paper">
        {(['big', 'all', 'none'] as const).map((k) => <option key={k} value={k}>{d.askOpts[k]}</option>)}
      </select>
    </label>
  )
}

/** Reflection pauses at 5, 15, 30, 50 and 70 (on by default). */
export function ReflectToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  const { lang } = useI18n()
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-label text-mist">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-4 w-4 cursor-pointer accent-[var(--color-ember)]" data-reflect-toggle />
      <span>{lang === 'mn' ? 'Эргэцүүлэх завсарлага (5, 15, 30, 50, 70)' : 'Look-back pauses (5, 15, 30, 50, 70)'}</span>
    </label>
  )
}

interface Props {
  playing: boolean
  setPlaying: (p: boolean) => void
  speed: Speed
  setSpeed: (s: Speed) => void
  step: (n: number) => void
  disabled: boolean
}

const btn =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-line px-4 text-label font-medium text-paper transition-colors hover:border-paper/50 disabled:cursor-not-allowed disabled:opacity-40'

function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" /></svg>
  ) : (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
  )
}

/**
 * The phone bar, fixed to the bottom of the screen within thumb reach: the section tabs
 * (Now / Money / Family / Story) and play/pause, +1, +5 and a speed menu.
 * Buttons wrap onto a second row when the phone's text size is large, so nothing is pushed off screen.
 * The page keeps room for the bar through the --phone-bar-h variable.
 */
export function PhoneControls({ playing, setPlaying, speed, setSpeed, step, disabled, tabs }: Props & { tabs?: ReactNode }) {
  const { t } = useI18n()
  const l = t.life
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bar.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    const ro = new ResizeObserver(() => root.style.setProperty('--phone-bar-h', `${Math.ceil(el.getBoundingClientRect().height)}px`))
    ro.observe(el)
    return () => { ro.disconnect(); root.style.removeProperty('--phone-bar-h') }
  }, [])
  // Fixed 44 px targets (not rem) so a large system text size grows the words, not the bar.
  // Under ~17rem of room (big text or a tiny phone) the year buttons drop the word "жил" and Play shows its icon only.
  const small = 'inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-full border border-line px-2 text-label font-medium tabular-nums text-paper transition-colors disabled:cursor-not-allowed disabled:opacity-40'
  const [n1, ...w1] = l.plus1.split(' ')
  const [n5, ...w5] = l.plus5.split(' ')
  return (
    <div
      ref={bar}
      className="phone-bar fixed inset-x-0 bottom-0 z-50 border-t border-line bg-ink px-3 pt-1.5 md:hidden"
      style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
    >
      <div className="@container mx-auto max-w-md space-y-1.5">
        {tabs}
        <div className="flex items-stretch gap-1.5" role="toolbar" aria-label="Simulation controls">
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            disabled={disabled}
            aria-label={playing ? l.pause : l.play}
            className={`inline-flex min-h-[44px] min-w-[52px] flex-[2_1_0] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-label font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${playing ? 'border-paper bg-paper text-ink' : 'border-ember bg-ember text-ink'}`}
            aria-pressed={playing}
          >
            <PlayIcon playing={playing} />
            <span className="hidden @min-[17rem]:inline" aria-hidden="true">{playing ? l.pause : l.play}</span>
          </button>
          <button type="button" className={small} onClick={() => step(1)} disabled={disabled} aria-label={l.plus1}>
            <span aria-hidden="true">{n1}<span className="hidden @min-[17rem]:inline"> {w1.join(' ')}</span></span>
          </button>
          <button type="button" className={small} onClick={() => step(5)} disabled={disabled} aria-label={l.plus5}>
            <span aria-hidden="true">{n5}<span className="hidden @min-[17rem]:inline"> {w5.join(' ')}</span></span>
          </button>
          <label className="relative flex min-w-[44px] flex-1">
            <span className="sr-only">{l.speedMenu}</span>
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value) as Speed)}
              className="min-h-[44px] w-full cursor-pointer appearance-none rounded-full border border-line bg-ink px-1 text-center text-label tabular-nums text-paper"
            >
              {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
            </select>
          </label>
        </div>
      </div>
    </div>
  )
}

/** Pause / resume, +1 / +5 / +10 years, autoplay speed 1×–16×. Space toggles play. */
export function Controls({ playing, setPlaying, speed, setSpeed, step, disabled }: Props) {
  const { t } = useI18n()
  const l = t.life
  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Simulation controls">
      <button
        type="button"
        onClick={() => setPlaying(!playing)}
        disabled={disabled}
        className={`${btn} min-w-28 gap-2 ${playing ? 'border-paper bg-paper !text-ink hover:bg-paper/90' : 'border-ember bg-ember !text-ink hover:bg-paper'}`}
        aria-pressed={playing}
        aria-keyshortcuts="Space"
      >
        <PlayIcon playing={playing} />
        {playing ? l.pause : l.play}
      </button>
      {[1, 5, 10].map((n) => (
        <button key={n} type="button" className={btn} onClick={() => step(n)} disabled={disabled}>
          {n === 1 ? l.plus1 : n === 5 ? l.plus5 : l.plus10}
        </button>
      ))}
      <label className="xl:hidden">
        <span className="sr-only">{l.speedMenu}</span>
        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value) as Speed)}
          className="min-h-11 min-w-14 cursor-pointer rounded-full border border-line bg-ink px-3 text-center text-label tabular-nums text-paper"
        >
          {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
        </select>
      </label>
      <div className="ml-auto hidden items-center gap-1 rounded-full border border-line p-1 xl:flex" role="radiogroup" aria-label={l.speed}>
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={speed === s}
            onClick={() => setSpeed(s)}
            className={`min-h-11 min-w-11 rounded-full px-2 text-label tabular-nums transition-colors ${speed === s ? 'bg-paper text-ink' : 'text-paper/70 hover:text-paper'}`}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  )
}
