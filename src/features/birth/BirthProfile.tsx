import { PERSONALITY_SOURCES, TRAITS, TRAIT_NAMES, traitWords } from '../../engine/character/personality'
import { m as motion, useReducedMotion } from 'framer-motion'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import { Meter } from '../../components/ui/Meter'
import { countryByIso } from '../../data/countries/countries'
import { occupationById } from '../../data/occupations/occupations'
import type { Character } from '../../engine/types'
import { formatMoney } from '../../utils/money'
import { BirthScene } from '../pixel/PixelArt'

/** The character card shown at birth, before the first year runs. */
export function BirthProfile({ ch, onBegin, onAnother }: { ch: Character; onBegin: () => void; onAnother: () => void }) {
  const { t, pick, lang } = useI18n()
  const l = t.life
  const reduce = useReducedMotion()
  const id = ch.identity
  const country = countryByIso(id.birthplace.countryIso)
  const job = (o: string) => pick(occupationById(o).name)

  const row = (k: string, v: string) => (
    <div key={k} className="flex justify-between gap-6 border-b border-line py-2.5 text-label last:border-0">
      <dt className="text-mist">{k}</dt>
      <dd className="text-right text-paper">{v}</dd>
    </div>
  )
  const card = 'rounded-3xl border border-line bg-coal p-6 sm:p-8'

  return (
    <div className="wrap pt-28 pb-24 sm:pt-32">
      <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        <p className="kicker">{l.born} · {pick(country.name)}</p>
        <h1 className="mt-4 text-title font-semibold">{id.displayName}</h1>
        <p className="text-lead mt-4 max-w-2xl text-paper/70">
          {id.birthDate} · {pick(id.birthplace.name)} · {id.gender === 'female' ? l.female : l.male}
        </p>
        <p className="mt-3 max-w-2xl text-label text-mist">{l.fictional}</p>
      </motion.div>

      <div className="mt-10">
        <BirthScene ch={ch} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <section className={card} aria-labelledby="p-id">
          <h2 id="p-id" className="mb-3 text-lg font-semibold">{l.identity}</h2>
          <dl>
            {row(l.name, id.patronymic ? `${id.patronymic} ${lang === 'mn' ? 'овогтой' : '(father’s name)'} ${id.givenName}` : id.displayName)}
            {row(l.birthDate, id.birthDate)}
            {row(l.birthplace, pick(id.birthplace.name))}
            {row(l.settlement, l.settlements[id.birthplace.settlement])}
            {row(l.nationality, pick(id.nationality))}
          </dl>
        </section>
        <section className={card} aria-labelledby="p-fam">
          <h2 id="p-fam" className="mb-3 text-lg font-semibold">{l.family}</h2>
          <dl>
            {row(l.structure, l.structures[ch.family.structure])}
            {row(l.mother, job(ch.family.mother.occupationId))}
            {row(l.father, ch.family.father ? job(ch.family.father.occupationId) : '—')}
            {row(l.siblings, String(ch.family.siblings))}
            {row(l.householdIncome, formatMoney(ch.family.householdIncomeMonthly, ch.money, lang))}
            {row(l.economic, `${l.economics[ch.family.economic]} · ${ch.family.incomePercentile}%`)}
          </dl>
        </section>
        <section className={card} aria-labelledby="p-env">
          <h2 id="p-env" className="mb-3 text-lg font-semibold">{l.environment}</h2>
          <dl>
            {row(l.housing, pick(ch.environment.housing))}
            {row(l.educationAccess, `${ch.environment.educationAccess}/100`)}
            {row(l.healthcareAccess, `${ch.environment.healthcareAccess}/100`)}
          </dl>
          <p className="mt-4 text-label text-paper/70">{pick(ch.environment.geography)}</p>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <section className={card} aria-labelledby="p-start">
          <h2 id="p-start" className="mb-5 text-lg font-semibold">{l.start}</h2>
          <div className="space-y-4">
            {(Object.keys(l.attrs) as (keyof typeof l.attrs)[]).map((k, i) => (
              <Meter key={k} label={l.attrs[k]} value={ch.start[k] as number} accent={i === 0} />
            ))}
          </div>
          {ch.start.healthNote && <p className="mt-5 text-label text-paper/70">{pick(ch.start.healthNote)}</p>}
          <h3 className="mt-8 mb-1 font-semibold">{pick({ mn: 'Зан чанар', en: 'Personality' })}</h3>
          <p className="mb-4 text-label text-paper/70" data-personality>{pick(traitWords(ch.personality))}</p>
          <div className="space-y-4">
            {TRAITS.map((t) => <Meter key={t} label={pick(TRAIT_NAMES[t].name)} value={ch.personality[t]} />)}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-mist">
            {pick({ mn: 'Зан чанар амьдралыг бага зэрэг түлхэнэ, шийддэггүй. Чиглэл нь судалгаанаас, хэмжээ нь загварын таамаглал.', en: 'Personality nudges a life; it does not decide it. Directions follow research; sizes are model assumptions.' })}{' '}
            {PERSONALITY_SOURCES.map((x, i) => <span key={i}>{i ? '; ' : ''}<a href={x.url} target="_blank" rel="noreferrer" title={x.name} className="underline decoration-paper/30 underline-offset-2 hover:text-ember">{x.short}</a></span>)}
          </p>
        </section>
        <section className={card} aria-labelledby="p-why">
          <h2 id="p-why" className="mb-4 text-lg font-semibold">{l.why}</h2>
          <ul className="space-y-3 text-paper/75">
            {ch.why.map((w, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-[0.6em] h-1.5 w-1.5 flex-none rounded-full bg-ember" aria-hidden="true" />
                {pick(w)}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-label text-mist">
            {l.moneyNote}: {pick(ch.money.label)}
          </p>
        </section>
      </div>


      <div className="mt-10 flex flex-wrap gap-3">
        <Button onClick={onBegin} arrow>{l.begin}</Button>
        <Button variant="ghost" onClick={onAnother}>{l.another}</Button>
      </div>
    </div>
  )
}
