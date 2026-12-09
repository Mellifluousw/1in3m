import type { Life } from '../types'

/** A short, stable fingerprint of everything a life did: used to prove old saves replay unchanged. */
export function fingerprint(life: Life): string {
  const parts = life.records.map((r) => [r.age, r.year, r.netWorth, r.incomeMonthly, r.health, r.happiness, r.education, r.relationships, r.career, r.place.en, r.occupation?.en ?? '', r.events.map((e) => e.id).join('+')].join('|'))
  parts.push(life.decisions.map((d) => `${d.age}:${d.decisionId}:${d.optionId}`).join(','))
  const str = parts.join('\n')
  let h1 = 0x811c9dc5, h2 = 0x01000193
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0
    h2 = Math.imul(h2 ^ c, 2246822519) >>> 0
  }
  return `${life.records.length}-${h1.toString(36)}-${h2.toString(36)}`
}
