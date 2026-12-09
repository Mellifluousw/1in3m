import { hash } from '../../engine/rng/rng'
import { advance, autoChoose, createLife } from '../../engine/simulation/simulation'
import type { BirthSetup } from '../../engine/types'

/**
 * The daily challenge: everyone who plays on the same calendar day gets the same birth,
 * because the seed is the date. Choices still change how the life unfolds.
 */
export function todayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/**
 * Today's seed. The first candidate whose child survives early childhood is used, so the shared
 * life is always playable (deterministic: everyone gets the same one).
 */
export function dailySeed(key: string): string {
  for (let n = 0; n < 20; n++) {
    const seed = n === 0 ? `daily-${key}` : `daily-${key}~${n}`
    let l = createLife(seed, dailySetup(key))
    for (let i = 0; i < 12 && l.state.alive; i++) l = l.pending ? autoChoose(l, 'first') : advance(l)
    if (l.state.alive) return seed
  }
  return `daily-${key}`
}
export const isDaily = (seed: string) => seed.startsWith('daily-')
export const dailyDate = (seed: string) => (isDaily(seed) ? seed.slice(6, 16) : undefined)

/** Alternates Mongolia and World mode by date (deterministic). */
export const dailySetup = (key: string): BirthSetup => ({
  version: 1,
  mode: hash('daily-mode', key) % 2 === 0 ? 'mongolia' : 'world',
  gender: 'random',
  decade: 'random',
  // Balanced realism softens early deaths for a shared, playable life.
  realism: 'balanced',
})
