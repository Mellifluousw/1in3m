import { m as motion, useReducedMotion } from 'framer-motion'
import { useI18n } from '../../app/i18n'
import { LinkButton } from '../../components/ui/Button'
import { HeroScene } from './HeroScene'

export function Hero() {
  const { t } = useI18n()
  const reduce = useReducedMotion()
  const rise = (d: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1.1, delay: d, ease: [0.22, 1, 0.36, 1] as const } }

  return (
    <section id="top" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_70%_100%,color-mix(in_oklab,var(--color-ember)_16%,var(--color-ink))_0%,color-mix(in_oklab,var(--color-ember)_5%,var(--color-ink))_38%,var(--color-ink)_70%)]" />
      <div className="absolute inset-0 -z-10"><HeroScene /></div>
      <div className="grain absolute inset-0 -z-10" />

      <div className="wrap flex flex-1 flex-col justify-start pt-28 pb-[34svh] sm:pt-40 sm:pb-[40svh]">
        <motion.p {...rise(0.1)} className="kicker">{t.hero.slogan}</motion.p>
        <motion.h1 {...rise(0.2)} className="mt-6 max-w-4xl text-display font-semibold">
          {t.hero.title}
        </motion.h1>
        <motion.p {...rise(0.35)} className="text-lead mt-7 max-w-xl text-paper/72">
          {t.hero.lead}
        </motion.p>
        <motion.div {...rise(0.5)} className="mt-10 flex flex-wrap gap-3">
          <LinkButton href="#start" arrow>{t.hero.primary}</LinkButton>
          <LinkButton href="#how" variant="ghost">{t.hero.secondary}</LinkButton>
        </motion.div>
      </div>

      <div className="wrap pointer-events-none absolute inset-x-0 bottom-8 flex items-end justify-between text-label text-paper/60">
        <span>{t.hero.caption}</span>
        <span className="hidden sm:inline">{t.hero.scroll} ↓</span>
      </div>
    </section>
  )
}
