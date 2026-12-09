import type { Rng } from '../rng/rng'
import type { Bilingual } from '../types'

/**
 * No repeated story texts within one life. While a year or a decision is being run, `used` points at the
 * life's own list (LifeState.usedTexts), so `vary` skips variants this life has already told and records the
 * one it picks. Once every variant of a moment has been used, they may come round again.
 * Deterministic: the list lives in the saved state, and the same seed and choices pick the same texts.
 */
let used: string[] | null = null

export function withUsedTexts<T>(list: string[], fn: () => T): T {
  const prev = used
  used = list
  try {
    return fn()
  } finally {
    used = prev
  }
}

/** Short stable key for a text (FNV-1a of the English version), so saves stay small. */
export function textKey(en: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < en.length; i++) {
    h ^= en.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

/** Pick one of several [mn, en] texts, preferring ones this life hasn't used. */
export function vary(r: Rng, xs: [string, string][]): Bilingual {
  const fresh = used ? xs.filter(([, en]) => !used!.includes(textKey(en))) : xs
  const [mn, en] = r.pick(fresh.length ? fresh : xs)
  used?.push(textKey(en))
  return { mn, en }
}
