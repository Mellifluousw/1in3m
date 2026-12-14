import { m as motion, useReducedMotion } from 'framer-motion'
import { useI18n } from '../../app/i18n'
import { LinkButton } from '../../components/ui/Button'
import { HeroAlbum } from './HeroAlbum'
import { LiveCounter } from './LiveCounter'

export function Hero() {
  const { t } = useI18n()
  const reduce = useReducedMotion()
  const rise = (d: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: d, ease: [0.22, 1, 0.36, 1] as const } }

  return (
    <section id="top" className="relative isolate overflow-hidden bg-ink">
      <div className="wrap grid items-center gap-10 pt-28 pb-20 sm:pt-36 lg:min-h-[100svh] lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:pt-28 lg:pb-16">
        <div>
          <motion.p {...rise(0.05)} className="kicker">{t.hero.slogan}</motion.p>
          <motion.h1 {...rise(0.12)} className="mt-5 max-w-[15ch] text-display font-extrabold text-paper">
            {t.hero.title}
          </motion.h1>
          <motion.p {...rise(0.25)} className="text-lead mt-7 max-w-[34rem] text-paper/80">
            {t.hero.lead}
          </motion.p>
          <motion.div {...rise(0.35)} className="mt-9 flex flex-wrap items-center gap-3">
            <LinkButton href="#start" arrow>{t.hero.primary}</LinkButton>
            <LinkButton href="#how" variant="ghost">{t.hero.secondary}</LinkButton>
          </motion.div>
          <motion.div {...rise(0.5)}><LiveCounter /></motion.div>
        </div>
        <div className="relative">
          <HeroAlbum />
          <motion.p
            {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 1.5, duration: 0.8 } })}
            className="hand mt-6 max-w-[17rem] -rotate-2 text-[1.6rem] text-ember lg:absolute lg:right-2 lg:-bottom-10 lg:mt-0 lg:text-right"
          >
            {t.hero.note}
          </motion.p>
        </div>
      </div>
    </section>
  )
}
