import type { Bilingual, EventRecord, Life, YearRecord } from '../../engine/types'

/**
 * Life chapters for the timeline. The ages follow the points where the game asks
 * the biggest questions (school at 6, the 15 and 18 decisions, mid-life at 40, retirement age 60).
 */
export const CHAPTERS: { from: number; to: number; title: Bilingual }[] = [
  { from: 0, to: 5, title: { mn: 'Анхны алхмууд', en: 'First steps' } },
  { from: 6, to: 14, title: { mn: 'Сургуулийн он жилүүд', en: 'School years' } },
  { from: 15, to: 24, title: { mn: 'Залуу нас', en: 'Coming of age' } },
  { from: 25, to: 39, title: { mn: 'Амьдралаа босгосон он жилүүд', en: 'Building a life' } },
  { from: 40, to: 59, title: { mn: 'Дунд нас', en: 'The middle years' } },
  { from: 60, to: 200, title: { mn: 'Өндөр нас', en: 'The later years' } },
]

export const chapterIndex = (age: number) => CHAPTERS.findIndex((c) => age >= c.from && age <= c.to)

export type Mood = 'bright' | 'steady' | 'hard'

export interface Chapter {
  index: number
  title: Bilingual
  /** First and last age actually lived in this chapter. */
  from: number
  to: number
  /** Oldest year first. */
  records: YearRecord[]
  /** The chapter is over: the character has lived past it, or the life has ended. */
  done: boolean
  places: Bilingual[]
  /** What they were doing at the end of the chapter: the job, or else the activity. */
  doing: Bilingual
  mood: Mood
  /** Moments in this chapter, oldest first (see momentsOf). */
  moments: EventRecord[]
}

/** Happiness 0–100 averaged over the chapter. Bands are a storytelling choice, not a statistic. */
export function moodOf(records: YearRecord[]): Mood {
  const avg = records.reduce((s, r) => s + r.happiness, 0) / Math.max(1, records.length)
  return avg >= 65 ? 'bright' : avg >= 45 ? 'steady' : 'hard'
}

/** Places in the order they were lived in, each named once. */
export function placesOf(records: YearRecord[]): Bilingual[] {
  const out: Bilingual[] = []
  for (const r of records) if (!out.some((p) => p.en === r.place.en)) out.push(r.place)
  return out
}

/** The chapter's important moments; if it had none, its everyday events, so a busy stretch never reads as quiet. */
export function momentsOf(records: YearRecord[]): EventRecord[] {
  const all = records.flatMap((r) => r.events.filter((e) => e.id !== 'born'))
  const important = all.filter((e) => e.important)
  return important.length ? important : all
}

/** The life split into chapters, newest first. Chapters not reached yet are left out. */
export function chaptersOf(life: Life): Chapter[] {
  const out: Chapter[] = []
  CHAPTERS.forEach((c, index) => {
    const records = life.records.filter((r) => r.age >= c.from && r.age <= c.to)
    if (!records.length) return
    const last = records[records.length - 1]
    out.push({
      index,
      title: c.title,
      from: records[0].age,
      to: last.age,
      records,
      done: !life.state.alive || life.state.age > c.to,
      places: placesOf(records),
      doing: last.occupation ?? last.activity,
      mood: moodOf(records),
      moments: momentsOf(records),
    })
  })
  return out.reverse()
}

export const MOOD: Record<Mood, Bilingual> = {
  bright: { mn: 'Гэрэлтэй он жилүүд', en: 'Bright years' },
  steady: { mn: 'Тогтуун он жилүүд', en: 'Steady years' },
  hard: { mn: 'Хүнд он жилүүд', en: 'Hard years' },
}

/** "Darkhan, then Ulaanbaatar" */
export function placesLine(places: Bilingual[]): Bilingual {
  return {
    mn: places.map((p) => p.mn).join(', дараа нь '),
    en: places.map((p) => p.en).join(', then '),
  }
}
