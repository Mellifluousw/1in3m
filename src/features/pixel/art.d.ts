/* eslint-disable @typescript-eslint/no-explicit-any */
export type Buf = { w: number; h: number; px: Uint32Array; sprite: (s: Buf, x: number, y: number) => void }
export type Member = { stage?: 'baby' | 'kid' | 'teen' | 'adult' | 'elder'; gender?: 'female' | 'male'; seed: number; skin?: string; hair?: string; deel?: number; cane?: boolean; me?: boolean; kind?: 'pet'; pet?: 'dog' | 'cat' | 'horse' }
export type MomentKind = 'wedding' | 'graduation' | 'newborn' | 'abroad' | 'business' | 'retire' | 'study' | 'home'
export type SceneKind = 'ger-steppe' | 'ger-district' | 'apartment' | 'house' | 'rural-house' | 'city'
export type PlaceKind = 'kindergarten' | 'classroom' | 'office' | 'hospital' | 'shop' | 'workshop' | 'studio' | 'cafe' | 'campus' | 'mine' | 'construction' | 'playground' | 'schoolyard' | 'summer-camp' | 'ger-inside' | 'flat-inside'
export interface Art {
  person(o: Member): Buf
  pet(kind: 'dog' | 'cat' | 'horse', seed: number): Buf
  scene(o: { kind: SceneKind | 'none'; seed: number; night?: boolean; winter?: boolean; w?: number; h?: number; homeX?: number; horse?: boolean }): { buf: Buf; ground: number }
  place(o: { kind: PlaceKind; seed: number; night?: boolean; winter?: boolean; w?: number; h?: number; ger?: boolean; rug?: boolean; first?: boolean; mn?: boolean }): { buf: Buf; ground: number }
  family(b: Buf, ground: number, x0: number, members: Member[]): number
  portrait(o: Member): Buf
  moment(b: Buf, kind: MomentKind, ground: number, seed: number, night?: boolean): Buf
  lookFor(iso: string, seed: number): { skin: string; hair: string }
  hash(s: string): number
}
declare function make(P: any): Art
export default make
