import { describe, expect, it } from 'vitest'
import { kinStatus } from './status'

describe('family panel status', () => {
  it('uses words, not a religious symbol, for relatives who died', () => {
    const s = kinStatus({ alive: false, age: 64 })
    expect(s.mn).toBe('64 насандаа таалал төгссөн')
    expect(s.en).toBe('passed away at 64')
    expect(`${s.mn}${s.en}`).not.toMatch(/[†✝✞]/)
    expect(kinStatus({ alive: true, age: 40 }).mn).toBe('40 нас')
  })
})
