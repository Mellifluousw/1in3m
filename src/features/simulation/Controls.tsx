import { useI18n } from '../../app/i18n'
import { SPEEDS, type Speed } from './useLife'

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
 * The phone control bar, fixed to the bottom of the screen: play/pause, +1, +5 and a speed menu.
 * One row of thumb-sized buttons instead of two rows of controls at the top.
 */
export function PhoneControls({ playing, setPlaying, speed, setSpeed, step, disabled }: Props) {
  const { t } = useI18n()
  const l = t.life
  return (
    <div
      className="phone-bar fixed inset-x-0 bottom-0 z-50 border-t border-line bg-ink/95 px-3 pt-2 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-md items-center gap-2" role="toolbar" aria-label="Simulation controls">
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          disabled={disabled}
          className={`${btn} flex-1 gap-2 px-3 ${playing ? 'border-paper bg-paper !text-ink' : 'border-ember bg-ember !text-ink'}`}
          aria-pressed={playing}
        >
          <PlayIcon playing={playing} />
          {playing ? l.pause : l.play}
        </button>
        <button type="button" className={`${btn} px-3`} onClick={() => step(1)} disabled={disabled}>{l.plus1}</button>
        <button type="button" className={`${btn} px-3`} onClick={() => step(5)} disabled={disabled}>{l.plus5}</button>
        <label className="relative">
          <span className="sr-only">{l.speedMenu}</span>
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value) as Speed)}
            className="min-h-11 min-w-14 cursor-pointer appearance-none rounded-full border border-line bg-ink px-3 text-center text-label tabular-nums text-paper"
          >
            {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
          </select>
        </label>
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
      <div className="ml-auto flex items-center gap-1 rounded-full border border-line p-1" role="radiogroup" aria-label={l.speed}>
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
