import { countryByIso } from '../../data/countries/countries'
import { occupationById } from '../../data/occupations/occupations'
import type { Bilingual, Life, LifeState } from '../../engine/types'

/**
 * Plain, testable read-outs of the life state for the dashboard. Nothing here invents a number:
 * every value is taken or summed from the simulation state and its year records.
 */

const b = (mn: string, en: string): Bilingual => ({ mn, en })

export type HomeKind = 'parents' | 'student' | 'own' | 'rent'

/** Where the character lives this year, in the same terms the money model uses for housing costs. */
export function homeOf(s: LifeState): HomeKind {
  if (s.livingWithParents) return 'parents'
  if (s.property > 0) return 'own'
  if (s.studying && s.studying !== 'school' && s.studying !== 'abroad') return 'student'
  return 'rent'
}

/** Savings = cash plus investments (the money that can be spent or sold quickly). */
export const savingsOf = (s: LifeState) => s.cash + s.investments

/** Years with an occupation in the record (paid work or own business). */
export const workingYears = (life: Life) => life.records.filter((r) => !!r.occupation).length

/** What the character does now: a job with its years, a business, studies, retirement, or the year's activity. */
export function roleOf(life: Life): { title: Bilingual; detail?: Bilingual } {
  const s = life.state
  if (s.job) {
    const occ = occupationById(s.job.occupationId)
    return { title: occ.name, detail: b(`${s.job.years} дахь жил${s.job.abroad ? ' · гадаадад' : ''}`, `year ${s.job.years}${s.job.abroad ? ' · abroad' : ''}`) }
  }
  if (s.business) return { title: b('Өөрийн бизнес', 'Own business'), detail: b(`${s.business.years} дахь жил`, `year ${s.business.years}`) }
  if (s.retired) return { title: b('Тэтгэвэрт', 'Retired') }
  if (s.studying) {
    const t: Record<NonNullable<LifeState['studying']>, Bilingual> = {
      school: s.age < 6 ? b('Цэцэрлэг', 'Kindergarten') : b('Сурагч', 'School pupil'),
      vocational: b('Мэргэжлийн сургуулийн оюутан', 'Vocational student'),
      university: b('Их сургуулийн оюутан', 'University student'),
      masters: b('Магистрант', 'Master’s student'),
      abroad: b('Гадаадад суралцаж буй', 'Studying abroad'),
    }
    return { title: t[s.studying] }
  }
  if (s.age < 6) return { title: b('Бага насны хүүхэд', 'Young child') }
  if (s.age < 18) return { title: b('Хүүхэд', 'Child') }
  return { title: b('Ажил хайж байна', 'Looking for work'), detail: s.unemployedYears > 0 ? b(`${s.unemployedYears} жил`, `${s.unemployedYears} yr`) : undefined }
}

/** Family background as 1–4 filled dots (struggling … affluent). */
export const backgroundDots = (life: Life) => ({ struggling: 1, modest: 2, comfortable: 3, affluent: 4 })[life.character.family.economic]

export interface MapCell {
  age: number
  /** 0–100, or null for years not lived yet. */
  happiness: number | null
  /** The year's most important event title, if any. */
  big?: Bilingual
  /** The country's average life expectancy falls in this year. */
  expected: boolean
  current: boolean
}

/**
 * One cell per year: lived years carry happiness and their big event; the grid runs at least to the birth
 * country's average life expectancy (sourced), rounded up to a full row of ten.
 */
export function lifeMap(life: Life): MapCell[] {
  const exp = Math.round(countryByIso(life.character.identity.birthplace.countryIso).lifeExpectancy)
  const lived = life.records.length
  const total = Math.ceil(Math.max(exp + 1, lived) / 10) * 10
  const cur = life.records[lived - 1]?.age
  return Array.from({ length: total }, (_, age) => {
    const r = life.records.find((x) => x.age === age)
    const big = r?.events.find((e) => e.important)
    return { age, happiness: r ? r.happiness : null, big: big?.title, expected: age === exp, current: age === cur }
  })
}
