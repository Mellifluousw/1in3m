import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import type { Life } from '../../engine/types'
import { PixelCanvas } from '../pixel/PixelArt'
import { ART, drawPlace, kidCtxOf, lifeSceneAt, momentOf, placePeople, sceneForYear, skyFor } from '../pixel/pixel'
import { buildFilm, type Slide } from './film'

/** The scene for one slide: drawn for that age of the life, from the same pixel kit as the life screen. */
function slideScene(life: Life, s: Slide) {
  const ch = life.character
  const rec = life.records.find((r) => r.age === s.age)
  const homeKinds = ['birth', 'love', 'children', 'happiest', 'reflect', 'farewell', 'elder']
  if (!homeKinds.includes(s.kind) && rec) {
    const where = sceneForYear(`${ch.seed}|film`, rec.events, s.age, rec.activity.en, rec.occupation?.en, life.state.businessKind, kidCtxOf(life, s.age, rec.activity.en))
    if (where.at === 'place') {
      const { night, winter } = skyFor(ch.seed, ch.identity.birthYear + s.age)
      return drawPlace(where.place, ART.hash(`${ch.seed}|${where.place}`), night, winter, placePeople(ch, where.place, s.age, rec.occupation?.en, life.state.kin, life.state.age), undefined, undefined, where.opts)
    }
  }
  const moment = s.kind === 'farewell' || s.kind === 'reflect' ? null : rec ? momentOf(rec.events) : null
  return lifeSceneAt(life, s.age, moment).buf
}

export function EndingFilm({ life, onDone }: { life: Life; onDone: () => void }) {
  const { pick, lang } = useI18n()
  const reduce = useReducedMotion()
  const slides = useMemo(() => buildFilm(life), [life])
  const [i, setI] = useState(0)
  const s = slides[i]
  const buf = useMemo(() => (s ? slideScene(life, s) : null), [life, s])
  const last = i === slides.length - 1
  const nextRef = useRef<HTMLButtonElement>(null)
  const T = lang === 'mn'
    ? { next: 'Дараах', back: 'Өмнөх', skip: 'Алгасах', record: 'Амьдралын тэмдэглэл үзэх', film: 'Амьдралын кино' }
    : { next: 'Next', back: 'Back', skip: 'Skip', record: 'See the life record', film: 'The film of a life' }

  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))), [slides.length])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { if (last) onDone(); else go(1) }
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onDone()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [go, last, onDone])
  useEffect(() => { nextRef.current?.focus() }, [i])

  if (!s) { onDone(); return null }
  const fade = reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.6 } }

  return (
    <div role="dialog" aria-modal="true" aria-label={T.film} data-film className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink">
      <div className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6">
        <p className="text-label text-mist tabular-nums" aria-live="polite">{i + 1} / {slides.length}</p>
        <Button variant="ghost" onClick={onDone} className="min-h-11">{T.skip}</Button>
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-6 sm:px-8">
        <AnimatePresence mode="wait">
          <motion.div key={s.key} {...fade}>
            {buf && (
              <div className={`overflow-hidden rounded-3xl border border-line bg-coal ${s.kind === 'farewell' ? 'opacity-80 grayscale-[35%]' : ''}`}>
                <PixelCanvas buf={buf} label={pick(s.title)} />
              </div>
            )}
            <p className="kicker mt-8">{pick(s.kicker)}</p>
            <h2 className="mt-3 text-title font-semibold">{pick(s.title)}</h2>
            {s.lines
              ? <ul className="mt-5 space-y-4 text-lead text-paper/85">{s.lines.map((l, k) => <li key={k}>{pick(l)}</li>)}</ul>
              : <p className="mt-5 text-lead text-paper/85">{pick(s.text)}</p>}
            {s.kind === 'farewell' && <p className="mt-6 text-lead font-medium">{lang === 'mn' ? 'Гурван сая хүний нэг. Ганцхан удаа амьдарсан.' : 'One of three million. Lived only once.'}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-line bg-ink/95 px-4 py-4 sm:px-8">
        <Button variant="ghost" onClick={() => go(-1)} disabled={i === 0} className="min-h-11">{T.back}</Button>
        <div className="hidden gap-1.5 sm:flex" aria-hidden="true">
          {slides.map((x, k) => <span key={x.key} className={`h-1.5 w-1.5 rounded-full ${k === i ? 'bg-ember' : 'bg-line'}`} />)}
        </div>
        <Button ref={nextRef} onClick={() => (last ? onDone() : go(1))} arrow className="min-h-11">{last ? T.record : T.next}</Button>
      </div>
    </div>
  )
}
