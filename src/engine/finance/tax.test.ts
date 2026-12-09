import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../../data/countries/countries'
import { averageMonthlyWage } from './economy'
import { oecdRate, payslip, progressive } from './tax'

const total = (iso: string, gross: number, year = 2026) => {
  const t = payslip(iso, gross, averageMonthlyWage(iso), year)
  return t.income + t.social
}

describe('employee tax and social insurance', () => {
  it('charges brackets slice by slice', () => {
    expect(progressive(150, [[100, 0.1], [Infinity, 0.2]])).toBeCloseTo(20)
    expect(progressive(50, [[100, 0.1], [Infinity, 0.2]])).toBeCloseTo(5)
    expect(progressive(0, [[100, 0.1]])).toBe(0)
  })

  it('Mongolia: 11.5% social insurance, then 10% income tax on the rest', () => {
    const t = payslip('MNG', 3_000_000, 3_026_600, 2026)
    expect(t.social).toBeCloseTo(345_000)
    expect(t.income).toBeCloseTo(265_500)
  })

  it('Mongolia: social insurance stops at 10 × the minimum wage', () => {
    expect(payslip('MNG', 20_000_000, 3_026_600, 2026).social).toBeCloseTo(910_800)
  })

  it('Mongolia: from 2027 the first 792,000 a month is tax free', () => {
    const before = payslip('MNG', 3_000_000, 3_026_600, 2026).income
    const after = payslip('MNG', 3_000_000, 3_026_600, 2027).income
    expect(before - after).toBeCloseTo(79_200)
    expect(payslip('MNG', 800_000, 3_026_600, 2027).income).toBe(0)
  })

  it('Mongolia: 15% and 20% bands above 10 and 15 million a month', () => {
    const t = payslip('MNG', 20_910_800, 3_026_600, 2026)
    // taxable = 20,000,000: 1,000,000 + 750,000 + 1,000,000
    expect(t.income).toBeCloseTo(2_750_000)
  })

  it('OECD countries follow the published average rates', () => {
    const r = { at67: 20, at100: 25, at167: 30 }
    expect(oecdRate(r, 1)).toBe(25)
    expect(oecdRate(r, 0.5)).toBe(20)
    expect(oecdRate(r, 3)).toBe(30)
    expect(oecdRate(r, 1.335)).toBeCloseTo(27.5)
    const aw = averageMonthlyWage('DEU')
    expect(total('DEU', aw) / aw).toBeCloseTo(0.387)
  })

  it('Brazil: no tax up to BRL 5,000 a month, full table from 7,350', () => {
    expect(payslip('BRA', 4_900, 4_000, 2026).income).toBe(0)
    const t = payslip('BRA', 10_000, 4_000, 2026)
    expect(t.social).toBeCloseTo(988.1, 0)
    expect(t.income).toBeGreaterThan(1_000)
  })

  it('India: no income tax up to 1.2 million taxable a year', () => {
    expect(payslip('IND', 100_000, 30_000, 2026).income).toBe(0)
    expect(payslip('IND', 200_000, 30_000, 2026).income).toBeGreaterThan(0)
  })

  it('every country: deductions are positive and below the wage, and income tax takes a rising share of pay', () => {
    for (const c of COUNTRIES) {
      const aw = averageMonthlyWage(c.iso3)
      const share = (k: number) => payslip(c.iso3, aw * k, aw, 2026).income / (aw * k)
      expect(total(c.iso3, aw), c.iso3).toBeGreaterThan(0)
      expect(total(c.iso3, aw * 4) / (aw * 4), c.iso3).toBeLessThan(0.6)
      // Contributions are often capped, so only the income tax part must rise with pay.
      expect(share(0.5), c.iso3).toBeLessThanOrEqual(share(1) + 1e-9)
      expect(share(1), c.iso3).toBeLessThanOrEqual(share(4) + 1e-9)
    }
  })
})
