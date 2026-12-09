import { describe, expect, it } from 'vitest'
import { formatCompact } from './format'

describe('formatCompact', () => {
  it('formats billions and millions in both languages', () => {
    expect(formatCompact(8_200_000_000, 'en')).toBe('8.2 billion')
    expect(formatCompact(3_568_978, 'en')).toBe('3.57 million')
    expect(formatCompact(3_568_978, 'mn')).toMatch(/^3[.,]57 сая$/)
  })
})
