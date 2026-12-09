import type { Bilingual, BusinessKind } from '../types'

const b = (mn: string, en: string): Bilingual => ({ mn, en })

/**
 * Small-business types (engine v7). All numbers are MODEL ASSUMPTIONS: start-up capital in months of the
 * local average wage, expected real growth of the business's value, year-to-year spread, yearly chance of
 * closing (falls as the business ages) and owner's yearly take as a share of the value.
 * Roughly half of new small firms close within five years in most countries; these settings keep to that.
 */
export interface BusinessType {
  kind: BusinessKind
  name: Bilingual
  capital: number
  growth: number
  spread: number
  fail: number
  take: number
  mongoliaOnly?: boolean
}

export const BUSINESSES: BusinessType[] = [
  { kind: 'shop', name: b('Жижиг дэлгүүр', 'Corner shop'), capital: 10, growth: 0.03, spread: 0.18, fail: 0.1, take: 0.2 },
  { kind: 'cafe', name: b('Кафе', 'Café'), capital: 14, growth: 0.05, spread: 0.26, fail: 0.13, take: 0.22 },
  { kind: 'online', name: b('Онлайн дэлгүүр', 'Online store'), capital: 5, growth: 0.08, spread: 0.34, fail: 0.15, take: 0.24 },
  { kind: 'construction', name: b('Барилгын жижиг компани', 'Small building firm'), capital: 20, growth: 0.05, spread: 0.3, fail: 0.11, take: 0.18 },
  { kind: 'camp', name: b('Жуулчны бааз', 'Tourist ger camp'), capital: 18, growth: 0.04, spread: 0.3, fail: 0.1, take: 0.2, mongoliaOnly: true },
]

export const businessType = (k: BusinessKind | undefined): BusinessType => BUSINESSES.find((x) => x.kind === k) ?? BUSINESSES[0]
