import { m as motion, useReducedMotion } from 'framer-motion'
import { useI18n } from '../../app/i18n'
import { summarize } from '../../engine/simulation/biography'
import type { BirthSetup, Life } from '../../engine/types'
import { Benchmarks, Replay } from './Benchmarks'
import { Timeline } from '../timeline/Timeline'
import { ALL_ACHIEVEMENTS, lifeAchievements } from '../../engine/achievements/achievements'
import { ShareCard } from '../share/ShareCard'
import { lazy, Suspense, useMemo } from 'react'
import { happiestYear, lookingBack } from '../../engine/simulation/reflection'
import { SameSecond } from '../reflection/Reflection'
import { LastWords } from '../reflection/LastWords'
import { PixelCanvas } from '../pixel/PixelArt'
import { portraitOf } from '../pixel/pixel'

const Keepsakes = lazy(() => import('../keepsake/Keepsakes'))

/** The end of a life: calm, respectful, no imagery of death. */
export function Memorial({ life, onNew, onReplay, onWatch, onLive }: { life: Life; onNew: () => void; onReplay: (setup: BirthSetup) => void; onWatch?: () => void; onLive?: (seed: string, setup: BirthSetup) => void }) {
  const { t, pick } = useI18n()
  const l = t.life
  const reduce = useReducedMotion()
  const s = useMemo(() => summarize(life), [life])
  const badges = useMemo(() => lifeAchievements(life), [life])
  const happy = useMemo(() => happiestYear(life), [life])
  const back = useMemo(() => lookingBack(life), [life])
  const id = life.character.identity
  const portrait = useMemo(() => portraitOf(life.character, life.state.age), [life])
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1.2, delay: d, ease: [0.22, 1, 0.36, 1] as const } })

  return (
    <div className="relative isolate">
      <div className="absolute inset-x-0 top-0 -z-10 h-[70vh] bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_oklab,var(--color-ember)_16%,transparent),transparent_70%)]" />
      <div className="wrap pt-32 pb-24 sm:pt-40">
        <motion.div {...rise(0)} className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-8 w-28 overflow-hidden rounded-xl border-2 border-ember/70 bg-coal shadow-[0_0_60px_color-mix(in_oklab,var(--color-ember)_35%,transparent)] sm:w-32">
            <PixelCanvas buf={portrait} label={pick({ mn: `${id.displayName}-ийн хөрөг, ${life.state.age} настайдаа`, en: `Portrait of ${id.displayName} at ${life.state.age}` })} />
          </div>
          <p className="kicker">{l.ended}</p>
          <h1 className="mt-4 text-display font-semibold">{id.displayName}</h1>
          <p className="text-lead mt-5 tabular-nums text-paper/70">
            {s.birthDate.slice(0, 4)} — {s.deathYear}
          </p>
        </motion.div>

        <motion.dl {...rise(0.3)} className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-4">
          {[
            [l.yearsLived, `${s.yearsLived} ${l.years}`],
            [l.birthplace, pick(s.birthplace)],
            [l.finalPlace, pick(s.finalPlace)],
            [l.education, pick(s.education)],
            [l.career, pick(s.career)],
            [l.familyMilestones, pick(s.family)],
            [l.financial, pick(s.finance)],
            [l.birthDate, s.birthDate],
          ].map(([k, v]) => (
            <div key={k} className="bg-coal p-5">
              <dt className="text-label text-mist">{k}</dt>
              <dd className="mt-1 font-medium">{v}</dd>
            </div>
          ))}
        </motion.dl>

        <motion.section {...rise(0.6)} className="mx-auto mt-14 max-w-2xl" aria-labelledby="bio-h">
          <h2 id="bio-h" className="kicker mb-5">{l.biography}</h2>
          <div className="space-y-5 text-lead text-paper/85">
            {s.biography.map((p, i) => <p key={i}>{pick(p)}</p>)}
          </div>
          {happy && (
            <div className="mt-10 rounded-3xl border border-line bg-coal p-6">
              <h2 className="kicker">{pick({ mn: 'Хамгийн аз жаргалтай жил', en: 'The happiest year' })} · {pick({ mn: `${happy.age} нас`, en: `age ${happy.age}` })}</h2>
              <p className="mt-3 text-paper/85">{pick(happy.reason)}</p>
            </div>
          )}
          {back.length > 0 && (
            <>
              <h2 className="kicker mt-10 mb-4">{pick({ mn: 'Эргэн харахад', en: 'Looking back' })}</h2>
              <ul className="space-y-3 text-paper/85">{back.map((x, i) => <li key={i}>{pick(x)}</li>)}</ul>
            </>
          )}
          {onWatch && (
            <button type="button" onClick={onWatch} className="mt-8 min-h-11 cursor-pointer text-label text-ember underline underline-offset-4">
              {pick({ mn: 'Амьдралын киног дахин үзэх', en: 'Watch the film of this life again' })}
            </button>
          )}
          {badges.length > 0 && (
            <>
              <h2 className="kicker mt-12 mb-4">{pick({ mn: 'Нээсэн тэмдэг', en: 'Badges unlocked' })}</h2>
              <ul className="flex flex-wrap gap-2">
                {badges.map((id) => {
                  const a = ALL_ACHIEVEMENTS.find((x) => x.id === id)!
                  return (
                    <li key={id} className="flex items-center gap-2 rounded-full border border-ember/60 bg-ember/10 px-4 py-2 text-label" title={pick(a.desc)}>
                      <span className="font-semibold text-ember">{a.glyph}</span> {pick(a.title)}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </motion.section>

        <LastWords life={life} />

        <Suspense fallback={null}>
          <Keepsakes life={life} />
        </Suspense>

        <ShareCard life={life} summary={s} achievements={badges} />

        <Benchmarks life={life} />
        <section className="mx-auto mt-14 max-w-5xl rounded-3xl border border-line p-6 sm:p-8" aria-labelledby="peers-h">
          <h2 id="peers-h" className="kicker">{pick({ mn: 'Нэг секундэд төрсөн хүмүүсийн амьдрал', en: 'Lives of those born in the same second' })}</h2>
          <div className="mt-4"><SameSecond life={life} onLive={onLive} /></div>
        </section>
        <Replay life={life} onReplay={onReplay} onNew={onNew} />

        <div className="mx-auto mt-16 max-w-3xl">
          <Timeline life={life} compact />
        </div>
      </div>
    </div>
  )
}
