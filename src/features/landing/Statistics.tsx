import { useI18n } from '../../app/i18n'
import { Reveal } from '../../components/ui/Reveal'
import { SectionHeader } from '../../components/ui/SectionHeader'
import { SourceNote } from '../../components/ui/SourceNote'
import {
  MONGOLIA_CITY_SHARE,
  MONGOLIA_FERTILITY,
  MONGOLIA_MEDIAN_AGE,
  MONGOLIA_POPULATION,
  MONGOLIA_URBANISATION_SPLIT,
  PEOPLE_PER_MONGOLIAN,
  WORLD_POPULATION,
} from '../../data/sources/statistics'
import type { Statistic } from '../../types/provenance'
import { formatCompact, formatNumber } from '../../utils/format'
import { DotField } from './DotField'

/** Every number shown here comes from data/sources with its provenance. */
export function Statistics() {
  const { t, lang, pick } = useI18n()
  const tiles: { stat: Statistic; display: string }[] = [
    { stat: WORLD_POPULATION, display: formatCompact(WORLD_POPULATION.value, lang) },
    { stat: MONGOLIA_POPULATION, display: formatCompact(MONGOLIA_POPULATION.value, lang) },
    { stat: MONGOLIA_MEDIAN_AGE, display: formatNumber(MONGOLIA_MEDIAN_AGE.value, lang, 1) },
    { stat: MONGOLIA_FERTILITY, display: formatNumber(MONGOLIA_FERTILITY.value, lang, 2) },
  ]
  const { city, town, rural } = MONGOLIA_URBANISATION_SPLIT

  return (
    <section id="stats" className="band bg-coal">
      <div className="wrap">
        <SectionHeader kicker={t.stats.kicker} title={t.stats.title} lead={t.stats.lead} />

        <Reveal className="mt-16 grid gap-10 rounded-3xl border border-line bg-ink p-7 sm:p-12 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
          <p className="text-lead text-paper/70">{t.stats.ratioLead}</p>
          <p className="my-2 font-semibold [overflow-wrap:anywhere] tabular-nums text-ember" style={{ fontSize: 'clamp(min(4rem, 15vw), 12vw, 9rem)', lineHeight: 1 }}>
            {formatNumber(PEOPLE_PER_MONGOLIAN.value, lang)}
          </p>
          <p className="text-lead max-w-xl">{t.stats.ratioTail}</p>
          <SourceNote stat={PEOPLE_PER_MONGOLIAN} className="mt-6" />
          </div>
          <div className="aspect-[4/3] w-full">
            <DotField count={PEOPLE_PER_MONGOLIAN.value} label={`1 / ${PEOPLE_PER_MONGOLIAN.value}`} />
          </div>
        </Reveal>

        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map(({ stat, display }, i) => (
            <li key={stat.id} className="flex flex-col rounded-3xl border border-line bg-ink p-7">
              <Reveal delay={i * 0.06} className="flex h-full flex-col">
                <p className="text-label text-paper/60">
                  {pick(stat.label)} · {pick(stat.coverageLabel)}
                </p>
                <p className="mt-4 text-4xl font-semibold tabular-nums [overflow-wrap:anywhere]">
                  {display}
                  {stat.id !== 'pop-wld' && stat.id !== 'pop-mng' && <span className="ml-2 text-base font-normal text-mist">{pick(stat.unit)}</span>}
                </p>
                <SourceNote stat={stat} className="mt-auto pt-6" />
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal className="mt-6 rounded-3xl border border-line bg-ink p-7 sm:p-10">
          <p className="text-label text-paper/60">
            {pick(MONGOLIA_CITY_SHARE.label)} · {pick(MONGOLIA_CITY_SHARE.coverageLabel)} · {MONGOLIA_CITY_SHARE.dataYear}
          </p>
          <div className="mt-6 flex h-14 overflow-hidden rounded-xl" role="img" aria-label={`${city}% / ${town}% / ${rural}%`}>
            <div className="flex items-center bg-ember px-2 sm:px-4 text-label font-semibold text-ink" style={{ width: `${city}%` }}>{city}%</div>
            <div className="flex items-center bg-paper/25 px-2 sm:px-4 text-label font-semibold" style={{ width: `${town}%` }}>{town}%</div>
            <div className="flex items-center bg-paper/10 px-2 sm:px-4 text-label font-semibold" style={{ width: `${rural}%` }}>{rural}%</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-label text-paper/70">
            <span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-ember" />{lang === 'mn' ? 'Хот' : 'Cities'}</span>
            <span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-paper/40" />{lang === 'mn' ? 'Суурин' : 'Towns'}</span>
            <span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-paper/15" />{lang === 'mn' ? 'Хөдөө' : 'Rural'}</span>
          </div>
          <SourceNote stat={MONGOLIA_CITY_SHARE} className="mt-6" />
        </Reveal>

        <p className="mt-10">
          <a href="#sources" className="text-label font-medium text-paper/80 underline decoration-ember underline-offset-4 hover:text-paper">
            {t.stats.allSources} →
          </a>
        </p>
      </div>
    </section>
  )
}
