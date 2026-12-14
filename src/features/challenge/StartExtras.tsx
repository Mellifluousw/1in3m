import { useMemo, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import { ALL_ACHIEVEMENTS, unlocked } from '../../engine/achievements/achievements'
import { averageMonthlyWage } from '../../engine/finance/economy'
import { summarize } from '../../engine/simulation/biography'
import { createLife, replay } from '../../engine/simulation/simulation'
import { isSupportedVersion, type Bilingual, type Life } from '../../engine/types'
import { go } from '../../hooks/useRoute'
import { formatNumber } from '../../utils/format'
import { newSaved, runKey, saveCurrent, type HistoryEntry } from '../simulation/lifeStore'
import { chaptersOf, MOOD } from '../timeline/chapters'
import { splitPoint } from './compare'
import { dailySeed, dailySetup, todayKey } from './daily'

const b = (mn: string, en: string): Bilingual => ({ mn, en })

/** Daily challenge, badge wall and life comparison on the start page (lazy-loaded with the engine). */
export default function StartExtras({ history }: { history: HistoryEntry[] }) {
  return (
    <>
      <DailyCard history={history} />
      <Badges history={history} />
      <Compare history={history} />
    </>
  )
}

function DailyCard({ history }: { history: HistoryEntry[] }) {
  const { pick } = useI18n()
  const key = todayKey()
  const seed = useMemo(() => dailySeed(key), [key])
  const setup = useMemo(() => dailySetup(key), [key])
  const ch = useMemo(() => createLife(seed, setup).character, [seed, setup])
  const done = history.find((h) => h.seed === seed)
  const play = () => {
    saveCurrent(newSaved(seed, setup))
    go('life')
  }
  return (
    <section className="mt-14 overflow-hidden rounded-3xl border border-ember/50 bg-[radial-gradient(80%_120%_at_0%_0%,color-mix(in_oklab,var(--color-ember)_16%,transparent),transparent_60%)] p-7 sm:p-10" aria-labelledby="daily-h">
      <p className="kicker">{pick(b('Өдрийн сорил', 'Daily challenge'))} · {key}</p>
      <h2 id="daily-h" className="mt-3 text-2xl font-semibold">{pick(b('Өнөөдөр хүн бүр яг ижил хүн болж төрнө', 'Today, everyone is born as the same person'))}</h2>
      <p className="mt-3 max-w-2xl text-paper/75">
        {pick(b(
          `${ch.identity.displayName} · ${ch.identity.birthYear} · ${ch.identity.birthplace.name.mn}. Гараа нь адилхан, харин сонголт чинь өөр төгсгөлд хүргэнэ. Хэн нь хамгийн урт, хамгийн жаргалтай амьдарсныг найзуудтайгаа харьцуулаарай.`,
          `${ch.identity.displayName} · ${ch.identity.birthYear} · ${ch.identity.birthplace.name.en}. Same start for everyone; your choices lead to a different ending. Compare with friends who lived longest and happiest.`,
        ))}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        {done ? (
          <p className="text-label text-paper/80">
            {pick(b(`Дуусгасан: ${done.yearsLived} нас хүрсэн, ${done.achievements?.length ?? 0} тэмдэг.`, `Done: lived to ${done.yearsLived}, ${done.achievements?.length ?? 0} badges.`))}
          </p>
        ) : (
          <Button onClick={play} arrow>{pick(b('Өнөөдрийн амьдралыг эхлүүлэх', 'Play today’s life'))}</Button>
        )}
        {done && <Button variant="ghost" onClick={play}>{pick(b('Дахин тоглох', 'Play again'))}</Button>}
      </div>
      <p className="mt-4 text-label text-mist">{pick(b('Оноо зөвхөн энэ төхөөрөмж дээр хадгалагдана: үр дүнгээ хуваалцах картаар найзуудтайгаа харьцуулаарай.', 'There is no online leaderboard (nothing is stored on a server): compare results with friends using share cards.'))}</p>
    </section>
  )
}

function Badges({ history }: { history: HistoryEntry[] }) {
  const { pick } = useI18n()
  const got = useMemo(() => unlocked(history.map((h) => ({ seed: h.seed, countryIso: h.countryIso, mode: h.setup.mode, achievements: h.achievements, daily: h.daily }))), [history])
  return (
    <section className="mt-10 rounded-3xl border border-line p-7 sm:p-10" aria-labelledby="badges-h">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="badges-h" className="text-xl font-semibold">{pick(b('Тэмдэгүүд', 'Badges'))}</h2>
        <p className="text-label text-mist tabular-nums">{got.size} / {ALL_ACHIEVEMENTS.length}</p>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {ALL_ACHIEVEMENTS.map((a) => {
          const on = got.has(a.id)
          return (
            <li key={a.id} className={`rounded-2xl border p-4 ${on ? 'border-ember/60 bg-ember/10' : 'border-dashed border-line'}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold ${on ? 'border-ember text-ember' : 'border-dashed border-paper/40 text-mist'}`} aria-hidden="true">{a.glyph}</span>
              <p className={`mt-3 text-sm font-medium ${on ? '' : 'text-paper/75'}`}>{pick(a.title)}</p>
              <p className="mt-1 text-xs text-mist">{pick(a.desc)}</p>
              <span className="sr-only">{on ? pick(b('нээгдсэн', 'unlocked')) : pick(b('түгжээтэй', 'locked'))}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Rebuild a finished life from its seed and decisions. */
function rebuild(h: HistoryEntry): Life | null {
  if (!isSupportedVersion(h.engineVersion)) return null
  try {
    return replay(h.seed, h.setup, h.decisions, h.engineVersion)
  } catch {
    return null
  }
}

function LifeMap({ life }: { life: Life }) {
  return (
    <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1" aria-hidden="true">
      {life.records.map((r) => (
        <span key={r.age} className="aspect-square rounded-[3px]" style={{ background: `color-mix(in oklab, var(--color-ember) ${Math.round(12 + (r.happiness / 100) * 88)}%, transparent)` }} />
      ))}
    </div>
  )
}

function Compare({ history }: { history: HistoryEntry[] }) {
  const { pick, lang } = useI18n()
  const comparable = history.filter((h) => isSupportedVersion(h.engineVersion))
  const [picked, setPicked] = useState<string[]>([])
  const lives = useMemo(() => picked.map((k) => comparable.find((h) => runKey(h) === k)).filter(Boolean).map((h) => rebuild(h!)).filter((l): l is Life => !!l), [picked, comparable])
  const split = useMemo(() => (lives.length === 2 ? splitPoint(lives[0], lives[1]) : null), [lives])
  // Two runs of one person share a name: tell them apart by years lived.
  const col = (i: number) => (lives.length === 2 && lives[0].character.identity.displayName === lives[1].character.identity.displayName ? `${lives[i].character.identity.displayName} (${i ? 'B' : 'A'}, ${lives[i].state.age})` : lives[i]?.character.identity.displayName ?? '')
  const chapters = useMemo(() => lives.map(chaptersOf).map((cs) => [...cs].reverse()), [lives])
  if (comparable.length < 2) return null
  const toggle = (seed: string) => setPicked((p) => (p.includes(seed) ? p.filter((x) => x !== seed) : [...p.slice(-1), seed]))
  const rows: [Bilingual, (l: Life) => string][] = [
    [b('Төрсөн газар', 'Born in'), (l) => pick(l.character.identity.birthplace.name)],
    [b('Төрсөн он', 'Born'), (l) => String(l.character.identity.birthYear)],
    [b('Насалсан', 'Years lived'), (l) => String(l.state.age)],
    [b('Боловсрол', 'Education'), (l) => pick(summarize(l).education)],
    [b('Ажил', 'Work'), (l) => pick(summarize(l).career)],
    [b('Хүүхэд', 'Children'), (l) => String(l.state.children)],
    [b('Дундаж аз жаргал', 'Average happiness'), (l) => String(Math.round(l.records.reduce((a, r) => a + r.happiness, 0) / Math.max(1, l.records.length)))],
    [b('Эцсийн хөрөнгө (дундаж цалингийн сараар)', 'Final net worth (months of average wage)'), (l) => formatNumber(l.state.netWorth / averageMonthlyWage(l.character.identity.birthplace.countryIso), lang, 0)],
  ]
  return (
    <section className="mt-10 rounded-3xl border border-line p-7 sm:p-10" aria-labelledby="cmp-h">
      <h2 id="cmp-h" className="text-xl font-semibold">{pick(b('Амьдралуудыг харьцуулах', 'Compare lives'))}</h2>
      <p className="mt-2 text-label text-mist">{pick(b('Дуусгасан хоёр амьдралаа сонго. Хөрөнгийг тухайн улсын дундаж цалингаар бодсон тул өөр өөр мөнгөн тэмдэгттэй амьдралыг ч шударгаар харьцуулна.', 'Pick two of your finished lives. Wealth is shown in months of the local average wage, so lives in different currencies compare fairly.'))}</p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {comparable.map((h) => (
          <li key={runKey(h)}>
            <button type="button" aria-pressed={picked.includes(runKey(h))} onClick={() => toggle(runKey(h))}
              className={`min-h-11 cursor-pointer rounded-full border px-4 text-label ${picked.includes(runKey(h)) ? 'border-ember bg-ember/10 text-paper' : 'border-line text-paper/70 hover:border-paper/40'}`}>
              {h.name} · {pick(h.birthplace)} · {h.yearsLived}
            </button>
          </li>
        ))}
      </ul>
      {lives.length === 2 && (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="py-3 pr-4 font-normal text-mist" scope="col"><span className="sr-only">{pick(b('Үзүүлэлт', 'Measure'))}</span></th>
                {lives.map((_, i) => <th key={i} scope="col" className="py-3 pr-4 text-base font-semibold">{col(i)}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, f]) => (
                <tr key={k.en} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-normal text-mist">{pick(k)}</th>
                  {lives.map((l, i) => <td key={i} className="py-3 pr-4 tabular-nums">{f(l)}</td>)}
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-3 pr-4 align-top font-normal text-mist">{pick(b('Амьдралын зураг', 'Life map'))}</th>
                {lives.map((l, i) => <td key={i} className="py-3 pr-4"><LifeMap life={l} /></td>)}
              </tr>
            </tbody>
          </table>
          {split && (
            <div className="mt-6 rounded-2xl border border-ember/40 bg-ember/5 p-5" data-split>
              <p className="kicker">{pick(b(`Замууд ${split.age} насанд салсан`, `The paths split at age ${split.age}`))}</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {[split.a, split.b].map((e, i) => (
                  <div key={i} className="text-label text-paper/80"><p className="font-semibold text-paper">{col(i)}: {e ? pick(e.title) : '—'}</p>{e && <p className="mt-1 text-paper/65">{pick(e.text)}</p>}</div>
                ))}
              </div>
            </div>
          )}
          <h3 className="kicker mt-8">{pick(b('Бүлэг бүлгээр', 'Chapter by chapter'))}</h3>
          <ol className="mt-3 space-y-3">
            {chapters[0].map((c, ci) => {
              const other = chapters[1].find((x) => x.index === c.index)
              return (
                <li key={c.index} className="grid gap-3 rounded-2xl bg-coal p-4 sm:grid-cols-[10rem_1fr_1fr]" data-cmp-chapter={ci}>
                  <p className="font-medium">{pick(c.title)}</p>
                  {[c, other].map((x, i) => (
                    <div key={i} className="text-label text-paper/75">
                      {x ? (
                        <>
                          <p className="text-mist">{pick(MOOD[x.mood])}</p>
                          <p className="mt-1">{x.moments.slice(0, 2).map((m) => pick(m.title)).join(' · ') || '—'}</p>
                        </>
                      ) : <p className="text-mist">—</p>}
                    </div>
                  ))}
                </li>
              )
            })}
            {chapters[1].filter((x) => !chapters[0].some((c) => c.index === x.index)).map((x) => (
              <li key={`b${x.index}`} className="grid gap-3 rounded-2xl bg-coal p-4 sm:grid-cols-[10rem_1fr_1fr]">
                <p className="font-medium">{pick(x.title)}</p>
                <p className="text-label text-mist">—</p>
                <div className="text-label text-paper/75"><p className="text-mist">{pick(MOOD[x.mood])}</p><p className="mt-1">{x.moments.slice(0, 2).map((m) => pick(m.title)).join(' · ') || '—'}</p></div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
