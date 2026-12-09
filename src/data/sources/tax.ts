import type { Source } from '../../types/provenance'

/**
 * Employee income tax and social insurance, per country (config version 1, retrieved 2026-12-08).
 * Rule: every rate and threshold here comes from the source next to it. Simplifications are listed in `notes`.
 *
 * Two kinds of rule:
 * - 'oecd': the OECD's own computed average rate (income tax + employee contributions, % of gross wage)
 *   for a single person without children at 67%, 100% and 167% of the average wage. The engine
 *   interpolates between the three points by the character's wage relative to the country's average wage
 *   and holds the end values outside that range.
 * - 'statutory': the law's brackets and contribution rates, in local currency per month (annual thresholds / 12).
 *   Thresholds are taken as fixed in 2025 prices (no future indexation is assumed).
 */
export const TAX_DATA_VERSION = 1
export const TAX_RETRIEVED = '2026-12-08'

const OECD: Source = { name: 'OECD — Taxing Wages 2026, Table 3.2 (income tax plus employee contributions, 2025)', url: 'https://www.oecd.org/en/publications/2026/04/taxing-wages-2026_d1f39986/full-report/effective-tax-rates-on-labour-income-in-2025_b7bb1854.html' }
const pwc = (country: string, page: string): Source => ({ name: `PwC Worldwide Tax Summaries — ${country}, ${page.replace(/-/g, ' ')}`, url: `https://taxsummaries.pwc.com/${country.toLowerCase().replace(/ /g, '-')}/individual/${page}` })

export interface OecdRule { kind: 'oecd'; at67: number; at100: number; at167: number; sources: Source[] }
/** [upper bound per month, rate]. The last bound is Infinity. */
export type Brackets = [number, number][]
export interface StatutoryRule { kind: 'statutory'; sources: Source[]; notes: string[] }
export type TaxRule = OecdRule | StatutoryRule

const oecd = (at67: number, at100: number, at167: number): OecdRule => ({ kind: 'oecd', at67, at100, at167, sources: [OECD] })

export const OECD_RULES: Record<string, OecdRule> = {
  AUS: oecd(19.3, 23.5, 28.7),
  CAN: oecd(22.1, 25.6, 31.1),
  FRA: oecd(23.7, 28.0, 33.8),
  DEU: oecd(34.1, 38.7, 42.3),
  JPN: oecd(20.6, 22.6, 27.0),
  KOR: oecd(13.3, 16.5, 20.9),
  NOR: oecd(23.5, 28.1, 35.1),
  SWE: oecd(19.6, 22.6, 32.7),
  GBR: oecd(18.6, 23.1, 30.7),
  USA: oecd(21.4, 24.3, 29.2),
}

const m = (annual: number) => annual / 12

/** Statutory parameters, in local currency per month. Used by engine/finance/tax.ts. */
export const STATUTORY = {
  MNG: {
    /** Social insurance: 11.5% (pension 8.5, benefits 0.8, health 2, unemployment 0.2), base capped at 10 × minimum wage. */
    social: 0.115, socialCap: 7_920_000,
    /** Personal income tax on salary minus social insurance: 10% to 120M a year, 15% to 180M, 20% above. */
    brackets: [[m(120_000_000), 0.1], [m(180_000_000), 0.15], [Infinity, 0.2]] as Brackets,
    /** From 1 January 2027 the first 792,000 a month is exempt (0% band of 9,504,000 a year). */
    exemptFrom2027: 792_000,
    sources: [pwc('Mongolia', 'taxes-on-personal-income'), pwc('Mongolia', 'other-taxes'), { name: 'KPMG Mongolia — Mongolian Tax Law Update 2026 (Oct 2026)', url: 'https://assets.kpmg.com/content/dam/kpmgsites/mn/pdf/Mongolian-Tax-Law-Update-2026-KPMG-Mongolia-Oct2026.pdf.coredownload.inline.pdf' }],
    notes: ['The small low-income tax credit before 2027 is left out.'],
  },
  CHN: {
    /** Shanghai: pension 8%, medical 2%, unemployment 0.5%; base cap CNY 37,302 a month. */
    social: 0.105, socialCap: 37_302,
    allowance: 5_000,
    brackets: [[3_000, 0.03], [12_000, 0.1], [25_000, 0.2], [35_000, 0.25], [55_000, 0.3], [80_000, 0.35], [Infinity, 0.45]] as Brackets,
    sources: [{ name: 'PwC Worldwide Tax Summaries — China, taxes on personal income', url: 'https://taxsummaries.pwc.com/peoples-republic-of-china/individual/taxes-on-personal-income' }, { name: 'PwC Worldwide Tax Summaries — China, deductions', url: 'https://taxsummaries.pwc.com/Peoples-Republic-of-China/Individual/Deductions' }, { name: 'PwC Worldwide Tax Summaries — China, other taxes', url: 'https://taxsummaries.pwc.com/Peoples-Republic-of-China/Individual/Other-taxes' }],
    notes: ['Shanghai contribution rates; the housing fund is left out.'],
  },
  IND: {
    /** EPF: 12% of wages up to INR 25,000 a month (ceiling raised 17 September 2026). */
    social: 0.12, socialCap: 25_000,
    /** New regime FY 2025-26: standard deduction 75,000 a year; no tax up to 1,200,000 taxable; 4% cess. */
    standardDeduction: m(75_000), rebateUpTo: m(1_200_000), cess: 0.04,
    brackets: [[m(400_000), 0], [m(800_000), 0.05], [m(1_200_000), 0.1], [m(1_600_000), 0.15], [m(2_000_000), 0.2], [m(2_400_000), 0.25], [Infinity, 0.3]] as Brackets,
    sources: [pwc('India', 'taxes-on-personal-income'), { name: 'India Briefing — EPF wage ceiling raised to INR 25,000', url: 'https://www.india-briefing.com/news/india-epf-wage-ceiling-inr-25000-mandatory-coverage-payroll-47197.html/' }],
    notes: ['Assumes a formal job covered by EPF. Surcharge above INR 5 million and marginal relief are left out.'],
  },
  RUS: {
    social: 0, socialCap: Infinity,
    brackets: [[m(2_400_000), 0.13], [m(5_000_000), 0.15], [m(20_000_000), 0.18], [m(50_000_000), 0.2], [Infinity, 0.22]] as Brackets,
    sources: [{ name: 'Izvestia — progressive personal income tax scale from 2025', url: 'https://iz.ru/en/node/1882923' }],
    notes: ['Employees pay no social contributions; employers do.'],
  },
  KAZ: {
    /** Pension 10% (cap 50 × MMW = 4,250,000), medical 2% (cap 20 × MMW = 1,700,000); MMW 85,000. */
    pension: 0.1, pensionCap: 4_250_000, medical: 0.02, medicalCap: 1_700_000,
    /** Basic deduction 30 MCI a month; MCI 4,325 in 2026. 10% up to 8,500 MCI a year, 15% above. */
    allowance: 30 * 4_325,
    brackets: [[m(8_500 * 4_325), 0.1], [Infinity, 0.15]] as Brackets,
    sources: [pwc('Kazakhstan', 'taxes-on-personal-income'), pwc('Kazakhstan', 'other-taxes'), pwc('Kazakhstan', 'deductions'), { name: 'Moore Kazakhstan — key calculatory indicators for 2026', url: 'https://kazakhstan.moore-global.com/key-calculatory-indicators-for-2026/' }],
    notes: ['Pension and medical contributions are deducted before tax.'],
  },
  THA: {
    /** Social security 5%, at most THB 875 a month. */
    social: 0.05, socialMax: 875,
    /** Employment deduction 50% up to 100,000 a year; personal allowance 60,000 a year. */
    employmentShare: 0.5, employmentMax: m(100_000), allowance: m(60_000),
    brackets: [[m(150_000), 0], [m(300_000), 0.05], [m(500_000), 0.1], [m(750_000), 0.15], [m(1_000_000), 0.2], [m(2_000_000), 0.25], [m(5_000_000), 0.3], [Infinity, 0.35]] as Brackets,
    sources: [pwc('Thailand', 'taxes-on-personal-income'), pwc('Thailand', 'deductions'), pwc('Thailand', 'other-taxes')],
    notes: [],
  },
  SGP: {
    /** CPF 20% of ordinary wages for employees aged 55 and below, wage ceiling SGD 8,000 a month (2026). */
    social: 0.2, socialCap: 8_000,
    brackets: [[m(20_000), 0], [m(30_000), 0.02], [m(40_000), 0.035], [m(80_000), 0.07], [m(120_000), 0.115], [m(160_000), 0.15], [m(200_000), 0.18], [m(240_000), 0.19], [m(280_000), 0.195], [m(320_000), 0.2], [m(500_000), 0.22], [m(1_000_000), 0.23], [Infinity, 0.24]] as Brackets,
    sources: [pwc('Singapore', 'taxes-on-personal-income'), pwc('Singapore', 'other-taxes')],
    notes: ['Assumes a citizen aged 55 or below. CPF is not taken off taxable income here.'],
  },
  VNM: {
    /** Social 8%, health 1%, unemployment 1% (PwC table). */
    social: 0.1,
    /** Personal deduction VND 15.5 million a month from 2026. */
    allowance: 15_500_000,
    brackets: [[10_000_000, 0.05], [30_000_000, 0.1], [60_000_000, 0.2], [100_000_000, 0.3], [Infinity, 0.35]] as Brackets,
    sources: [pwc('Vietnam', 'taxes-on-personal-income'), pwc('Vietnam', 'other-taxes'), { name: 'LuatVietnam — personal income tax policies 2026', url: 'https://english.luatvietnam.vn/legal-news/update-now-personal-income-tax-policies-2026-five-major-changes-4729-107272-article.html' }],
    notes: ['The contribution caps (20 × reference level) are left out, so very high earners pay slightly too much.'],
  },
  BRA: {
    /** INSS 2026, charged slice by slice up to BRL 8,475.55. */
    inss: [[1_621.0, 0.075], [2_902.84, 0.09], [4_354.27, 0.12], [8_475.55, 0.14]] as Brackets,
    /** IRPF monthly table from January 2026, on salary minus INSS. */
    brackets: [[2_428.8, 0], [2_826.65, 0.075], [3_751.05, 0.15], [4_664.68, 0.225], [Infinity, 0.275]] as Brackets,
    /** Law 15,270/2025: no tax up to 5,000; between 5,000 and 7,350 the reduction is 978.62 − 0.133145 × income. */
    zeroUpTo: 5_000, reductionUpTo: 7_350, reductionA: 978.62, reductionB: 0.133145,
    sources: [pwc('Brazil', 'taxes-on-personal-income'), pwc('Brazil', 'other-taxes'), { name: 'Lei nº 15.270/2025 (Planalto)', url: 'https://planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm' }],
    notes: ['The optional simplified discount and dependant deductions are left out.'],
  },
  NGA: {
    /** Pension: employee 8% (Pension Reform Act 2014), deducted before tax. */
    social: 0.08,
    /** Nigeria Tax Act 2025 bands; minimum-wage earners (NGN 70,000 a month) pay no tax. */
    exemptUpTo: 70_000,
    brackets: [[m(800_000), 0], [m(3_000_000), 0.15], [m(12_000_000), 0.18], [m(25_000_000), 0.21], [m(50_000_000), 0.23], [Infinity, 0.25]] as Brackets,
    sources: [pwc('Nigeria', 'taxes-on-personal-income'), { name: 'PenCom — Contributory Pension Scheme FAQ', url: 'https://www.pencom.gov.ng/wp-content/uploads/2018/04/FAQ-CPS-reviewed.-17-Apr.-2018.pdf' }],
    notes: ['National Housing Fund, health insurance and rent relief are left out.'],
  },
} as const

export function taxRule(iso3: string): TaxRule {
  const o = OECD_RULES[iso3]
  if (o) return o
  const s = STATUTORY[iso3 as keyof typeof STATUTORY]
  if (!s) throw new Error(`No tax rule for ${iso3}`)
  return { kind: 'statutory', sources: [...s.sources], notes: [...s.notes] }
}
