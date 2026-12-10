import { m as motion, useReducedMotion } from 'framer-motion'

/** A labelled 0–100 bar. */
export function Meter({ label, value, accent = false, delta, color, compact = false }: { label: string; value: number; accent?: boolean; delta?: number; /** Bar colour class, e.g. bg-health. */ color?: string; compact?: boolean }) {
  const reduce = useReducedMotion()
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div className={compact ? 'grid grid-cols-[minmax(0,5.5rem)_minmax(1.5rem,1fr)_auto] items-center gap-3' : ''}>
      <div className={compact ? 'contents text-label' : 'flex items-baseline justify-between gap-3 text-label'}>
        <span className="min-w-0 text-paper/70 [overflow-wrap:anywhere]">{label}</span>
        <span className={`tabular-nums text-paper ${compact ? 'order-3 min-w-10 text-right' : ''}`}>
          {v}
          {delta !== undefined && delta !== 0 && (
            <span className={`ml-1.5 ${delta > 0 ? 'text-ember' : 'text-mist'}`}>{delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}</span>
          )}
        </span>
      </div>
      <div className={`${compact ? 'order-2 h-2' : 'mt-1.5 h-1.5'} overflow-hidden rounded-full bg-paper/8`} role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          className={`h-full rounded-full ${color ?? (accent ? 'bg-ember' : 'bg-paper/75')}`}
          initial={false}
          animate={{ width: `${v}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}
