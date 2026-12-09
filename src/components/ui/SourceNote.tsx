import { useI18n } from '../../app/i18n'
import type { Statistic } from '../../types/provenance'

/** Compact provenance line shown under every statistic. */
export function SourceNote({ stat, className = '' }: { stat: Statistic; className?: string }) {
  const { t, pick } = useI18n()
  const s = t.stats
  return (
    <p className={`text-label text-mist ${className}`}>
      {s.source}:{' '}
      {stat.derived ? (
        <a href="#sources" className="underline decoration-line underline-offset-4 hover:text-paper">
          {s.derived}
        </a>
      ) : (
        <a href={stat.source.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-paper">
          {stat.source.name}
        </a>
      )}
      <span className="whitespace-nowrap"> · {s.year} {stat.dataYear}</span>
      <span> · {s.updated} {stat.lastUpdated ?? s.unknown}</span>
      {stat.note && <span className="mt-1 block text-mist/80">{pick(stat.note)}</span>}
    </p>
  )
}
