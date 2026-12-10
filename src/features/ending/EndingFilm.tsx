import { AnimatePresence, m as motion, useReducedMotion, type Variants } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import type { Life } from '../../engine/types'
import { PixelCanvas } from '../pixel/PixelArt'
import { ART, drawPlace, kidCtxOf, lifeSceneAt, momentOf, placePeople, sceneForYear, skyFor } from '../pixel/pixel'
import { buildFilm, type Slide } from './film'
import { saveSound, soundOn, startFilmMusic } from './sound'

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
  const [sound, setSound] = useState(soundOn)
  useEffect(() => {
    if (!sound) return
    return startFilmMusic(life.character.seed)
  }, [sound, life.character.seed])
  const toggleSound = () => setSound((on) => { saveSound(!on); return !on })

  const [dir, setDir] = useState(1)
  const go = useCallback((d: number) => { setDir(d); setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))) }, [slides.length])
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
  const farewell = s.kind === 'farewell'
  // Slide animation: the scene wipes in from the side you are heading to and settles from a slight zoom,
  // then keeps a slow camera push; the words follow one after another. With reduced motion on, it still fades
  // and zooms gently (the person asked for animated slides) but drops the sideways travel and blur.
  const ease = [0.22, 1, 0.36, 1] as const
  const card: Variants = {
    enter: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 60, scale: 1.08, clipPath: d > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }),
    show: { opacity: 1, x: 0, scale: 1, clipPath: 'inset(0 0% 0 0%)', transition: { duration: farewell ? 1.1 : 0.7, ease } },
    leave: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -48, scale: 0.98, transition: { duration: 0.28, ease: 'easeIn' as const } }),
  }
  const word = (k: number): Variants => ({
    enter: { opacity: 0, y: 22, filter: reduce ? 'blur(0px)' : 'blur(6px)' },
    show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: farewell ? 0.9 : 0.55, ease, delay: (farewell ? 0.5 : 0.25) + k * (farewell ? 0.25 : 0.12) } },
    leave: { opacity: 0, y: -8, transition: { duration: 0.2 } },
  })
  const a = (v: Variants) => ({ variants: v, initial: 'enter', animate: 'show', exit: 'leave' })
  const nLines = s.lines?.length ?? 1

  return (
    <div role="dialog" aria-modal="true" aria-label={T.film} data-film className="fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden bg-ink">
      <div className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6">
        <p className="text-label text-mist tabular-nums" aria-live="polite">{i + 1} / {slides.length}</p>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={toggleSound} aria-pressed={sound} data-film-sound className="min-h-11">
            {sound ? (lang === 'mn' ? 'Хөгжим: асаалттай' : 'Music: on') : (lang === 'mn' ? 'Хөгжим: унтраалттай' : 'Music: off')}
          </Button>
          <Button variant="ghost" onClick={onDone} className="min-h-11">{T.skip}</Button>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-6 sm:px-8">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={s.key} custom={dir} initial="enter" animate="show" exit="leave">
            {buf && (
              <motion.div custom={dir} {...a(card)} className={`overflow-hidden rounded-3xl border border-line bg-coal ${farewell ? 'opacity-80 grayscale-[35%]' : ''}`}>
                <motion.div
                  initial={{ scale: 1.02, x: 0 }}
                  animate={{ scale: farewell ? 1.08 : 1.14, x: s.key.length % 2 ? 14 : -14 }}
                  transition={{ duration: 10, ease: 'linear' }}
                  style={{ transformOrigin: s.key.length % 2 ? '30% 60%' : '70% 60%' }}
                >
                  <PixelCanvas buf={buf} label={pick(s.title)} />
                </motion.div>
              </motion.div>
            )}
            <motion.p {...a(word(0))} className="kicker mt-8">{pick(s.kicker)}</motion.p>
            <motion.h2 {...a(word(1))} className="mt-3 text-title font-semibold">{pick(s.title)}</motion.h2>
            {s.lines
              ? <ul className="mt-5 space-y-4 text-lead text-paper/85">{s.lines.map((l, k) => <motion.li key={k} {...a(word(2 + k))}>{pick(l)}</motion.li>)}</ul>
              : <motion.p {...a(word(2))} className="mt-5 text-lead text-paper/85">{pick(s.text)}</motion.p>}
            {farewell && <motion.p {...a(word(2 + nLines + 1))} className="mt-6 text-lead font-medium">{lang === 'mn' ? 'Гурван сая хүний нэг. Ганцхан удаа амьдарсан.' : 'One of three million. Lived only once.'}</motion.p>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-line bg-ink/95 px-4 py-4 sm:px-8">
        <Button variant="ghost" onClick={() => go(-1)} disabled={i === 0} className="min-h-11">{T.back}</Button>
        <div className="hidden gap-1.5 sm:flex" aria-hidden="true">
          {slides.map((x, k) => (
            <motion.span key={x.key} className={`h-1.5 rounded-full ${k === i ? 'bg-ember' : k < i ? 'bg-ember/40' : 'bg-line'}`}
              initial={false} animate={{ width: k === i ? 18 : 6 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />
          ))}
        </div>
        <Button ref={nextRef} onClick={() => (last ? onDone() : go(1))} arrow className="min-h-11">{last ? T.record : T.next}</Button>
      </div>
    </div>
  )
}
