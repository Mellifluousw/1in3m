/** Every number shown to users must carry one of these. See ARCHITECTURE.md → Data provenance. */
export interface Source {
  /** Publisher and dataset, e.g. "World Bank — World Development Indicators". */
  name: string
  url: string
}

export type Bilingual = { mn: string; en: string }

export interface Statistic {
  id: string
  value: number
  /** Display unit, e.g. "years", "persons", "births per woman", "%". */
  unit: Bilingual
  label: Bilingual
  /** ISO 3166-1 alpha-3 code, or "WLD" for the world. */
  coverage: string
  coverageLabel: Bilingual
  /** Year the value refers to. */
  dataYear: number
  /** Date the publisher last updated the series (YYYY-MM-DD), or null when the publisher does not state it. */
  lastUpdated: string | null
  /** Date 1in3M retrieved the value (YYYY-MM-DD). */
  retrieved: string
  source: Source
  /** true when 1in3M computed the value from other statistics; `derivedFrom` lists them. */
  derived?: boolean
  derivedFrom?: string[]
  note?: Bilingual
}
