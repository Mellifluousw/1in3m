import type { Money } from '../engine/types'
import { formatNumber, type Lang } from './format'

/** Format an engine money value. Pass `priceIndex` to show the nominal amount for that year. */
export function formatMoney(value: number, money: Money, lang: Lang, priceIndex?: number): string {
  const v = priceIndex ? value * priceIndex : value
  const sign = v < 0 ? '−' : ''
  const a = Math.abs(v)
  const units: [number, string, string][] = [
    [1e12, 'их наяд', 'trillion'],
    [1e9, 'тэрбум', 'billion'],
    [1e6, 'сая', 'million'],
  ]
  const sym = money.symbol || '$'
  // Symbols written as letters (kr) go after the number.
  const wrap = (n: string) => (/^[a-z]+$/i.test(sym) ? `${sign}${n} ${sym}` : `${sign}${sym}${n}`)
  for (const [u, m, e] of units) if (a >= u) return wrap(`${formatNumber(a / u, lang, a / u < 10 ? 1 : 0)} ${lang === 'mn' ? m : e}`)
  // Large amounts in small-unit currencies (₮, ₩, ₫) round to the nearest 1,000.
  const step = a >= 100000 ? 1000 : 1
  return wrap(formatNumber(Math.round(a / step) * step, lang))
}
