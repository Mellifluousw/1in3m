import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { en, mn, type Copy } from './copy'
import type { Lang } from '../utils/format'
import { load, save } from '../utils/storage'

type Ctx = { lang: Lang; t: Copy; toggle: () => void; pick: <T>(b: { mn: T; en: T }) => T }
const I18n = createContext<Ctx | null>(null)
const KEY = '1in3m.prefs.v1'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => load<{ lang: Lang }>(KEY, { lang: 'mn' }).lang)
  useEffect(() => {
    document.documentElement.lang = lang
    save(KEY, { lang })
  }, [lang])
  const toggle = useCallback(() => setLang((l) => (l === 'mn' ? 'en' : 'mn')), [])
  const value = useMemo<Ctx>(
    () => ({ lang, t: lang === 'mn' ? mn : en, toggle, pick: (b) => b[lang] }),
    [lang, toggle],
  )
  return <I18n.Provider value={value}>{children}</I18n.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n(): Ctx {
  const c = useContext(I18n)
  if (!c) throw new Error('useI18n must be used inside I18nProvider')
  return c
}
