import React from 'react'
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { BEAT, END, HOOK, type Beat, type Story } from './story'

const C = { ink: '#101114', coal: '#17181c', line: '#26272d', paper: '#f3f0e9', ember: '#d78b55', mist: '#909095' }

const fontFace = `
@font-face { font-family: 'Inter Display'; font-weight: 700; src: url('${staticFile('fonts/InterDisplay-Bold.otf')}'); }
@font-face { font-family: 'Inter Display'; font-weight: 600; src: url('${staticFile('fonts/InterDisplay-SemiBold.otf')}'); }
@font-face { font-family: 'Inter Display'; font-weight: 500; src: url('${staticFile('fonts/InterDisplay-Medium.otf')}'); }`

const rise = (f: number, start: number, len = 10) => {
  const a = interpolate(f, [start, start + len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  return { opacity: a, transform: `translateY(${(1 - a) * 16}px)` }
}

/** Field of dim pixel dots, one lights up in ember: you are the 1 in 3 million. */
const Hook: React.FC<{ lines: [string, string] }> = ({ lines }) => {
  const f = useCurrentFrame()
  const cell = 54
  const dots = []
  for (let y = 0; y < 36; y++) for (let x = 0; x < 20; x++) {
    const d = Math.hypot(x * cell - 540, y * cell - 900)
    const a = interpolate(f, [d / 40, d / 40 + 8], [0, 0.18 + ((x * 7 + y * 13) % 5) * 0.03], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    dots.push(<div key={`${x}.${y}`} style={{ position: 'absolute', left: x * cell + 18, top: y * cell + 18, width: 18, height: 18, background: C.paper, opacity: a }} />)
  }
  const lit = spring({ frame: f - 30, fps: 30, config: { damping: 12 } })
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      {dots}
      <div style={{ position: 'absolute', left: 540 - 60, top: 900 - 60, width: 120, height: 120, borderRadius: 60, background: C.ember, opacity: 0.25 * lit, filter: 'blur(30px)' }} />
      <div style={{ position: 'absolute', left: 540 - 24 * lit, top: 900 - 24 * lit, width: 48 * lit, height: 48 * lit, background: C.ember }} />
      <div style={{ position: 'absolute', top: 1130, left: 110, right: 110, padding: '40px 0', background: C.ink, borderRadius: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 104, fontWeight: 700, color: C.paper, ...rise(f, 10) }}>{lines[0]}</div>
        <div style={{ fontSize: 104, fontWeight: 700, color: C.ember, ...rise(f, 38) }}>{lines[1]}</div>
      </div>
    </AbsoluteFill>
  )
}

const Choice: React.FC<{ c: [string, string, 0 | 1] }> = ({ c }) => {
  const f = useCurrentFrame()
  const pick = spring({ frame: f - 40, fps: 30, config: { damping: 10 } })
  return (
    <div style={{ display: 'flex', gap: 20, marginTop: 40, ...rise(f, 14) }}>
      {[c[0], c[1]].map((label, i) => {
        const on = i === c[2]
        return (
          <div key={label} style={{
            flex: 1, height: 110, borderRadius: 55, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 600,
            background: on && pick > 0.5 ? C.ember : C.coal, color: on && pick > 0.5 ? C.ink : !on && pick > 0.5 ? C.mist : C.paper,
            border: `3px solid ${on && pick > 0.5 ? C.ember : C.line}`, transform: on ? `scale(${1 + 0.06 * Math.sin(Math.PI * Math.min(1, pick))})` : undefined,
          }}>{label}</div>
        )
      })}
    </div>
  )
}

const BeatView: React.FC<{ b: Beat; prevAge: number }> = ({ b, prevAge }) => {
  const f = useCurrentFrame()
  const age = Math.round(interpolate(f, [0, 15], [prevAge, b.age], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }))
  const zoom = interpolate(f, [0, BEAT], [1, 1.05])
  return (
    <AbsoluteFill style={{ background: C.ink, padding: '250px 60px 0' }}>
      <div style={{ fontSize: 64, fontWeight: 700, color: C.ember, paddingLeft: 50 }}>{age} нас</div>
      <div style={{ fontSize: 60, fontWeight: 600, color: C.paper, padding: '10px 50px 40px', minHeight: 160, ...rise(f, 4) }}>{b.text}</div>
      <div style={{ width: 960, height: 896, borderRadius: 36, overflow: 'hidden', border: `3px solid ${C.line}` }}>
        <Img src={staticFile(`scenes/${b.scene}.png`)} style={{ width: 960, height: 896, imageRendering: 'pixelated', transform: `scale(${zoom})`, transformOrigin: '50% 70%' }} />
      </div>
      <div style={{ padding: '0 50px' }}>
        {/* life bar: where this age sits in an 80 year life */}
        <div style={{ position: 'relative', height: 18, marginTop: 30 }}>
          <div style={{ position: 'absolute', top: 7, left: 0, right: 0, height: 4, background: C.line }} />
          <div style={{ position: 'absolute', top: 7, left: 0, width: `${(age / 80) * 100}%`, height: 4, background: C.ember, opacity: 0.6 }} />
          <div style={{ position: 'absolute', top: 0, left: `calc(${(age / 80) * 100}% - 9px)`, width: 18, height: 18, background: C.ember }} />
        </div>
        {b.choice && <Choice c={b.choice} />}
      </div>
    </AbsoluteFill>
  )
}

const End: React.FC<{ s: Story }> = ({ s }) => {
  const f = useCurrentFrame()
  const a = spring({ frame: f, fps: 30, config: { damping: 14 } })
  return (
    <AbsoluteFill style={{ background: C.ink, alignItems: 'center' }}>
      <Img src={staticFile('logo.png')} style={{ width: 900, height: 900, marginTop: 300, opacity: a, transform: `scale(${0.94 + 0.06 * a})` }} />
      <div style={{ fontSize: 62, fontWeight: 700, color: C.paper, marginTop: 20, ...rise(f, 18) }}>{s.tag}</div>
      <div style={{ fontSize: 44, fontWeight: 500, color: C.mist, marginTop: 20, ...rise(f, 30) }}>{s.ask}</div>
      <div style={{ marginTop: 50, padding: '28px 56px', borderRadius: 60, background: C.ember, color: C.ink, fontSize: 46, fontWeight: 600, ...rise(f, 45),
        transform: `scale(${1 + 0.03 * Math.sin(Math.max(0, f - 60) / 6)})` }}>{s.cta}</div>
    </AbsoluteFill>
  )
}

export const Reel: React.FC<{ story: Story }> = ({ story }) => (
  <AbsoluteFill style={{ background: C.ink, fontFamily: "'Inter Display', sans-serif" }}>
    <style>{fontFace}</style>
    <Sequence durationInFrames={HOOK}><Hook lines={story.hook} /></Sequence>
    {story.beats.map((b, i) => (
      <Sequence key={i} from={HOOK + i * BEAT} durationInFrames={BEAT}>
        <BeatView b={b} prevAge={i ? story.beats[i - 1].age : 0} />
      </Sequence>
    ))}
    <Sequence from={HOOK + story.beats.length * BEAT} durationInFrames={END}><End s={story} /></Sequence>
  </AbsoluteFill>
)
