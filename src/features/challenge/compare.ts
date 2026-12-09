import type { EventRecord, Life } from '../../engine/types'

/**
 * Where two runs of the same person part ways: the first decision made differently.
 * Null when the lives are different people, or made the same choices.
 */
export function splitPoint(a: Life, b: Life): { age: number; a?: EventRecord; b?: EventRecord } | null {
  if (a.character.seed !== b.character.seed || JSON.stringify(a.character.setup) !== JSON.stringify(b.character.setup)) return null
  const n = Math.min(a.decisions.length, b.decisions.length)
  for (let i = 0; i < n; i++) {
    const x = a.decisions[i]
    const y = b.decisions[i]
    if (x.decisionId !== y.decisionId || x.optionId !== y.optionId || x.age !== y.age) {
      const age = Math.min(x.age, y.age)
      const at = (l: Life, d: typeof x) => {
        const evs = l.records.find((r) => r.age === d.age)?.events ?? []
        return evs.find((e) => e.category === 'decision') ?? evs.find((e) => e.important)
      }
      return { age, a: at(a, x), b: at(b, y) }
    }
  }
  return null
}
