import { describe, expect, it } from 'vitest'
import { BIRTHS_PER_S, DEATHS_PER_S, liveCount } from './liveCount'

describe('liveCount', () => {
  it('uses about four births and two deaths a second', () => {
    expect(BIRTHS_PER_S).toBeGreaterThan(4.1)
    expect(BIRTHS_PER_S).toBeLessThan(4.3)
    expect(DEATHS_PER_S).toBeGreaterThan(1.9)
    expect(DEATHS_PER_S).toBeLessThan(2.0)
  })
  it('counts whole people since the page opened', () => {
    expect(liveCount(0)).toEqual({ births: 0, deaths: 0 })
    expect(liveCount(60_000)).toEqual({ births: 250, deaths: 117 })
    expect(liveCount(-5)).toEqual({ births: 0, deaths: 0 })
  })
})
