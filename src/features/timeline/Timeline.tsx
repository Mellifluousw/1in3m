import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useI18n } from '../../app/i18n'
import type { Life, Money, YearRecord } from '../../engine/types'
import { formatMoney } from '../../utils/money'
import { PixelCanvas } from '../pixel/PixelArt'
import { lifeSceneAt, momentOf, type MomentKind } from '../pixel/pixel'
import { chaptersOf, MOOD, placesLine, type Chapter } from './chapters'

/**
 * The timeline, grouped into life chapters (newest first). Each finished chapter shows a pixel
 * scene of home at its end and a short summary; open a chapter to see its years, open a year
 * to see why things happened.
 */
export function Timeline({ life, compact = false }: { life: Life; compact?: boolean }) {
  const { t } = useI18n()
  const l = t.life
  const [open, setOpen] = useState<number | null>(null)
  const [onlyImportant, setOnlyImportant] = useState(compact)
  // Chapters the player opened or closed by hand; the others follow the default (only the current one open).
  const [shown, setShown] = useState<Record<number, boolean>>({})
  const toggle = useCallback((age: number) => setOpen((o) => (o === age ? null : age)), [])
  const chapters = chaptersOf(life)

  return (
    <section className="rounded-3xl border border-line bg-coal p-6" aria-labelledby="tl-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tl-h" className="text-lg font-semibold">{l.timeline}</h2>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-label text-paper/70">
          <input type="checkbox" checked={onlyImportant} onChange={(e) => setOnlyImportant(e.target.checked)} className="h-4 w-4 accent-[#d78b55]" />
          {l.importantEvents}
        </label>
      </div>
      <ol className="mt-4 space-y-4">
        {chapters.map((c) => {
          const isOpen = shown[c.index] ?? (!compact && !c.done)
          return (
            <ChapterCard
              key={c.index}
              c={c}
              life={life}
              isOpen={isOpen}
              onToggle={() => setShown((s) => ({ ...s, [c.index]: !isOpen }))}
            >
              <ol className="relative mt-3 pr-1 md:max-h-[560px] md:overflow-y-auto">
                <span aria-hidden="true" className="absolute left-[4.5px] top-0 bottom-0 w-px bg-line" />
                {[...c.records].reverse().filter((r) => !onlyImportant || r.events.some((e) => e.important)).map((r) => (
                  <YearRow key={r.age} r={r} isOpen={open === r.age} onToggle={toggle} money={life.character.money} />
                ))}
              </ol>
            </ChapterCard>
          )
        })}
      </ol>
    </section>
  )
}

function ChapterCard({ c, life, isOpen, onToggle, children }: { c: Chapter; life: Life; isOpen: boolean; onToggle: () => void; children: ReactNode }) {
  const { t, pick } = useI18n()
  const l = t.life
  const id = `ch-${c.index}`
  const ages = c.from === c.to ? `${l.chapterAges} ${c.from}` : `${l.chapterAges} ${c.from}–${c.to}`
  return (
    <li className="overflow-hidden rounded-2xl border border-line bg-ink/40" aria-labelledby={`${id}-h`}>
      <div>
        {c.done && <ChapterScene life={life} at={c.to} moment={momentOf(c.records.flatMap((r) => r.events))} label={pick(c.title)} />}
        <div className="p-4 sm:p-5">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-label">
            <span className="tabular-nums text-ember">{ages}</span>
            {!c.done && <span className="rounded-full border border-ember/60 px-2 text-ember">{l.chapterNow}</span>}
            <span className="text-mist">{pick(MOOD[c.mood])}</span>
          </p>
          <h3 id={`${id}-h`} className="mt-1 text-lg font-semibold">{pick(c.title)}</h3>
          <p className="mt-1 text-label text-paper/70">{pick(placesLine(c.places))} · {pick(c.doing)}</p>
          {c.moments.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={l.chapterMoments}>
              {c.moments.slice(0, 4).map((e, i) => (
                <li key={i} className="rounded-full border border-line px-3 py-1 text-label text-paper/85">{pick(e.title)}</li>
              ))}
              {c.moments.length > 4 && <li className="px-1 py-1 text-label text-mist">+{c.moments.length - 4}</li>}
            </ul>
          ) : (
            <p className="mt-3 text-label text-mist">{l.quietChapter}</p>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-controls={`${id}-years`}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-label font-medium text-paper hover:text-ember"
          >
            <svg viewBox="0 0 16 16" className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true"><path d="M5 2.5 11 8l-6 5.5z" fill="currentColor" /></svg>
            {isOpen ? l.hideYears : l.showYears}
          </button>
        </div>
      </div>
      {isOpen && <div id={`${id}-years`} className="border-t border-line px-3 pb-2 sm:px-5">{children}</div>}
    </li>
  )
}

/** Home and family at the end of a finished chapter. Past chapters never change, so it is drawn once. */
const ChapterScene = memo(function ChapterScene({ life, at, moment, label }: { life: Life; at: number; moment: MomentKind | null; label: string }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const buf = useMemo(() => lifeSceneAt(life, at, moment).buf, [life.character.seed, at, moment])
  return (
    <div className="border-b border-line">
      {/* A wide strip on larger screens: trims a little sky, keeps the home and the people. */}
      <PixelCanvas buf={buf} label={label} className="sm:h-40 sm:object-cover sm:object-bottom" />
    </div>
  )
})

/** One year of the timeline. Memoised: past years never re-render while the life plays on. */
const YearRow = memo(function YearRow({ r, isOpen, onToggle, money }: { r: YearRecord; isOpen: boolean; onToggle: (age: number) => void; money: Money }) {
  const { t, pick, lang } = useI18n()
  const l = t.life
    const important = r.events.some((e) => e.important)
    return (
      <li key={r.age} className="relative pl-8">
        <span aria-hidden="true" className={`absolute left-0 top-[1.15rem] h-2.5 w-2.5 rounded-full ${important ? 'bg-ember' : 'border border-paper/40 bg-ink'}`} />
        <button
          type="button"
          onClick={() => onToggle(r.age)}
          aria-expanded={isOpen}
          className="block w-full rounded-xl px-2 py-3 text-left hover:bg-paper/3"
        >
          <span className="flex items-baseline gap-x-4">
            <span className="w-16 flex-none text-label tabular-nums text-ember">{l.age} {r.age}</span>
            <span className="w-12 flex-none text-label tabular-nums text-mist">{r.year}</span>
            {r.events.length === 0 && <span className="min-w-0 flex-1 text-paper/55">{pick(r.activity)}</span>}
          </span>
          {r.events.length > 0 && (
            <span className="mt-1.5 block space-y-2.5">
              {r.events.map((e, i) => (
                <span key={i} className="block">
                  <span className={`block font-medium ${e.important ? 'text-paper' : 'text-paper/90'}`}>{pick(e.title)}</span>
                  <span className="block text-[0.95rem] leading-relaxed text-paper/70">{pick(e.text)}</span>
                </span>
              ))}
            </span>
          )}
        </button>
        {isOpen && (
          <div className="mb-4 rounded-2xl border border-line bg-ink p-5">
            <dl className="grid grid-cols-2 gap-3 text-label sm:grid-cols-4">
              <div><dt className="text-mist">{l.place}</dt><dd>{pick(r.place)}</dd></div>
              <div><dt className="text-mist">{l.activity}</dt><dd>{pick(r.activity)}</dd></div>
              <div><dt className="text-mist">{l.occupation}</dt><dd>{r.occupation ? pick(r.occupation) : '—'}</dd></div>
              <div><dt className="text-mist">{l.monthlyIncome}</dt><dd className="tabular-nums">{formatMoney(r.incomeMonthly, money, lang)}</dd></div>
            </dl>
            {r.events.some((e) => e.why.length > 0) ? (
              <ul className="mt-4 space-y-3 text-label">
                {r.events.filter((e) => e.why.length > 0).map((e, i) => (
                  <li key={i}>
                    <p className="text-ember">{l.whyShort}: {pick(e.title)}</p>
                    <ul className="mt-1 space-y-1 text-paper/65">
                      {e.why.map((w, j) => <li key={j}>· {pick(w)}</li>)}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : r.events.length === 0 ? (
              <p className="mt-4 text-label text-mist">{l.noEvents}</p>
            ) : null}
          </div>
        )}
      </li>
    )
})
