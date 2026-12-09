import { AnimatePresence, m as motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Logo } from '../ui/Logo'
import { LinkButton } from '../ui/Button'
import { ThemePicker } from './ThemePicker'

const SECTIONS = ['intro', 'worlds', 'how', 'stats', 'compare'] as const

export function Nav() {
  const { t, toggle } = useI18n()
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color] duration-500 ${
        solid || open ? 'border-b border-line bg-ink/92 backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <nav className="wrap flex h-16 items-center justify-between gap-6" aria-label="Main">
        <a href="#top" className="inline-flex min-h-11 items-center text-lg" onClick={() => setOpen(false)}>
          <Logo />
        </a>
        <ul className="hidden items-center gap-7 lg:flex">
          {SECTIONS.map((s) => (
            <li key={s}>
              <a href={`#${s}`} className="inline-flex min-h-11 items-center text-label text-paper/70 transition-colors hover:text-paper">
                {t.nav[s]}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemePicker />
          <button
            type="button"
            onClick={toggle}
            className="min-h-11 min-w-11 rounded-full px-3 text-label font-medium text-paper/70 hover:text-paper"
            aria-label={`${t.nav.langShort} · ${t.nav.lang}`}
            title={t.nav.lang}
          >
            {t.nav.langShort}
          </button>
          <LinkButton href="#start" className="hidden min-h-10 px-5 sm:inline-flex">
            {t.nav.start}
          </LinkButton>
          <button
            type="button"
            className="flex min-h-11 min-w-11 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative block h-3 w-5" aria-hidden="true">
              <span className={`absolute left-0 h-px w-5 bg-paper transition-transform duration-300 ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 h-px w-5 bg-paper transition-transform duration-300 ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: '100dvh' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden bg-ink lg:hidden"
          >
            <ul className="wrap flex flex-col pt-6">
              {SECTIONS.map((s, i) => (
                <motion.li key={s} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i + 0.1 }}>
                  <a href={`#${s}`} onClick={() => setOpen(false)} className="block border-b border-line py-5 text-2xl font-medium">
                    {t.nav[s]}
                  </a>
                </motion.li>
              ))}
              <li className="pt-8">
                <LinkButton href="#start" onClick={() => setOpen(false)} className="w-full" arrow>
                  {t.hero.primary}
                </LinkButton>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
