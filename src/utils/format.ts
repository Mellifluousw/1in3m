export type Lang = 'mn' | 'en'

const locale = (l: Lang) => (l === 'mn' ? 'mn-MN' : 'en-GB')

// Building an Intl.NumberFormat is slow (it was the top cost of every year step on the life page),
// so each language and digit count gets one formatter, made once and reused.
const formatters = new Map<string, Intl.NumberFormat>()
const formatter = (lang: Lang, digits: number) => {
  const key = `${lang}:${digits}`
  let f = formatters.get(key)
  if (!f) formatters.set(key, (f = new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits })))
  return f
}

export function formatNumber(n: number, lang: Lang, digits = 0): string {
  try {
    return formatter(lang, digits).format(n)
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
