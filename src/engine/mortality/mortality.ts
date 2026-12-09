/**
 * Mortality model: a Gompertz–Makeham hazard plus an infant-mortality term, CALIBRATED so that
 * life expectancy at birth equals the country's sourced value. This is a model, not an official
 * national life table; that limitation is shown in the UI.
 */
export interface MortalityModel {
  lifeExpectancy: number
  q0: number
  B: number
}

const A = 0.0004 // age-independent background hazard
const C = 0.09 // Gompertz slope
const CHILD = 0.0003
export const MAX_AGE = 110

/** Infant mortality (age 0) as a function of life expectancy. MODEL ASSUMPTION. */
export const infantQ = (le: number) => 0.004 + 0.06 * Math.max(0, (80 - le) / 26) ** 2

/** Annual probability of dying at exact age `x` for the population. */
export function qx(m: { q0: number; B: number }, x: number): number {
  if (x === 0) return m.q0
  const mu = A + (x < 15 ? CHILD : 0) + m.B * Math.exp(C * x)
  return Math.min(1, 1 - Math.exp(-mu))
}

export function lifeExpectancyOf(m: { q0: number; B: number }): number {
  let alive = 1, e = 0
  for (let x = 0; x < MAX_AGE; x++) {
    const q = qx(m, x)
    e += alive * (1 - q) + alive * q * 0.5
    alive *= 1 - q
  }
  return e
}

const cache = new Map<number, MortalityModel>()

export function calibrate(lifeExpectancy: number): MortalityModel {
  const hit = cache.get(lifeExpectancy)
  if (hit) return hit
  const q0 = infantQ(lifeExpectancy)
  let lo = 1e-8, hi = 1e-1
  for (let i = 0; i < 80; i++) {
    const mid = Math.sqrt(lo * hi)
    if (lifeExpectancyOf({ q0, B: mid }) > lifeExpectancy) lo = mid
    else hi = mid
  }
  const m = { lifeExpectancy, q0, B: Math.sqrt(lo * hi) }
  cache.set(lifeExpectancy, m)
  return m
}

/** Typical simulated health by age (from engine runs), so health shifts risk around the population average. */
const TYPICAL_HEALTH = [80, 83, 86, 86, 80, 71, 56, 47, 42, 39, 37, 36]
export const typicalHealth = (age: number) => {
  const i = Math.min(10, Math.floor(age / 10)), t = (age % 10) / 10
  return TYPICAL_HEALTH[i] + (TYPICAL_HEALTH[i + 1] - TYPICAL_HEALTH[i]) * t
}

/**
 * Individual annual death probability. Health (0–100) scales the hazard relative to typical health at that age.
 * `balanced` realism softens deaths before 60.
 */
export function individualQ(m: MortalityModel, age: number, health: number, balanced: boolean): number {
  const base = qx(m, age)
  const mult = Math.exp((typicalHealth(age) - health) / 22)
  const soften = balanced && age < 60 ? 0.6 : 1
  return Math.min(1, base * mult * soften)
}
