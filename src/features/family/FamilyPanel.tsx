import { useI18n } from '../../app/i18n'
import { traitWords } from '../../engine/character/personality'
import { ROLE, type ChildStage, type Kin } from '../../engine/family/kin'
import { occupationById } from '../../data/occupations/occupations'
import type { Bilingual, Life } from '../../engine/types'
import { kinStatus } from './status'
import { Card } from '../dashboard/Cards'

const b = (mn: string, en: string): Bilingual => ({ mn, en })

function roleOf(k: Kin): Bilingual {
  if (k.role === 'brother') return k.older ? b('Ах', 'Older brother') : b('Дүү', 'Younger brother')
  if (k.role === 'sister') return k.older ? b('Эгч', 'Older sister') : b('Дүү', 'Younger sister')
  if (k.side) {
    const r = ROLE[k.role]
    return k.side === 'maternal' ? b(`Нагац ${r.mn}`, `Maternal ${r.en}`) : b(r.mn.charAt(0).toUpperCase() + r.mn.slice(1), `Paternal ${r.en}`)
  }
  const r = ROLE[k.role]
  return b(r.mn.charAt(0).toUpperCase() + r.mn.slice(1), r.en.charAt(0).toUpperCase() + r.en.slice(1))
}

const STAGE: Record<ChildStage, Bilingual> = {
  baby: b('Нярай', 'Baby'), kindergarten: b('Цэцэрлэг', 'Kindergarten'), school: b('Сурагч', 'At school'), student: b('Оюутан', 'Student'),
  working: b('Ажилладаг', 'Working'), looking: b('Ажил хайж байна', 'Looking for work'), home: b('Гэртээ', 'At home'),
}

const Bar = ({ label, v, color }: { label: string; v: number; color: string }) => (
  <span className="flex items-center gap-1.5" aria-label={`${label} ${Math.round(v)}`}>
    <span className="w-16 shrink-0 text-mist">{label}</span>
    <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper/10"><span className={`block h-full ${color}`} style={{ width: `${v}%` }} /></span>
    <span className="w-7 text-right tabular-nums">{Math.round(v)}</span>
  </span>
)

/** A child of the character as a small card (engine v8): stage, health, school, bond, temperament, work. */
function ChildDetails({ k }: { k: Kin }) {
  const { pick } = useI18n()
  const c = k.child!
  return (
    <div className="mt-1.5 mb-1 space-y-1 rounded-lg border border-line/70 px-2.5 py-2 text-[0.8rem]">
      <p className="text-paper/80">
        {pick(STAGE[c.stage])}
        {c.occupationId ? ` · ${pick(occupationById(c.occupationId).name)}` : ''}
        {c.married ? pick(b(' · гэрлэсэн', ' · married')) : ''}
        {c.grandkids ? pick(b(` · ${c.grandkids} хүүхэдтэй`, ` · ${c.grandkids} ${c.grandkids === 1 ? 'child' : 'children'}`)) : ''}
      </p>
      <Bar label={pick(b('Эрүүл мэнд', 'Health'))} v={c.health} color="bg-health" />
      {c.stage === 'school' && <Bar label={pick(b('Хичээл', 'School'))} v={c.school} color="bg-mind" />}
      <Bar label={pick(b('Ойр дотно', 'Closeness'))} v={c.bond} color="bg-bond" />
      <p className="text-mist">{pick(traitWords(c.traits))}{c.tutor ? pick(b(' · нэмэлт хичээлтэй', ' · extra lessons')) : ''}</p>
    </div>
  )
}

/** The people in the character's life, with ages. Those who have passed are shown quietly. */
export function FamilyPanel({ life }: { life: Life }) {
  const { pick } = useI18n()
  const K = life.state.kin
  // Closest first: partner and children, then parents, siblings and grandparents.
  const rows: Kin[] = [...(K.partner ? [K.partner] : []), ...K.kids, K.mother, ...(K.father ? [K.father] : []), ...K.siblings, ...K.grandparents]
  const living = rows.filter((k) => k.alive).length
  return (
    <Card id="fam-h" title={pick(b('Гэр бүл ба ойр дотны хүмүүс', 'Family and people close to you'))} meta={pick(b(`${living} хүн амьд`, `${living} living`))}>
      <ul className="space-y-2">
        {rows.map((k, i) => (
          <li key={`${k.role}-${k.name}-${i}`} className={`flex items-baseline justify-between gap-3 text-label ${k.alive ? '' : 'text-paper/70'}`}>
            <div className="min-w-0 flex-1">
              <span className="text-mist">{pick(roleOf(k))} </span>
              <span className={k.alive ? 'font-medium' : 'font-medium text-paper/70'}>{k.name}</span>
              {k.ill && k.alive && <span className="ml-2 text-xs text-ember">{pick(b('өвчтэй', 'unwell'))}</span>}
              {k.mate && k.alive && (
                <span className="block text-[0.8rem] text-paper/70">
                  {k.mate.occupationId ? pick(occupationById(k.mate.occupationId).name) : pick(b('Одоогоор ажилгүй', 'Not working now'))} · {pick(b('Харилцаа', 'Relationship'))} {k.mate.bond}/100
                </span>
              )}
              {k.child && k.alive && <ChildDetails k={k} />}
            </div>
            <span className={`tabular-nums text-paper/70 ${k.alive ? 'shrink-0' : 'text-right'}`}>
              {pick(kinStatus(k))}
            </span>
          </li>
        ))}
        {K.pet && (
          <li className="flex items-baseline justify-between gap-3 text-label">
            <span>
              <span className="text-mist">{pick(K.pet.kind === 'dog' ? b('Нохой', 'Dog') : K.pet.kind === 'cat' ? b('Муур', 'Cat') : b('Морь', 'Horse'))} </span>
              <span className="font-medium">{K.pet.name}</span>
            </span>
          </li>
        )}
      </ul>
      {K.parentsSplit && <p className="mt-3 text-xs text-paper/60">{pick(b('Аав ээж чинь тусдаа амьдардаг.', 'Your parents live apart.'))}</p>}
    </Card>
  )
}
