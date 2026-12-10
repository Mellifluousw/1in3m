import { useI18n } from '../../app/i18n'
import { Reveal } from '../../components/ui/Reveal'
import { SectionHeader } from '../../components/ui/SectionHeader'

/** A life drawn as a horizontal line of six stages (vertical on phones). */
export function HowItWorks() {
  const { t } = useI18n()
  return (
    <section id="how" className="band bg-ink">
      <div className="wrap">
        <SectionHeader kicker={t.how.kicker} title={t.how.title} lead={t.how.lead} />
        <ol className="relative mt-20 grid gap-0 lg:grid-cols-6 [&>li]:min-w-0 [&_p]:[overflow-wrap:anywhere]">
          <span aria-hidden="true" className="absolute left-[7px] top-0 bottom-0 w-px bg-line lg:left-0 lg:right-0 lg:top-[7px] lg:bottom-auto lg:h-px lg:w-auto" />
          {t.how.steps.map((s, i) => (
            <li key={s.t} className="relative pb-12 pl-10 lg:pl-0 lg:pr-6 lg:pt-12">
              <span
                aria-hidden="true"
                className={`absolute left-0 top-1 h-[15px] w-[15px] rounded-full border lg:top-0 ${
                  i === 0 ? 'border-ember bg-ember' : 'border-paper/40 bg-ink'
                }`}
              />
              <Reveal delay={i * 0.08}>
                <p className="text-label tabular-nums text-ember">{s.age}</p>
                <h3 className="mt-2 text-xl font-semibold">{s.t}</h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-paper/60">{s.d}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
