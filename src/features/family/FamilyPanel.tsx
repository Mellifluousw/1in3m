import { useI18n } from '../../app/i18n'
import { ROLE, type Kin } from '../../engine/family/kin'
import type { Bilingual, Life } from '../../engine/types'
import { kinStatus } from './status'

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

/** The people in the character's life, with ages. Those who have passed are shown quietly. */
export function FamilyPanel({ life }: { life: Life }) {
  const { pick } = useI18n()
  const K = life.state.kin
  const rows: Kin[] = [K.mother, ...(K.father ? [K.father] : []), ...K.siblings, ...(K.partner ? [K.partner] : []), ...K.kids, ...K.grandparents]
  return (
    <section className="rounded-3xl border border-line bg-coal p-6" aria-labelledby="fam-h">
      <h2 id="fam-h" className="mb-4 text-label text-paper/60">{pick(b('Гэр бүл', 'Family'))}</h2>
      <ul className="space-y-2.5">
        {rows.map((k, i) => (
          <li key={`${k.role}-${k.name}-${i}`} className={`flex items-baseline justify-between gap-3 text-sm ${k.alive ? '' : 'text-paper/70'}`}>
            <span className="min-w-0">
              <span className="text-mist">{pick(roleOf(k))} </span>
              <span className={k.alive ? 'font-medium' : 'font-medium text-paper/70'}>{k.name}</span>
              {k.ill && k.alive && <span className="ml-2 text-xs text-ember">{pick(b('өвчтэй', 'unwell'))}</span>}
            </span>
            <span className={`tabular-nums text-paper/70 ${k.alive ? 'shrink-0' : 'text-right'}`}>
              {pick(kinStatus(k))}
            </span>
          </li>
        ))}
        {K.pet && (
          <li className="flex items-baseline justify-between gap-3 text-sm">
            <span>
              <span className="text-mist">{pick(K.pet.kind === 'dog' ? b('Нохой', 'Dog') : K.pet.kind === 'cat' ? b('Муур', 'Cat') : b('Морь', 'Horse'))} </span>
              <span className="font-medium">{K.pet.name}</span>
            </span>
          </li>
        )}
      </ul>
      {K.parentsSplit && <p className="mt-4 text-xs text-paper/55">{pick(b('Аав ээж чинь тусдаа амьдардаг.', 'Your parents live apart.'))}</p>}
    </section>
  )
}
