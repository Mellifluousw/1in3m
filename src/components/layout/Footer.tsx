import { useI18n } from '../../app/i18n'
import { Logo } from '../ui/Logo'

const YEAR = new Date().getFullYear()
const link = 'inline-flex min-h-11 items-center text-paper/75 underline-offset-4 transition-colors hover:text-paper hover:underline'

/** Help lines: findahelpline.com/countries/mn (checked 2026-12-14). */
const LINES = [
  { tel: '18002000', num: '1800-2000', key: 'helpMind' as const },
  { tel: '108', num: '108', key: 'helpChild' as const },
]

export function Footer() {
  const { t } = useI18n()
  const f = t.footer
  return (
    <footer className="border-t border-line bg-ink">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:gap-16">
        <div>
          <Logo className="text-xl" />
          <p className="mt-3 text-label text-mist">{f.tagline}</p>
          <p className="mt-6 max-w-xl text-label text-mist">{f.disclaimer}</p>
          <ul className="mt-6 flex flex-wrap gap-x-7 text-label">
            <li><a className={link} href="#top">{f.home}</a></li>
            <li><a className={link} href="#explore">{f.explore}</a></li>
            <li><a className={link} href="#sources">{f.sources}</a></li>
            <li><a className={link} href="#privacy">{f.privacy}</a></li>
          </ul>
        </div>
        <div className="self-start rounded-2xl border border-line bg-coal p-6" data-help>
          <p className="font-semibold">{f.helpTitle}</p>
          <ul className="mt-3 space-y-1">
            {LINES.map((l) => (
              <li key={l.tel}>
                <a href={`tel:${l.tel}`} className="group flex min-h-11 items-center justify-between gap-4 text-paper/80 hover:text-paper">
                  <span className="text-label">{f[l.key]}</span>
                  <span className="font-serif text-xl font-extrabold tabular-nums text-ember group-hover:underline">{l.num}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap pb-10 text-label text-mist">© {YEAR} 1in3M</div>
    </footer>
  )
}
