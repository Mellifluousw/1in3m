import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { SWATCH, THEMES, useTheme } from '../../app/theme'

/** Palette button in the navigation: pick Dark, Light, Midnight or Steppe. Saved on this device. */
export function ThemePicker() {
  const { t } = useI18n()
  const [theme, setTheme] = useTheme()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${t.nav.theme}: ${t.nav.themes[theme]}`}
        title={t.nav.theme}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-paper/70 hover:text-paper"
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 2.5a7.5 7.5 0 0 0 0 15z" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-[60] mt-2 w-52 rounded-2xl border border-line bg-coal p-2 shadow-2xl" role="group" aria-label={t.nav.theme}>
          <p className="px-2 pt-1 pb-2 text-label text-mist">{t.nav.theme}</p>
          {THEMES.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={theme === k}
              onClick={() => { setTheme(k); setOpen(false) }}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left text-label ${theme === k ? 'bg-paper/10 text-paper' : 'text-paper/75 hover:bg-paper/5 hover:text-paper'}`}
            >
              <span className="flex h-6 w-9 overflow-hidden rounded-md border border-line" aria-hidden="true">
                <span className="flex-1" style={{ background: SWATCH[k][0] }} />
                <span className="flex-1" style={{ background: SWATCH[k][1] }} />
                <span className="w-2.5" style={{ background: SWATCH[k][2] }} />
              </span>
              <span className="flex-1">{t.nav.themes[k]}</span>
              {theme === k && <svg viewBox="0 0 16 16" className="h-4 w-4 text-ember" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
