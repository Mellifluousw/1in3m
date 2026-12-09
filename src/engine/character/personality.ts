import { Rng } from '../rng/rng'
import type { Bilingual } from '../types'

/**
 * Five broad traits (the "Big Five", with emotional stability as the opposite of neuroticism), 0–100,
 * mean 50, SD 15 across people. Drawn on their own random stream, so adding personality did not change
 * anything else about a character born from the same seed.
 */
export interface Personality {
  openness: number
  conscientiousness: number
  extraversion: number
  agreeableness: number
  stability: number
}
export type Trait = keyof Personality
export const TRAITS: Trait[] = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'stability']

const clamp = (v: number) => Math.max(1, Math.min(99, v))

export function drawPersonality(seed: string): Personality {
  const r = Rng.from(seed, 'personality')
  const one = () => Math.round(clamp(r.normal(50, 15)))
  return { openness: one(), conscientiousness: one(), extraversion: one(), agreeableness: one(), stability: one() }
}

/** Standard score of a trait: 0 is average, ±1 is one SD. */
export const tz = (p: Personality | undefined, t: Trait) => (p ? (p[t] - 50) / 15 : 0)

export const TRAIT_NAMES: Record<Trait, { name: Bilingual; high: Bilingual; low: Bilingual }> = {
  openness: { name: { mn: 'Шинэд нээлттэй', en: 'Openness' }, high: { mn: 'сониуч', en: 'curious' }, low: { mn: 'уламжлалт', en: 'traditional' } },
  conscientiousness: { name: { mn: 'Хариуцлагатай', en: 'Conscientiousness' }, high: { mn: 'хичээнгүй', en: 'diligent' }, low: { mn: 'хайхрамжгүй', en: 'easy-going' } },
  extraversion: { name: { mn: 'Нийтэч', en: 'Extraversion' }, high: { mn: 'нийтэч', en: 'outgoing' }, low: { mn: 'даруу', en: 'quiet' } },
  agreeableness: { name: { mn: 'Эелдэг', en: 'Agreeableness' }, high: { mn: 'эелдэг', en: 'warm' }, low: { mn: 'шулуун', en: 'blunt' } },
  stability: { name: { mn: 'Сэтгэлийн тогтвортой', en: 'Emotional stability' }, high: { mn: 'тайван', en: 'calm' }, low: { mn: 'мэдрэмтгий', en: 'sensitive' } },
}

/** The two most distinctive traits, as words: "curious and calm". Never a judgement: every pole has a kind word. */
export function traitWords(p: Personality): Bilingual {
  const top = [...TRAITS].sort((a, b) => Math.abs(tz(p, b)) - Math.abs(tz(p, a))).slice(0, 2)
  const w = top.map((t) => (tz(p, t) >= 0 ? TRAIT_NAMES[t].high : TRAIT_NAMES[t].low))
  return { mn: `${w[0].mn}, ${w[1].mn}`, en: `${w[0].en} and ${w[1].en}` }
}

/**
 * How strongly traits move the simulation. Directions follow meta-analyses; the sizes are MODEL ASSUMPTIONS
 * kept small (a trait nudges a life, it does not decide it).
 */
export const PERSONALITY_EFFECTS = {
  /** Extra education points per school year per SD of conscientiousness. */
  studyPerYear: 0.3,
  /** Wage multiplier exp(k·z) per SD of conscientiousness. */
  wage: 0.04,
  /** Happiness target points per SD of emotional stability / extraversion. */
  happyStability: 3,
  happyExtraversion: 1.5,
  /** Relationships target points per SD of extraversion / agreeableness. */
  relExtraversion: 3,
  relAgreeableness: 2,
  /** Yearly chance of meeting a partner, added per SD of extraversion. */
  partnerExtraversion: 0.01,
  /** Relative change in travel chance per SD of openness. */
  travelOpenness: 0.25,
} as const

export const PERSONALITY_SOURCES = [
  { short: 'Poropat (2009)', name: 'Poropat (2009), A meta-analysis of the five-factor model of personality and academic performance, Psychological Bulletin 135(2)', url: 'https://doi.org/10.1037/a0014996' },
  { short: 'Steel et al. (2008)', name: 'Steel, Schmidt & Shultz (2008), Refining the relationship between personality and subjective well-being, Psychological Bulletin 134(1)', url: 'https://doi.org/10.1037/0033-2909.134.1.138' },
  { short: 'Soto (2019)', name: 'Soto (2019), How replicable are links between personality traits and consequential life outcomes?, Psychological Science 30(5)', url: 'https://doi.org/10.1177/0956797619831612' },
]
