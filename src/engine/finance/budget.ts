import { b, type Ctx } from '../simulation/context'
import type { Bilingual, LifeState } from '../types'

/**
 * Engine v9 personal finance: the player's own budget (food, fun, housing, saving), where savings are
 * kept, insurance and spending that repeats every year. Every number here is a MODEL ASSUMPTION written
 * as a share of the local average monthly wage W, listed in the life screen's assumptions. Long-run real
 * returns are ballpark figures for each asset class, never promises: every year is drawn with swings.
 */

export type FoodLevel = 'basic' | 'normal' | 'good'
export type FunLevel = 'low' | 'normal' | 'high'
export type HousingLevel = 'small' | 'normal' | 'large'
export type SaveLevel = 'low' | 'normal' | 'high'
export interface Budget { food: FoodLevel; fun: FunLevel; housing: HousingLevel; save: SaveLevel }
export const DEFAULT_BUDGET: Budget = { food: 'normal', fun: 'normal', housing: 'normal', save: 'normal' }
export const budgetOf = (s: LifeState): Budget => ({ ...DEFAULT_BUDGET, ...s.budget })

/** Food: cost multiplier and a small yearly health effect (diet quality). */
export const FOOD: Record<FoodLevel, { label: Bilingual; hint: Bilingual; cost: number; health: number }> = {
  basic: { label: b('Хямд хоол', 'Cheap food'), hint: b('Хоолны зардал −20% · эрүүл мэнд бага зэрэг ↓', 'Food costs −20% · health a little ↓'), cost: 0.8, health: -0.35 },
  normal: { label: b('Ердийн', 'Usual'), hint: b('Эргэн тойрныхоо хүмүүс шиг', 'Like the people around you'), cost: 1, health: 0 },
  good: { label: b('Эрүүл, чанартай', 'Healthy, fresh'), hint: b('Хоолны зардал +25% · эрүүл мэнд ↑', 'Food costs +25% · health ↑'), cost: 1.25, health: 0.35 },
}
/** Fun and going out: extra share of spare money saved (+) or spent (−), and the yearly effect on mood and friends. */
export const FUN: Record<FunLevel, { label: Bilingual; hint: Bilingual; save: number; happy: number; rel: number }> = {
  low: { label: b('Бага', 'Little'), hint: b('Илүү хуримтлал · аз жаргал, харилцаа ↓', 'More saved · happiness, friendships ↓'), save: 0.08, happy: -1.5, rel: -1 },
  normal: { label: b('Ердийн', 'Usual'), hint: b('Үе үе гадуур, найзуудтайгаа', 'Out with friends now and then'), save: 0, happy: 0, rel: 0 },
  high: { label: b('Их', 'A lot'), hint: b('Аз жаргал, харилцаа ↑ · хуримтлал ↓', 'Happiness, friendships ↑ · less saved'), save: -0.1, happy: 2, rel: 1.5 },
}
/** Housing size when renting: rent multiplier and the yearly effect on happiness (space, privacy). */
export const HOUSING: Record<HousingLevel, { label: Bilingual; hint: Bilingual; rent: number; happy: number }> = {
  small: { label: b('Жижиг байр', 'Smaller place'), hint: b('Түрээс −25% · давчуу', 'Rent −25% · cramped'), rent: 0.75, happy: -1 },
  normal: { label: b('Ердийн', 'Usual'), hint: b('Дундаж түрээс', 'Average rent'), rent: 1, happy: 0 },
  large: { label: b('Том, тохилог', 'Bigger, nicer'), hint: b('Түрээс +40% · тав тух ↑', 'Rent +40% · comfort ↑'), rent: 1.4, happy: 1.5 },
}
/** How hard to save: added to the share of spare money put aside. */
export const SAVE: Record<SaveLevel, { label: Bilingual; hint: Bilingual; save: number }> = {
  low: { label: b('Бага', 'Little'), hint: b('Одоо зарцуулна', 'Spend it now'), save: -0.05 },
  normal: { label: b('Ердийн', 'Usual'), hint: b('Илүү мөнгөнийхөө нэг хэсгийг', 'Part of what is left over'), save: 0 },
  high: { label: b('Их', 'A lot'), hint: b('Илүү мөнгөнийхөө ихэнхийг', 'Most of what is left over'), save: 0.12 },
}

// ——— Where savings are kept ———
export type AssetClass = 'deposit' | 'bonds' | 'stocks' | 'global' | 'property'
/** Long-run real return (mean) and yearly swing (sd), after fees. Mongolian local shares swing more. MODEL ASSUMPTIONS. */
export const RETURNS: Record<AssetClass, { label: Bilingual; mean: number; sd: number; mnMean?: number; mnSd?: number }> = {
  deposit: { label: b('Хадгаламж', 'Bank deposit'), mean: -0.005, sd: 0.015, mnMean: 0.02, mnSd: 0.04 },
  bonds: { label: b('Бонд', 'Bonds'), mean: 0.015, sd: 0.05, mnMean: 0.03, mnSd: 0.06 },
  stocks: { label: b('Дотоодын хувьцаа', 'Local shares'), mean: 0.045, sd: 0.17, mnMean: 0.05, mnSd: 0.28 },
  global: { label: b('Дэлхийн индекс сан', 'Global index fund'), mean: 0.045, sd: 0.15 },
  property: { label: b('Үл хөдлөхийн сан', 'Property fund'), mean: 0.03, sd: 0.1 },
}
export type Mix = 'safe' | 'cautious' | 'balanced' | 'growth' | 'global'
/** Investment mixes: share of savings outside the bank deposit (riskShare) and how that part is split. */
export const MIXES: Record<Mix, { label: Bilingual; hint: Bilingual; risk: number; split: Partial<Record<Exclude<AssetClass, 'deposit'>, number>> }> = {
  safe: { label: b('Бүгд хадгаламжид', 'All in the bank'), hint: b('Аюулгүй · инфляцид идэгдэж болно', 'Safe · inflation can eat it'), risk: 0, split: {} },
  cautious: { label: b('Болгоомжтой', 'Cautious'), hint: b('30% бонд', '30% in bonds'), risk: 0.3, split: { bonds: 1 } },
  balanced: { label: b('Тэнцвэртэй', 'Balanced'), hint: b('50%: бонд, индекс сан, үл хөдлөх', '50%: bonds, index fund, property'), risk: 0.5, split: { bonds: 0.4, global: 0.4, property: 0.2 } },
  growth: { label: b('Өсөлтөд', 'Growth'), hint: b('80%: хувьцаа · их хэлбэлзэлтэй', '80%: shares · big swings'), risk: 0.8, split: { stocks: 0.4, global: 0.5, bonds: 0.1 } },
  global: { label: b('Дэлхийн индекс', 'Global index'), hint: b('70% дэлхийн индекс сан', '70% in a global index fund'), risk: 0.7, split: { global: 1 } },
}

/** One year's real return on the invested part for a mix, drawn per asset class. */
export function mixReturn(mix: Mix, mn: boolean, recession: boolean, normal: (mu: number, sd: number) => number): number {
  const split = MIXES[mix].split
  let total = 0, w = 0
  for (const [k, share] of Object.entries(split) as [Exclude<AssetClass, 'deposit'>, number][]) {
    const a = RETURNS[k]
    const mu = (mn && a.mnMean !== undefined ? a.mnMean : a.mean) - (recession && k !== 'bonds' ? 0.08 : 0)
    total += share * normal(mu, mn && a.mnSd !== undefined ? a.mnSd : a.sd)
    w += share
  }
  return w ? Math.max(-0.6, total / w) : 0
}

// ——— Insurance ———
export type Cover = 'none' | 'health' | 'full'
/** Monthly premiums (share of W) and what they do. Mongolia's basic health insurance (ЭМД) is already in social insurance; this is extra private cover. */
export const INSURANCE = {
  health: { premium: 0.03, billShare: 0.35, careShare: 0.4 },
  life: { premium: 0.015, payoutYears: 3 },
}
export const COVER: Record<Cover, { label: Bilingual; hint: Bilingual }> = {
  none: { label: b('Нэмэлт даатгалгүй', 'No extra cover'), hint: b('Эмнэлгийн зардлаа өөрөө төлнө', 'You pay medical bills yourself') },
  health: { label: b('Эрүүл мэндийн даатгал', 'Health cover'), hint: b('Сар бүр төлбөр · эмнэлгийн зардал ~65% ↓', 'Monthly premium · medical bills ~65% lower') },
  full: { label: b('Эрүүл мэнд + амь нас', 'Health + life cover'), hint: b('70 наснаас өмнө нас барвал гэр бүлд нь 3 жилийн цалин', 'If you die before 70, your family gets 3 years of average pay') },
}
export const coverOf = (s: LifeState): Cover => s.insurance ?? 'none'

/** What a medical bill really costs: lower with health cover (engine v9 only, so older lives are unchanged). */
export function medicalBill(s: LifeState, ctx: Pick<Ctx, 'ch'>, amount: number): number {
  return ctx.ch.engineVersion >= 9 && coverOf(s) !== 'none' ? amount * INSURANCE.health.billShare : amount
}

// ——— Spending that repeats every year ———
export type RecurringId = 'checkup' | 'trip' | 'charity' | 'gifts'
export const RECURRING: Record<RecurringId, { label: Bilingual; hint: Bilingual; cost: number; health?: number; happy?: number; rel?: number }> = {
  checkup: { label: b('Жил бүр эрүүл мэндийн үзлэг', 'Yearly health check'), hint: b('Эрүүл мэнд ↑ · өвчнийг эрт илрүүлнэ', 'Health ↑ · problems found early'), cost: 0.4, health: 0.8 },
  trip: { label: b('Жил бүр аялал', 'A trip every year'), hint: b('Аз жаргал ↑', 'Happiness ↑'), cost: 1.2, happy: 2.5 },
  charity: { label: b('Хандив өгөх', 'Give to charity'), hint: b('Аз жаргал, харилцаа бага зэрэг ↑', 'Happiness, relationships a little ↑'), cost: 0.3, happy: 1, rel: 0.5 },
  gifts: { label: b('Ах дүү, найз нөхдөдөө бэлэг', 'Gifts for family and friends'), hint: b('Харилцаа ↑', 'Relationships ↑'), cost: 0.5, rel: 2 },
}

// ——— Why net worth changed ———
export type FlowId = 'earned' | 'housing' | 'food' | 'transport' | 'education' | 'health' | 'family' | 'fun' | 'insurance' | 'recurring' | 'interest' | 'deposit' | 'invest' | 'property' | 'car' | 'business' | 'other'
export interface Flow { id: FlowId; amount: number }
export const FLOW_LABEL: Record<FlowId, Bilingual> = {
  earned: b('Орлого (гарт авсан)', 'Take-home income'), housing: b('Орон байр', 'Housing'), food: b('Хоол хүнс', 'Food'),
  transport: b('Тээвэр', 'Transport'), education: b('Боловсрол', 'Education'), health: b('Эрүүл мэнд', 'Health care'),
  family: b('Хүүхэд, гэр бүл', 'Children and family'), fun: b('Хувцас, зугаа цэнгэл, бусад', 'Clothes, fun and other'),
  insurance: b('Даатгал', 'Insurance'), recurring: b('Жил бүрийн зардал', 'Yearly spending'), interest: b('Зээлийн хүү', 'Loan interest'),
  deposit: b('Хадгаламжийн хүү (инфляцийн дараа)', 'Bank interest (after inflation)'), invest: b('Хөрөнгө оруулалтын өгөөж', 'Investment returns'),
  property: b('Байрны үнийн өөрчлөлт', 'Change in home value'), car: b('Машины элэгдэл', 'Car losing value'), business: b('Бизнесийн үнэ цэнэ', 'Business value'),
  other: b('Худалдан авалт, амьдралын үйл явдал', 'Purchases and life events'),
}
