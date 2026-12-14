/**
 * Births and deaths in the world per second. UN World Population Prospects 2024, medium variant for 2024:
 * about 132 million births and 62 million deaths a year (rounded). Per second = per year / 31,557,600.
 */
export const LIVE_SOURCE = 'UN DESA, World Population Prospects 2024'
const YEAR_S = 31_557_600
export const BIRTHS_PER_S = 132_000_000 / YEAR_S
export const DEATHS_PER_S = 62_000_000 / YEAR_S

/** Whole births and deaths since the page opened, `ms` milliseconds ago. */
export function liveCount(ms: number): { births: number; deaths: number } {
  const s = Math.max(0, ms) / 1000
  return { births: Math.floor(s * BIRTHS_PER_S), deaths: Math.floor(s * DEATHS_PER_S) }
}
