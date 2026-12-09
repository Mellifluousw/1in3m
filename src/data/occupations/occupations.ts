import type { Bilingual } from '../../types/provenance'

/**
 * Occupations. `wage` is pay relative to the country's average wage: a MODEL ASSUMPTION
 * chosen for plausibility, not measured data. `minEdu`: 0 none, 1 secondary, 2 vocational, 3 bachelor, 4 master+.
 */
export type Sector = 'agri' | 'mining' | 'education' | 'health' | 'tech' | 'business' | 'public' | 'trade' | 'service' | 'industry' | 'creative'
export type SkillId = 'study' | 'tech' | 'english' | 'sport' | 'art' | 'trade'

export interface Occupation {
  id: string
  name: Bilingual
  sector: Sector
  minEdu: 0 | 1 | 2 | 3 | 4
  wage: number
  /** Year-to-year income volatility (log sd). */
  volatility: number
  /** Physical toll per year on health (0–1 scale). */
  strain: number
  /** Skill that helps most. */
  skill?: SkillId
  /** Only offered in Mongolia when set. */
  only?: 'MNG'
}

const o = (id: string, mn: string, en: string, sector: Sector, minEdu: Occupation['minEdu'], wage: number, volatility: number, strain: number, skill?: SkillId, only?: 'MNG'): Occupation =>
  ({ id, name: { mn, en }, sector, minEdu, wage, volatility, strain, skill, only })

export const OCCUPATIONS: Occupation[] = [
  o('herder', 'Малчин', 'Herder', 'agri', 0, 0.6, 0.35, 0.5, 'trade', 'MNG'),
  o('farmer', 'Тариаланч', 'Farmer', 'agri', 0, 0.6, 0.3, 0.45, 'trade'),
  o('miner', 'Уурхайчин', 'Miner', 'mining', 2, 1.8, 0.12, 0.6, 'trade'),
  o('mining-engineer', 'Уул уурхайн инженер', 'Mining engineer', 'mining', 3, 2.2, 0.12, 0.3, 'study'),
  o('teacher', 'Багш', 'Teacher', 'education', 3, 0.85, 0.04, 0.15, 'study'),
  o('doctor', 'Эмч', 'Doctor', 'health', 4, 1.35, 0.05, 0.25, 'study'),
  o('nurse', 'Сувилагч', 'Nurse', 'health', 2, 0.8, 0.04, 0.3, 'study'),
  o('engineer', 'Инженер', 'Engineer', 'industry', 3, 1.4, 0.07, 0.15, 'study'),
  o('developer', 'Програм хангамжийн хөгжүүлэгч', 'Software developer', 'tech', 3, 1.6, 0.1, 0.1, 'tech'),
  o('accountant', 'Нягтлан бодогч', 'Accountant', 'business', 3, 1.0, 0.05, 0.1, 'study'),
  o('civil-servant', 'Төрийн албан хаагч', 'Civil servant', 'public', 3, 0.9, 0.03, 0.1, 'study'),
  o('police', 'Цагдаа', 'Police officer', 'public', 2, 0.95, 0.03, 0.35),
  o('driver', 'Жолооч', 'Driver', 'service', 1, 0.8, 0.12, 0.35, 'trade'),
  o('construction', 'Барилгын ажилчин', 'Construction worker', 'industry', 1, 0.85, 0.2, 0.55, 'trade'),
  o('electrician', 'Цахилгаанчин', 'Electrician', 'industry', 2, 1.0, 0.1, 0.3, 'trade'),
  o('cook', 'Тогооч', 'Cook', 'service', 2, 0.65, 0.1, 0.35, 'art'),
  o('cashier', 'Худалдагч', 'Shop assistant', 'trade', 1, 0.6, 0.08, 0.2),
  o('sales', 'Борлуулалтын менежер', 'Sales manager', 'trade', 3, 1.1, 0.2, 0.15, 'english'),
  o('designer', 'Дизайнер', 'Designer', 'creative', 3, 0.95, 0.18, 0.1, 'art'),
  o('translator', 'Орчуулагч', 'Translator', 'creative', 3, 0.95, 0.15, 0.08, 'english'),
  o('coach', 'Спортын дасгалжуулагч', 'Sports coach', 'education', 2, 0.8, 0.12, 0.3, 'sport'),
  o('factory', 'Үйлдвэрийн ажилчин', 'Factory worker', 'industry', 1, 0.75, 0.1, 0.4),
  o('researcher', 'Судлаач', 'Researcher', 'education', 4, 1.05, 0.06, 0.08, 'study'),
  o('casual', 'Түр ажилчин', 'Casual worker', 'service', 0, 0.5, 0.25, 0.35, 'trade'),
]

export const occupationById = (id: string) => {
  const x = OCCUPATIONS.find((o) => o.id === id)
  if (!x) throw new Error(`Unknown occupation ${id}`)
  return x
}
