import P from '../../vendor/codixel/pixel.js'
import make, { type Buf, type Member, type MomentKind, type SceneKind } from './art.js'
export type { MomentKind }
import type { Kin, Kinship } from '../../engine/family/kin'
import type { Bilingual, Character, EventRecord, Life, Settlement } from '../../engine/types'

/**
 * Pixel art for 1in3M, drawn in code on the Codixel core: a home scene for where the character lives,
 * the living family lined up in front of it, and a portrait. Nothing is a copied asset.
 */
export const ART = make(P)
export const SCENE = { w: 192, h: 64 }

export type Stage = NonNullable<Member['stage']>
export const stageOf = (age: number): Stage => (age < 3 ? 'baby' : age < 13 ? 'kid' : age < 18 ? 'teen' : age < 60 ? 'adult' : 'elder')

const FEMALE = new Set(['mother', 'grandmother', 'sister', 'daughter'])
const POOR_RURAL = new Set(['NGA', 'IND', 'VNM', 'THA', 'BRA'])

/** Which kind of home to draw, from the housing type and the kind of place. */
export function homeKind(iso: string, settlement: Settlement, housingEn?: string): SceneKind {
  const h = housingEn ?? ''
  if (iso === 'MNG') {
    if (/ger district/i.test(h)) return 'ger-district'
    if (/^Apartment/.test(h)) return 'apartment'
    if (/^Ger/.test(h)) return settlement === 'countryside' ? 'ger-steppe' : 'ger-district'
    if (h) return settlement === 'countryside' ? 'ger-steppe' : 'house'
    return settlement === 'capital' || settlement === 'city' ? 'apartment' : settlement === 'aimagCentre' ? 'house' : settlement === 'soumCentre' ? 'ger-district' : 'ger-steppe'
  }
  if (settlement === 'urban') return /House/.test(h) ? 'house' : 'city'
  return POOR_RURAL.has(iso) ? 'rural-house' : 'house'
}

export interface FamilyAt {
  /** The family owns a horse: drawn beside the home, not in the row. */
  horse: boolean
  members: (Member & { name?: string; role?: string; age?: number; kin?: Kin })[]
}

/** Shift a relative back in time from "now" (character age `now`) to character age `at`. */
function kinAt(k: Kin, now: number, at: number): Kin | null {
  if (!k.alive) {
    const d = k.diedAtYourAge ?? now
    if (at >= d) return null
    return { ...k, alive: true, age: k.age - (d - at) }
  }
  const age = k.age - (now - at)
  return age < 0 ? null : { ...k, age }
}

/**
 * The people to draw at character age `at`: parents, partner, the character, siblings,
 * children and the pet, oldest first. `now` is the age the Kinship snapshot belongs to.
 */
export function familyAt(ch: Character, kin: Kinship, now: number, at: number, opts: { partnerFrom?: number; countryside?: boolean } = {}): FamilyAt {
  const iso = ch.identity.birthplace.countryIso
  const seedOf = (k: { name: string; role: string }) => ART.hash(`${ch.seed}|${k.role}|${k.name}`)
  const mk = (k: Kin): Member & { name: string; role: string; age: number; kin: Kin } => {
    const seed = seedOf(k)
    const stage = stageOf(k.age)
    const gender = k.role === 'partner' ? (ch.identity.gender === 'female' ? 'male' : 'female') : FEMALE.has(k.role) ? 'female' : 'male'
    return { ...ART.lookFor(iso, seed), stage, gender, seed, name: k.name, role: k.role, age: k.age, kin: k, deel: iso === 'MNG' && stage === 'elder' && opts.countryside ? 30 + (seed % 300) : 0, cane: stage === 'elder' && k.age > 72 }
  }
  const pick = (ks: (Kin | null | undefined)[]) => ks.map((k) => (k ? kinAt(k, now, at) : null)).filter((k): k is Kin => !!k)
  const parents = pick([kin.mother, kin.father])
  const partner = kin.partner && at >= (opts.partnerFrom ?? 99) ? pick([kin.partner]) : []
  const sibs = pick(kin.siblings).sort((a, b) => b.age - a.age)
  const kids = pick(kin.kids).sort((a, b) => b.age - a.age)
  const meSeed = ART.hash(`${ch.seed}|me`)
  const me: FamilyAt['members'][number] = { age: at, ...ART.lookFor(iso, meSeed), stage: stageOf(at), gender: ch.identity.gender === 'female' ? 'female' : 'male', seed: meSeed, me: true, name: ch.identity.givenName, role: 'me', deel: iso === 'MNG' && at >= 60 && opts.countryside ? 200 : 0, cane: at > 72 }
  // Grandparents are not drawn: the picture is the close family (parents, brothers and sisters, later a partner and children).
  const older = sibs.filter((s) => s.age > at), younger = sibs.filter((s) => s.age <= at)
  const people = parents.map(mk)
  const row = [...people, ...partner.map(mk), ...older.map(mk), me, ...younger.map(mk), ...kids.map(mk)]
  const horse = !!kin.pet && kin.pet.kind === 'horse' && at >= 6
  const pet: FamilyAt['members'] = kin.pet && at >= 6 && !horse ? [{ kind: 'pet', pet: kin.pet.kind, seed: ART.hash(kin.pet.name) }] : []
  return { members: [...fitRow(row, ROW_BUDGET - pet.reduce((a, m) => a + memberWidth(m), 0)), ...pet], horse }
}

/** Pixels each figure takes in the row. */
export const memberWidth = (m: Member) => (m.kind === 'pet' ? 11 : m.stage === 'baby' ? 10 : 12)
/** Room for the family to the right of the home (it starts at 36% of the scene width), with a small margin. */
export const ROW_BUDGET = SCENE.w - Math.round(SCENE.w * 0.36) - 4

/** Who stays in the picture when the family is too big: the character, partner and children first, then parents, siblings, grandparents. */
const KEEP_ORDER = ['me', 'partner', 'son', 'daughter', 'mother', 'father', 'sister', 'brother', 'grandmother', 'grandfather']

/** Drops the least close relatives until the row fits `budget` pixels, keeping the row's order. */
export function fitRow<T extends Member & { role?: string }>(row: T[], budget: number): T[] {
  const kept = [...row]
  const width = () => kept.reduce((a, m) => a + memberWidth(m), 0)
  while (width() > budget && kept.length > 1) {
    // The furthest relative goes first; among equals, the oldest (first in the row).
    let drop = -1, worst = -1
    kept.forEach((m, i) => {
      const rank = KEEP_ORDER.indexOf(m.role ?? '')
      const r = rank < 0 ? KEEP_ORDER.length : rank
      if (m.role !== 'me' && r > worst) { worst = r; drop = i }
    })
    if (drop < 0) break
    kept.splice(drop, 1)
  }
  return kept
}

const bgCache = new Map<string, Buf>()

/** Draws the scene for a home and a family into a fresh pixel buffer (background cached). */
export function drawScene(kind: SceneKind, seed: number, night: boolean, winter: boolean, members: Member[], w = SCENE.w, h = SCENE.h, horse?: boolean, moment?: { kind: MomentKind; seed: number } | null): Buf {
  const key = `${kind}|${seed}|${night}|${winter}|${w}x${h}|${horse}`
  let bg = bgCache.get(key)
  let ground = h - 13
  if (!bg) {
    const s = ART.scene({ kind, seed, night, winter, w, h, horse })
    bg = s.buf
    ground = s.ground
    if (bgCache.size > 40) bgCache.clear()
    bgCache.set(key, bg)
  }
  const out = new P.Buf(w, h)
  out.px.set(bg.px)
  // Center the family in the right part of the scene, leaving the home visible.
  const width = members.reduce((a, m) => a + (m.kind === 'pet' ? 11 : m.stage === 'baby' ? 10 : 12), 0)
  const x0 = Math.max(Math.round(w * 0.36), Math.min(Math.round(w * 0.42), w - width - 6))
  // The moment's props sit behind the family, so the people always stay in view.
  if (moment) ART.moment(out, moment.kind, ground, moment.seed, night)
  ART.family(out, ground, x0, members)
  return out
}

/** Paints a pixel buffer onto a canvas at 1:1; scale it up with CSS `image-rendering: pixelated`. */
export function paint(canvas: HTMLCanvasElement, buf: Buf) {
  canvas.width = buf.w
  canvas.height = buf.h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.putImageData(new ImageData(new Uint8ClampedArray(buf.px.buffer.slice(0) as ArrayBuffer), buf.w, buf.h), 0, 0)
}

/** Draws a buffer scaled up by a whole number onto a 2D context (for the film and the share card). */
export function blitScaled(ctx: CanvasRenderingContext2D, buf: Buf, x: number, y: number, scale: number) {
  const c = document.createElement('canvas')
  paint(c, buf)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, x, y, buf.w * scale, buf.h * scale)
}

/** Day or night and winter or not, fixed per year so a replayed life looks the same. */
export function skyFor(seed: string, year: number) {
  const h = ART.hash(`${seed}|${year}`)
  return { night: h % 3 === 0, winter: (h >> 3) % 4 === 0 }
}

/** The settlement the character lived in at a given age, read from the year records. */
export function settlementAt(life: Life, age: number): { settlement: Settlement; housing?: string } {
  const ch = life.character
  const rec = life.records.find((r) => r.age === age)
  const birth = ch.identity.birthplace, now = life.state.location
  const same = (a: Bilingual | undefined, b: Bilingual) => !!a && a.en === b.en
  if (!rec || same(rec.place, birth.name)) return { settlement: birth.settlement, housing: ch.environment.housing.en }
  if (same(rec.place, now.name)) return { settlement: now.settlement }
  return { settlement: /Ulaanbaatar/.test(rec.place.en) ? 'capital' : birth.countryIso === 'MNG' ? 'aimagCentre' : 'urban' }
}

/** Age they met their partner (the partner appears in scenes from then on). */
export const weddingAge = (life: Life) => life.records.find((r) => r.events.some((e) => e.id === 'partner'))?.age

/** Big moments that get a prop drawn into the home scene, most memorable first. */
const MOMENT_OF: [MomentKind, string[]][] = [
  ['wedding', ['wedding']],
  ['newborn', ['child', 'grandchild']],
  ['graduation', ['graduate', 'scholarship-won']],
  ['abroad', ['move-abroad', 'study-abroad']],
  ['business', ['business-start', 'business-grow']],
  ['home', ['homeowner', 'property']],
  ['retire', ['retire']],
  ['study', ['university', 'vocational', 'masters', 'further-ed']],
]
export function momentOf(events: Pick<EventRecord, 'id'>[]): MomentKind | null {
  for (const [kind, ids] of MOMENT_OF) if (events.some((e) => ids.includes(e.id))) return kind
  return null
}

/** Everything needed to draw the character's home at a given age of a life. `moment` adds a prop for a big year. */
export function lifeSceneAt(life: Life, at: number, moment: MomentKind | null = null): { buf: Buf; members: FamilyAt['members']; kind: SceneKind; moment: MomentKind | null } {
  const ch = life.character
  const iso = ch.identity.birthplace.countryIso
  const { settlement, housing } = settlementAt(life, at)
  const kind = homeKind(iso, settlement, housing)
  const year = ch.identity.birthYear + at
  const { night, winter } = skyFor(ch.seed, year)
  const fam = familyAt(ch, life.state.kin, life.state.age, at, { partnerFrom: weddingAge(life), countryside: kind === 'ger-steppe' || kind === 'ger-district' })
  const buf = drawScene(kind, ART.hash(`${ch.seed}|${kind}`), night, winter, fam.members, SCENE.w, SCENE.h, fam.horse, moment ? { kind: moment, seed: ART.hash(`${ch.seed}|${at}`) } : null)
  return { buf, members: fam.members, kind, moment }
}

export function portraitOf(ch: Character, age: number): Buf {
  const seed = ART.hash(`${ch.seed}|me`)
  return ART.portrait({ ...ART.lookFor(ch.identity.birthplace.countryIso, seed), stage: stageOf(age), gender: ch.identity.gender === 'female' ? 'female' : 'male', seed })
}
