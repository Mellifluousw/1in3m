import { useI18n } from '../../app/i18n'
import { Reveal } from '../../components/ui/Reveal'

export function Intro() {
  const { t } = useI18n()
  const i = t.intro
  return (
    <section id="intro" className="band bg-ink">
      <div className="wrap grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
        <Reveal>
          <p className="kicker mb-5">{i.kicker}</p>
          <h2 className="text-title font-semibold">{i.title}</h2>
        </Reveal>
        <Reveal delay={0.1} className="space-y-6 text-lead text-paper/75">
          <p>{i.p1}</p>
          <p>{i.p2}</p>
          <p className="border-l-2 border-ember pl-5 text-body text-paper/60">{i.note}</p>
        </Reveal>
      </div>
      <div className="wrap mt-20">
        <ul className="grid grid-cols-1 border-t border-line sm:grid-cols-2 lg:grid-cols-4">
          {i.pillars.map((p, k) => (
            <li key={p.t} className="border-b border-line py-8 sm:pr-8 lg:border-b-0">
              <Reveal delay={k * 0.08}>
                <h3 className="text-lg font-semibold">{p.t}</h3>
                <p className="mt-2 text-paper/60">{p.d}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
