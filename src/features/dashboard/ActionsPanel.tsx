import { useMemo } from 'react'
import { useI18n } from '../../app/i18n'
import { ACTIONS, type ActionDef } from '../../engine/finance/actions'
import { makeCtx } from '../../engine/simulation/context'
import type { Life } from '../../engine/types'
import { formatMoney } from '../../utils/money'
import { Card } from './Cards'

type Act = (id: string, option: string) => void
const GROUPS = ['spend', 'home', 'money', 'growth'] as const

/**
 * What the player can do between years (engine v7). Every button calls the engine; options the engine
 * refuses are shown disabled with its reason, so nothing here is decorative.
 */
export function ActionsPanel({ life, onAct }: { life: Life; onAct: Act }) {
  const { t, pick, lang } = useI18n()
  const d = t.dash
  const s = life.state
  const f = (v: number) => formatMoney(v, life.character.money, lang)
  const v7 = life.character.engineVersion >= 7
  const ctx = useMemo(() => makeCtx(life.character, life.state, life.decisions), [life])
  const list = useMemo(() => ACTIONS.filter((a) => (a.since ?? 7) <= life.character.engineVersion && (a.until === undefined || life.character.engineVersion <= a.until)).map((a) => ({ a, closed: v7 ? a.closed(s, ctx) : null, options: v7 ? a.options(s, ctx) : [] })), [v7, s, ctx, life.character.engineVersion])
  const by = (id: string) => list.find((x) => x.a.id === id)!
  const done = life.carry

  const note = !v7 ? d.actsOld : s.age < 16 ? d.actsKid : life.pending ? d.actsPaused : null
  const locked = !!note

  const chips = (id: 'focus' | 'lifestyle' | 'food' | 'fun' | 'housing' | 'save', title: string) => {
    const { closed, options } = by(id)
    return (
      <fieldset className="mb-4">
        <legend className="mb-2 text-label font-medium text-paper">{title}{closed && <span className="ml-2 font-normal text-mist">· {pick(closed)}</span>}</legend>
        <div className="flex flex-wrap gap-1.5">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={!!o.current}
              disabled={!!closed || o.current}
              title={o.hint ? pick(o.hint) : undefined}
              onClick={() => onAct(id, o.id)}
              className={`min-h-11 cursor-pointer rounded-full border px-3 text-label disabled:cursor-default ${o.current ? 'border-ember bg-ember/15 font-semibold text-paper' : 'border-line text-paper/80 hover:border-paper/50 disabled:opacity-50'}`}
            >
              {pick(o.label)}
            </button>
          ))}
        </div>
        {options.find((o) => o.current)?.hint && <p className="mt-1.5 text-[0.8rem] text-mist">{pick(options.find((o) => o.current)!.hint!)}</p>}
      </fieldset>
    )
  }

  const row = ({ a, closed, options }: { a: ActionDef; closed: ReturnType<ActionDef['closed']>; options: ReturnType<ActionDef['options']> }) => (
    <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-2">
      <span className="text-label font-medium text-paper">{pick(a.title)}{closed && <span className="block text-[0.8rem] font-normal text-mist">{pick(closed)}</span>}</span>
      {!closed && (
        <span className="flex flex-wrap justify-end gap-1.5">
          {options.map((o) => {
            const off = !!o.blocked || o.current
            return (
              <button
                key={o.id}
                type="button"
                disabled={off}
                aria-pressed={o.current === undefined ? undefined : o.current}
                onClick={() => onAct(a.id, o.id)}
                title={o.blocked ? pick(o.blocked) : o.hint ? pick(o.hint) : undefined}
                className="min-h-11 cursor-pointer rounded-xl border border-line px-3 py-1 text-left text-label hover:border-ember disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-line"
              >
                <span className="block font-medium">{pick(o.label)}{o.current ? ` · ${d.current}` : ''}</span>
                {(o.cost !== undefined || o.blocked) && (
                  <span className="block text-[0.78rem] tabular-nums text-mist">
                    {o.cost !== undefined ? f(o.cost) : ''}{o.blocked ? `${o.cost !== undefined ? ' · ' : ''}${pick(o.blocked)}` : ''}
                  </span>
                )}
              </button>
            )
          })}
        </span>
      )}
    </li>
  )

  return (
    <Card id="acts-h" title={d.acts} meta={v7 && !locked ? `${t.life.age} ${s.age}` : undefined}>
      {note ? (
        <p className="text-label text-mist">{note}</p>
      ) : (
        <>
          <p className="mb-3 text-[0.8rem] text-mist">{d.actsNote}</p>
          {chips('focus', d.focus)}
          {life.character.engineVersion >= 9 ? (
            <>
              <h3 className="mb-2 mt-1 text-label font-semibold text-paper/85">{d.budget}</h3>
              {(['food', 'fun', 'housing', 'save'] as const).map((id) => <div key={id}>{chips(id, pick(by(id).a.title))}</div>)}
            </>
          ) : chips('lifestyle', d.lifestyle)}
          {GROUPS.map((g) => {
            const items = list.filter((x) => x.a.group === g)
            return (
              <details key={g} className="border-t border-line" open={g === 'spend'}>
                <summary className="flex min-h-11 cursor-pointer items-center text-label font-semibold text-paper/85 hover:text-paper">{d.groups[g]}</summary>
                <ul className="divide-y divide-line/60 pb-2">{items.map(row)}</ul>
              </details>
            )
          })}
        </>
      )}
      {done.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="text-label font-medium text-paper">{d.soFar}</p>
          <ul className="mt-1.5 space-y-1 text-label text-paper/75">
            {done.map((e, i) => <li key={`${e.id}-${i}`}>· {pick(e.title)}</li>)}
          </ul>
        </div>
      )}
    </Card>
  )
}
