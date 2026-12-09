import { COUNTRIES } from '../../data/countries/countries'
import { AIMAGS, CENSUS_2020 } from '../../data/mongolia/places'
import { Rng } from '../rng/rng'
import { advance, createLife, decideForCharacter, settle } from './simulation'
import type { Bilingual, BirthSetup, Life, YearRecord } from '../types'

/**
 * Same-second peers (roadmap Phase 5). People born in the same second as the player, somewhere else:
 * in Mongolia mode one from each other part of the country (Ulaanbaatar, the west, the Gobi, the east,
 * the central and northern aimags), in world mode in four other countries. Each is a full life under the
 * same engine and rules: birthplaces, families, schooling, work and health come from the same sourced data
 * (2020 census weights by aimag, life tables, wages), and the peer answers every choice by temperament.
 * Nothing about them is made up for display.
 */
export const PEER_REGIONS: Record<string, string[]> = {
  capital: ['ub'],
  west: ['bayanolgii', 'uvs', 'khovd', 'zavkhan', 'goviAltai'],
  gobi: ['omnogovi', 'dornogovi', 'dundgovi', 'govisumber', 'bayankhongor'],
  east: ['dornod', 'sukhbaatar', 'khentii'],
  central: ['arkhangai', 'bulgan', 'khovsgol', 'selenge', 'tov', 'ovorkhangai', 'orkhon', 'darkhan'],
}
export const PEER_SOURCE = CENSUS_2020

export interface PeerSeed {
  seed: string
  setup: BirthSetup
  /** Where they were born: the aimag (Mongolia) or country (world). */
  where: Bilingual
}

const regionOf = (aimag: string) => Object.keys(PEER_REGIONS).find((k) => PEER_REGIONS[k].includes(aimag))

/** The four peers of a life: fixed by its seed, so they are the same people every time. */
export function peerSeeds(life: Life): PeerSeed[] {
  const ch = life.character
  const r = Rng.from(ch.seed, 'peers')
  const base = { ...ch.setup, gender: 'random' as const, country: undefined, aimag: undefined, birthYear: undefined }
  if (ch.identity.birthplace.countryIso === 'MNG') {
    const mine = AIMAGS.find((a) => a.name.en === ch.identity.birthplace.region?.en)?.id ?? 'ub'
    const own = regionOf(mine)
    const regions = Object.keys(PEER_REGIONS).filter((k) => k !== own)
    // Four of the other parts of the country; within each, an aimag weighted by its 2020 population.
    const chosen = regions.slice(0, 4)
    return chosen.map((reg) => {
      const pool = AIMAGS.filter((a) => PEER_REGIONS[reg].includes(a.id) && a.id !== mine)
      const ag = r.weighted(pool.map((a) => ({ value: a, weight: a.population2020 })))
      return { seed: `${ch.seed}·${ag.id}`, setup: { ...base, mode: 'mongolia' as const, aimag: ag.id }, where: ag.name }
    })
  }
  const others = COUNTRIES.filter((c) => c.iso3 !== ch.identity.birthplace.countryIso)
  const out: PeerSeed[] = []
  while (out.length < 4) {
    const c = r.weighted(others.filter((x) => !out.some((o) => o.setup.country === x.iso3)).map((x) => ({ value: x, weight: x.population * x.fertility })))
    out.push({ seed: `${ch.seed}·${c.iso3}`, setup: { ...base, mode: 'world', country: c.iso3 }, where: c.name })
  }
  return out
}

/** Play a peer's life up to `age` (or to its end), answering every choice by temperament. */
export function playPeer(p: PeerSeed, engineVersion: number, age = Infinity): Life {
  let l = createLife(p.seed, p.setup, engineVersion)
  for (let g = 0; g < 600 && l.state.alive && l.state.age < age; g++) l = l.pending ? settle(decideForCharacter(l)) : advance(l)
  return l
}

export interface PeerView {
  seed: PeerSeed
  life: Life
  name: string
  /** Their year at `age`, or their last year if they died before it. */
  year: YearRecord | undefined
  diedAt?: number
}

const cache = new Map<string, PeerView[]>()

/** The peers of a life as they were at `age` (default: their whole lives). Memoised. */
export function peersAt(life: Life, age?: number): PeerView[] {
  const key = `${life.character.seed}|${JSON.stringify(life.character.setup)}|${life.character.engineVersion}|${age ?? 'end'}`
  const hit = cache.get(key)
  if (hit) return hit
  const views = peerSeeds(life).map((ps) => {
    const l = playPeer(ps, life.character.engineVersion, age ?? Infinity)
    const year = age === undefined ? l.records[l.records.length - 1] : l.records.find((x) => x.age === age - 1) ?? l.records[l.records.length - 1]
    return { seed: ps, life: l, name: l.character.identity.displayName, year, diedAt: l.state.alive ? undefined : l.records[l.records.length - 1]?.age }
  })
  if (cache.size > 40) cache.clear()
  cache.set(key, views)
  return views
}
