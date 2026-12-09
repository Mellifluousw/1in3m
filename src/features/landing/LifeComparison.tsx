import { m as motion, useReducedMotion } from 'framer-motion'
import { useId, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Reveal } from '../../components/ui/Reveal'
import { SectionHeader } from '../../components/ui/SectionHeader'
import { SourceNote } from '../../components/ui/SourceNote'
import { LIFE_EXPECTANCY } from '../../data/sources/statistics'
import { formatNumber } from '../../utils/format'

const MAX = 90 // scale ceiling in years

/** Interactive, data-only comparison. No simulated outcomes are shown until the engine exists. */
export function LifeComparison() {
  const { t, lang, pick } = useI18n()
  const reduce = useReducedMotion()
  const [a, setA] = useState('le-mng')
  const [b, setB] = useState('le-nor')
  const ida = useId(), idb = useId()
  const A = LIFE_EXPECTANCY.find((s) => s.id === a)!
  const B = LIFE_EXPECTANCY.find((s) => s.id === b)!
  const diff = Math.abs(A.value - B.value)
  const longer = A.value >= B.value ? A : B

  const select = (id: string, value: string, set: (v: string) => void, label: string) => (
    <label htmlFor={id} className="block">
      <span className="text-label text-paper/60">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => set(e.target.value)}
        className="mt-2 block min-h-12 w-full cursor-pointer appearance-none rounded-xl border border-line bg-coal bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2016%2016%22%3E%3Cpath%20d=%22M4%206l4%204%204-4%22%20fill=%22none%22%20stroke=%22%2385858a%22%20stroke-width=%221.6%22/%3E%3C/svg%3E')] bg-[length:16px] bg-[right_14px_center] bg-no-repeat px-4 pr-10 text-base text-paper"
      >
        {LIFE_EXPECTANCY.map((s) => (
          <option key={s.id} value={s.id}>
            {pick(s.coverageLabel)}
          </option>
        ))}
      </select>
    </label>
  )

  const bar = (s: typeof A, accent: boolean) => (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{pick(s.coverageLabel)}</span>
        <span className="whitespace-nowrap text-2xl font-semibold tabular-nums">
          {formatNumber(s.value, lang, 1)} <span className="text-base font-normal text-mist">{t.compare.years}</span>
        </span>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-paper/8">
        <motion.div
          className={`h-full rounded-full ${accent ? 'bg-ember' : 'bg-paper/70'}`}
          initial={false}
          animate={{ width: `${(s.value / MAX) * 100}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )

  return (
    <section id="compare" className="band bg-ink">
      <div className="wrap">
        <SectionHeader kicker={t.compare.kicker} title={t.compare.title} lead={t.compare.lead} />
        <div className="mt-16 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <Reveal className="rounded-3xl border border-line bg-coal/60 p-7 sm:p-10">
            <div className="grid gap-4 sm:grid-cols-2">
              {select(ida, a, setA, t.compare.a)}
              {select(idb, b, setB, t.compare.b)}
            </div>
            <div className="mt-10 space-y-8" aria-live="polite">
              {bar(A, true)}
              {bar(B, false)}
            </div>
            <div className="mt-10 border-t border-line pt-6">
              <p className="text-label text-paper/60">{t.compare.diff}</p>
              {a === b ? (
                <p className="mt-2 text-lead">{t.compare.same}</p>
              ) : (
                <p className="mt-2 text-lead">
                  <span className="text-3xl font-semibold tabular-nums text-ember">{formatNumber(diff, lang, 1)}</span>{' '}
                  {t.compare.years}
                  {lang === 'mn'
                    ? `. Дунджаар илүү ${t.compare.longer}: ${pick(longer.coverageLabel)}.`
                    : ` ${t.compare.longer} on average in ${pick(longer.coverageLabel)}.`}
                </p>
              )}
              <div className="mt-6 space-y-3">
                <SourceNote stat={A} />
                {b !== a && (B.source.name !== A.source.name || B.note) && <SourceNote stat={B} />}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col rounded-3xl border border-line p-7 sm:p-10">
            <h3 className="text-xl font-semibold">{t.compare.simTitle}</h3>
            <ul className="mt-6 space-y-4">
              {t.compare.simItems.map((s) => (
                <li key={s} className="flex gap-3 text-paper/75">
                  <span className="mt-[0.6em] h-1.5 w-1.5 flex-none rounded-full bg-ember" aria-hidden="true" />
                  {s}
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-10 text-label text-mist">{t.compare.caveat}</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
