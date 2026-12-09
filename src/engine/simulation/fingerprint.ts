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

/**
 * Test helper: play a whole life with the auto policy, and at a few ages also make player actions
 * (focus, lifestyle, a purchase) when the engine allows them, so action replay is covered too.
 */
export function playWithActs(life: Life, policy: 'random' | 'first', step: (l: Life) => Life, choose: (l: Life) => Life, act: (l: Life, id: string, o: string) => Life): Life {
  let l = life
  const plan: Record<number, [string, string][]> = { 20: [['focus', 'work'], ['lifestyle', 'thrifty']], 26: [['clothes', 'buy'], ['phone', 'buy']], 33: [['focus', 'family'], ['travel', 'home']], 41: [['lifestyle', 'comfortable']] }
  void policy
  for (let i = 0; i < 400 && l.state.alive; i++) {
    if (l.pending) { l = choose(l); continue }
    for (const [id, o] of plan[l.state.age] ?? []) {
      if (l.decisions.some((d) => d.age === l.state.age && d.decisionId === `act:${id}`)) continue
      try { l = act(l, id, o) } catch { /* not available for this life */ }
    }
    l = step(l)
  }
  return l
}
