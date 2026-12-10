import { toTop } from '../app/scroll'
import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../app/i18n'
import { Button } from '../components/ui/Button'
import { countryByIso, INDICATORS } from '../data/countries/countries'
import { UNEMPLOYMENT_SOURCE } from '../data/sources/labour'
import { loadSetup } from '../features/birth/setup'
import { countryProfile, explorerOrder } from '../features/explore/explore'
import { newSaved, saveCurrent } from '../features/simulation/lifeStore'
import { CountryFacts } from '../features/statistics/CountryFacts'
import { moneyFor } from '../engine/finance/economy'
import { newSeed } from '../engine/rng/rng'
import { go } from '../hooks/useRoute'
import { formatMoney } from '../utils/money'
import { formatNumber } from '../utils/format'

const b = (mn: string, en: string) => ({ mn, en })

/**
 * Country Explorer: look at any of the 20 countries through the same sourced numbers the engine uses,
 * set it beside Mongolia, and be born there.
 */
export default function ExplorePage() {
  const { pick, lang } = useI18n()
  useEffect(() => {
    toTop()
  }, [])
  const order = useMemo(() => explorerOrder(lang), [lang])
  const [iso, setIso] = useState('KOR')
  const [base, setBase] = useState('MNG')
  const a = countryProfile(iso)
  const h = countryProfile(base)
  const n = (x: number, d = 0) => formatNumber(x, lang, d)
  const rows: { label: { mn: string; en: string }; a: number; h: number; d: number; unit: string; url: string }[] = [
    { label: INDICATORS.lifeExpectancy.label, a: a.lifeExpectancy, h: h.lifeExpectancy, d: 1, unit: pick(b('жил', 'yrs')), url: INDICATORS.lifeExpectancy.source.url },
    { label: INDICATORS.schooling.label, a: a.schooling, h: h.schooling, d: 1, unit: pick(b('жил', 'yrs')), url: INDICATORS.schooling.source.url },
    { label: INDICATORS.fertility.label, a: a.fertility, h: h.fertility, d: 2, unit: '', url: INDICATORS.fertility.source.url },
    { label: b('Ажилгүйдэл', 'Unemployment'), a: a.unemployment, h: h.unemployment, d: 1, unit: '%', url: UNEMPLOYMENT_SOURCE.url },
    { label: INDICATORS.lifeSatisfaction.label, a: a.lifeSatisfaction, h: h.lifeSatisfaction, d: 1, unit: '/10', url: INDICATORS.lifeSatisfaction.source.url },
    { label: b('Дундаж цалингаас гарт авах хувь', 'Take-home share of the average wage'), a: a.takeHome * 100, h: h.takeHome * 100, d: 0, unit: '%', url: a.taxSources[0]?.url ?? '#sources' },
  ]
  const bornHere = () => {
    saveCurrent(newSaved(newSeed(), { ...loadSetup(), mode: 'world', country: iso }))
    go('life')
  }
  const select = (id: string, value: string, on: (v: string) => void, label: string) => (
    <div>
      <label htmlFor={id} className="block text-label text-paper/60">{label}</label>
      <select id={id} value={value} onChange={(e) => on(e.target.value)} className="mt-2 min-h-12 w-full cursor-pointer rounded-full border border-paper/25 bg-ink px-4 text-label sm:w-64">
        {order.map((c) => <option key={c} value={c}>{pick(countryByIso(c).name)}</option>)}
      </select>
    </div>
  )
  return (
    <main className="min-h-screen bg-ink pt-28 pb-24 sm:pt-36">
      <div className="wrap">
        <p className="kicker">{pick(b('Улс судлах', 'Country Explorer'))}</p>
        <h1 className="mt-3 text-title font-semibold">{pick(b('Өөр газар төрсөн бол?', 'What if you were born somewhere else?'))}</h1>
        <p className="text-lead mt-6 max-w-2xl text-paper/70">{pick(b('20 улсыг симуляцид ашигладаг яг тэр эх сурвалжтай тоогоор харьцуул. Дараа нь тэнд төрөөд үз.', 'Compare 20 countries using the same sourced numbers the simulation runs on. Then be born there.'))}</p>

        <div className="mt-10 flex flex-wrap items-end gap-5">
          {select('ex-a', iso, setIso, pick(b('Улс', 'Country')))}
          {select('ex-b', base, setBase, pick(b('Харьцуулах', 'Compare with')))}
          <Button onClick={bornHere} arrow data-born-here>{pick(b(`Төрөх: ${countryByIso(iso).name.mn}`, `Be born in ${countryByIso(iso).name.en}`))}</Button>
        </div>

        <section className="mt-10 max-w-4xl rounded-3xl border border-line p-6 sm:p-8" aria-labelledby="ex-h">
          <h2 id="ex-h" className="sr-only">{pick(b('Харьцуулалт', 'Comparison'))}</h2>
          <div className="grid grid-cols-[1fr_auto_auto] gap-x-5 gap-y-1 text-label sm:gap-x-10">
            <span />
            <span className="text-right font-semibold">{pick(countryByIso(iso).name)}</span>
            <span className="text-right text-paper/60">{pick(countryByIso(base).name)}</span>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {rows.map((r) => (
              <li key={r.label.en} className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-5 py-3 sm:gap-x-10" data-explore-row>
                <a href={r.url} target="_blank" rel="noreferrer" className="text-label text-mist underline decoration-line underline-offset-4 hover:text-paper">{pick(r.label)}</a>
                <span className="text-right font-semibold tabular-nums">{n(r.a, r.d)}{r.unit && <span className="font-normal text-paper/60"> {r.unit}</span>}</span>
                <span className="text-right tabular-nums text-paper/60">{n(r.h, r.d)}</span>
              </li>
            ))}
            <li className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-5 py-3 sm:gap-x-10">
              <span className="text-label text-mist">{pick(b('Загварын дундаж цалин / сар', 'Model average wage / month'))}</span>
              <span className="text-right font-semibold tabular-nums">{formatMoney(a.wage, moneyFor(iso), lang)}</span>
              <span className="text-right tabular-nums text-paper/60">{formatMoney(h.wage, moneyFor(base), lang)}</span>
            </li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-mist">
            {pick(b('Цалинг тухайн улсын валютаар, 2025 оны үнээр харуулав. Монголоос бусад улсын дундаж цалин нь нэг хүнд ногдох ДНБ-ий 60% (загварын таамаглал). Гарт авах хувь нь 2026 оны дүрмээр, ажилтны орлогын албан татвар ба нийгмийн даатгал хассаны дараах.', 'Wages are in each country’s own currency at 2025 prices. Outside Mongolia the average wage is 60% of GDP per person (model assumption). Take-home share uses 2026 rules, after employee income tax and social insurance.'))}
          </p>
        </section>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <CountryFacts iso3={iso} />
          <CountryFacts iso3={base} />
        </div>
      </div>
    </main>
  )
}
