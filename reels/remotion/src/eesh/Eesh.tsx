// ЭЕШ Reel: 13 scenes, 1080x1920, 30 fps. Scene lengths come from public/voice/NN.mp3 when they exist, else the planned times.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AbsoluteFill, Audio, Img, getRemotionEnvironment, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, Easing, CalculateMetadataFunction } from 'remotion'
import { ThreeCanvas } from '@remotion/three'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
// @ts-expect-error plain JS kit
import { makeStage } from './kit.js'
// @ts-expect-error plain JS scenes
import { S1, S2, S3, S4, S5, S6, setNow } from './scenes.js'
// @ts-expect-error plain JS scenes
import { S7, S8, S9, S10, S11, S12A, S12B } from './scenes2.js'

export const FPS = 30
export const SLOW = 1.6 // user: planned times felt 2x too fast, then half speed felt 1.25x too slow
export const FONT = "'EeshFont', sans-serif"
// Text stays inside x 0..850 (right 230 px clear) and y 230..1440.
export const SAFE_CX = 425, SAFE_W = 790

type Scene = { secs: number; vo: string; world?: { stage: object; make: (st: unknown, dur: number, k?: number) => (t: number) => void } }
export const SCENES: Scene[] = [
  { secs: 2, vo: 'Чи Тэмүүлэн болж төрлөө.', world: S1 },
  { secs: 1.5, vo: 'Зургаатай. Сургуульд орлоо.', world: S2 },
  { secs: 1.5, vo: 'Арван хоёр. Тоглоод л өнгөрлөө.', world: S3 },
  { secs: 2, vo: 'Арван долоо. Аав ээж давтлагад төллөө.', world: S4 },
  { secs: 1.5, vo: 'ЭЕШ-ийн өдөр.', world: S5 },
  { secs: 1.5, vo: 'Чи уналаа.', world: S6 },
  { secs: 2, vo: 'Хүү минь... хэдэн оноо вэ?', world: S7 },
  { secs: 3, vo: 'Найзууд чинь тэнцсэн.', world: S8 },
  { secs: 3, vo: 'Хэлний бэлтгэл үү? Дахин ЭЕШ өгөх үү?', world: S9 },
  { secs: 5, vo: 'А. Аав зээл авлаа. Өдөр хичээл, шөнө аяга угаана.', world: S10 },
  { secs: 5, vo: 'Б. Чи үлдлээ. Найзуудын стори харангаа давтана.', world: S11 },
  { secs: 4, vo: 'Нэг хүү. Хоёр амьдрал. Чи алийг нь сонгох вэ?' },
  { secs: 3, vo: 'Ван ин три эм. А юу, Б юу? Коммент бич.' },
]

type Props = { durs: number[]; hasVoice: boolean[] } // frames per scene; which scenes have public/voice/NN.mp3
export const defaultProps: Props = { durs: SCENES.map((s) => Math.round(s.secs * SLOW * FPS)), hasVoice: SCENES.map(() => false) }
export const total = (p: Props) => p.durs.reduce((a, b) => a + b, 0)

/** Scene = max(voice + 0.35 s, planned × SLOW): voice always fits, pace never faster than the user OK'd. */
export const calcEesh: CalculateMetadataFunction<Props> = async () => {
  const got = await Promise.all(SCENES.map(async (s, i) => {
    try {
      const sec = await getAudioDurationInSeconds(staticFile(`voice/${String(i + 1).padStart(2, '0')}.mp3`))
      return [Math.round(Math.max(sec + 0.35, s.secs * SLOW) * FPS), true] as const
    } catch (_e) { return [Math.round(s.secs * SLOW * FPS), false] as const }
  }))
  const durs = got.map((g) => g[0])
  return { durationInFrames: durs.reduce((a, b) => a + b, 0), props: { durs, hasVoice: got.map((g) => g[1]) } }
}

export const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'))
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const R: Record<string, string> = {
      latin: 'U+0000-00FF,U+2000-206F,U+20AE',
      cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
      'cyrillic-ext': 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F',
    }
    Promise.all(Object.entries(R).map(([sub, range]) => {
      const f = new FontFace('EeshFont', `url(${staticFile(`fonts/eesh/rubik-${sub}-800-normal.woff2`)})`, { weight: '900', unicodeRange: range })
      document.fonts.add(f); return f.load()
    })).then(() => document.fonts.ready).finally(() => { setOk(true); continueRender(h) })
  }, [h])
  return ok
}

// ------------------------------------------------------------ 3D world: the kit renders through @remotion/three's renderer, with its own soft-light post pass
const Inner: React.FC<{ world: NonNullable<Scene['world']>; t: number; dur: number; k: number }> = ({ world, t, dur, k }) => {
  const { gl, invalidate } = useThree()
  const r = useMemo(() => {
    const stage = makeStage(gl, world.stage)
    // cinematic light: low warm key from the side, dim cool fill, strong cool rim from behind, graded in the post pass
    stage.hemi.intensity *= 0.42; stage.hemi.color.set('#cfe0ff'); stage.sun.intensity *= 1.35; stage.sun.color.set('#ffcf98'); stage.scene.environmentIntensity *= 0.45
    stage.sun.position.set(-26, 20, 12); Object.assign(stage.sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -26 }); stage.sun.shadow.camera.updateProjectionMatrix()
    const rim = new THREE.DirectionalLight('#9cc4ff', 1.6); rim.position.set(10, 12, -24); stage.scene.add(rim)
    stage.final.uniforms.grade.value = 1
    if (!getRemotionEnvironment().isRendering) { stage.sun.shadow.mapSize.set(1024, 1024); stage.ao.enabled = false } // lighter preview in Studio; the MP4 keeps AO
    return { stage, draw: world.make(stage, dur, k) }
  }, [gl, world, dur, k])
  const tRef = useRef(t); tRef.current = t
  const kRef = useRef(k); kRef.current = k
  useEffect(() => { invalidate() }, [t, invalidate]) // Studio: draw only when the frame changes, not 60x a second
  useFrame(() => { r.stage.final.uniforms.seed.value = Math.floor(tRef.current * 30) % 97; setNow(tRef.current, kRef.current); r.draw(tRef.current); r.stage.render() }, 1)
  return null
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const World: React.FC<{ world: NonNullable<Scene['world']>; dur: number; k: number; style?: React.CSSProperties }> = ({ world, dur, k, style }) => {
  const f = useCurrentFrame(), n = Math.round(dur * FPS)
  // whip-pan cut: the last 3 frames fly out to the left with a smear, the first 3 fly in from the right
  const out = clamp01((f - (n - 4)) / 3), inn = clamp01(1 - f / 3), sw = out * out - inn * inn
  const whip: React.CSSProperties = sw === 0 ? {} : { transform: `translateX(${-sw * 160}px) scaleX(${1 + Math.abs(sw) * 0.06})`, filter: `${style?.filter ?? ''} blur(${Math.abs(sw) * 16}px)` }
  return (
    <ThreeCanvas width={1080} height={1920} flat linear frameloop="demand" gl={{ antialias: false, preserveDrawingBuffer: true }} style={{ ...style, ...whip }}>
      <Inner world={world} t={f * k / FPS} dur={dur * k} k={k} />
    </ThreeCanvas>
  )
}

// ------------------------------------------------------------ captions: a few words at a time, timed by length across the scene
const chunks = (text: string) => {
  const out: string[] = []
  for (const w of text.split(' ')) { const last = out[out.length - 1]; if (last && ((last + ' ' + w).length <= 15 || w.length <= 3) && !/[.?!]$/.test(last)) out[out.length - 1] = last + ' ' + w; else out.push(w) }
  return out
}
export const OUTLINE: React.CSSProperties = { color: '#fff', WebkitTextStroke: '13px #111', paintOrder: 'stroke fill', fontFamily: FONT, fontWeight: 900 }
export const Caption: React.FC<{ text: string; frames: number }> = ({ text, frames }) => {
  const f = useCurrentFrame(), cs = chunks(text), w = cs.map((c) => c.length + 4), sum = w.reduce((a, b) => a + b, 0)
  let acc = 0, i = 0
  for (; i < cs.length - 1; i++) { acc += w[i] / sum * frames; if (f < acc) break }
  const start = cs.slice(0, i).reduce((a, _, j) => a + w[j] / sum * frames, 0)
  const pop = interpolate(f - start, [0, 4, 7], [0.7, 1.08, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' })
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - SAFE_W / 2, width: SAFE_W, top: 1130, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ ...OUTLINE, fontSize: Math.min(78, SAFE_W / (0.66 * cs[i].length)), whiteSpace: 'nowrap', lineHeight: 1.05, textAlign: 'center', transform: `scale(${pop})` }}>{cs[i]}</div>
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

export const Flash: React.FC<{ at: number; k: number; len?: number; color?: string }> = ({ at, k, len = 6, color = '#fff' }) => {
  const f = useCurrentFrame() * k
  const o = interpolate(f, [at, at + 1, at + len], [0, 0.9, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <AbsoluteFill style={{ background: color, opacity: o }} />
}

export const Fail: React.FC<{ k: number }> = ({ k }) => {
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


// ------------------------------------------------------------ 9: the two choice cards
const Choice: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame() * k
  const card = (i: number, letter: string, text: string, color: string) => {
    const at = 6 + i * 22, s = interpolate(f - at, [0, 6, 10], [0.6, 1.06, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    const pick = Math.sin(f / 30 * 2.2) * (i ? -1 : 1) > 0.3 // glows with the side he looks at
    return (
      <div style={{ position: 'absolute', left: 40, width: 770, top: 250 + i * 250, height: 210, borderRadius: 36, background: '#fff', border: `8px solid ${pick ? color : '#111'}`, boxShadow: `0 12px 0 #111${pick ? `, 0 0 50px ${color}` : ''}`, display: 'flex', alignItems: 'center', gap: 28, padding: '0 30px', transform: `scale(${s})`, opacity: f > at ? 1 : 0 }}>
        <div style={{ width: 130, height: 130, borderRadius: 30, background: color, color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{letter}</div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 54, lineHeight: 1.05, color: '#111' }}>{text}</div>
      </div>
    )
  }
  return <>{card(0, 'А', 'Хэлний бэлтгэл', '#2f7be0')}{card(1, 'Б', 'Дахин ЭЕШ өгөх', '#e8392f')}</>
}

// ------------------------------------------------------------ 12: split screen, two lives side by side
const Split: React.FC<{ dur: number; k: number }> = ({ dur, k }) => (
  <>
    <World world={S12A} dur={dur} k={k} style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 50% 0 0)', filter: 'saturate(1.08)' }} />
    <World world={S12B} dur={dur} k={k} style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 0 0 50%)', filter: 'saturate(1.08)' }} />
    <div style={{ position: 'absolute', left: 536, top: 0, width: 8, height: 1920, background: '#fff', boxShadow: '0 0 30px rgba(0,0,0,.6)' }} />
    {(['А', 'Б'] as const).map((l, i) => (
      <div key={l} style={{ position: 'absolute', top: 260, left: i ? 570 : 380, width: 130, height: 130, borderRadius: 30, background: i ? '#e8392f' : '#2f7be0', border: '6px solid #111', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 90, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{l}</div>
    ))}
  </>
)

// ------------------------------------------------------------ 13: end card
export const EndCard: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame() * k
  const pop = (at: number) => interpolate(f - at, [0, 6, 10], [0.5, 1.08, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 40% 40%, #23263a 0%, #0c0d12 75%)' }}>
      <Img src={staticFile('logo.png')} style={{ position: 'absolute', left: SAFE_CX - 260, top: 260, width: 520, height: 520, transform: `scale(${pop(0)})` }} />
      <div style={{ position: 'absolute', left: SAFE_CX - 260, width: 520, top: 790, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 44, color: '#e09a62', opacity: f > 8 ? 1 : 0 }}>линк bio-д</div>
      <div style={{ position: 'absolute', left: SAFE_CX - 380, width: 760, top: 880, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 210, lineHeight: 1, transform: `scale(${pop(12)})` }}>
        <span style={{ color: '#4b93ff' }}>А</span><span style={{ color: '#fff' }}> / </span><span style={{ color: '#ff4b4b' }}>Б</span>
      </div>
    </AbsoluteFill>
  )
}


// ------------------------------------------------------------ 11: friends' story on his phone (B path, 1.5-3 s planned)
const StoryPhone: React.FC<{ k: number }> = ({ k }) => {
  const t = useCurrentFrame() * k / FPS
  if (t < 1.5 || t >= 3) return null
  const u = (t - 1.5) / 1.5, rise = interpolate(u, [0, 0.15], [80, 0], { extrapolateRight: 'clamp' })
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - 170, top: 240 + rise, width: 340, height: 620, borderRadius: 54, background: '#111', padding: 14, boxShadow: '0 30px 80px rgba(0,0,0,.6)' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 42, overflow: 'hidden', background: 'linear-gradient(170deg, #ff7eb3 0%, #7c4dff 55%, #1d1b4a 100%)' }}>
        <div style={{ position: 'absolute', top: 18, left: 16, right: 16, display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,.35)' }}><div style={{ width: `${clamp01(u * 3 - i) * 100}%`, height: 6, borderRadius: 3, background: '#fff' }} /></div>)}
        </div>
        <div style={{ position: 'absolute', top: 40, left: 18, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT, fontWeight: 900, fontSize: 30, color: '#fff' }}>
          <div style={{ width: 54, height: 54, borderRadius: 27, background: '#ffc928', border: '4px solid #fff' }} />{['Болд', 'Сараа', 'Тэмүүжин'][Math.min(2, Math.floor(u * 3))]}
        </div>
        <div style={{ position: 'absolute', top: 200, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 54, color: '#fff', lineHeight: 1.1 }}>{['Гадаад ✈', 'Анхны өдөр', 'Шинэ найзууд'][Math.min(2, Math.floor(u * 3))]}</div>
        <div style={{ position: 'absolute', bottom: 40, left: 30, right: 30, height: 160, borderRadius: 24, background: 'rgba(255,255,255,.18)' }} />
      </div>
    </div>
  )
}

const Placeholder: React.FC<{ n: number }> = ({ n }) => (
  <AbsoluteFill style={{ background: '#1c2030', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ ...OUTLINE, WebkitTextStroke: '0', fontSize: 60, opacity: 0.5, marginRight: 230 }}>Үзэгдэл {n} · удахгүй</div>
  </AbsoluteFill>
)

export const Eesh: React.FC<Props> = ({ durs, hasVoice }) => {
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
            {i === 11 ? <Split dur={durs[i] / FPS} k={k} /> : i === 12 ? <EndCard k={k} /> : s.world ? <World world={s.world} dur={durs[i] / FPS} k={k} style={{ filter: i === 5 ? 'saturate(.25) contrast(1.1)' : 'saturate(1.08)' }} /> : <Placeholder n={i + 1} />}
            {i === 0 && <Sequence durationInFrames={Math.ceil(16 / k)}><StartScreen k={k} /></Sequence>}
            {i === 0 && <Flash at={14} len={8} k={k} />}
            {i === 5 && <Fail k={k} />}
            {i === 8 && <Choice k={k} />}
            {i === 10 && <StoryPhone k={k} />}
            <Caption text={s.vo} frames={durs[i]} />
            {hasVoice?.[i] && <Audio src={staticFile(`voice/${String(i + 1).padStart(2, '0')}.mp3`)} />}
            <Sfx i={i} k={k} dur={durs[i]} />
          </Sequence>
        )
      })}
      <Music durs={durs} />
    </AbsoluteFill>
  )
}

// ------------------------------------------------------------ sound: original music and SFX made by eesh_audio.py (synthesized, no third-party audio)
export const fx = (name: string) => staticFile(`eesh/${name}.wav`)
export const At: React.FC<{ f: number; src: string; vol?: number }> = ({ f, src, vol = 1 }) => <Sequence from={Math.max(0, Math.round(f))} durationInFrames={90}><Audio src={src} volume={vol} /></Sequence>
const Sfx: React.FC<{ i: number; k: number; dur: number }> = ({ i, k, dur }) => {
  const f = (planned: number) => planned * FPS / k // planned seconds -> frames in this scene
  if (i === 0) return <><At f={0} src={fx('click')} vol={0.8} /><At f={f(0.5)} src={fx('pop')} vol={0.5} /></>
  if (i === 4) return <>{Array.from({ length: Math.ceil(dur * k / FPS) }, (_, s) => <At key={s} f={f(s)} src={fx('tick')} vol={0.6} />)}</>
  if (i === 5) return <At f={7 / k} src={fx('hit')} vol={0.9} />
  if (i === 8) return <><At f={6 / k} src={fx('whoosh')} vol={0.5} /><At f={28 / k} src={fx('whoosh')} vol={0.5} /></>
  if (i === 11) return <At f={0} src={fx('whoosh')} vol={0.5} />
  if (i === 12) return <At f={0} src={fx('pop')} vol={0.5} />
  return null
}
const Music: React.FC<{ durs: number[] }> = ({ durs }) => {
  const a = durs.slice(0, 5).reduce((x, y) => x + y, 0), b = a + durs[5], end = durs.reduce((x, y) => x + y, 0)
  const fade = (len: number, inn = 10, out = 20) => (f: number) => 0.16 * Math.min(1, f / inn, (len - f) / out)
  return (
    <>
      <Sequence durationInFrames={a} name="music 1"><Audio loop src={fx('music1_synth')} volume={fade(a, 1, 8)} /></Sequence>
      {/* scene 6 is silent apart from the FAIL hit */}
      <Sequence from={b} durationInFrames={end - b} name="music 2"><Audio loop src={fx('music2_synth')} volume={fade(end - b, 30, 45)} /></Sequence>
    </>
  )
}
