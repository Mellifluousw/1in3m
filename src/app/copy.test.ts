import { describe, expect, it } from 'vitest'
import { en, mn } from './copy'

/** Collect every leaf path with its value type, so missing or mismatched keys fail loudly. */
function shape(o: unknown, p = ''): string[] {
  if (Array.isArray(o)) return [`${p}[${o.length}]`, ...o.flatMap((v, i) => shape(v, `${p}[${i}]`))]
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => shape(v, `${p}.${k}`))
  return [`${p}:${typeof o}`]
}

describe('copy', () => {
  it('English mirrors Mongolian key for key', () => {
    expect(shape(en)).toEqual(shape(mn))
  })
  it('has no empty strings', () => {
    const empties = (o: unknown): number =>
      typeof o === 'string' ? (o.trim() ? 0 : 1) : o && typeof o === 'object' ? Object.values(o).reduce((n: number, v) => n + empties(v), 0) : 0
    expect(empties(mn) + empties(en)).toBe(0)
  })
  it('keeps the required Mongolian headline and buttons verbatim', () => {
    expect(mn.hero.title).toBe('Чи хаана төрсөн бол амьдрал чинь ямар байх байсан бэ?')
    expect(mn.hero.primary).toBe('АМЬДРАЛАА ЭХЛҮҮЛЭХ')
    expect(mn.hero.secondary).toBe('ХЭРХЭН АЖИЛЛАДАГ ВЭ?')
    expect(mn.cta.title).toBe('Нэг амьдралаа эхлүүл.')
  })
})
