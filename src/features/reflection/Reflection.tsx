import { m as motion, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { NOTE_MAX, notesFor, QUESTIONS, saveNote } from './notes'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import { occupationById } from '../../data/occupations/occupations'
import { peersAt, PEER_SOURCE, type PeerView } from '../../engine/simulation/peers'
import { chapterReflection } from '../../engine/simulation/reflection'
import type { Bilingual, BirthSetup, Life, YearRecord } from '../../engine/types'
import { formatMoney } from '../../utils/money'

const b = (mn: string, en: string): Bilingual => ({ mn, en })

const EDU: Bilingual[] = [b('Сургуулиа орхисон', 'Left school'), b('Бүрэн дунд', 'Secondary'), b('Мэргэжлийн', 'Vocational'), b('Бакалавр', 'Bachelor'), b('Магистр+', 'Master+')]

const TITLES: Record<number, Bilingual> = {
  5: b('Анхны таван жил', 'The first five years'),
  15: b('Хүүхэд нас ардаа үлдлээ', 'Childhood behind you'),
  30: b('Гучин нас', 'Thirty'),
  50: b('Хагас зуун', 'Half a century'),
  70: b('Далан нас', 'Seventy'),
}

interface Row {
  key: string
  name: string
  where: Bilingual
  rec: YearRecord | undefined
  life: Life
  you?: boolean
  diedAt?: number
  seed?: string
  setup?: BirthSetup
}

/** One person's line: what they were doing at that age, and how they were. */
function PersonCard({ row, onLive }: { row: Row; onLive?: (seed: string, setup: BirthSetup) => void }) {
  const { pick, lang } = useI18n()
  const r = row.rec
  const money = row.life.character.money
  const adult = (r?.age ?? 0) >= 18
  const s = row.life.state
  const job = r?.occupation ?? (s.job ? occupationById(s.job.occupationId).name : undefined)
  const lastEntry = s.careerHistory?.filter((c) => c.kind === 'job').slice(-1)[0]
  const lastJob = lastEntry ? occupationById(lastEntry.occupationId).name : [...row.life.records].reverse().find((x) => x.occupation)?.occupation
  return (
    <li className={`rounded-2xl p-4 ${row.you ? 'border border-ember/50 bg-ember/5' : 'bg-ink/50'}`} data-peer={row.you ? 'you' : 'peer'}>
      <p className="font-medium">{row.name}{row.you ? <span className="text-label font-normal text-ember"> · {pick(b('Чи', 'You'))}</span> : null}</p>
      <p className="text-label text-mist">{pick(row.where)}{pick(row.life.character.identity.birthplace.name) !== pick(row.where) ? ` · ${pick(row.life.character.identity.birthplace.name)}` : ''}</p>
      {!row.life.state.alive && row.diedAt !== undefined ? (
        <>
          <p className="mt-2 text-label text-paper/80">{pick(b(`${row.diedAt} насандаа өөд болсон.`, `Passed away at ${row.diedAt}.`))}</p>
          {row.diedAt >= 18 && (
            <dl className="mt-2 grid grid-cols-3 gap-2 text-label [&_dt]:text-xs">
              <div><dt className="text-mist">{pick(b('Боловсрол', 'Schooling'))}</dt><dd>{pick(EDU[s.eduLevel] ?? EDU[0])}</dd></div>
              <div><dt className="text-mist">{pick(b('Ажил', 'Work'))}</dt><dd>{lastJob ? pick(lastJob) : '—'}</dd></div>
              <div><dt className="text-mist">{pick(b('Хүүхэд', 'Children'))}</dt><dd className="tabular-nums">{s.kin.kids.length}</dd></div>
            </dl>
          )}
        </>
      ) : r ? (
        <>
          <p className="mt-2 text-label text-paper/85">{pick(job ?? r.activity)} · {pick(r.place)}</p>
          <dl className="mt-2 grid grid-cols-3 gap-2 text-label [&_dt]:text-xs">
            <div><dt className="text-mist">{pick(b('Аз жаргал', 'Happiness'))}</dt><dd className="tabular-nums text-happy">{r.happiness}</dd></div>
            <div><dt className="text-mist">{pick(b('Эрүүл мэнд', 'Health'))}</dt><dd className="tabular-nums text-health">{r.health}</dd></div>
            {adult
              ? <div><dt className="text-mist">{pick(b('Орлого/сар', 'Income/mo'))}</dt><dd className="tabular-nums">{formatMoney(r.incomeMonthly, money, lang)}</dd></div>
              : r.age >= 6
                ? <div><dt className="text-mist">{pick(b('Боловсрол', 'Education'))}</dt><dd className="tabular-nums text-mind">{r.education}</dd></div>
                : <div><dt className="text-mist">{pick(b('Харилцаа', 'Bonds'))}</dt><dd className="tabular-nums text-bond">{r.relationships}</dd></div>}
          </dl>
        </>
      ) : null}
      {onLive && row.seed && row.setup && (
        <Button variant="ghost" className="mt-3 px-4" onClick={() => onLive(row.seed!, row.setup!)} data-peer-live>{pick(b('Энэ амьдралаар амьдрах', 'Live this life'))}</Button>
      )}
    </li>
  )
}

const rowsFor = (life: Life, peers: PeerView[], age?: number): Row[] => {
  const ch = life.character
  const you: Row = {
    key: 'you', you: true, name: ch.identity.displayName, where: ch.identity.birthplace.region ?? ch.identity.nationality, life,
    rec: age === undefined ? life.records[life.records.length - 1] : life.records.find((r) => r.age === age - 1),
    diedAt: life.state.alive ? undefined : life.records[life.records.length - 1]?.age,
  }
  return [you, ...peers.map((p) => ({ key: p.seed.seed, name: p.name, where: p.seed.where, rec: p.year, life: p.life, diedAt: p.diedAt, seed: p.seed.seed, setup: p.seed.setup }))]
}

/** People born in the same second, elsewhere: at an age, or over their whole lives. */
export function SameSecond({ life, age, onLive }: { life: Life; age?: number; onLive?: (seed: string, setup: BirthSetup) => void }) {
  const { pick } = useI18n()
  const peers = useMemo(() => peersAt(life, age), [life, age])
  const mn = life.character.identity.birthplace.countryIso === 'MNG'
  return (
    <div>
      <p className="text-label text-paper/75">
        {mn
          ? pick(b('Чамтай яг нэг секундэд Монголын өөр өөр аймагт төрсөн дөрвөн хүн:', 'Four people born in the very same second as you, in other parts of Mongolia:'))
          : pick(b('Чамтай яг нэг секундэд өөр улсад төрсөн дөрвөн хүн:', 'Four people born in the very same second as you, in other countries:'))}
      </p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rowsFor(life, peers, age).map((r) => <PersonCard key={r.key} row={r} onLive={r.you ? undefined : onLive} />)}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-mist">
        {mn
          ? pick(b('Тэдний төрсөн аймгийг 2020 оны хүн ам, орон сууцны тооллогын хүн амаар жинлэж сонгосон (эх сурвалж). Тэдний амьдрал зохиомол: чамтай ижил, бодит статистикт тулгуурласан загвараар тооцоолсон симуляци.', 'Their aimags are drawn with weights from the 2020 census population (sourced). Their lives are not real people’s: they are simulated with the same model as yours, built on sourced statistics.'))
          : pick(b('Улсыг хүн ам × төрөлтөөр жинлэж сонгосон. Тэдний амьдрал зохиомол: чамтай ижил загвараар тооцоолсон симуляци.', 'Countries are drawn by population × fertility. Their lives are not real people’s: they are simulated with the same model as yours.'))}{' '}
        {mn && <a className="underline decoration-paper/30 underline-offset-2 hover:text-ember" href={PEER_SOURCE.url} target="_blank" rel="noreferrer">{pick(b('Тооллого 2020', 'Census 2020'))}</a>}
      </p>
    </div>
  )
}

/** The pause at 5, 15, 30, 50 and 70: the chapter just lived, and the same-second peers at the same age. */
export function ReflectionModal({ life, age, onClose, onTurnOff }: { life: Life; age: number; onClose: () => void; onTurnOff: () => void }) {
  const { pick } = useI18n()
  const reduce = useReducedMotion()
  const lines = useMemo(() => chapterReflection(life, age), [life, age])
  const go = useRef<HTMLButtonElement>(null)
  const who = { seed: life.character.seed, setup: life.character.setup }
  const [note, setNote] = useState(() => notesFor(who).find((n) => n.age === age)?.text ?? '')
  const close = () => { saveNote(who, age, note); onClose() }
  useEffect(() => go.current?.focus(), [age])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const q = QUESTIONS[age]
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center overflow-hidden bg-ink/85 p-2 sm:items-center sm:bg-ink/80 sm:p-6 sm:backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="refl-h" data-reflect={age}>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="max-h-[calc(100dvh-1rem)] w-full min-w-0 max-w-4xl overflow-y-auto overscroll-contain rounded-3xl border border-line bg-coal p-5 [overflow-wrap:anywhere] sm:max-h-[92dvh] sm:p-9"
      >
        <p className="kicker">{pick(b('Эргэн харах', 'Looking back'))} · {pick(b(`${age} нас`, `age ${age}`))}</p>
        <h2 id="refl-h" className="mt-3 text-2xl font-semibold sm:text-3xl">{pick(TITLES[age] ?? b(`${age} нас`, `Age ${age}`))}</h2>
        {lines.length > 0 && (
          <ul className="mt-4 space-y-2 text-paper/85">
            {lines.map((l, i) => <li key={i}>· {pick(l)}</li>)}
          </ul>
        )}
        {q && (
          <div className="mt-6">
            <label htmlFor="refl-note" className="hand block text-[1.45rem] leading-tight text-ember">{pick(q)}</label>
            <textarea
              id="refl-note" data-reflect-note value={note} maxLength={NOTE_MAX} rows={2}
              onChange={(e) => { setNote(e.target.value); saveNote(who, age, e.target.value) }}
              placeholder={pick(b('Хүсвэл бичээрэй. Зөвхөн энэ төхөөрөмж дээр хадгалагдана.', 'Write if you like. It stays on this device.'))}
              className="mt-2 w-full resize-y rounded-2xl border border-line bg-ink/40 p-4 text-paper placeholder:text-mist focus:border-ember focus:outline-none"
            />
          </div>
        )}
        <h3 className="mt-7 font-medium">{pick(b('Нэг секундэд төрсөн хүмүүс', 'Born in the same second'))}</h3>
        <div className="mt-2"><SameSecond life={life} age={age} /></div>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button ref={go} onClick={close} data-reflect-go>{pick(b('Үргэлжлүүлэх', 'Continue'))}</Button>
          <Button variant="ghost" onClick={() => { saveNote(who, age, note); onTurnOff() }} data-reflect-off>{pick(b('Эргэцүүлэх завсарлагыг унтраах', 'Turn off these pauses'))}</Button>
        </div>
      </motion.div>
    </div>
  )
}
