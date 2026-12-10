import { toTop } from '../app/scroll'
import { useEffect } from 'react'
import { useI18n } from '../app/i18n'

export function PrivacyPage() {
  const { t } = useI18n()
  useEffect(() => {
    toTop()
  }, [])
  return (
    <main className="min-h-screen bg-ink pt-28 pb-24 sm:pt-36">
      <div className="wrap max-w-3xl">
        <h1 className="text-title font-semibold">{t.privacy.title}</h1>
        <ul className="mt-12 space-y-5">
          {t.privacy.points.map((p) => (
            <li key={p} className="flex gap-4 text-lead text-paper/80">
              <span className="mt-[0.7em] h-1.5 w-1.5 flex-none rounded-full bg-ember" aria-hidden="true" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
