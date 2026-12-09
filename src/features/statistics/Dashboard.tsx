import { useI18n } from '../../app/i18n'
import { Meter } from '../../components/ui/Meter'
import type { Life } from '../../engine/types'

/** Live attributes and skills. Deltas compare with the previous year. */
export function Dashboard({ life }: { life: Life }) {
  const { t } = useI18n()
  const l = t.life
  const s = life.state
  const prev = life.records[life.records.length - 2]
  const cur = life.records[life.records.length - 1]
  const keys = ['health', 'happiness', 'education', 'relationships', 'career'] as const
  return (
    <section className="rounded-3xl border border-line bg-coal p-6" aria-labelledby="dash-h">
      <h2 id="dash-h" className="sr-only">{l.stats.health}</h2>
      <div className="space-y-4">
        {keys.map((k, i) => (
          <Meter key={k} label={l.stats[k]} value={cur ? cur[k] : s[k]} accent={i === 0} delta={cur && prev ? cur[k] - prev[k] : undefined} />
        ))}
      </div>
      <h3 className="mt-7 mb-3 text-label text-paper/60">{l.skills}</h3>
      <div className="grid grid-cols-2 gap-x-5 gap-y-3">
        {(Object.keys(l.skillNames) as (keyof typeof l.skillNames)[]).map((k) => (
          <Meter key={k} label={l.skillNames[k]} value={s.skills[k]} />
        ))}
      </div>
    </section>
  )
}
