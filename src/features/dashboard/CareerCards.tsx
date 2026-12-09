import { useI18n } from '../../app/i18n'
import { businessType } from '../../engine/career/business'
import { levelName } from '../../engine/career/career'
import { occupationById } from '../../data/occupations/occupations'
import type { Life } from '../../engine/types'
import { FLOW_LABEL } from '../../engine/finance/budget'
import { formatMoney } from '../../utils/money'
import { Card } from './Cards'
import { workingYears } from './summary'

const Stat = ({ k, v, wide }: { k: string; v: React.ReactNode; wide?: boolean }) => (
  <div className={wide ? 'col-span-2' : ''}>
    <dt className="text-label text-mist">{k}</dt>
    <dd className="font-semibold tabular-nums text-paper">{v}</dd>
  </div>
)

/** The job now (employer, level, pay before and after tax) and every job and business so far. */
export function CareerCard({ life }: { life: Life }) {
  const { t, pick, lang } = useI18n()
  const d = t.dash
  const s = life.state
  const f = (v: number) => formatMoney(v, life.character.money, lang)
  const last = life.records[life.records.length - 1]
  const e = s.employment
  const lv = e ? levelName(e.occupationId, e.level) : null
  const history = [...(s.careerHistory ?? [])].reverse()
  return (
    <Card id="career-h" title={d.career} meta={workingYears(life) > 0 ? `${d.workingYears}: ${workingYears(life)}` : undefined}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {s.job ? (
          <>
            <Stat wide k={pick(occupationById(s.job.occupationId).name)} v={<span className="font-medium">{e ? pick(e.employer) : '—'}{lv ? <span className="text-mist"> · {pick(lv)}</span> : null}</span>} />
            {last?.grossMonthly !== undefined && <Stat k={d.gross} v={f(last.grossMonthly)} />}
            <Stat k={d.net} v={f(s.income)} />
            <Stat k={d.annual} v={f(s.income * 12)} />
            <Stat k={d.inJob} v={`${e ? Math.max(1, s.age - e.since) : s.job.years} ${d.yrs}`} />
          </>
        ) : s.business ? (
          <>
            <Stat wide k={d.business} v={s.businessKind ? pick(businessType(s.businessKind).name) : d.business} />
            <Stat k={d.bizValue} v={f(s.business.value)} />
            <Stat k={d.net} v={f(s.income)} />
          </>
        ) : (
          <Stat wide k={d.noJob} v={s.benefit && s.benefit.months > 0 ? `${d.benefit}: ${f(s.benefit.monthly)} · ${s.benefit.months} ${d.months}` : '—'} />
        )}
      </dl>
      {history.length > 0 && (
        <details className="mt-3 border-t border-line pt-1" open={history.length <= 3}>
          <summary className="flex min-h-11 cursor-pointer items-center text-label text-paper/75 hover:text-paper">{d.history} ({history.length})</summary>
          <ol className="space-y-2 pb-1">
            {history.map((h, i) => {
              const hl = h.kind === 'job' ? levelName(h.occupationId, h.level) : null
              return (
                <li key={`${h.from}-${i}`} className="grid grid-cols-[4.5rem_1fr] gap-2 text-label">
                  <span className="tabular-nums text-mist">{h.from}–{h.to ?? d.now}</span>
                  <span>
                    <span className="font-medium text-paper">{h.kind === 'business' ? d.business : pick(occupationById(h.occupationId).name)}</span>
                    <span className="text-paper/70"> · {pick(h.employer)}{hl ? ` · ${pick(hl)}` : ''}</span>
                    {h.end && <span className="text-mist"> · {d.ends[h.end]}</span>}
                  </span>
                </li>
              )
            })}
          </ol>
        </details>
      )}
    </Card>
  )
}

/** Year-by-year money from the records: take-home and spending per month, savings and debt at year end. */
export function FinanceHistoryCard({ life }: { life: Life }) {
  const { t, lang } = useI18n()
  const d = t.dash
  const f = (v: number) => formatMoney(v, life.character.money, lang)
  const rows = life.records.filter((r) => r.fin && r.age >= 16).reverse()
  if (rows.length === 0) return null
  const c = d.finCols
  return (
    <Card id="finhist-h" title={d.finHistory} meta={t.life.real.split(' (')[0]}>
      <div className="max-h-80 overflow-auto rounded-lg border border-line" tabIndex={0} aria-labelledby="finhist-h">
        <table className="w-full text-right text-label tabular-nums">
          <thead className="sticky top-0 bg-coal text-mist">
            <tr>
              <th scope="col" className="px-2 py-1.5 text-left font-medium">{c.age}</th>
              <th scope="col" className="px-2 py-1.5 font-medium">{c.income}</th>
              <th scope="col" className="px-2 py-1.5 font-medium">{c.expenses}</th>
              <th scope="col" className="px-2 py-1.5 font-medium">{c.savings}</th>
              <th scope="col" className="px-2 py-1.5 font-medium">{c.debt}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.age} className="border-t border-line/60">
                <th scope="row" className="px-2 py-1 text-left font-medium">{r.age}</th>
                <td className="px-2 py-1">{f(r.fin!.income)}</td>
                <td className="px-2 py-1">{f(r.fin!.expenses)}</td>
                <td className="px-2 py-1">{f(r.fin!.savings)}</td>
                <td className={`px-2 py-1 ${r.fin!.debt > 0 ? 'text-bad' : 'text-mist'}`}>{r.fin!.debt > 0 ? f(r.fin!.debt) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

/** Engine v9: why net worth changed last year, cause by cause. The lines add up exactly to the change. */
export function FlowsCard({ life }: { life: Life }) {
  const { t, pick, lang } = useI18n()
  const d = t.dash
  const f = (v: number) => formatMoney(Math.abs(v), life.character.money, lang)
  const recs = life.records.filter((r) => r.flows && r.flows.length)
  const last = recs[recs.length - 1]
  if (!last) return null
  const flows = [...last.flows!].sort((a, b) => b.amount - a.amount)
  const total = flows.reduce((a, x) => a + x.amount, 0)
  const max = Math.max(...flows.map((x) => Math.abs(x.amount)), 1)
  return (
    <Card id="flows-h" title={d.flows} meta={`${last.age} ${d.flowsYear}`}>
      <p className="mb-3 text-[0.8rem] text-mist">{d.flowsNote}</p>
      <ul className="space-y-1.5 text-label tabular-nums">
        {flows.map((x) => (
          <li key={x.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3">
            <span className="min-w-0">
              <span className="block truncate">{pick(FLOW_LABEL[x.id])}</span>
              <span aria-hidden="true" className={`mt-0.5 block h-1 rounded-full ${x.amount >= 0 ? 'bg-good' : 'bg-bad'}`} style={{ width: `${Math.max(2, (Math.abs(x.amount) / max) * 100)}%` }} />
            </span>
            <span className={x.amount >= 0 ? 'text-good' : 'text-bad'}>{x.amount >= 0 ? '+' : '−'}{f(x.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between border-t border-line pt-2 text-label font-semibold tabular-nums">
        <span>{d.flowsTotal}</span>
        <span className={total >= 0 ? 'text-good' : 'text-bad'}>{total >= 0 ? '+' : '−'}{f(total)}</span>
      </p>
    </Card>
  )
}
