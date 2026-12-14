import type { Bilingual } from '../../engine/types'
import { load, save } from '../../utils/storage'

const b = (mn: string, en: string): Bilingual => ({ mn, en })

/**
 * Notes the player leaves at the reflection pauses (5, 15, 30, 50, 70) and last words at the memorial.
 * Kept only in this browser, like everything else. A replay of the same person shows the same notes.
 */
export const NOTE_MAX = 280
const KEY = '1in3m.notes.v1'

type Who = { seed: string; setup: { country?: string; birthYear?: number } }
type Entry = { ages: Record<string, string>; last?: string }
type Book = Record<string, Entry>

export const noteKey = (l: Who) => `${l.seed}|${l.setup.country ?? ''}|${l.setup.birthYear ?? ''}`

const read = (): Book => load<{ v: Book }>(KEY, { v: {} }).v ?? {}
const clean = (t: string) => t.trim().slice(0, NOTE_MAX)

function update(l: Who, fn: (e: Entry) => void) {
  const book = read()
  const k = noteKey(l)
  const e: Entry = book[k] ?? { ages: {} }
  fn(e)
  if (!Object.keys(e.ages).length && !e.last) delete book[k]
  else book[k] = e
  save(KEY, { v: book })
}

export function saveNote(l: Who, age: number, text: string) {
  update(l, (e) => {
    const t = clean(text)
    if (t) e.ages[String(age)] = t
    else delete e.ages[String(age)]
  })
}

export function notesFor(l: Who): { age: number; text: string }[] {
  const e = read()[noteKey(l)]
  if (!e) return []
  return Object.entries(e.ages).map(([a, text]) => ({ age: Number(a), text })).sort((a, b) => a.age - b.age)
}

export function saveLastWords(l: Who, text: string) {
  update(l, (e) => {
    const t = clean(text)
    if (t) e.last = t
    else delete e.last
  })
}

export const lastWords = (l: Who): string => read()[noteKey(l)]?.last ?? ''

/** One question per pause; the answer is kept on this device and shown again at the memorial. */
export const QUESTIONS: Record<number, Bilingual> = {
  5: b('Таван настай өөртөө юу гэж хэлэх вэ?', 'What would you say to yourself at five?'),
  15: b('Арван таван настай өөртөө нэг зөвлөгөө өг.', 'Give your fifteen-year-old self one piece of advice.'),
  30: b('Одоо юуг хамгийн их үнэлж байна?', 'What do you value most right now?'),
  50: b('Юуг өөрөөр хийх байсан бэ?', 'What would you have done differently?'),
  70: b('Хэнд баярлалаа гэж хэлмээр байна?', 'Who would you like to thank?'),
}

