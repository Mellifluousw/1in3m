import P from '../../vendor/codixel/pixel.js'
import make, { type Buf, type Member, type MomentKind, type PlaceKind, type SceneKind } from './art.js'
export type { MomentKind, PlaceKind }
import { OCCUPATIONS, type Sector } from '../../data/occupations/occupations'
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
/** Brothers and sisters are drawn only before this age of the character. */
export const SIBLINGS_UNTIL = 18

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
  // From 18 the picture is the character's own household: parents, partner and children. Brothers and sisters only while growing up.
  const sibs = at >= SIBLINGS_UNTIL ? [] : pick(kin.siblings).sort((a, b) => b.age - a.age)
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

/** Who stays in the picture when the family is too big: the character, partner and children first, then parents, siblings. */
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

// ——— Phase D: the year's scene can be where life happens (school, work, hospital), not only home ———

export const PLACE_LABEL: Record<PlaceKind, Bilingual> = {
  kindergarten: { mn: 'Цэцэрлэг', en: 'Kindergarten' }, classroom: { mn: 'Сургууль', en: 'School' }, campus: { mn: 'Их сургууль', en: 'University' },
  office: { mn: 'Оффис', en: 'Office' }, hospital: { mn: 'Эмнэлэг', en: 'Hospital' }, shop: { mn: 'Дэлгүүр', en: 'Shop' }, cafe: { mn: 'Кафе', en: 'Café' },
  workshop: { mn: 'Цех', en: 'Workshop' }, studio: { mn: 'Студи', en: 'Studio' }, mine: { mn: 'Уурхай', en: 'Mine' }, construction: { mn: 'Барилгын талбай', en: 'Building site' },
  playground: { mn: 'Хашааны тоглоомын талбай', en: 'The playground' }, schoolyard: { mn: 'Сургуулийн хашаа', en: 'The schoolyard' },
  'summer-camp': { mn: 'Хөдөө зуслан', en: 'Summer in the countryside' }, 'ger-inside': { mn: 'Гэрийн дотор', en: 'Inside the ger' }, 'flat-inside': { mn: 'Гэртээ', en: 'At home' },
}
const SECTOR_PLACE: Record<Sector, PlaceKind | null> = { agri: null, mining: 'mine', education: 'classroom', health: 'hospital', tech: 'office', business: 'office', public: 'office', trade: 'shop', service: 'shop', industry: 'workshop', creative: 'studio' }
const OCC_PLACE: Record<string, PlaceKind> = { construction: 'construction', cook: 'cafe', driver: 'construction', researcher: 'campus', coach: 'campus', police: 'office' }
/** Hard health events that take the year's scene to the hospital. */
const HOSPITAL = ['child-hospital', 'child-serious', 'health-challenge', 'child-arm', 'broken-arm', 'kin-ill']

export type YearScene = { at: 'home'; moment: MomentKind | null } | { at: 'place'; place: PlaceKind; why: 'work' | 'study' | 'hospital' | 'child'; opts?: PlaceOpts }
export type PlaceOpts = { ger?: boolean; rug?: boolean; first?: boolean; mn?: boolean }

/**
 * Which scene a year gets: a hospital visit first, then a big moment at home, then (most years) the place
 * where the character spends the day: kindergarten, school, university, or work by occupation. Fixed per
 * life and year, so a replay looks the same.
 */
export function sceneForYear(seed: string, rec: Pick<EventRecord, 'id'>[] | undefined, age: number, activityEn: string, occupationEn?: string, businessKind?: string, kid?: KidCtx): YearScene {
  const events = rec ?? []
  if (events.some((e) => HOSPITAL.includes(e.id))) return { at: 'place', place: 'hospital', why: 'hospital' }
  if (kid && age < 13) return childScene(seed, events, age, kid)
  const moment = momentOf(events)
  if (moment) return { at: 'home', moment }
  if (age < 3 || ART.hash(`${seed}|where|${age}`) % 5 >= 3) return { at: 'home', moment: null }
  if (activityEn === 'Early childhood' && age >= 3) return { at: 'place', place: 'kindergarten', why: 'study' }
  if (activityEn === 'At school') return { at: 'place', place: age < 6 ? 'kindergarten' : 'classroom', why: 'study' }
  if (activityEn === 'Studying') return { at: 'place', place: 'campus', why: 'study' }
  if (activityEn === 'Running a business') {
    const p: PlaceKind | null = businessKind === 'cafe' ? 'cafe' : businessKind === 'online' ? 'office' : businessKind === 'construction' ? 'construction' : businessKind === 'camp' ? null : 'shop'
    return p ? { at: 'place', place: p, why: 'work' } : { at: 'home', moment: null }
  }
  if (activityEn === 'Working' && occupationEn) {
    const o = OCCUPATIONS.find((x) => x.name.en === occupationEn)
    const p = o ? (OCC_PLACE[o.id] ?? SECTOR_PLACE[o.sector]) : null
    if (p) return { at: 'place', place: p, why: 'work' }
  }
  return { at: 'home', moment: null }
}

/** People in a place scene: the character with classmates, pupils or colleagues (generic, seeded). */
export function placePeople(ch: Character, place: PlaceKind, age: number, occupationEn: string | undefined, kin: Kinship, now: number): Member[] {
  const iso = ch.identity.birthplace.countryIso
  const meSeed = ART.hash(`${ch.seed}|me`)
  const me: Member = { ...ART.lookFor(iso, meSeed), stage: stageOf(age), gender: ch.identity.gender === 'female' ? 'female' : 'male', seed: meSeed, me: true }
  const other = (i: number, st: Stage): Member => {
    const seed = ART.hash(`${ch.seed}|${place}|${age}|${i}`)
    return { ...ART.lookFor(iso, seed), stage: st, gender: seed % 2 ? 'female' : 'male', seed }
  }
  if (place === 'hospital') {
    // Beside the bed: the family member it is about (youngest child or a parent), or a nurse.
    const kid = [...kin.kids].filter((k) => k.alive).sort((a, b) => a.age - b.age)[0]
    if (kid) { const k = kinAt(kid, now, age); if (k) { const seed = ART.hash(`${ch.seed}|${k.role}|${k.name}`); return [me, { ...ART.lookFor(iso, seed), stage: stageOf(k.age), gender: k.role === 'daughter' ? 'female' : 'male', seed }] } }
    return [me, other(1, 'adult')]
  }
  if (place === 'ger-inside' || place === 'flat-inside') return familyAt(ch, kin, now, age).members
  if (place === 'summer-camp') return familyAt(ch, kin, now, age).members.filter((m) => m.role === 'me' || m.role === 'brother' || m.role === 'sister' || m.kind === 'pet')
  if (place === 'playground' || place === 'schoolyard') return [other(1, stageOf(age)), me, other(2, stageOf(age))]
  const teacher = place === 'classroom' && age >= 18
  if (teacher || (place === 'campus' && occupationEn)) return [me, other(1, place === 'campus' ? 'adult' : 'kid'), other(2, 'kid'), other(3, 'kid')].slice(0, teacher ? 4 : 3)
  if (place === 'kindergarten' || place === 'classroom') return [other(1, stageOf(age)), me, other(2, stageOf(age))]
  return [me, other(1, age < 60 ? 'adult' : 'elder'), ...(place === 'office' || place === 'campus' ? [other(2, 'adult')] : [])]
}

const placeCache = new Map<string, Buf>()
export function drawPlace(place: PlaceKind, seed: number, night: boolean, winter: boolean, members: Member[], w = SCENE.w, h = SCENE.h, opts: PlaceOpts = {}): Buf {
  if (place === 'summer-camp') winter = false
  const outdoor = place === 'campus' || place === 'mine' || place === 'construction' || place === 'playground' || place === 'schoolyard' || place === 'summer-camp'
  const key = `${place}|${seed}|${night}|${winter}|${JSON.stringify(opts)}`
  let bg = placeCache.get(key)
  let ground = outdoor ? h - 13 : h - 11
  if (!bg) {
    const p = ART.place({ kind: place, seed, night, winter, w, h, ...opts })
    bg = p.buf
    ground = p.ground
    if (placeCache.size > 40) placeCache.clear()
    placeCache.set(key, bg)
  }
  const out = new P.Buf(w, h)
  out.px.set(bg.px)
  const width = members.reduce((a, m) => a + memberWidth(m), 0)
  const start = place === 'ger-inside' || place === 'flat-inside' ? 104 : place === 'summer-camp' ? 82 : Math.round(w * 0.5)
  ART.family(out, ground, Math.min(start, w - width - 8), members)
  return out
}


// ——— Roadmap Phase 2: childhood (0–12) moves between several places instead of one home backdrop ———

/** What a child's year scene depends on: the kind of home, the country and whether they go to kindergarten or school. */
export interface KidCtx { home: SceneKind; mn: boolean; atSchool: boolean }

type Spot = { at: 'home' } | { at: 'place'; place: PlaceKind; opts?: PlaceOpts }
const spotKey = (s: Spot) => (s.at === 'home' ? 'home' : s.place)

function inside(k: KidCtx): Spot {
  return k.home === 'ger-steppe' || k.home === 'ger-district' ? { at: 'place', place: 'ger-inside' } : { at: 'place', place: 'flat-inside', opts: { rug: k.mn } }
}

/** The places a child can be seen in at this age, given the home and circumstances. */
export function childPool(age: number, k: KidCtx): Spot[] {
  const home: Spot = { at: 'home' }
  const play: Spot = { at: 'place', place: 'playground', opts: { ger: k.home === 'ger-district' } }
  const summer: Spot = { at: 'place', place: 'summer-camp' }
  const out: Spot[] = [home, inside(k)]
  if (age < 3) return out
  if (k.home !== 'ger-steppe') out.push(play)
  if (k.mn) out.push(summer)
  if (k.atSchool) {
    if (age < 6) out.push({ at: 'place', place: 'kindergarten' })
    else out.push({ at: 'place', place: 'classroom' }, { at: 'place', place: 'schoolyard', opts: { mn: k.mn } })
  }
  return out
}

function poolPick(seed: string, age: number, k: KidCtx): Spot {
  const pool = childPool(age, k)
  const prev = age > 0 ? spotKey(poolPick(seed, age - 1, k)) : ''
  const opts = pool.filter((s) => spotKey(s) !== prev)
  return opts[ART.hash(`${seed}|kid|${age}`) % opts.length]
}

/** A child's scene for one year: a big event picks its place, otherwise a seeded pick that never repeats last year's. */
export function childScene(seed: string, events: Pick<EventRecord, 'id'>[], age: number, k: KidCtx): YearScene {
  const has = (...ids: string[]) => events.some((e) => ids.includes(e.id))
  const place = (p: PlaceKind, opts?: PlaceOpts): YearScene => ({ at: 'place', place: p, why: 'child', opts })
  if (has('school-start') && age >= 5) return place('schoolyard', { first: true, mn: k.mn })
  if (k.mn && has('grandparents-summer', 'naadam-race')) return place('summer-camp')
  if (has('best-friend') && k.home !== 'ger-steppe') return place('playground', { ger: k.home === 'ger-district' })
  if (has('sibling-born', 'pet', 'early-memory')) { const s = inside(k); return s.at === 'place' ? place(s.place, s.opts) : { at: 'home', moment: null } }
  const s = poolPick(seed, age, k)
  return s.at === 'home' ? { at: 'home', moment: null } : place(s.place, s.opts)
}

/** The child context for a life at an age (home kind from where they lived that year). */
export function kidCtxOf(life: Life, age: number, activityEn: string): KidCtx {
  const ch = life.character
  const iso = ch.identity.birthplace.countryIso
  const { settlement, housing } = settlementAt(life, age)
  return { home: homeKind(iso, settlement, housing), mn: iso === 'MNG', atSchool: activityEn === 'At school' || (activityEn === 'Early childhood' && age >= 3) }
}
