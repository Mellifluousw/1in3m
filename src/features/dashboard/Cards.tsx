import { useMemo, type ReactNode } from 'react'
import { useI18n } from '../../app/i18n'
import { Meter } from '../../components/ui/Meter'
import { traitWords } from '../../engine/character/personality'
import type { Life } from '../../engine/types'
import { formatMoney } from '../../utils/money'
import { childBudget } from '../../engine/family/children'
import { makeCtx, rulesV8 } from '../../engine/simulation/context'
import { PixelCanvas } from '../pixel/PixelArt'
import { portraitOf } from '../pixel/pixel'
import { backgroundDots, homeOf, lifeMap, roleOf, savingsOf, workingYears } from './summary'

/** The dashboard's card frame: tighter than the old panels so more fits on one screen. */
export function Card({ title, meta, children, id, className = '' }: { title: string; meta?: ReactNode; children: ReactNode; id: string; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-coal p-4 sm:p-5 ${className}`} aria-labelledby={id}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-[0.95rem] font-semibold">{title}</h2>
        {meta && <span className="text-label text-mist">{meta}</span>}
      </div>
      {children}
    </section>
  )
}

const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="flex flex-wrap gap-x-3 py-1 text-label">
    <dt className="w-[6.5rem] shrink-0 text-mist">{k}</dt>
    <dd className="min-w-0 flex-[1_1_7rem] font-medium text-paper [overflow-wrap:anywhere]">{v}</dd>
  </div>
)

/** The identity card: portrait, birth, place, background, education, what they do now, temperament. */
export function ProfileCard({ life }: { life: Life }) {
  const { t, pick } = useI18n()
  const d = t.dash
  const l = t.life
  const ch = life.character
  const id = ch.identity
  const s = life.state
  const portrait = useMemo(() => portraitOf(ch, s.age), [ch, s.age])
  const role = roleOf(life)
  const dots = backgroundDots(life)
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-coal" aria-labelledby="profile-h">
      <div className="flex items-center justify-between bg-ember/15 px-4 py-2 font-mono text-[0.75rem] tracking-wide text-ember">
        <span>{d.record} · {id.birthplace.countryIso}</span>
        <span>{id.birthYear}</span>
      </div>
      <div className="flex gap-4 p-4">
        <div className="w-16 shrink-0 overflow-hidden rounded-md border border-line sm:w-20">
          <PixelCanvas buf={portrait} label={pick({ mn: `${id.displayName}-ийн хөрөг`, en: `Portrait of ${id.displayName}` })} />
        </div>
        <div className="min-w-0">
          <h2 id="profile-h" className="text-xl font-semibold leading-tight">{id.displayName}</h2>
          <p className="mt-1 text-label text-mist">{pick(role.title)}{role.detail ? ` · ${pick(role.detail)}` : ''}</p>
        </div>
      </div>
      <dl className="border-t border-line px-4 py-3">
        <Row k={d.sex} v={id.gender === 'female' ? l.female : l.male} />
        <Row k={d.born} v={`${pick(id.birthplace.name)} · ${id.birthYear}`} />
        <Row k={d.livesIn} v={pick(s.location.name)} />
        <Row
          k={d.background}
          v={
            <span className="inline-flex flex-wrap items-center gap-1" aria-label={`${l.economics[ch.family.economic]} (${dots}/4)`}>
              {[1, 2, 3, 4].map((i) => <span key={i} aria-hidden="true" className={`h-2 w-2 rounded-full ${i <= dots ? 'bg-paper' : 'bg-paper/15'}`} />)}
              <span className="ml-1.5 font-normal text-mist">{l.economics[ch.family.economic]}</span>
            </span>
          }
        />
        <Row k={l.education} v={l.eduLevels[s.eduLevel]} />
        <Row k={d.temperament} v={pick(traitWords(ch.personality))} />
        {workingYears(life) > 0 && <Row k={d.workingYears} v={workingYears(life)} />}
      </dl>
    </section>
  )
}

/** The four life meters plus career, coloured per theme; skills fold away. */
export function StatusCard({ life }: { life: Life }) {
  const { t } = useI18n()
  const l = t.life
  const s = life.state
  const cur = life.records[life.records.length - 1]
  const prev = life.records[life.records.length - 2]
  const meters = [['health', 'bg-health'], ['happiness', 'bg-happy'], ['education', 'bg-mind'], ['relationships', 'bg-bond'], ['career', 'bg-ember']] as const
  return (
    <Card id="status-h" title={t.dash.status} meta="0–100">
      <div className="space-y-2.5">
        {meters.map(([k, c]) => (
          <Meter key={k} compact label={l.stats[k]} color={c} value={cur ? cur[k] : s[k]} delta={cur && prev ? cur[k] - prev[k] : undefined} />
        ))}
      </div>
      <details className="group mt-3 border-t border-line pt-2">
        <summary className="flex min-h-11 items-center text-label text-paper/70 hover:text-paper">{l.skills}</summary>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2.5 pb-1">
          {(Object.keys(l.skillNames) as (keyof typeof l.skillNames)[]).map((k) => <Meter key={k} label={l.skillNames[k]} value={s.skills[k]} />)}
        </div>
      </details>
    </Card>
  )
}

/** Everything that happened in the latest year, the most important first. */
export function ThisYearCard({ life }: { life: Life }) {
  const { t, pick } = useI18n()
  const last = life.records[life.records.length - 1]
  const events = last ? [...last.events].sort((a, b) => Number(!!b.important) - Number(!!a.important)) : []
  return (
    <Card id="year-h" title={t.dash.thisYear} meta={last ? `${last.year} · ${t.life.age} ${last.age}` : undefined}>
      {last && <p className="mb-3 text-label text-paper/70">{pick(last.activity)}{last.occupation ? ` · ${pick(last.occupation)}` : ''} · {pick(last.place)}</p>}
      {events.length === 0 ? (
        <p className="text-label text-mist">{t.dash.quietYear}</p>
      ) : (
        <ul className="space-y-3">
          {events.map((e, i) => (
            <li key={`${e.id}-${i}`} className="border-l-2 pl-3 text-label" style={{ borderColor: e.important ? 'var(--color-ember)' : 'var(--color-line)' }}>
              <p className="font-semibold text-paper">{pick(e.title)}</p>
              <p className="mt-0.5 text-paper/75">{pick(e.text)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/** Income, spending, savings, debt and net worth for this year, with where the money goes. */
export function MoneyCard({ life }: { life: Life }) {
  const { t, lang } = useI18n()
  const d = t.dash
  const l = t.life
  const s = life.state
  const f = (v: number) => formatMoney(v, life.character.money, lang)
  const minor = s.age < 18 && s.livingWithParents
  const bk = (Object.entries(s.breakdown) as [keyof typeof l.breakdown, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
  const total = bk.reduce((a, [, v]) => a + v, 0)
  const left = s.income - s.expenses
  const cm = rulesV8({ ch: life.character }) ? childBudget(s, makeCtx(life.character, s, life.decisions)).childMoney : 0
  const shades = ['bg-ember', 'bg-mind', 'bg-happy', 'bg-bond', 'bg-health', 'bg-paper/60', 'bg-paper/35', 'bg-paper/20']
  return (
    <Card id="moneycard-h" title={l.money} meta={l.real.split(' (')[0]}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <div className="col-span-2">
          <dt className="text-label text-mist">{l.netWorth}</dt>
          <dd className={`text-2xl font-semibold tabular-nums ${s.netWorth < 0 ? 'text-bad' : 'text-ember'}`}>{f(s.netWorth)}</dd>
        </div>
        {!minor && (
          <>
            <div><dt className="text-label text-mist">{d.monthly}</dt><dd className="font-semibold tabular-nums">{f(s.income)}</dd></div>
            <div><dt className="text-label text-mist">{d.annual}</dt><dd className="font-semibold tabular-nums">{f(s.income * 12)}</dd></div>
            <div><dt className="text-label text-mist">{d.expenses}</dt><dd className="font-semibold tabular-nums">{f(s.expenses)}</dd></div>
            <div><dt className="text-label text-mist">{d.perMonthSaved}</dt><dd className={`font-semibold tabular-nums ${left < 0 ? 'text-bad' : 'text-good'}`}>{left < 0 ? '' : '+'}{f(left)}</dd></div>
          </>
        )}
        {cm > 0 && <div className="col-span-2"><dt className="text-label text-mist">{d.childMoney}</dt><dd className="font-semibold tabular-nums text-good">+{f(cm)}</dd></div>}
        <div><dt className="text-label text-mist">{d.savings}</dt><dd className="font-semibold tabular-nums">{f(savingsOf(s))}</dd></div>
        <div><dt className="text-label text-mist">{l.debt}</dt><dd className={`font-semibold tabular-nums ${s.debt > 0 ? 'text-bad' : ''}`}>{s.debt > 0 ? f(-s.debt) : f(0)}</dd></div>
      </dl>
      {minor && <p className="mt-3 text-label text-mist">{d.householdPays}</p>}
      {!minor && total > 0 && (
        <div className="mt-4">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-paper/8" aria-hidden="true">
            {bk.map(([k, v], i) => <div key={k} style={{ width: `${(v / total) * 100}%` }} className={shades[i]} />)}
          </div>
          <ul className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 text-label">
            {bk.map(([k, v], i) => (
              <li key={k} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-paper/70"><i aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-sm ${shades[i]}`} />{l.breakdown[k]}</span>
                <span className="tabular-nums">{Math.round((v / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

/** Where they live and what they own: home, car, business. */
export function HomeCard({ life }: { life: Life }) {
  const { t, lang, pick } = useI18n()
  const d = t.dash
  const s = life.state
  const f = (v: number) => formatMoney(v, life.character.money, lang)
  const home = homeOf(s)
  return (
    <Card id="home-h" title={d.home} meta={t.life.settlements[s.location.settlement]}>
      <dl>
        <Row k={d.home} v={d.homes[home]} />
        {home === 'own' && <Row k={d.homeValue} v={f(s.property)} />}
        {home === 'parents' && s.age < 18 && <Row k={t.life.housing} v={pick(life.character.environment.housing)} />}
        <Row k={t.life.place} v={pick(s.location.name)} />
        {s.age >= 16 && <Row k={d.car} v={s.car > 0 ? f(s.car) : d.none} />}
        {s.business && <Row k={d.business} v={f(s.business.value)} />}
      </dl>
    </Card>
  )
}

/** One square per year, shaded by happiness, with big years marked and the expected lifespan outlined. */
export function LifeMapCard({ life }: { life: Life }) {
  const { t, pick } = useI18n()
  const d = t.dash
  const cells = useMemo(() => lifeMap(life), [life])
  const exp = cells.find((c) => c.expected)?.age
  return (
    <Card id="map-h" title={d.lifeMap}>
      <div className="grid grid-cols-10 gap-1" role="img" aria-label={`${d.lifeMap}: ${life.records.length} / ${cells.length}`}>
        {cells.map((c) => (
          <span
            key={c.age}
            title={c.happiness === null ? `${t.life.age} ${c.age}` : `${t.life.age} ${c.age} · ${t.life.stats.happiness} ${Math.round(c.happiness)}${c.big ? ` · ${pick(c.big)}` : ''}`}
            className={`relative aspect-square rounded-[3px] ${c.expected ? 'ring-1 ring-paper/70' : ''} ${c.current ? 'ring-2 ring-ember' : ''}`}
            style={{ background: c.happiness === null ? 'color-mix(in oklab, var(--color-paper) 6%, transparent)' : `color-mix(in oklab, var(--color-health) ${Math.round(18 + (c.happiness / 100) * 82)}%, var(--color-coal))` }}
          >
            {c.big && <i aria-hidden="true" className="absolute inset-0 m-auto h-1.5 w-1.5 rounded-full bg-ink/80" />}
          </span>
        ))}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-mist">
        <span>{d.mapCell}</span>
        <span className="inline-flex items-center gap-1">{d.mapLess}
          {[25, 55, 90].map((p) => <i key={p} aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: `color-mix(in oklab, var(--color-health) ${p}%, var(--color-coal))` }} />)}
          {d.mapMore}</span>
        {exp !== undefined && <span>{d.mapExpected} ({exp})</span>}
      </p>
    </Card>
  )
}
