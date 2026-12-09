import { useMemo, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import { COUNTRIES, countryByIso } from '../../data/countries/countries'
import { benchmarks, otherCountrySetup } from '../../engine/simulation/benchmarks'
import type { BirthSetup, Life } from '../../engine/types'
import { formatNumber } from '../../utils/format'

const b = (mn: string, en: string) => ({ mn, en })

/** This life beside the birth country's sourced averages. Calm wording: different, never "worse". */
export function Benchmarks({ life }: { life: Life }) {
  const { pick, lang } = useI18n()
  const rows = useMemo(() => benchmarks(life), [life])
  const country = pick(countryByIso(life.character.identity.birthplace.countryIso).name)
  return (
    <section className="mx-auto mt-14 max-w-4xl rounded-3xl border border-line p-6 sm:p-8" aria-labelledby="bench-h">
      <h2 id="bench-h" className="kicker">{pick(b('Улсынхаа дундажтай харьцуулбал', 'Beside the national average'))}{country ? ` · ${country}` : ''}</h2>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2">
        {rows.map((r) => {
          const dp = r.id === 'wage' || r.id === 'children' ? 1 : 0
          const max = Math.max(r.you, r.average) * 1.15 || 1
          const word = Math.abs(r.diff) < (r.id === 'wage' ? 0.1 : r.id === 'children' ? 0.3 : 1) ? b('ойролцоо', 'about the same') : r.diff > 0 ? b('илүү', 'more') : b('бага', 'less')
          return (
            <li key={r.id} className="rounded-2xl bg-coal p-5" data-bench={r.id}>
              <p className="text-label text-mist">{pick(r.label)}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatNumber(r.you, lang, dp)} <span className="text-label font-normal text-paper/60">{pick(r.unit)}</span>
              </p>
              <div className="mt-3 space-y-1.5" aria-hidden="true">
                <div className="h-2 rounded-full bg-ember" style={{ width: `${Math.max(2, (r.you / max) * 100)}%` }} />
                <div className="h-2 rounded-full bg-paper/30" style={{ width: `${Math.max(2, (r.average / max) * 100)}%` }} />
              </div>
              <p className="mt-2 text-label text-paper/75">
                {pick(b('Дундаж', 'Average'))}: <span className="tabular-nums">{formatNumber(r.average, lang, 1)}</span> · {pick(word)}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-mist">
                {pick(r.note)}{' '}
                <a className="underline decoration-paper/30 underline-offset-2 hover:text-ember" href={r.source.url} target="_blank" rel="noreferrer">
                  {r.source.name}{r.source.year ? `, ${r.source.year}` : ''}
                </a>
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Replay: the same person again, the same seed somewhere else, or a new life. */
export function Replay({ life, onReplay, onNew }: { life: Life; onReplay: (setup: BirthSetup) => void; onNew: () => void }) {
  const { pick } = useI18n()
  const home = life.character.identity.birthplace.countryIso
  const others = useMemo(() => COUNTRIES.filter((c) => c.iso3 !== home).sort((x, y) => pick(x.name).localeCompare(pick(y.name))), [home, pick])
  const [iso, setIso] = useState(others[0]?.iso3 ?? 'KOR')
  return (
    <section className="mx-auto mt-10 max-w-4xl rounded-3xl border border-line p-6 sm:p-8" aria-labelledby="replay-h">
      <h2 id="replay-h" className="kicker">{pick(b('Дахин амьдрах', 'Live again'))}</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <div>
          <p className="text-label text-paper/75">{pick(b('Ижил хүн, ижил эхлэл. Өөр сонголт хийгээд юу өөрчлөгдөхийг хараарай.', 'Same person, same start. Choose differently and see what changes.'))}</p>
          <Button className="mt-3" onClick={() => onReplay(life.character.setup)} data-replay="same">{pick(b('Ижил хүнээр дахин', 'Same person again'))}</Button>
        </div>
        <div>
          <label htmlFor="replay-country" className="block text-label text-paper/75">{pick(b('Ижил үр, ижил он, ижил хүйс, гэхдээ өөр улсад төрвөл?', 'Same seed, year and sex, born in another country?'))}</label>
          <div className="mt-3 flex flex-wrap gap-2">
            <select id="replay-country" value={iso} onChange={(e) => setIso(e.target.value)} className="min-h-12 cursor-pointer rounded-full border border-paper/25 bg-ink px-4 text-label">
              {others.map((c) => <option key={c.iso3} value={c.iso3}>{pick(c.name)}</option>)}
            </select>
            <Button variant="ghost" onClick={() => onReplay(otherCountrySetup(life, iso))} data-replay="country">{pick(b('Тэнд төрөх', 'Be born there'))}</Button>
          </div>
        </div>
        <div>
          <p className="text-label text-paper/75">{pick(b('Огт өөр хүн, шинэ санамсаргүй эхлэл.', 'Someone new, a fresh random start.'))}</p>
          <Button className="mt-3" variant="ghost" onClick={onNew} arrow>{pick(b('Шинэ амьдрал', 'New life'))}</Button>
        </div>
      </div>
    </section>
  )
}
