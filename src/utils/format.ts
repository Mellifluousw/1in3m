export type Lang = 'mn' | 'en'

const locale = (l: Lang) => (l === 'mn' ? 'mn-MN' : 'en-GB')

export function formatNumber(n: number, lang: Lang, digits = 0): string {
  try {
    return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n)
  } catch {
    return n.toFixed(digits)
  }
}

/** 8 200 000 000 → "8.2 тэрбум" / "8.2 billion"; 3 568 978 → "3.57 сая" / "3.57 million". */
export function formatCompact(n: number, lang: Lang): string {
  const units: [number, string, string][] = [
    [1e9, 'тэрбум', 'billion'],
    [1e6, 'сая', 'million'],
  ]
  for (const [v, m, e] of units) {
    if (n >= v) {
      const x = n / v
      return `${formatNumber(x, lang, x < 10 && v === 1e6 ? 2 : 1)} ${lang === 'mn' ? m : e}`
    }
  }
  return formatNumber(n, lang)
}
