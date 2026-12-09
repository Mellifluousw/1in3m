import { describe, expect, it } from 'vitest'
import { AIMAGS } from '../../data/mongolia/places'
import { stepLife } from '../../features/simulation/useLife'
import { PEER_REGIONS, peerSeeds, peersAt, playPeer } from './peers'
import { chapterReflection, chapterSpan, REFLECT_AGES } from './reflection'
import { createLife, runToEnd } from './simulation'
import type { BirthSetup } from '../types'

const MN: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }
const WORLD: BirthSetup = { ...MN, mode: 'world' }
const region = (id: string) => Object.keys(PEER_REGIONS).find((k) => PEER_REGIONS[k].includes(id))

describe('same-second peers', () => {
  it('Mongolia: four people from four other parts of the country, never your own aimag, the same every time', () => {
    for (let i = 0; i < 40; i++) {
      const life = createLife(`peer-${i}`, MN)
      const mine = AIMAGS.find((a) => a.name.en === life.character.identity.birthplace.region?.en)!.id
      const ps = peerSeeds(life)
      expect(ps.length).toBe(4)
      const ids = ps.map((p) => p.setup.aimag!)
      expect(new Set(ids).size).toBe(4)
      expect(ids).not.toContain(mine)
      expect(new Set(ids.map(region)).size).toBe(4)
      expect(ids.map(region)).not.toContain(region(mine))
      expect(peerSeeds(life)).toEqual(ps)
    }
  })

  it('a peer is really born in the chosen aimag, and plays out under the same engine', () => {
    const life = createLife('peer-born', MN)
    for (const p of peerSeeds(life)) {
      const l = playPeer(p, life.character.engineVersion, 20)
      const ag = AIMAGS.find((a) => a.id === p.setup.aimag)!
      expect(l.character.identity.birthplace.region?.en).toBe(ag.name.en)
      expect(l.character.engineVersion).toBe(life.character.engineVersion)
      expect(l.state.age === 20 || !l.state.alive).toBe(true)
    }
  })

  it('world: four other countries', () => {
    const life = createLife('peer-world', WORLD)
    const ps = peerSeeds(life)
    const isos = ps.map((p) => p.setup.country)
    expect(new Set(isos).size).toBe(4)
    expect(isos).not.toContain(life.character.identity.birthplace.countryIso)
  })

  it('peers at an age show that year (or the year they died); whole lives end', () => {
    const life = createLife('peer-age', MN)
    for (const v of peersAt(life, 30)) {
      if (v.diedAt === undefined) expect(v.year?.age).toBe(29)
      else expect(v.diedAt).toBeLessThan(30)
    }
    for (const v of peersAt(runToEnd(createLife('peer-end', MN)))) expect(v.life.state.alive).toBe(false)
  })
})

describe('reflection pauses', () => {
  it('a +10 jump stops at each reflection age', () => {
    let l = createLife('refl-stop', MN)
    const ages: number[] = []
    for (let g = 0; g < 40 && l.state.alive && l.state.age < 75; g++) {
      l = stepLife(l, 10, 'none', REFLECT_AGES)
      if ((REFLECT_AGES as readonly number[]).includes(l.state.age)) ages.push(l.state.age)
    }
    const reached = REFLECT_AGES.filter((a) => a <= l.records.length)
    expect(ages).toEqual(reached)
  })

  it('each chapter gets up to three honest lines about its own years', () => {
    for (let i = 0; i < 60; i++) {
      const life = runToEnd(createLife(`refl-${i}`, i % 2 ? WORLD : MN))
      for (const age of REFLECT_AGES) {
        if (life.records.length < age) continue
        const lines = chapterReflection(life, age)
        expect(lines.length).toBeGreaterThan(0)
        expect(lines.length).toBeLessThanOrEqual(3)
        const [from, to] = chapterSpan(age)
        for (const ln of lines) {
          expect(JSON.stringify(ln)).not.toMatch(/undefined|NaN/)
          const m = ln.en.match(/age (\d+)|at (\d+)/)
          if (m) {
            const a = Number(m[1] ?? m[2])
            expect(a).toBeGreaterThanOrEqual(from)
            expect(a).toBeLessThanOrEqual(to)
          }
        }
      }
    }
  })
})
