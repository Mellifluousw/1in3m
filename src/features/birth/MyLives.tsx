import { useMemo } from 'react'
import { useI18n } from '../../app/i18n'
import { createLife } from '../../engine/simulation/simulation'
import { isSupportedVersion } from '../../engine/types'
import { go } from '../../hooks/useRoute'
import { PixelCanvas } from '../pixel/PixelArt'
import { portraitOf } from '../pixel/pixel'
import { newSaved, runKey, saveCurrent, type HistoryEntry } from '../simulation/lifeStore'

const b = (mn: string, en: string) => ({ mn, en })

/** Pixel portrait of a past life at the age it reached. Old saves from another engine show a plain tile. */
function Portrait({ h }: { h: HistoryEntry }) {
  const buf = useMemo(() => {
    if (!isSupportedVersion(h.engineVersion)) return null
    try {
      return portraitOf(createLife(h.seed, h.setup, h.engineVersion).character, h.yearsLived)
    } catch {
      return null
    }
  }, [h])
  if (!buf) return <div className="aspect-square w-full rounded-xl bg-coal" aria-hidden="true" />
  return <PixelCanvas buf={buf} label={h.name} className="rounded-xl bg-coal" />
}

/** "My Lives": a gallery of finished lives, each one replayable as the same person. */
export default function MyLives({ history }: { history: HistoryEntry[] }) {
  const { t, pick } = useI18n()
  const again = (h: HistoryEntry) => {
    saveCurrent(newSaved(h.seed, h.setup))
    go('life')
  }
  if (history.length === 0) return <p className="mt-3 text-label text-mist">{t.life.noLives}</p>
  return (
    <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" data-mylives>
      {history.map((h) => {
        const current = isSupportedVersion(h.engineVersion)
        return (
          <li key={runKey(h)} className="flex flex-col rounded-2xl border border-line p-3">
            <Portrait h={h} />
            <p className="mt-3 font-medium leading-snug">{h.name}</p>
            <p className="mt-1 text-label text-paper/65">
              {h.daily ? '☀︎ ' : ''}{pick(h.birthplace)} · {h.birthYear}
            </p>
            <p className="text-label text-paper/65">
              {h.yearsLived} {t.life.years}{h.achievements?.length ? ` · ${h.achievements.length} ★︎` : ''}
            </p>
            {current && (
              <button type="button" onClick={() => again(h)} className="mt-auto min-h-11 cursor-pointer pt-2 text-left text-label font-medium text-ember hover:text-paper">
                {pick(b('Ижил хүнээр дахин →', 'Live it again →'))}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
