import { m as motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { useI18n } from '../../app/i18n'
import type { DecisionPrompt } from '../../engine/types'

/** Blocking decision dialog. Each option states its trade-off; none is marked as best. */
export function DecisionModal({ prompt, onChoose }: { prompt: DecisionPrompt; onChoose: (id: string) => void }) {
  const { t, pick } = useI18n()
  const reduce = useReducedMotion()
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [prompt.id, prompt.age])

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/80 p-3 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="dec-h">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-line bg-coal p-6 sm:p-9"
      >
        <p className="kicker">{t.life.decision} · {t.life.age} {prompt.age}</p>
        <h2 id="dec-h" className="mt-3 text-2xl font-semibold sm:text-3xl">{pick(prompt.title)}</h2>
        <p className="mt-3 text-paper/70">{pick(prompt.text)}</p>
        <ul className="mt-7 space-y-2.5">
          {prompt.options.map((o, i) => (
            <li key={o.id}>
              <button
                ref={i === 0 ? first : undefined}
                type="button"
                onClick={() => onChoose(o.id)}
                className="group flex min-h-14 w-full flex-col items-start rounded-2xl border border-line px-5 py-3.5 text-left transition-colors hover:border-ember hover:bg-ember/5"
              >
                <span className="font-medium group-hover:text-ember">{pick(o.label)}</span>
                <span className="text-label text-mist">{pick(o.hint)}</span>
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  )
}
