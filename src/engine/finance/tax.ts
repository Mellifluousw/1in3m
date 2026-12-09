import { OECD_RULES, STATUTORY, type Brackets } from '../../data/sources/tax'

export interface PayslipTax {
  /** Personal income tax, per month. */
  income: number
  /** Employee social insurance / pension contributions, per month. */
  social: number
}

/** Tax on x charged slice by slice through the brackets. */
export function progressive(x: number, brackets: Brackets): number {
  let tax = 0, lower = 0
  for (const [upper, rate] of brackets) {
    if (x <= lower) break
    tax += (Math.min(x, upper) - lower) * rate
    lower = upper
  }
  return tax
}

/** OECD average rate (% of gross) at a wage of `ratio` × the average wage, linear between 67%, 100% and 167%. */
export function oecdRate(rule: { at67: number; at100: number; at167: number }, ratio: number): number {
  if (ratio <= 0.67) return rule.at67
  if (ratio <= 1) return rule.at67 + ((rule.at100 - rule.at67) * (ratio - 0.67)) / 0.33
  if (ratio <= 1.67) return rule.at100 + ((rule.at167 - rule.at100) * (ratio - 1)) / 0.67
  return rule.at167
}

const capped = (gross: number, rate: number, cap = Infinity) => rate * Math.min(gross, cap)

/**
 * Employee income tax and social insurance on one month's wage, in the country's currency.
 * `averageWage` (same currency) places the wage on the OECD curves. `year` picks rules that change by date.
 */
export function payslip(iso3: string, gross: number, averageWage: number, year: number): PayslipTax {
  if (gross <= 0) return { income: 0, social: 0 }
  const o = OECD_RULES[iso3]
  if (o) {
    // The OECD figure is tax and contributions together; split it by the country's typical mix is not
    // published here, so the whole amount is shown as one deduction under "income".
    return { income: (gross * oecdRate(o, gross / averageWage)) / 100, social: 0 }
  }
  switch (iso3) {
    case 'MNG': {
      const r = STATUTORY.MNG
      const social = capped(gross, r.social, r.socialCap)
      const exempt = year >= 2027 ? r.exemptFrom2027 : 0
      return { social, income: progressive(Math.max(0, gross - social - exempt), r.brackets) }
    }
    case 'CHN': {
      const r = STATUTORY.CHN
      const social = capped(gross, r.social, r.socialCap)
      return { social, income: progressive(Math.max(0, gross - social - r.allowance), r.brackets) }
    }
    case 'IND': {
      const r = STATUTORY.IND
      const social = capped(gross, r.social, r.socialCap)
      const taxable = Math.max(0, gross - r.standardDeduction)
      const income = taxable <= r.rebateUpTo ? 0 : progressive(taxable, r.brackets) * (1 + r.cess)
      return { social, income }
    }
    case 'RUS':
      return { social: 0, income: progressive(gross, STATUTORY.RUS.brackets) }
    case 'KAZ': {
      const r = STATUTORY.KAZ
      const social = capped(gross, r.pension, r.pensionCap) + capped(gross, r.medical, r.medicalCap)
      return { social, income: progressive(Math.max(0, gross - social - r.allowance), r.brackets) }
    }
    case 'THA': {
      const r = STATUTORY.THA
      const social = Math.min(gross * r.social, r.socialMax)
      const taxable = gross - Math.min(gross * r.employmentShare, r.employmentMax) - r.allowance - social
      return { social, income: progressive(Math.max(0, taxable), r.brackets) }
    }
    case 'SGP': {
      const r = STATUTORY.SGP
      return { social: capped(gross, r.social, r.socialCap), income: progressive(gross, r.brackets) }
    }
    case 'VNM': {
      const r = STATUTORY.VNM
      const social = gross * r.social
      return { social, income: progressive(Math.max(0, gross - social - r.allowance), r.brackets) }
    }
    case 'BRA': {
      const r = STATUTORY.BRA
      const social = progressive(gross, r.inss)
      let income = progressive(Math.max(0, gross - social), r.brackets)
      if (gross <= r.zeroUpTo) income = 0
      else if (gross <= r.reductionUpTo) income = Math.max(0, income - (r.reductionA - r.reductionB * gross))
      return { social, income }
    }
    case 'NGA': {
      const r = STATUTORY.NGA
      const social = gross * r.social
      return { social, income: gross <= r.exemptUpTo ? 0 : progressive(gross - social, r.brackets) }
    }
    default:
      throw new Error(`No tax rule for ${iso3}`)
  }
}
