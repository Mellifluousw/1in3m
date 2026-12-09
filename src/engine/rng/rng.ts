/**
 * Seeded, serialisable pseudo-random numbers (mulberry32).
 * Every random draw in the engine goes through here; Math.random is never used.
 * Independent streams are derived from (seed, ...labels), so a decision taken at age 18
 * cannot shift unrelated random draws at other ages: lives replay exactly from seed + decisions.
 */

/** 32-bit string hash (cyrb53, truncated). */
export function hash(...parts: (string | number)[]): number {
  const str = parts.join('␟')
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h1 ^ h2) >>> 0
}

export class Rng {
  private s: number
  constructor(seed: number) {
    this.s = seed >>> 0
  }
  static from(...labels: (string | number)[]) {
    return new Rng(hash(...labels))
  }
  /** Uniform in [0, 1). */
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1))
  }
  chance(p: number): boolean {
    return this.next() < p
  }
  pick<T>(arr: readonly T[]): T {
    if (!arr.length) throw new Error('pick from empty array')
    return arr[Math.floor(this.next() * arr.length)]
  }
  /** Standard normal via Box–Muller. */
  normal(mean = 0, sd = 1): number {
    const u = 1 - this.next(), v = this.next()
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  /** Pick by non-negative weights. */
  weighted<T>(items: readonly { value: T; weight: number }[]): T {
    const total = items.reduce((s, i) => s + Math.max(0, i.weight), 0)
    if (total <= 0) throw new Error('weighted: all weights are zero')
    let r = this.next() * total
    for (const i of items) {
      r -= Math.max(0, i.weight)
      if (r < 0) return i.value
    }
    return items[items.length - 1].value
  }
  /** A shuffled copy (Fisher–Yates). */
  shuffle<T>(items: readonly T[]): T[] {
    const a = [...items]
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  get state() {
    return this.s
  }
}

/** A fresh random seed string for a new life (the only place non-determinism enters). */
export function newSeed(): string {
  const a = new Uint32Array(2)
  globalThis.crypto.getRandomValues(a)
  return a[0].toString(36) + a[1].toString(36)
}
