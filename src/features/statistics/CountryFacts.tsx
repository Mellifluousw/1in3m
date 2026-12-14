import { useI18n } from '../../app/i18n'
import { INDICATORS, countryByIso, type Indicator } from '../../data/countries/countries'
import { averageMonthlyWage, inflationCentre, moneyFor } from '../../engine/finance/economy'
import { formatMoney } from '../../utils/money'
import { formatNumber } from '../../utils/format'

/** Sourced facts about a country. Every number links to where it came from. */
export function CountryFacts({ iso3, className = '', wide = false }: { iso3: string; className?: string; wide?: boolean }) {
  const { pick, lang } = useI18n()
  const c = countryByIso(iso3)
  const f = c.facts
  const n = (x: number, d = 0) => formatNumber(x, lang, d)
  const rows: [Indicator, string][] = [
    [INDICATORS.lifeExpectancy, `${n(c.lifeExpectancy, 1)}`],
    [INDICATORS.under5, `${n(f.under5, 2)}%`],
    [INDICATORS.schooling, `${n(f.schooling, 1)}`],
    [INDICATORS.internet, `${n(f.internet)}%`],
    [INDICATORS.urbanShare, `${n(c.urbanShare)}%`],
    [INDICATORS.fertility, `${n(c.fertility, 2)}`],
    [INDICATORS.lifeSatisfaction, `${n(f.lifeSatisfaction, 1)} / 10`],
    [INDICATORS.inflation, `${n(f.inflation2024, 1)}%`],
  ]
  const wage = averageMonthlyWage(iso3)
  return (
    <section className={`rounded-3xl border border-line bg-coal p-6 ${className}`} aria-labelledby={`cf-${iso3}`}>
      <h2 id={`cf-${iso3}`} className="mb-1 text-label text-paper/60">{pick({ mn: `${c.name.mn}: тоон баримт`, en: `${c.name.en} in numbers` })}</h2>
      <p className="mb-4 text-sm text-paper/70">
        {pick({ mn: 'Дундаж сарын цалин (таамаг)', en: 'Model average monthly wage' })}: <span className="font-medium text-paper">{formatMoney(wage, moneyFor(iso3), lang)}</span>
        <span className="text-mist"> · {pick(moneyFor(iso3).label)}</span>
      </p>
      <dl className={wide ? 'grid gap-x-12 gap-y-2 md:grid-cols-2' : 'space-y-2'}>
        {rows.map(([ind, v]) => (
          <div key={ind.id} className="flex items-baseline justify-between gap-4 text-sm">
            <dt className="min-w-0 text-mist">
              <a href={ind.source.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-paper" title={`${ind.source.name} · ${ind.dataYear}`}>
                {pick(ind.label)}
              </a>
            </dt>
            <dd className="shrink-0 tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-mist">
        {pick({ mn: `Үнийн өсөлт, дунджаар: ${n(inflationCentre(iso3), 1)}% / жил. Нэр дээр нь дарвал эх сурвалж гарч ирнэ.`, en: `Model inflation centre: ${n(inflationCentre(iso3), 1)}% a year. Tap a label for its source.` })}
      </p>
    </section>
  )
}
