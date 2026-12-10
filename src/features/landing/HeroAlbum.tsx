import { m as motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import type { Buf, Member } from '../pixel/art.js'

/**
 * The hero picture: four snapshots of one made-up life, taped into the page like an album —
 * the birth at home, the first school day, the wedding and old age. Drawn with the same pixel
 * kit as the simulator, so the landing page shows what a life here really looks like.
 */

type Snap = { w: number; h: number; draw: (px: Px) => Buf }

const W = 120, H = 84
const look = (px: Px, seed: number) => px.ART.lookFor('MNG', seed)
const person = (px: Px, seed: number, o: Partial<Member>): Member => ({ ...look(px, seed), seed, ...o })

const SNAPS: Snap[] = [
  {
    w: W, h: H,
    draw: (px) => px.drawScene('apartment', 11, false, true, [
      person(px, 21, { stage: 'adult', gender: 'male' }),
      person(px, 22, { stage: 'adult', gender: 'female' }),
      person(px, 7, { stage: 'baby', me: true }),
    ], W, H, false, { kind: 'newborn', seed: 3 }),
  },
  {
    w: W, h: H,
    draw: (px) => px.drawPlace('schoolyard', 5, false, false, [
      person(px, 7, { stage: 'kid', gender: 'female', me: true }),
      person(px, 22, { stage: 'adult', gender: 'female' }),
    ], W, H, { first: true, mn: true }),
  },
  {
    w: W, h: H,
    draw: (px) => px.drawScene('ger-steppe', 8, false, false, [
      person(px, 7, { stage: 'adult', gender: 'female', me: true, deel: 2 }),
      person(px, 40, { stage: 'adult', gender: 'male', deel: 1 }),
      person(px, 22, { stage: 'adult', gender: 'female', deel: 3 }),
    ], W, H, true, { kind: 'wedding', seed: 9 }),
  },
  {
    w: W, h: H,
    draw: (px) => px.drawScene('ger-district', 14, true, true, [
      person(px, 7, { stage: 'elder', gender: 'female', me: true, cane: true }),
      person(px, 40, { stage: 'elder', gender: 'male' }),
      person(px, 61, { stage: 'adult', gender: 'male' }),
    ], W, H),
  },
]

/** Where each photo sits in the collage (desktop), and its tilt. */
const LAYOUT = [
  { cls: 'lg:left-[0%] lg:top-[3%]', rot: -4 },
  { cls: 'lg:left-[49%] lg:top-[0%]', rot: 3 },
  { cls: 'lg:left-[5%] lg:top-[50%]', rot: 2.5 },
  { cls: 'lg:left-[50%] lg:top-[46%]', rot: -3 },
]

type Px = typeof import('../pixel/pixel')

function Photo({ px, buf, caption, rot, index, cls }: { px: Px | null; buf: Buf | null; caption: string; rot: number; index: number; cls: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => { if (px && buf && ref.current) px.paint(ref.current, buf) }, [px, buf])
  const enter = reduce
    ? {}
    : {
        initial: { opacity: 0, y: -28, rotate: rot * 2.5, scale: 1.04 },
        animate: { opacity: 1, y: 0, rotate: rot, scale: 1 },
        transition: { delay: 0.35 + index * 0.22, duration: 0.9, ease: [0.22, 1, 0.36, 1] as const },
      }
  return (
    <motion.figure
      {...enter}
      style={reduce ? { rotate: `${rot}deg` } : undefined}
      className={`relative bg-coal p-2.5 pb-1 shadow-[0_1px_0_color-mix(in_oklab,var(--color-paper)_10%,transparent),0_14px_30px_-18px_color-mix(in_oklab,var(--color-paper)_55%,transparent)] lg:absolute lg:w-[50%] ${cls}`}
    >
      <span className="tape -top-3 left-1/2 -translate-x-1/2" style={{ rotate: `${-rot * 1.4}deg` }} aria-hidden="true" />
      <canvas ref={ref} aria-hidden="true" className="block aspect-[120/84] h-auto w-full bg-line" style={{ imageRendering: 'pixelated' }} />
      <figcaption className="hand px-1 pt-1.5 pb-2 text-[1.2rem] leading-[1.05] text-paper/85 sm:text-[1.4rem]">{caption}</figcaption>
    </motion.figure>
  )
}

export function HeroAlbum() {
  const { t } = useI18n()
  const [px, setPx] = useState<Px | null>(null)
  const [bufs, setBufs] = useState<(Buf | null)[]>(SNAPS.map(() => null))
  useEffect(() => {
    let live = true
    void import('../pixel/pixel').then((m) => { if (live) { setPx(m); setBufs(SNAPS.map((s) => s.draw(m))) } })
    return () => { live = false }
  }, [])
  return (
    <div role="group" aria-label={t.hero.albumLabel} className="relative">
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 pt-4 sm:gap-x-8 lg:block lg:aspect-[1/0.92] lg:pt-0">
        {SNAPS.map((_, i) => (
          <Photo key={i} px={px} index={i} buf={bufs[i]} caption={t.hero.album[i]} rot={LAYOUT[i].rot} cls={LAYOUT[i].cls} />
        ))}
      </div>
    </div>
  )
}

/** A wide pixel postcard for a landing card; drawn after the pixel kit loads. */
export function PixelPostcard({ draw, w, h }: { draw: (px: Px) => Buf; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true
    void import('../pixel/pixel').then((m) => { if (live && ref.current) m.paint(ref.current, draw(m)) })
    return () => { live = false }
  }, [draw])
  return <canvas ref={ref} width={w} height={h} aria-hidden="true" className="block h-full w-full bg-line object-cover" style={{ imageRendering: 'pixelated' }} />
}

export const STEPPE_CARD = (px: Px) => px.drawScene('ger-steppe', 31, false, false, [
  person(px, 51, { stage: 'adult', gender: 'male', deel: 1 }),
  person(px, 52, { stage: 'adult', gender: 'female', deel: 2 }),
  person(px, 53, { stage: 'kid', gender: 'male' }),
  { kind: 'pet', pet: 'dog', seed: 4 },
], 192, 108, true)

export const CITY_CARD = (px: Px) => px.drawScene('city', 17, true, false, [
  { ...px.ART.lookFor('KOR', 71), seed: 71, stage: 'adult', gender: 'female' },
  { ...px.ART.lookFor('NOR', 72), seed: 72, stage: 'adult', gender: 'male' },
  { ...px.ART.lookFor('BRA', 73), seed: 73, stage: 'teen', gender: 'female' },
], 192, 108)
