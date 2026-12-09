import { useI18n } from '../../app/i18n'
import { LinkButton } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'

export function FinalCta() {
  const { t } = useI18n()
  return (
    <section className="relative isolate overflow-hidden bg-ink py-32 sm:py-44">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_50%_120%,color-mix(in_oklab,var(--color-ember)_28%,transparent),transparent_70%)]" />
      <div className="wrap text-center">
        <Reveal>
          <span aria-hidden="true" className="mx-auto mb-10 block h-3 w-3 rounded-full bg-ember shadow-[0_0_0_10px_color-mix(in_oklab,var(--color-ember)_12%,transparent),0_0_60px_color-mix(in_oklab,var(--color-ember)_60%,transparent)]" />
          <h2 className="mx-auto max-w-3xl text-display font-semibold">{t.cta.title}</h2>
          <p className="text-lead mx-auto mt-6 max-w-lg text-paper/65">{t.cta.lead}</p>
          <div className="mt-10 flex justify-center">
            <LinkButton href="#start" arrow>{t.cta.button}</LinkButton>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
