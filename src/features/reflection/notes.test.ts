import { beforeEach, describe, expect, it } from 'vitest'
import { lastWords, notesFor, noteKey, saveLastWords, saveNote, NOTE_MAX } from './notes'

const store = new Map<string, string>()
;(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
}

const life = { seed: 'abc', setup: { mode: 'mongolia' as const, country: 'MNG', birthYear: 2026 } }

describe('reflection notes', () => {
  beforeEach(() => store.clear())

  it('keys a life by seed, country and birth year', () => {
    expect(noteKey(life)).toBe('abc|MNG|2026')
  })

  it('saves and reads a note per age, trimmed', () => {
    saveNote(life, 5, '  Ээждээ хайртай гэж хэлээрэй.  ')
    saveNote(life, 30, 'Яарах хэрэггүй.')
    expect(notesFor(life)).toEqual([
      { age: 5, text: 'Ээждээ хайртай гэж хэлээрэй.' },
      { age: 30, text: 'Яарах хэрэггүй.' },
    ])
  })

  it('an empty note removes the age', () => {
    saveNote(life, 5, 'a')
    saveNote(life, 5, '   ')
    expect(notesFor(life)).toEqual([])
  })

  it('caps a note at NOTE_MAX characters', () => {
    saveNote(life, 15, 'я'.repeat(NOTE_MAX + 50))
    expect(notesFor(life)[0].text.length).toBe(NOTE_MAX)
  })

  it('keeps last words apart from the pause notes, and other lives apart', () => {
    saveLastWords(life, 'Баяртай.')
    saveNote({ ...life, seed: 'other' }, 5, 'x')
    expect(lastWords(life)).toBe('Баяртай.')
    expect(notesFor(life)).toEqual([])
  })

  it('survives storage that throws', () => {
    const w = (globalThis as unknown as { window: { localStorage: { getItem: () => never } } }).window
    const keep = w.localStorage.getItem
    w.localStorage.getItem = () => { throw new Error('blocked') }
    expect(notesFor(life)).toEqual([])
    expect(lastWords(life)).toBe('')
    w.localStorage.getItem = keep
  })
})
