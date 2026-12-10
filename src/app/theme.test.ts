/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { alpha, isTheme, SWATCH, THEME_KEY, THEMES } from './theme'


const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lum = (c: number[]) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
/** Token values for a theme, read from index.css (Notebook from @theme, others from their override block). */
function tokens(t: string): Record<string, string> {
  const block = t === 'notebook' ? css.slice(css.indexOf('@theme'), css.indexOf('}', css.indexOf('@theme'))) : css.slice(css.indexOf(`[data-theme='${t}']`), css.indexOf('}', css.indexOf(`[data-theme='${t}']`)))
  return Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]))
}

describe('colour themes', () => {
  it('every theme defines the full palette in index.css', () => {
    for (const t of THEMES) {
      const k = tokens(t)
      for (const name of ['ink', 'coal', 'line', 'paper', 'ember', 'mist', 'good', 'bad', 'health', 'happy', 'mind', 'bond']) expect(k[name], `${t} ${name}`).toMatch(/^#/)
      expect(SWATCH[t][0]).toBe(k.ink)
      expect(SWATCH[t][2]).toBe(k.ember)
    }
  })

  it('text and accents meet WCAG AA contrast in every theme', () => {
    for (const t of THEMES) {
      const k = tokens(t)
      expect(ratio(k.paper, k.coal), `${t} text`).toBeGreaterThan(7)
      expect(ratio(k.mist, k.coal), `${t} muted text`).toBeGreaterThan(4.5)
      expect(ratio(k.mist, k.ink), `${t} muted text on page`).toBeGreaterThan(4.5)
      expect(ratio(k.ember, k.coal), `${t} accent`).toBeGreaterThan(4.5)
      expect(ratio(k.ink, k.ember), `${t} button text`).toBeGreaterThan(4.5)
      expect(ratio(k.good, k.coal), `${t} gain`).toBeGreaterThan(4.5)
      expect(ratio(k.bad, k.coal), `${t} loss`).toBeGreaterThan(4.5)
    }
  })

  it('the first-paint script uses the same storage key and theme names', () => {
    expect(html).toContain(THEME_KEY)
    for (const t of THEMES.filter((x) => x !== 'notebook')) expect(html).toContain(t)
  })

  it('rejects unknown themes and builds rgba from tokens', () => {
    expect(isTheme('light')).toBe(true)
    expect(isTheme('neon')).toBe(false)
    expect(alpha('#d78b55', 0.5)).toBe('rgba(215,139,85,0.5)')
  })
})
