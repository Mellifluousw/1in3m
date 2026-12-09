import { ENGINE_VERSION, type BirthSetup, type RecordedDecision } from '../../engine/types'
import { load, save } from '../../utils/storage'

/** What we persist: enough to replay the life exactly. Never personal data. */
export interface SavedLife {
  seed: string
  setup: BirthSetup
  decisions: RecordedDecision[]
  engineVersion: number
  /** Years advanced, so a reload resumes at the same age. */
  years: number
}

export interface HistoryEntry {
  seed: string
  setup: BirthSetup
  decisions: RecordedDecision[]
  engineVersion: number
  name: string
  birthplace: { mn: string; en: string }
  birthYear: number
  yearsLived: number
  finishedAt: string
  /** Added in Phase 7; older entries may lack them. */
  countryIso?: string
  achievements?: string[]
  daily?: string
}

const CURRENT = '1in3m.current.v1'
const HISTORY = '1in3m.history.v1'

export const loadCurrent = (): SavedLife | null => load<{ v: SavedLife | null }>(CURRENT, { v: null }).v
export const saveCurrent = (v: SavedLife | null) => save(CURRENT, { v })
export const loadHistory = (): HistoryEntry[] => load<{ v: HistoryEntry[] }>(HISTORY, { v: [] }).v
/** One run = seed + setup + choices. Replays with different choices (or in another country) are kept apart. */
export const runKey = (e: Pick<HistoryEntry, 'seed' | 'setup' | 'decisions'>) =>
  `${e.seed}|${e.setup.country ?? ''}|${e.setup.birthYear ?? ''}|${e.decisions.map((d) => `${d.decisionId}:${d.optionId}`).join(',')}`
export function addHistory(e: HistoryEntry) {
  const k = runKey(e)
  const list = loadHistory().filter((x) => runKey(x) !== k)
  save(HISTORY, { v: [e, ...list].slice(0, 50) })
}
export const newSaved = (seed: string, setup: BirthSetup): SavedLife => ({ seed, setup, decisions: [], engineVersion: ENGINE_VERSION, years: 0 })
