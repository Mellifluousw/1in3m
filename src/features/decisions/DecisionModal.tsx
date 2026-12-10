import { m as motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import type { DecisionOption, DecisionPrompt } from '../../engine/types'

/** Each recurring character keeps one colour (theme tokens), so you know who is talking at a glance. */
const CAST_TONE: Record<string, string> = {
  mother: 'bg-bond/20 text-bond border-bond/40',
  father: 'bg-mind/20 text-mind border-mind/40',
  friend: 'bg-happy/20 text-happy border-happy/40',
  teacher: 'bg-health/20 text-health border-health/40',
  boss: 'bg-mist/20 text-paper border-mist/40',
  partner: 'bg-bond/20 text-bond border-bond/40',
  child: 'bg-ember/20 text-ember border-ember/40',
}

/** Blocking decision dialog. Each option states its trade-off; none is marked as best. */
export function DecisionModal({ prompt, onChoose }: { prompt: DecisionPrompt; onChoose: (id: string) => void }) {
  const { t, pick } = useI18n()
  const reduce = useReducedMotion()
  const first = useRef<HTMLButtonElement>(null)
  const goOn = useRef<HTMLButtonElement>(null)
  // Dialogue: the chosen answer and the other person's reply show before the story moves on.
  const [said, setSaid] = useState<{ key: string; o: DecisionOption } | null>(null)
  const key = `${prompt.id}@${prompt.age}`
  const answered = said?.key === key ? said.o : null
  useEffect(() => first.current?.focus(), [prompt.id, prompt.age])
  useEffect(() => { if (answered) goOn.current?.focus() }, [answered])
  const talk = prompt.talk

  const bubble = (from: 'them' | 'you', text: string, i: number) => (
    <motion.li
      key={`${from}-${i}-${text.length}`}
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: reduce ? 0 : i * 0.25 }}
      className={from === 'them' ? 'max-w-[88%] self-start rounded-2xl rounded-bl-md border border-line bg-ink/60 px-4 py-2.5' : 'max-w-[88%] self-end rounded-2xl rounded-br-md bg-ember/15 px-4 py-2.5 text-paper'}
    >
      {text}
    </motion.li>
  )

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center overflow-hidden bg-ink/85 p-2 sm:items-center sm:bg-ink/80 sm:p-6 sm:backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="dec-h" data-talk={talk ? talk.cast : undefined}>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="max-h-[calc(100dvh-1rem)] w-full min-w-0 max-w-2xl overflow-y-auto overscroll-contain rounded-3xl border border-line bg-coal p-5 [overflow-wrap:anywhere] sm:max-h-[92dvh] sm:p-9"
      >
        <p className="kicker">{talk ? t.life.talk : t.life.decision} · {t.life.age} {prompt.age}</p>
        <h2 id="dec-h" className="mt-3 text-2xl font-semibold sm:text-3xl">{pick(prompt.title)}</h2>
        {talk ? (
          <>
            <div className="mt-5 flex items-center gap-3">
              <span aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border text-lg font-semibold ${CAST_TONE[talk.cast] ?? CAST_TONE.boss}`}>{talk.name.charAt(0)}</span>
              <span className="leading-tight">
                <span className="block font-medium">{talk.name}</span>
                <span className="text-label text-mist">{pick(talk.role)}</span>
              </span>
            </div>
            <ul className="mt-4 flex flex-col gap-2.5" aria-live="polite">
              {talk.lines.map((l, i) =>
                l.who === 'narr'
                  ? <li key={`n-${i}`} className="text-label italic text-mist">{pick(l.text)}</li>
                  : bubble('them', pick(l.text), i),
              )}
              {answered && bubble('you', pick(answered.label), 0)}
              {answered?.reply && bubble('them', pick(answered.reply), 1)}
            </ul>
            {answered ? (
              <button ref={goOn} type="button" data-talk-continue onClick={() => onChoose(answered.id)} className="mt-6 min-h-12 w-full cursor-pointer rounded-2xl bg-ember px-5 py-3 font-medium text-ink transition-colors hover:bg-ember-deep">
                {t.life.talkGoOn}
              </button>
            ) : (
              <>
                <p className="mt-6 text-label text-mist">{t.life.talkYou}:</p>
                <ul className="mt-2 space-y-2.5">
                  {prompt.options.map((o, i) => (
                    <li key={o.id}>
                      <button
                        ref={i === 0 ? first : undefined}
                        type="button"
                        onClick={() => (o.reply ? setSaid({ key, o }) : onChoose(o.id))}
                        className="group flex min-h-14 w-full cursor-pointer flex-col items-start rounded-2xl border border-line px-4 py-3 sm:px-5 sm:py-3.5 text-left transition-colors hover:border-ember hover:bg-ember/5"
                      >
                        <span className="font-medium group-hover:text-ember">“{pick(o.label)}”</span>
                        <span className="text-label text-mist">{pick(o.hint)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        ) : (
          <>
            <p className="mt-3 text-paper/70">{pick(prompt.text)}</p>
            <ul className="mt-5 space-y-2.5 sm:mt-7">
              {prompt.options.map((o, i) => (
                <li key={o.id}>
                  <button
                    ref={i === 0 ? first : undefined}
                    type="button"
                    onClick={() => onChoose(o.id)}
                    className="group flex min-h-14 w-full cursor-pointer flex-col items-start rounded-2xl border border-line px-4 py-3 sm:px-5 sm:py-3.5 text-left transition-colors hover:border-ember hover:bg-ember/5"
                  >
                    <span className="font-medium group-hover:text-ember">{pick(o.label)}</span>
                    <span className="text-label text-mist">{pick(o.hint)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </motion.div>
    </div>
  )
}
