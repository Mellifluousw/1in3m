import { Rng } from '../rng/rng'
import { clamp } from '../probability/math'
import { nameFor } from '../family/kin'
import type { Bilingual, Character, LifeState } from '../types'
import type { Kin } from '../family/kin'

/**
 * Recurring characters for the dialogue system (roadmap Phase 4, engine v10).
 * Each has a fixed voice: the words they use, how formal they are and what they worry about.
 *  - mother: warm, protective, calls you "миний хүү / охин минь", always asks if you have eaten.
 *  - father: few words, practical, the odd proverb.
 *  - friend: casual, teasing, loyal, speaks in slang ("Хөөе", "ёстой", "за яахав").
 *  - teacher: polite and measured, uses your full given name, talks about effort.
 *  - boss: formal "Та", talks about deadlines, results and responsibility.
 *  - partner: direct and close, "бид хоёр", says what hurts.
 *  - child: a teenager or adult child; short, half-joking, wants to be taken seriously.
 * They remember what you said (Talks.said) and how far they trust you (Talks.trust).
 */
export type CastId = 'mother' | 'father' | 'friend' | 'teacher' | 'boss' | 'partner' | 'child'

export interface Talks {
  /** 0–100; 60 when you first talk. */
  trust: Partial<Record<CastId, number>>
  /** What you said: `<scene>:<option>`. Later scenes remember it. */
  said: string[]
  /** The employer whose boss `trust.boss` belongs to; a new employer means a new boss. */
  bossOf?: string
  /** Ages when parents or friends stepped in to help (consequences.ts). */
  helped?: number[]
}

export const TRUST_START = 60

export const talks = (s: LifeState): Talks => (s.talks ??= { trust: {}, said: [] })
export const trustOf = (s: LifeState, c: CastId) => s.talks?.trust[c] ?? TRUST_START
export function addTrust(s: LifeState, c: CastId, n: number) {
  const t = talks(s)
  t.trust[c] = Math.round(clamp((t.trust[c] ?? TRUST_START) + n))
}
export const said = (s: LifeState, key: string) => !!s.talks?.said.includes(key)
export const saidIn = (s: LifeState, scene: string) => s.talks?.said.find((x) => x.startsWith(scene + ':'))?.slice(scene.length + 1)
export const remember = (s: LifeState, scene: string, option: string) => talks(s).said.push(`${scene}:${option}`)

const b = (mn: string, en: string): Bilingual => ({ mn, en })

export const CAST_ROLE: Record<CastId, Bilingual> = {
  mother: b('Ээж', 'Mother'),
  father: b('Аав', 'Father'),
  friend: b('Найз', 'Friend'),
  teacher: b('Багш', 'Teacher'),
  boss: b('Дарга', 'Manager'),
  partner: b('Хань', 'Partner'),
  child: b('Хүүхэд', 'Child'),
}

/** The teacher: one person for the whole life, drawn from the seed. */
export function teacherName(ch: Character): string {
  const r = Rng.from(ch.seed, 'cast', 'teacher')
  return nameFor(ch, r, r.chance(0.7) ? 'female' : 'male')
}

/** The manager at the current employer: a new employer is a new person. */
export function bossName(ch: Character, employer: string): string {
  const r = Rng.from(ch.seed, 'cast', 'boss', employer)
  return nameFor(ch, r, r.chance(0.5) ? 'female' : 'male')
}

/** Oldest living child, the one who talks to you. */
export const eldestChild = (s: LifeState): Kin | undefined => s.kin.kids.filter((k) => k.alive).sort((a, c) => c.age - a.age)[0]

/** "миний хүү" / "охин минь" and the English pet name, by the character's gender. */
export const petName = (ch: Character) => (ch.identity.gender === 'female' ? b('охин минь', 'my girl') : b('миний хүү', 'my boy'))
