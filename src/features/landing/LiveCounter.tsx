import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { formatNumber } from '../../utils/format'
import { liveCount } from './liveCount'

/** Births and deaths in the world since this page opened. Counts even under reduced motion: it is data, not decoration. */
export function LiveCounter() {
  const { t, lang } = useI18n()
  const start = useRef(0)
  const [n, setN] = useState({ births: 0, deaths: 0 })
  useEffect(() => {
    start.current = performance.now()
    const id = window.setInterval(() => setN(liveCount(performance.now() - start.current)), 250)
    return () => window.clearInterval(id)
  }, [])
  const f = (x: number) => formatNumber(x, lang)
  return (
    <div className="mt-10 max-w-[34rem] border-t border-line pt-5" data-live-counter>
      <p className="text-label text-mist">{t.hero.liveLead}</p>
      <div className="mt-2 grid grid-cols-2 gap-6">
        <div>
          <p className="font-serif text-[2.4rem] leading-none font-extrabold tabular-nums text-paper">{f(n.births)}</p>
          <p className="mt-1 text-label text-paper/75">{t.hero.liveBorn}</p>
        </div>
        <div>
          <p className="font-serif text-[2.4rem] leading-none font-extrabold tabular-nums text-paper/60">{f(n.deaths)}</p>
          <p className="mt-1 text-label text-paper/75">{t.hero.liveDied}</p>
        </div>
      </div>
      <p className="mt-3 text-[0.8rem] text-mist">{t.hero.liveSource}</p>
    </div>
  )
}
