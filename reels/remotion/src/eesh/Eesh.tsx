// ЭЕШ Reel: 13 scenes, 1080x1920, 30 fps. Scene lengths come from public/voice/NN.mp3 when they exist, else the planned times.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AbsoluteFill, Img, getRemotionEnvironment, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, Easing, CalculateMetadataFunction } from 'remotion'
import { ThreeCanvas } from '@remotion/three'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
// @ts-expect-error plain JS kit
import { makeStage } from './kit.js'
// @ts-expect-error plain JS scenes
import { S1, S2, S3, S4, S5, S6 } from './scenes.js'

export const FPS = 30
export const SLOW = 2 // user: planned times felt like 2x speed, so every scene plays at half speed
const FONT = "'MontserratX', sans-serif"
// Text stays inside x 0..850 (right 230 px clear) and y 230..1440.
const SAFE_CX = 425, SAFE_W = 790

type Scene = { secs: number; vo: string; world?: { stage: object; make: (st: unknown, dur: number) => (t: number) => void } }
export const SCENES: Scene[] = [
  { secs: 2, vo: 'Чи Тэмүүлэн болж төрлөө.', world: S1 },
  { secs: 1.5, vo: 'Зургаатай. Сургуульд орлоо.', world: S2 },
  { secs: 1.5, vo: 'Арван хоёр. Тоглоод л өнгөрлөө.', world: S3 },
  { secs: 2, vo: 'Арван долоо. Аав ээж давтлагад төллөө.', world: S4 },
  { secs: 1.5, vo: 'ЭЕШ-ийн өдөр.', world: S5 },
  { secs: 1.5, vo: 'Чи уналаа.', world: S6 },
  { secs: 2, vo: 'Хүү минь... хэдэн оноо вэ?' },
  { secs: 3, vo: 'Найзууд чинь тэнцсэн.' },
  { secs: 3, vo: 'Солонгост хэлний бэлтгэл үү? Дахин ЭЕШ өгөх үү?' },
  { secs: 5, vo: 'А. Аав зээл авлаа. Өдөр хичээл, шөнө аяга угаана.' },
  { secs: 5, vo: 'Б. Чи үлдлээ. Найзуудын стори харангаа давтана.' },
  { secs: 4, vo: 'Нэг хүү. Хоёр амьдрал. Чи алийг нь сонгох вэ?' },
  { secs: 3, vo: 'Ван ин три эм. А юу, Б юу? Коммент бич.' },
]

type Props = { durs: number[] } // frames per scene
export const defaultProps: Props = { durs: SCENES.map((s) => Math.round(s.secs * SLOW * FPS)) }
export const total = (p: Props) => p.durs.reduce((a, b) => a + b, 0)

/** Fit each scene to its voice file (+0.15 s breath) when public/voice/NN.mp3 exists. */
export const calcEesh: CalculateMetadataFunction<Props> = async () => {
  const durs = await Promise.all(SCENES.map(async (s, i) => {
    try {
      const sec = await getAudioDurationInSeconds(staticFile(`voice/${String(i + 1).padStart(2, '0')}.mp3`))
      return Math.round((sec + 0.15) * FPS)
    } catch (_e) { return Math.round(s.secs * SLOW * FPS) }
  }))
  return { durationInFrames: durs.reduce((a, b) => a + b, 0), props: { durs } }
}

const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'))
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const R: Record<string, string> = {
      latin: 'U+0000-00FF,U+2000-206F,U+20AE',
      cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
      'cyrillic-ext': 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F',
    }
    Promise.all(Object.entries(R).map(([sub, range]) => {
      const f = new FontFace('MontserratX', `url(${staticFile(`fonts/eesh/montserrat-${sub}-900-normal.woff2`)})`, { weight: '900', unicodeRange: range })
      document.fonts.add(f); return f.load()
    })).then(() => document.fonts.ready).finally(() => { setOk(true); continueRender(h) })
  }, [h])
  return ok
}

// ------------------------------------------------------------ 3D world: the kit renders through @remotion/three's renderer, with its own soft-light post pass
const Inner: React.FC<{ world: NonNullable<Scene['world']>; t: number; dur: number }> = ({ world, t, dur }) => {
  const { gl, invalidate } = useThree()
  const r = useMemo(() => {
    const stage = makeStage(gl, world.stage)
    // softer fill + stronger warm key + cool rim from behind, for more shape on the blocks
    stage.hemi.intensity *= 0.6; stage.sun.intensity *= 1.25; stage.scene.environmentIntensity *= 0.6; stage.sun.position.set(-26, 26, 10); stage.sun.shadow.camera.left = -22; stage.sun.shadow.camera.right = 22; stage.sun.shadow.camera.top = 22; stage.sun.shadow.camera.bottom = -26; stage.sun.shadow.camera.updateProjectionMatrix(); stage.sun.color.set('#ffe6c4')
    const rim = new THREE.DirectionalLight('#cfe2ff', 1.1); rim.position.set(6, 14, -22); stage.scene.add(rim)
    if (!getRemotionEnvironment().isRendering) stage.sun.shadow.mapSize.set(1024, 1024) // lighter preview in Studio
    return { stage, draw: world.make(stage, dur) }
  }, [gl, world, dur])
  const tRef = useRef(t); tRef.current = t
  useEffect(() => { invalidate() }, [t, invalidate]) // Studio: draw only when the frame changes, not 60x a second
  useFrame(() => { r.draw(tRef.current); r.stage.render() }, 1)
  return null
}
const World: React.FC<{ world: NonNullable<Scene['world']>; dur: number; k: number; style?: React.CSSProperties }> = ({ world, dur, k, style }) => {
  const f = useCurrentFrame()
  return (
    <ThreeCanvas width={1080} height={1920} flat linear frameloop="demand" gl={{ antialias: false, preserveDrawingBuffer: true }} style={style}>
      <Inner world={world} t={f * k / FPS} dur={dur * k} />
    </ThreeCanvas>
  )
}

// ------------------------------------------------------------ captions: a few words at a time, timed by length across the scene
const chunks = (text: string) => {
  const out: string[] = []
  for (const w of text.split(' ')) { const last = out[out.length - 1]; if (last && (last + ' ' + w).length <= 15 && !/[.?!]$/.test(last)) out[out.length - 1] = last + ' ' + w; else out.push(w) }
  return out
}
const OUTLINE: React.CSSProperties = { color: '#fff', WebkitTextStroke: '18px #111', paintOrder: 'stroke fill', fontFamily: FONT, fontWeight: 900 }
const Caption: React.FC<{ text: string; frames: number }> = ({ text, frames }) => {
  const f = useCurrentFrame(), cs = chunks(text), w = cs.map((c) => c.length + 4), sum = w.reduce((a, b) => a + b, 0)
  let acc = 0, i = 0
  for (; i < cs.length - 1; i++) { acc += w[i] / sum * frames; if (f < acc) break }
  const start = cs.slice(0, i).reduce((a, _, j) => a + w[j] / sum * frames, 0)
  const pop = interpolate(f - start, [0, 4, 7], [0.7, 1.08, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' })
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - SAFE_W / 2, width: SAFE_W, top: 1130, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ ...OUTLINE, fontSize: Math.min(108, SAFE_W / (0.66 * cs[i].length)), whiteSpace: 'nowrap', lineHeight: 1.05, textAlign: 'center', transform: `scale(${pop})` }}>{cs[i]}</div>
    </div>
  )
}

// ------------------------------------------------------------ scene 1 opener: the game's start screen, the Born button already pressed on frame 0
const StartScreen: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame() * k
  const press = interpolate(f, [0, 6, 11], [0.9, 0.9, 1.04], { extrapolateRight: 'clamp' })
  const ring = interpolate(f, [0, 14], [0, 1], { extrapolateRight: 'clamp' })
  const out = interpolate(f, [12, 16], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: '#101114', opacity: out }}>
      <Img src={staticFile('logo.png')} style={{ position: 'absolute', left: SAFE_CX - 230, top: 440, width: 460, height: 460 }} />
      <div style={{ position: 'absolute', left: SAFE_CX - 300, width: 600, top: 940, height: 150, borderRadius: 75, background: f < 7 ? '#c57f4a' : '#e09a62', transform: `scale(${press})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 60, color: '#101114', boxShadow: f < 7 ? 'inset 0 8px 0 rgba(0,0,0,.25)' : '0 10px 0 #7a4a26' }}>Монголд төрөх</div>
      <div style={{ position: 'absolute', left: SAFE_CX + 250 - 70, top: 1075 - 70, width: 140, height: 140, borderRadius: 70, border: `8px solid rgba(255,255,255,${1 - ring})`, transform: `scale(${0.4 + ring * 1.6})` }} />
      <div style={{ position: 'absolute', left: SAFE_CX + 250 - 38, top: 1075 - 38, width: 76, height: 76, borderRadius: 38, background: 'rgba(255,255,255,.85)', transform: `translateY(${f < 6 ? 0 : (f - 6) * 6}px)`, opacity: f < 9 ? 1 : 0 }} />
    </AbsoluteFill>
  )
}

const Flash: React.FC<{ at: number; k: number; len?: number; color?: string }> = ({ at, k, len = 6, color = '#fff' }) => {
  const f = useCurrentFrame() * k
  const o = interpolate(f, [at, at + 1, at + len], [0, 0.9, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <AbsoluteFill style={{ background: color, opacity: o }} />
}

const Fail: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame() * k, hit = 7
  const s = interpolate(f, [hit - 4, hit], [3.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) })
  const o = interpolate(f, [hit - 4, hit - 2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const shake = f >= hit ? Math.exp(-(f - hit) / 4) * Math.sin((f - hit) * 2.4) * 18 : 0
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(200,20,20,0) 35%, rgba(140,0,0,.55) 100%)', opacity: f >= hit ? 1 : 0 }} />
      <div style={{ position: 'absolute', left: SAFE_CX - 380, width: 760, top: 300, textAlign: 'center', transform: `translateX(${shake}px) rotate(-7deg) scale(${s})`, opacity: o }}>
        <span style={{ display: 'inline-block', fontFamily: FONT, fontWeight: 900, fontSize: 250, lineHeight: 1, color: '#ff2a2a', WebkitTextStroke: '20px #111', paintOrder: 'stroke fill', padding: '10px 40px', border: '18px solid #ff2a2a', borderRadius: 30, background: 'rgba(17,17,17,.25)' }}>FAIL</span>
      </div>
    </>
  )
}

const Placeholder: React.FC<{ n: number }> = ({ n }) => (
  <AbsoluteFill style={{ background: '#1c2030', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ ...OUTLINE, WebkitTextStroke: '0', fontSize: 60, opacity: 0.5, marginRight: 230 }}>Үзэгдэл {n} · удахгүй</div>
  </AbsoluteFill>
)

export const Eesh: React.FC<Props> = ({ durs }) => {
  const ready = useFonts()
  if (!ready) return null
  let at = 0
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SCENES.map((s, i) => {
        const from = at; at += durs[i]
        const k = (s.secs * FPS) / durs[i] // animation clock: planned seconds stretched over the real scene length
        return (
          <Sequence key={i} from={from} durationInFrames={durs[i]} name={`${i + 1}. ${s.vo}`}>
            {s.world ? <World world={s.world} dur={durs[i] / FPS} k={k} style={{ filter: i === 5 ? 'saturate(.25) contrast(1.1)' : 'saturate(1.12) contrast(1.12) brightness(.97)' }} /> : <Placeholder n={i + 1} />}
            {i === 0 && <Sequence durationInFrames={Math.ceil(16 / k)}><StartScreen k={k} /></Sequence>}
            {i === 0 && <Flash at={14} len={8} k={k} />}
            {i === 5 && <Fail k={k} />}
            <Caption text={s.vo} frames={durs[i]} />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
