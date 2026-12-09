import { useMemo, useSyncExternalStore } from 'react'
import { load, save } from '../utils/storage'

/** Colour themes. The palettes live in src/index.css (`:root[data-theme=…]`); Dark is the default. */
export const THEMES = ['dark', 'light', 'midnight', 'steppe'] as const
export type Theme = (typeof THEMES)[number]

/** Storage key; index.html reads the same key before first paint so there is no flash of the wrong theme. */
export const THEME_KEY = '1in3m.theme.v1'

/** Swatches for the picker (ground, surface, accent), mirrored from index.css. */
export const SWATCH: Record<Theme, [string, string, string]> = {
  dark: ['#101114', '#17181c', '#d78b55'],
  light: ['#f6f2ea', '#fffdf8', '#a4521c'],
  midnight: ['#070a12', '#0e1220', '#8fb0ff'],
  steppe: ['#0e1412', '#151d1a', '#d8b46a'],
}

export const isTheme = (v: unknown): v is Theme => typeof v === 'string' && (THEMES as readonly string[]).includes(v)

export function loadTheme(): Theme {
  const v = load<{ v: unknown }>(THEME_KEY, { v: 'dark' }).v
  return isTheme(v) ? v : 'dark'
}

let current: Theme = typeof window === 'undefined' ? 'dark' : loadTheme()
const listeners = new Set<() => void>()

/** Puts the theme on <html> and the browser chrome colour. */
export function applyTheme(t: Theme) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', SWATCH[t][0])
}

export function setTheme(t: Theme) {
  if (!isTheme(t) || t === current) return
  current = t
  save(THEME_KEY, { v: t })
  applyTheme(t)
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = () => current

export function useTheme(): [Theme, (t: Theme) => void] {
  return [useSyncExternalStore(subscribe, snapshot, snapshot), setTheme]
}

export type Palette = Record<'ink' | 'coal' | 'line' | 'paper' | 'ember' | 'mist' | 'good' | 'bad' | 'health' | 'happy' | 'mind' | 'bond', string>

/** Reads the live token values, for canvas and SVG drawing that can't use CSS classes. */
export function readPalette(): Palette {
  const keys: (keyof Palette)[] = ['ink', 'coal', 'line', 'paper', 'ember', 'mist', 'good', 'bad', 'health', 'happy', 'mind', 'bond']
  const cs = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement)
  const fallback: Palette = { ink: '#101114', coal: '#17181c', line: '#26272d', paper: '#f3f0e9', ember: '#d78b55', mist: '#909095', good: '#7cc795', bad: '#e8836f', health: '#6fbf8a', happy: '#d9b45b', mind: '#5fb8b0', bond: '#d9748f' }
  if (!cs) return fallback
  const out = { ...fallback }
  for (const k of keys) out[k] = cs.getPropertyValue(`--color-${k}`).trim() || fallback[k]
  return out
}

/** The current palette; recomputed when the theme changes. */
export function usePalette(): Palette {
  const [theme] = useTheme()
  // `theme` is the trigger: the palette is read from the CSS that the theme switched.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => readPalette(), [theme])
}

/** `rgba()` from a hex token and an alpha, for canvas gradients. */
export function alpha(hex: string, a: number): string {
  const h = hex.replace('#', '')
  if (h.length !== 6) return hex
  const n = parseInt(h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}
