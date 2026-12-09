import { memo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useI18n } from '../../app/i18n'
import type { Life } from '../../engine/types'
import { formatMoney } from '../../utils/money'

const axis = { stroke: '#85858a', fontSize: 12, tickLine: false, axisLine: false } as const
const tip = { contentStyle: { background: '#17181c', border: '1px solid #26272d', borderRadius: 12, color: '#f3f0e9', fontSize: 13 }, labelStyle: { color: '#85858a' } }

/** Money and attribute history, updated every simulated year. */
function LifeChartsInner({ life }: { life: Life }) {
  const { t, lang } = useI18n()
  const l = t.life
  const [tab, setTab] = useState<'money' | 'attrs'>('money')
  const data = life.records.map((r) => ({ age: r.age, income: r.incomeMonthly, net: r.netWorth, health: r.health, happiness: r.happiness, education: r.education, relationships: r.relationships, career: r.career }))
  const m = life.character.money
  const short = (v: number) => formatMoney(v, m, lang).replace(/ (сая|million)/, 'M').replace(/ (тэрбум|billion)/, 'B').replace(/ (их наяд|trillion)/, 'T')

  return (
    <section className="rounded-3xl border border-line bg-coal p-6" aria-labelledby="charts-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="charts-h" className="text-lg font-semibold">{l.charts}</h2>
        <div className="flex rounded-full border border-line p-1 text-label" role="tablist">
          {(['money', 'attrs'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-9 rounded-full px-3 ${tab === k ? 'bg-paper text-ink' : 'text-paper/70'}`}>
              {k === 'money' ? l.chartMoney : l.chartAttrs}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 h-64" role="img" aria-label={tab === 'money' ? l.chartMoney : l.chartAttrs}>
        {data.length < 2 ? (
          <div className="flex h-full items-center justify-center text-label text-mist">—</div>
        ) : tab === 'money' ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="nw" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#d78b55" stopOpacity={0.35} />
                  <stop offset="1" stopColor="#d78b55" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#26272d" vertical={false} />
              <XAxis dataKey="age" {...axis} />
              <YAxis yAxisId="n" {...axis} width={64} tickFormatter={short} />
              <YAxis yAxisId="i" orientation="right" {...axis} width={64} tickFormatter={short} />
              <Tooltip {...tip} formatter={(v, name) => [formatMoney(Number(v), m, lang), name === 'net' ? l.netWorth : l.monthlyIncome]} labelFormatter={(a) => `${l.age} ${a}`} />
              <Area yAxisId="n" type="monotone" dataKey="net" stroke="#d78b55" fill="url(#nw)" strokeWidth={2} isAnimationActive={false} />
              <Area yAxisId="i" type="monotone" dataKey="income" stroke="#f3f0e9" fill="transparent" strokeWidth={1.5} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid stroke="#26272d" vertical={false} />
              <XAxis dataKey="age" {...axis} />
              <YAxis domain={[0, 100]} {...axis} />
              <Tooltip {...tip} labelFormatter={(a) => `${l.age} ${a}`} />
              {(['health', 'happiness', 'education', 'relationships', 'career'] as const).map((k, i) => (
                <Line key={k} type="monotone" dataKey={k} name={l.stats[k]} stroke={i === 0 ? '#d78b55' : `rgba(243,240,233,${0.9 - i * 0.16})`} strokeWidth={i === 0 ? 2 : 1.4} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-label text-paper/65">
        {tab === 'money' ? (
          <>
            <span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-ember" />{l.netWorth}</span>
            <span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-paper" />{l.monthlyIncome}</span>
          </>
        ) : (
          (['health', 'happiness', 'education', 'relationships', 'career'] as const).map((k, i) => (
            <span key={k}><i className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: i === 0 ? '#d78b55' : `rgba(243,240,233,${0.9 - i * 0.16})` }} />{l.stats[k]}</span>
          ))
        )}
      </div>
    </section>
  )
}

/** Re-render only when a year is added (or a new life starts). */
const LifeCharts = memo(LifeChartsInner, (a, b) => a.life.records.length === b.life.records.length && a.life.character.seed === b.life.character.seed)
export default LifeCharts
