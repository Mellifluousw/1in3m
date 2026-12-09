import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { SectionHeader } from '../../components/ui/SectionHeader'
import { go } from '../../hooks/useRoute'
import { loadSetup, saveSetup, type SimMode } from '../birth/setup'
import { GlobeArt, SteppeArt } from './WorldArt'

export function TwoWorlds() {
  const { t } = useI18n()
  const choose = (mode: SimMode) => {
    saveSetup({ ...loadSetup(), mode })
    go('start')
  }
  const cards = [
    { mode: 'mongolia' as const, c: t.worlds.mongolia, Art: SteppeArt },
    { mode: 'world' as const, c: t.worlds.world, Art: GlobeArt },
  ]
  return (
    <section id="worlds" className="band bg-coal">
      <div className="wrap">
        <SectionHeader kicker={t.worlds.kicker} title={t.worlds.title} />
        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          {cards.map(({ mode, c, Art }, i) => (
            <Reveal key={mode} delay={i * 0.12}>
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-ink">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <div className="h-full w-full transition-transform duration-[1.6s] ease-cine group-hover:scale-[1.04]">
                    <Art />
                  </div>
                  <span className="absolute left-6 top-6 rounded-full border border-paper/20 bg-ink/60 px-3 py-1 text-label text-paper/80 backdrop-blur">
                    {c.tag}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-7 sm:p-10">
                  <h3 className="text-3xl font-semibold sm:text-4xl">{c.name}</h3>
                  <p className="mt-4 text-paper/70">{c.d}</p>
                  <ul className="mt-7 grid gap-3 text-label text-paper/80 sm:grid-cols-2">
                    {c.points.map((p) => (
                      <li key={p} className="flex gap-3">
                        <span className="mt-[0.55em] h-1.5 w-1.5 flex-none rounded-full bg-ember" aria-hidden="true" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-9">
                    <Button onClick={() => choose(mode)} variant={mode === 'mongolia' ? 'primary' : 'ghost'} arrow>
                      {c.cta}
                    </Button>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
