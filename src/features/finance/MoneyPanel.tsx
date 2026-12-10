import { useState } from 'react'
import { useI18n } from '../../app/i18n'
import type { Life } from '../../engine/types'
import { formatMoney } from '../../utils/money'
import { taxRule } from '../../data/sources/tax'

/** Income, spending breakdown and balance sheet; switch between real and nominal money. */
export function MoneyPanel({ life }: { life: Life }) {
  const { t, lang, pick } = useI18n()
  const l = t.life
  const [nominal, setNominal] = useState(false)
  const s = life.state
  const m = life.character.money
  const pi = nominal ? s.priceIndex : undefined
  const f = (v: number) => formatMoney(v, m, lang, pi)
  const minor = s.age < 18 && s.livingWithParents
  const bk = Object.entries(s.breakdown).filter(([, v]) => v > 0) as [keyof typeof l.breakdown, number][]
  const total = bk.reduce((a, [, v]) => a + v, 0)

  return (
    <section className="rounded-3xl border border-line bg-coal p-6" aria-labelledby="money-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="money-h" className="text-lg font-semibold">{l.money}</h2>
        <div className="flex rounded-full border border-line p-1 text-label" role="radiogroup" aria-label={l.real}>
          {[false, true].map((n) => (
            <button key={String(n)} type="button" role="radio" aria-checked={nominal === n} onClick={() => setNominal(n)} className={`min-h-11 rounded-full px-3 ${nominal === n ? 'bg-paper text-ink' : 'text-paper/70'}`}>
              {n ? l.nominal.split(' (')[0] : l.real.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-label text-mist">
        {nominal ? l.nominal : l.real} · {pick(m.label)} · {l.inflation} {s.inflation.toFixed(1)}%
      </p>

      {minor ? (
        <p className="mt-6 text-paper/70">{l.livingWithParents}</p>
      ) : (
        <>
          <dl className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-label text-mist">{l.monthlyIncome}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">{f(s.income)}</dd>
            </div>
            <div>
              <dt className="text-label text-mist">{l.monthlyExpenses}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">{f(s.expenses)}</dd>
            </div>
          </dl>
          {s.grossWage > 0 && <Payslip life={life} f={f} />}
          {total > 0 && (
            <div className="mt-5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-paper/8" aria-hidden="true">
                {bk.map(([k, v], i) => (
                  <div key={k} style={{ width: `${(v / total) * 100}%`, opacity: 1 - i * 0.11 }} className={i === 0 ? 'bg-ember' : 'bg-paper'} />
                ))}
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-label">
                {bk.map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-2">
                    <span className="text-paper/65">{l.breakdown[k]}</span>
                    <span className="tabular-nums">{f(v)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-5 text-label sm:grid-cols-3">
        {([['cash', s.cash], ['investments', s.investments], ['property', s.property + s.car + (s.business?.value ?? 0)], ['debt', -s.debt]] as const).map(([k, v]) => (
          <div key={k}>
            <dt className="text-mist">{l[k]}</dt>
            <dd className="tabular-nums">{f(v)}</dd>
          </div>
        ))}
        <div className="col-span-2 sm:col-span-2">
          <dt className="text-mist">{l.netWorth}</dt>
          <dd className={`text-xl font-semibold tabular-nums ${s.netWorth < 0 ? 'text-mist' : 'text-ember'}`}>{f(s.netWorth)}</dd>
        </div>
      </dl>
    </section>
  )
}

/** Wage before deductions, what the law takes, and what reaches the character. Rules cited by country. */
function Payslip({ life, f }: { life: Life; f: (v: number) => string }) {
  const { t, pick } = useI18n()
  const l = t.life
  const s = life.state
  const iso = s.location.countryIso
  const rule = taxRule(iso)
  const net = s.grossWage - s.tax.income - s.tax.social
  // Partner's share, pension, business or study support on top of the wage (all already in monthly income).
  const other = s.income - net
  const rows: [string, number][] = rule.kind === 'oecd'
    ? [[l.taxAndSocial, s.tax.income]]
    : [[l.incomeTax, s.tax.income], [l.socialInsurance, s.tax.social]]
  return (
    <div className="mt-5 rounded-2xl border border-line p-4">
      <p className="text-label font-medium text-paper">{l.payslip} · {pick(s.location.name)}</p>
      <dl className="mt-2 space-y-1 text-label">
        <div className="flex justify-between gap-3"><dt className="text-paper/65">{l.grossWage}</dt><dd className="tabular-nums">{f(s.grossWage)}</dd></div>
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-paper/65">{k} <span className="text-mist">({Math.round((v / s.grossWage) * 100)}%)</span></dt>
            <dd className="whitespace-nowrap tabular-nums text-paper/80">−{f(v)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 border-t border-line pt-1 font-medium"><dt>{l.takeHome}</dt><dd className="whitespace-nowrap tabular-nums">{f(net)}</dd></div>
        {other > net * 0.01 && (
          <div className="flex justify-between gap-3"><dt className="text-paper/65">{l.otherIncome}</dt><dd className="whitespace-nowrap tabular-nums text-paper/80">+{f(other)}</dd></div>
        )}
      </dl>
      <p className="mt-2 text-[0.78rem] leading-snug text-mist">
        {l.taxRules}: {rule.sources.map((src, i) => (
          <span key={src.url}>{i > 0 && ' · '}<a href={src.url} target="_blank" rel="noreferrer" className="underline decoration-paper/30 underline-offset-2 hover:text-paper">{src.name}</a></span>
        ))}
      </p>
    </div>
  )
}
