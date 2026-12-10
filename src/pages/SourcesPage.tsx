import { toTop } from '../app/scroll'
import { useEffect } from 'react'
import { useI18n } from '../app/i18n'
import { INDICATORS, US_DEFLATOR_SOURCE } from '../data/countries/countries'
import { ALL_STATISTICS } from '../data/sources/statistics'
import { formatNumber } from '../utils/format'

export function SourcesPage() {
  const { t, pick, lang } = useI18n()
  useEffect(() => {
    toTop()
  }, [])
  const s = t.stats
  return (
    <main className="min-h-screen bg-ink pt-28 pb-24 sm:pt-36">
      <div className="wrap">
        <h1 className="text-title font-semibold">{t.sources.title}</h1>
        <p className="text-lead mt-6 max-w-2xl text-paper/70">{t.sources.lead}</p>
        <ul className="mt-14 divide-y divide-line border-y border-line">
          {ALL_STATISTICS.map((st) => (
            <li key={st.id} className="grid gap-3 py-7 md:grid-cols-[1.2fr_0.6fr_1.6fr] md:gap-8">
              <div>
                <p className="font-medium">{pick(st.label)}</p>
                <p className="text-label text-mist">{pick(st.coverageLabel)} · {st.coverage}</p>
              </div>
              <p className="whitespace-nowrap text-xl font-semibold tabular-nums">
                {formatNumber(st.value, lang, st.value % 1 === 0 ? 0 : st.value < 10 ? 2 : 1)}{' '}
                <span className="text-base font-normal text-mist">{pick(st.unit)}</span>
              </p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-label">
                <dt className="text-mist">{s.source}</dt>
                <dd>
                  {st.derived ? (
                    <span>{s.derived}: {st.derivedFrom?.join(' ÷ ')}</span>
                  ) : (
                    <a href={st.source.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-ember [overflow-wrap:anywhere]">
                      {st.source.name}
                    </a>
                  )}
                </dd>
                <dt className="text-mist">{s.year}</dt><dd>{st.dataYear}</dd>
                <dt className="text-mist">{s.updated}</dt><dd>{st.lastUpdated ?? s.unknown}</dd>
                <dt className="text-mist">{s.retrieved}</dt><dd>{st.retrieved}</dd>
                {st.note && (<><dt className="text-mist">·</dt><dd className="text-paper/70">{pick(st.note)}</dd></>)}
              </dl>
            </li>
          ))}
        </ul>
        <h2 className="mt-20 text-2xl font-semibold">{pick({ mn: 'Улс орнуудын өгөгдөл (20 улс)', en: 'Country data (20 countries)' })}</h2>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {Object.values(INDICATORS).map((ind) => (
            <li key={ind.id} className="grid gap-2 py-5 md:grid-cols-[1.2fr_1.8fr] md:gap-8">
              <div>
                <p className="font-medium">{pick(ind.label)}</p>
                <p className="text-label text-mist">{pick(ind.unit)} · {s.year} {ind.dataYear} · {s.retrieved} {ind.retrieved}</p>
              </div>
              <div className="text-label">
                <a href={ind.source.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-ember [overflow-wrap:anywhere]">{ind.source.name}</a>
                {'note' in ind && ind.note && <p className="mt-1 text-paper/70">{pick(ind.note)}</p>}
              </div>
            </li>
          ))}
          <li className="grid gap-2 py-5 md:grid-cols-[1.2fr_1.8fr] md:gap-8">
            <div>
              <p className="font-medium">{pick({ mn: 'АНУ-ын ДНБ-ий дефлятор (2021→2025)', en: 'US GDP deflator (2021→2025)' })}</p>
              <p className="text-label text-mist">{pick({ mn: 'индекс, 2017 = 100', en: 'index, 2017 = 100' })} · 2021, 2025</p>
            </div>
            <div className="text-label">
              <a href={US_DEFLATOR_SOURCE.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-ember">{US_DEFLATOR_SOURCE.name}</a>
              <p className="mt-1 text-paper/70">{pick({ mn: '2021 оны олон улсын долларыг 2025 оны үнэд шилжүүлэхэд ашиглана.', en: 'Converts 2021 international dollars to 2025 prices.' })}</p>
            </div>
          </li>
        </ul>
      </div>
    </main>
  )
}
