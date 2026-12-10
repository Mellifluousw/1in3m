import { useI18n } from '../../app/i18n'
import { Logo } from '../ui/Logo'

const YEAR = new Date().getFullYear()

export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="border-t border-line bg-ink">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1fr_1.4fr_auto]">
        <div>
          <Logo className="text-xl" />
          <p className="mt-3 text-label text-mist">{t.footer.tagline}</p>
        </div>
        <p className="max-w-xl text-label text-mist">{t.footer.disclaimer}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-label md:flex-col md:gap-3">
          <li><a className="inline-flex min-h-11 items-center text-paper/70 hover:text-paper" href="#top">{t.footer.home}</a></li>
          <li><a className="inline-flex min-h-11 items-center text-paper/70 hover:text-paper" href="#explore">{t.footer.explore}</a></li>
          <li><a className="inline-flex min-h-11 items-center text-paper/70 hover:text-paper" href="#sources">{t.footer.sources}</a></li>
          <li><a className="inline-flex min-h-11 items-center text-paper/70 hover:text-paper" href="#privacy">{t.footer.privacy}</a></li>
        </ul>
      </div>
      <div className="wrap pb-10 text-label text-mist">© {YEAR} 1in3M</div>
    </footer>
  )
}
