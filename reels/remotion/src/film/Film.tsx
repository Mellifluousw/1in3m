import React, { useEffect, useState } from 'react'
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, Easing, continueRender, delayRender } from 'remotion'
import { Aerial, Bus, City, Family, Graduation, Hill, LivesShot, Newborn, Running, Winter } from './shots'
import FONTS from './fontlist.json'

const C = { ink: '#101114', paper: '#f6f1e7', ember: '#e09a62', mist: '#b8b2a6' }
const SERIF = "'Lora', Georgia, serif"
const SANS = "'Montserrat', sans-serif"
const s = (sec: number) => Math.round(sec * 30)

/** Loads Lora + Montserrat (latin, cyrillic, cyrillic-ext for Ө and Ү) before the first frame renders. */
const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'))
  useEffect(() => {
    Promise.all(FONTS.map((f) => {
      const face = new FontFace(f.family, `url(${staticFile('fonts/fs/' + f.file)})`, { weight: f.weight, style: f.style, unicodeRange: f.range })
      document.fonts.add(face)
      return face.load()
    })).then(() => document.fonts.ready).then(() => continueRender(h), () => continueRender(h))
  }, [h])
}

// Shots: [start s, end s, component, kind, place tag]
type Shot = [number, number, React.FC, string?, string?]
export const SHOTS: Shot[] = [
  [0, 8.0, Aerial, undefined, 'Монгол · 2026 он'],
  [8.0, 11.0, Newborn, undefined, 'Архангай · 0 нас'],
  [11.0, 13.6, Running, undefined, 'Өвөрхангай · 7 нас'],
  [13.6, 17.0, City, undefined, 'Улаанбаатар · 4 нас'],
  [17.0, 20.4, Winter, undefined, 'Мөрөн · 9 нас'],
  [20.4, 25.0, Bus, undefined, 'Улаанбаатар · 23 нас'],
  [25.0, 29.6, Family, undefined, 'Баянхонгор · 5 нас'],
  [29.6, 34.0, Graduation, undefined, 'Ховд · 18 нас'],
  [34.0, 39.6, () => <LivesShot />],
  [39.6, 41.2, () => <LivesShot dive />],
  [41.2, 53.6, () => <OffthreadVideo src={staticFile('film/gameplay12.mp4')} muted />, 'game'],
  [53.6, 64.0, Hill],
  [64.0, 71.0, () => null, 'closing'],
  [71.0, 76.0, () => null, 'end'],
]
export const FILM_LEN = s(76)
const VOICE = true // the user's own ElevenLabs take, split into public/film/vo/

// Voice (Bilguun - Calm, ElevenLabs): [clip, start s, length s, subtitle]
export const LINES: [string, number, number, string][] = [
  ['l01', 1.2, 2.6, 'Чи хэзээ нэгэн цагт бодож үзсэн үү...'],
  ['l02', 5.0, 1.61, '...өөр газар төрсөн бол?'],
  ['l03', 8.4, 1.97, 'Магадгүй хөдөө өсөх байсан...'],
  ['l04', 14.2, 2.34, 'Магадгүй Улаанбаатарт...'],
  ['l05', 17.6, 1.8, 'Төсөөлөөгүй боломжтой...'],
  ['l06', 21.0, 2.96, '...эсвэл чиний хэзээ ч мэдрээгүй бэрхшээлтэй.'],
  ['l07', 25.6, 3.87, 'Өөр гэр бүл. Өөр эхлэл. Өөр боломж.'],
  ['l08', 30.2, 3.08, 'Зарим амьдрал амар. Зарим нь хэцүү.'],
  ['l09', 34.6, 2.05, 'Гэхдээ бүгд л амьдрал.'],
  ['l10', 36.9, 2.21, 'Хэн ч хаанаас эхлэхээ сонгоогүй.'],
  ['l11', 41.8, 2.57, 'Одоо тэдгээр амьдралын нэгийг туулаад үз.'],
  ['l12', 46.0, 1.62, 'Эхлэлээ сонгохгүй.'],
  ['l13', 49.2, 3.06, 'Зүгээр л чиний байж болох байсан амьдралыг нээ.'],
  ['l14', 54.4, 1.48, 'Гурван сая хүн.'],
  ['l15', 56.6, 1.92, 'Гурван сая өөр эхлэл.'],
  ['l16', 59.4, 3.54, 'Хэзээ ч давтагдахгүй гурван сая амьдрал.'],
  ['l17', 64.6, 2.28, ''],
  ['l18', 68.2, 2.24, ''],
]

const fade = (f: number, a: number, b: number, len = 8) =>
  interpolate(f, [a, a + len, b - len, b], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

/** Subtitles in Lora italic, words rising in softly. */
const Subtitles: React.FC = () => {
  const f = useCurrentFrame()
  const line = LINES.find(([, a, d, t]) => t && f >= s(a) - 4 && f < s(a + d) + 10)
  if (!line) return null
  const a = s(line[1]) - 4, b = s(line[1] + line[2]) + 10
  const inGame = f >= s(41.2) && f < s(53.6)
  const words = line[3].split(' ')
  return (
    <div style={{ position: 'absolute', left: 80, right: 80, top: inGame ? 200 : 1330, textAlign: 'center', opacity: fade(f, a, b),
      fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 62, lineHeight: 1.28, color: C.paper,
      textShadow: '0 2px 22px rgba(0,0,0,.7), 0 0 3px rgba(0,0,0,.45)' }}>
      {words.map((w, i) => {
        const k = interpolate(f, [a + i * 2.5, a + i * 2.5 + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
        return <span key={i} style={{ display: 'inline-block', opacity: k, transform: `translateY(${(1 - k) * 14}px)`, filter: `blur(${(1 - k) * 4}px)`, marginRight: '0.28em' }}>{w}</span>
      })}
    </div>
  )
}

/** Small place and age tag, like a caption in a photo album. */
const Tag: React.FC<{ text: string; len: number }> = ({ text, len }) => {
  const f = useCurrentFrame()
  const o = fade(f, 6, len - 2, 12)
  return (
    <div style={{ position: 'absolute', left: 72, top: 150, opacity: o, transform: `translateX(${(1 - Math.min(1, f / 14)) * -16}px)`, display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 34, height: 3, background: C.ember }} />
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 3, color: C.paper, textTransform: 'uppercase', textShadow: '0 2px 12px rgba(0,0,0,.6)' }}>{text}</div>
    </div>
  )
}

/** Film grain, warm light leak and vignette. */
const Grade: React.FC = () => {
  const f = useCurrentFrame()
  const leak = 0.22 + Math.sin(f / 40) * 0.08
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${20 + Math.sin(f / 70) * 10}% 8%, rgba(255,190,120,${leak}) 0%, rgba(255,160,90,0) 45%)`, mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.28) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 62%, rgba(0,0,0,.45) 100%)' }} />
      <svg width="1080" height="1920" style={{ position: 'absolute', opacity: 0.09, mixBlendMode: 'overlay' }}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 24} stitchTiles="stitch" /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(0,0,0,.42) 100%)' }} />
    </AbsoluteFill>
  )
}

const Closing: React.FC = () => {
  const f = useCurrentFrame()
  const at = (sec: number) => s(sec - 64)
  const up = (st: number) => {
    const k = interpolate(f, [st, st + 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    return { opacity: k, transform: `translateY(${(1 - k) * 24}px)`, filter: `blur(${(1 - k) * 6}px)` }
  }
  const glow = interpolate(f, [0, 200], [0.15, 0.35])
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 55%, rgba(120,70,35,${glow}) 0%, #050506 60%)`, alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center' }}>
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 74, color: C.paper, lineHeight: 1.25, ...up(at(64.5)) }}>Чи өөр амьдралтай байж болох байсан.</div>
      <div style={{ width: 80, height: 3, background: C.ember, margin: '56px 0', ...up(at(66.5)) }} />
      <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 70, color: C.ember, lineHeight: 1.25, ...up(at(68.1)) }}>Гэхдээ энэ бол чиний амьдрал.</div>
    </AbsoluteFill>
  )
}

const End: React.FC = () => {
  const f = useCurrentFrame()
  const r = (st: number) => {
    const k = interpolate(f, [st, st + 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    return { opacity: k, transform: `translateY(${(1 - k) * 20}px)` }
  }
  const pulse = 1 + Math.sin(f / 9) * 0.015
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, #2a1d14 0%, ${C.ink} 65%)`, alignItems: 'center' }}>
      <Img src={staticFile('logo.png')} style={{ width: 760, height: 760, marginTop: 300, ...r(0), transform: `scale(${pulse})` }} />
      <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 60, color: C.paper, marginTop: 20, textAlign: 'center', lineHeight: 1.3, ...r(14) }}>Гурван сая амьдрал.<br /><span style={{ fontStyle: 'italic', fontWeight: 500, color: C.mist }}>Гурван сая өөр эхлэл.</span></div>
      <div style={{ marginTop: 64, padding: '26px 58px', borderRadius: 60, background: C.ember, color: C.ink, fontFamily: SANS, fontSize: 40, fontWeight: 700, letterSpacing: 1, ...r(32) }}>1in3m.online</div>
      <div style={{ marginTop: 26, fontFamily: SANS, fontWeight: 500, fontSize: 30, color: C.mist, ...r(40) }}>Линк bio-д</div>
    </AbsoluteFill>
  )
}

/** Short soft dip between shots. */
const Dip: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  const o = Math.max(interpolate(f, [0, 10], [1, 0], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) }), interpolate(f, [len - 6, len], [0, 1], { extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad) }))
  return <AbsoluteFill style={{ background: '#000', opacity: o * 0.7 }} />
}

/** "3 000 000" counter over the night of lights. */
const Counter: React.FC = () => {
  const f = useCurrentFrame()
  const k = interpolate(f, [10, 130], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) })
  const n = Math.round(1 + k * 2999999)
  const o = fade(f, 0, 168, 14)
  return (
    <div style={{ position: 'absolute', top: 300, width: '100%', textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 112, color: C.paper, letterSpacing: 2, fontVariantNumeric: 'tabular-nums', textShadow: '0 0 40px rgba(255,190,120,.35)' }}>{n.toLocaleString('en-US').replace(/,/g, ' ')}</div>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 6, color: C.ember, marginTop: 8 }}>АМЬДРАЛ</div>
    </div>
  )
}

/** Music dips under the voice. */
const duck = (f: number) => {
  if (!VOICE) return 0.8
  let v = 1
  for (const [, a, d] of LINES) {
    const k = interpolate(f, [s(a) - 8, s(a), s(a + d), s(a + d) + 12], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    v = Math.min(v, 1 - 0.6 * k)
  }
  return v * 0.6
}

export const Film: React.FC = () => {
  useFonts()
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SHOTS.map(([a, b, Shot, kind, tag], i) => {
        const len = s(b) - s(a)
        return (
          <Sequence key={i} from={s(a)} durationInFrames={len}>
            {kind === 'end' ? <End /> : kind === 'closing' ? <Closing /> : <Shot />}
            {tag && <Tag text={tag} len={len} />}
            {kind !== 'end' && <Dip len={len} />}
          </Sequence>
        )
      })}
      <Sequence from={0} durationInFrames={s(64)}><Grade /></Sequence>
      <Sequence from={s(34)} durationInFrames={s(5.6)}><Counter /></Sequence>
      <Subtitles />
      <Audio src={staticFile('film/score76.wav')} volume={duck} />
      {VOICE && LINES.map(([clip, a, d]) => (
        <Sequence key={clip} from={s(a)} durationInFrames={s(d) + 15}><Audio src={staticFile(`film/vo/${clip}.wav`)} volume={1} /></Sequence>
      ))}
    </AbsoluteFill>
  )
}
