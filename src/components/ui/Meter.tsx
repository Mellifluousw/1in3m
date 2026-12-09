import { m as motion, useReducedMotion } from 'framer-motion'

/** A labelled 0–100 bar. */
export function Meter({ label, value, accent = false, delta }: { label: string; value: number; accent?: boolean; delta?: number }) {
  const reduce = useReducedMotion()
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-label">
        <span className="text-paper/70">{label}</span>
        <span className="tabular-nums text-paper">
          {v}
          {delta !== undefined && delta !== 0 && (
            <span className={`ml-1.5 ${delta > 0 ? 'text-ember' : 'text-mist'}`}>{delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}</span>
          )}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper/8" role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          className={`h-full rounded-full ${accent ? 'bg-ember' : 'bg-paper/75'}`}
          initial={false}
          animate={{ width: `${v}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}
