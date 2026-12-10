import { useI18n } from '../../app/i18n'
import { LinkButton } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'

/** Closing call to action: a sheet of paper taped to the page. */
export function FinalCta() {
  const { t } = useI18n()
  return (
    <section className="bg-ink py-28 sm:py-36">
      <div className="wrap">
        <Reveal className="relative mx-auto max-w-3xl -rotate-1 border border-line bg-coal px-6 py-16 text-center sm:px-14 sm:py-20">
          <span className="tape -top-3 left-8 -rotate-6" aria-hidden="true" />
          <span className="tape -top-3 right-8 rotate-[5deg]" aria-hidden="true" />
          <h2 className="mx-auto max-w-2xl text-display font-extrabold">{t.cta.title}</h2>
          <p className="text-lead mx-auto mt-6 max-w-lg text-paper/75">{t.cta.lead}</p>
          <div className="mt-10 flex justify-center">
            <LinkButton href="#start" arrow>{t.cta.button}</LinkButton>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
