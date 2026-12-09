import { UNEMPLOYMENT } from '../../data/sources/labour'

/**
 * Average yearly chance of losing a job in the engine (layoffs ≈ 3% a year, 10% in recession years,
 * which come about 1 year in 10). Derived from the engine's own event rules, not from data.
 */
export const JOB_LOSS_RATE = 0.9 * 0.03 + 0.1 * 0.1

/**
 * Base chance that a job seeker finds work within a year, set so that a steady state of job loss and
 * job finding reproduces the country's unemployment rate u: u = loss / (loss + find), so
 * find = loss × (1 − u) / u. Kept between 25% and 95% so no country is hopeless or certain.
 */
export function jobFindChance(iso3: string): number {
  const u = (UNEMPLOYMENT[iso3] ?? 5) / 100
  return Math.min(0.95, Math.max(0.25, (JOB_LOSS_RATE * (1 - u)) / u))
}
