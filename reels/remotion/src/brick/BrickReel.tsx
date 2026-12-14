import React, { useEffect, useState } from 'react'
import { ThreeCanvas } from '@remotion/three'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing, continueRender, delayRender } from 'remotion'
import FONTS from './fontlist.json'
import { Brick, Building, Car, Cloud, Fig, Ger, Ground, PLATE, Sheep, Tree, V3, drop } from './kit'

const s = (sec: number) => Math.round(sec * 30)
const sec = (f: number) => f / 30
const ROUND = "'Nunito', sans-serif"
const io = Easing.inOut(Easing.sin)
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'))
  useEffect(() => {
    Promise.all(FONTS.map((f) => { const face = new FontFace(f.family, `url(${staticFile('fonts/fs/' + f.file)})`, { weight: f.weight, unicodeRange: f.range }); document.fonts.add(face); return face.load() }))
      .then(() => continueRender(h), () => continueRender(h))
  }, [h])
}

const Rig: React.FC<{ from: V3; to: V3; look: V3; look2?: V3; fov?: number }> = ({ from, to, look, look2, fov = 28 }) => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig()
  const cam = useThree((st) => st.camera) as THREE.PerspectiveCamera
  const k = io(Math.min(1, f / Math.max(1, durationInFrames - 1)))
  cam.position.set(...lerp3(from, to, k)); cam.fov = fov; cam.near = 0.5; cam.far = 1500; cam.updateProjectionMatrix(); cam.lookAt(...lerp3(look, look2 ?? look, k))
  return null
}

const Stage: React.FC<{ sky?: string; night?: boolean; children: React.ReactNode }> = ({ sky = '#bfe3f5', night, children }) => {
  const { width, height } = useVideoConfig()
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping }} style={{ background: 'transparent' }}>
      <hemisphereLight args={[night ? '#8aa0d0' : '#ffffff', night ? '#20263a' : '#8a7a5a', night ? 0.7 : 1.3]} />
      <directionalLight position={[30, 50, 25]} color={night ? '#c0d0ff' : '#fff1dc'} intensity={night ? 1.2 : 2.6} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={45} shadow-camera-bottom={-45} shadow-camera-far={200} shadow-bias={-0.0004} />
      <directionalLight position={[-30, 20, -20]} color="#bcd8ff" intensity={0.6} />
      {children}
    </ThreeCanvas>
  )
}
const Sky: React.FC<{ top: string; bottom: string }> = ({ top, bottom }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)` }} />

// gentle hills in whole plates
const hills = (x: number, z: number) => Math.max(0, Math.round(2.2 * Math.sin(x * 0.18 + 1) * Math.cos(z * 0.15) + (z < -10 ? (-z - 10) * 0.35 : 0)))
const steppeColor = (x: number, z: number, h: number) => h > 5 ? '#8a8f96' : h > 3 ? '#6d8f3a' : ((Math.floor(x / 2) + Math.floor(z / 2)) % 3 === 0 ? '#5aa845' : '#4f9a3c')
const gy = (x: number, z: number) => PLATE * (1 + hills(Math.floor(x / 2) * 2 + 1, Math.floor(z / 2) * 2 + 1)) + 0.0

// 1 · The steppe builds itself, brick by brick.
const Build: React.FC = () => {
  const t = sec(useCurrentFrame())
  return (
    <>
      <Sky top="#8fcdf0" bottom="#e6f4fb" />
      <Stage>
        <Rig from={[34, 30, 40]} to={[26, 20, 30]} look={[0, 1, 0]} look2={[0, 2, -2]} />
        <Ground n={22} t={t} start={0.1} speed={0.045} height={hills} color={steppeColor} />
        <Ger p={[0, gy(0, 0), 0]} t={t} at={1.6} rot={0.4} />
        {[[-12, -6], [-14, -2], [10, -12], [13, -8], [-8, 12]].map(([x, z], i) => <Tree key={i} p={[x, gy(x, z), z]} t={t} at={2.2 + i * 0.15} s={0.9} />)}
        {[[7, 5], [9, 7], [6, 9], [10, 4], [8, 10]].map(([x, z], i) => <Sheep key={i} p={[x, gy(x, z), z]} rot={i} t={t} at={2.8 + i * 0.12} dark={i === 3} />)}
        <Cloud p={[-10, 22, -20]} t={t} />
        <Cloud p={[14, 26, -26]} t={t} s={0.8} />
      </Stage>
    </>
  )
}

// 2 · Birth: a mother with her newborn at the ger door.
const Birth: React.FC = () => {
  const t = sec(useCurrentFrame())
  return (
    <>
      <Sky top="#f6c9a0" bottom="#fbeedd" />
      <Stage>
        <Rig from={[8, 7.5, 21]} to={[6, 6, 17]} look={[0, 3.4, 1]} fov={32} />
        <Ground n={14} t={t + 20} height={() => 0} />
        <Ger p={[0, PLATE, -1]} t={t + 20} />
        <Fig p={[0.2, PLATE, 3.2]} t={t} at={0.4} shirt="#a8344a" deel hold hair="#1d1412" />
        {/* the newborn: a small wrapped bundle */}
        <group position={[0.2, PLATE + 1.9 + drop(t, 1.2, 0.5, 4).y, 3.75]} scale={drop(t, 1.2).s}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.28, 0.5, 4, 10]} /><meshPhysicalMaterial color="#f4efe4" roughness={0.4} clearcoat={0.5} /></mesh>
          <mesh position={[0.45, 0.08, 0.05]}><sphereGeometry args={[0.22, 12, 10]} /><meshPhysicalMaterial color="#e8bb94" roughness={0.4} clearcoat={0.5} /></mesh>
        </group>
        <Tree p={[-6, PLATE, -4]} t={t + 20} />
        <Sheep p={[6, PLATE, 2]} rot={2} t={t + 20} />
      </Stage>
    </>
  )
}

// 3 · The family: each member drops into place. (Parents and children only.)
const Family: React.FC = () => {
  const t = sec(useCurrentFrame())
  return (
    <>
      <Sky top="#9fd5f2" bottom="#eaf6fc" />
      <Stage>
        <Rig from={[-3, 6, 20]} to={[2, 6.2, 18]} look={[0, 3.2, 0]} fov={34} />
        <Ground n={14} t={t + 20} height={() => 0} />
        <Ger p={[0, PLATE, -6]} t={t + 20} rot={0.3} />
        <Fig p={[-2.2, PLATE, 0]} t={t} at={0.3} shirt="#2f5f8a" deel hat="#2f5f8a" />
        <Fig p={[-0.6, PLATE, 0.3]} t={t} at={0.75} shirt="#a8344a" deel />
        <Fig p={[0.8, PLATE, 0.6]} t={t} at={1.2} size={0.7} shirt="#e8b43a" wave={t * 5} />
        <Fig p={[2.0, PLATE, 0.5]} t={t} at={1.6} size={0.6} shirt="#3a9a5a" legs="#3a3a6a" />
        <Sheep p={[5, PLATE, -2]} rot={2.5} t={t + 20} />
        <Sheep p={[6.5, PLATE, -3.5]} rot={2} t={t + 20} dark />
        <Tree p={[-7, PLATE, -4]} t={t + 20} />
      </Stage>
    </>
  )
}

// 4 · School and the city build up; children walk with backpacks.
const School: React.FC = () => {
  const t = sec(useCurrentFrame())
  const gray = () => '#a9adb3'
  return (
    <>
      <Sky top="#8fcdf0" bottom="#e6f4fb" />
      <Stage>
        <Rig from={[22, 14, 30]} to={[14, 10, 24]} look={[0, 4, -2]} fov={34} />
        <Ground n={18} t={t + 20} height={() => 0} color={(x, z) => (Math.abs(z - 8) < 2 ? '#3a3d44' : z > 10 ? '#5aa845' : '#a9adb3')} />
        <Building p={[-6, PLATE, -6]} t={t} at={0.2} w={10} d={4} floors={3} color="#e8d9b8" win="#8fc0e0" school />
        <Building p={[8, PLATE, -10]} t={t} at={0.6} w={6} d={4} floors={7} color="#c9d3dc" />
        <Building p={[-16, PLATE, -12]} t={t} at={0.9} w={6} d={4} floors={6} color="#e0c6c0" />
        <group position={[-6, PLATE + 7.4, -3.6]}>
          <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.08, 0.08, 4, 8]} /><meshStandardMaterial color="#ccc" /></mesh>
          {['#c8302a', '#2f5fa8', '#c8302a'].map((c, i) => <mesh key={i} position={[0.35 + i * 0.7, 3.5, 0]} rotation={[0, Math.sin(t * 3 + i) * 0.3, 0]}><boxGeometry args={[0.7, 1.1, 0.05]} /><meshPhysicalMaterial color={c} roughness={0.35} clearcoat={0.6} /></mesh>)}
        </group>
        {[0, 1, 2, 3].map((i) => {
          const x = 8 - t * 1.6 - i * 1.8
          return <Fig key={i} p={[x, PLATE, 3 + (i % 2) * 1.2]} rot={-Math.PI / 2} size={0.65} shirt={['#e0455a', '#2f6fb0', '#e8b43a', '#3a9a5a'][i]} walk={t * 9 + i} hair={i % 2 ? '#3a2618' : '#1a1412'} />
        })}
        {[0, 1, 2, 3].map((i) => <group key={'b' + i} position={[8 - t * 1.6 - i * 1.8 + 0.0, PLATE + 1.5 * 0.65, 3 + (i % 2) * 1.2 + 0.0]}>
          <mesh position={[0.32, 0.1, 0]}><boxGeometry args={[0.3, 0.6, 0.5]} /><meshPhysicalMaterial color={['#2f5fa8', '#e0455a', '#3a9a5a', '#7a4a9a'][i]} roughness={0.35} clearcoat={0.6} /></mesh></group>)}
        <Car p={[-14 + t * 6, PLATE, 8]} color="#2f6fb0" />
        <Car p={[16 - t * 5, PLATE, 9]} rot={Math.PI} color="#e8b43a" />
        <Tree p={[10, PLATE, 12]} t={t + 20} s={0.8} />
        <Tree p={[-10, PLATE, 12]} t={t + 20} s={0.8} />
        <Cloud p={[-6, 24, -24]} t={t} />
      </Stage>
    </>
  )
}

// 5 · Many little worlds: every plate is another life.
const Worlds: React.FC = () => {
  const t = sec(useCurrentFrame())
  const plates = Array.from({ length: 49 }, (_, i) => [(i % 7 - 3) * 16, (Math.floor(i / 7) - 3) * 16, i] as const)
  const palette = ['#5aa845', '#a9adb3', '#e8e2d6', '#6d8f3a', '#d8c08a']
  return (
    <>
      <Sky top="#1c2550" bottom="#c88a6a" />
      <Stage night>
        <Rig from={[0, 22, 22]} to={[0, 120, 70]} look={[0, 0, 0]} look2={[0, 0, -6]} fov={40} />
        {plates.map(([x, z, i]) => {
          const center = i === 24
          const dz = drop(t, center ? 0 : 0.6 + Math.hypot(x, z) * 0.02 + (i % 5) * 0.05, 0.45, 12)
          const c = palette[(i * 7) % palette.length]
          return (
            <group key={i} position={[x, dz.y, z]} scale={dz.s}>
              <Brick p={[0, 0, 0]} w={12} d={12} h={1} color={c} studs={false} />
              {(i % 3 === 0 || center) && <Ger p={[0, PLATE, 0]} t={99} scale={0.55} smoke={false} />}
              {i % 3 === 1 && <Building p={[0, PLATE, 0]} t={99} w={4} d={4} floors={2 + (i % 4)} color={['#c9d3dc', '#e0c6c0', '#e8d9b8'][i % 3]} lit={0.6} />}
              {i % 3 === 2 && <><Tree p={[-2, PLATE, -2]} t={99} s={0.7} /><Tree p={[2, PLATE, 1]} t={99} s={0.6} /></>}
              <pointLight position={[0, 4, 3]} color="#ffbf6a" intensity={center ? 30 : 8} distance={14} />
            </group>
          )
        })}
      </Stage>
    </>
  )
}

const GAME_AT = 27
const Game: React.FC = () => {
  const f = useCurrentFrame()
  const k = interpolate(f, [0, 14], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4)) })
  return (
    <AbsoluteFill style={{ background: '#2f6fb0', alignItems: 'center', justifyContent: 'center' }}>
      <StudPattern color="#3a7cc0" />
      <div style={{ width: 830, height: 1435, borderRadius: 70, background: '#e8b43a', padding: 26, transform: `scale(${(0.85 + 0.15 * k) * 0.92}) rotate(${(1 - k) * -4}deg)`, boxShadow: '0 14px 0 #9a7418, 0 30px 60px rgba(0,0,0,.35)', marginTop: 300 }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 48, overflow: 'hidden', background: '#000' }}>
          <OffthreadVideo src={staticFile('film/gameplay12.mp4')} startFrom={30} muted style={{ position: 'absolute', width: 1050, height: 1867, left: -136, top: -418, maxWidth: 'none' }} />
        </div>
      </div>
    </AbsoluteFill>
  )
}

const StudPattern: React.FC<{ color: string }> = ({ color }) => (
  <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle at 50% 45%, ${color} 0 22px, transparent 23px), radial-gradient(circle at 52% 50%, rgba(0,0,0,.18) 0 22px, transparent 23px)`, backgroundSize: '72px 72px' }} />
)

const End: React.FC = () => {
  const f = useCurrentFrame()
  const pop = (st: number) => {
    const k = interpolate(f, [st, st + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.8)) })
    return { opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - k) * -120}px) scale(${0.8 + 0.2 * k})` }
  }
  return (
    <AbsoluteFill style={{ background: '#e8b43a', alignItems: 'center' }}>
      <StudPattern color="#f0c254" />
      <div style={{ marginTop: 300, width: 680, height: 680, borderRadius: 60, background: '#101114', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 24px 0 #7a5a10, 0 40px 60px rgba(0,0,0,.3)', ...pop(0) }}>
        <Img src={staticFile('logo.png')} style={{ width: 620, height: 620 }} />
      </div>
      <div style={{ marginTop: 90, fontFamily: ROUND, fontWeight: 900, fontSize: 84, color: '#101114', textAlign: 'center', lineHeight: 1.1, ...pop(12) }}>Чиний шоо.<br />Чиний амьдрал.</div>
      <div style={{ marginTop: 56, padding: '24px 60px', borderRadius: 26, background: '#c8302a', color: '#fff', fontFamily: ROUND, fontWeight: 900, fontSize: 48, boxShadow: '0 10px 0 #7a1a16', ...pop(24) }}>1in3m.online</div>
    </AbsoluteFill>
  )
}

type Shot = [number, number, React.FC]
const SHOTS: Shot[] = [[0, 5.5, Build], [5.5, 10.5, Birth], [10.5, 15, Family], [15, 20.5, School], [20.5, 27, Worlds], [GAME_AT, 33, Game], [33, 38, End]]
export const BRICK_LEN = s(38)

// [start s, end s, text] — the user records the voice; subtitles follow the same lines.
export const BRICK_LINES: [number, number, string][] = [
  [0.8, 4.6, 'Амьдрал шоо шоогоор баригддаг.'],
  [6.0, 9.8, 'Хаана төрөх нь — эхний шоо.'],
  [11.0, 14.6, 'Гэр бүл чинь — дараагийнх.'],
  [15.6, 20.2, 'Дараа нь сургууль, найз нөхөд, сонголтууд.'],
  [21.0, 23.6, 'Ганц шоо өөр байсан бол...'],
  [23.9, 26.8, '...огт өөр амьдрал босох байсан.'],
  [27.6, 32.6, '1in3M дээр гурван сая амьдралын нэгийг барьж үз.'],
]

/** Subtitle on a brick-coloured tile that pops up. */
const Subs: React.FC = () => {
  const f = useCurrentFrame()
  const i = BRICK_LINES.findIndex(([a, b]) => f >= s(a) && f < s(b))
  if (i < 0) return null
  const [a, b, text] = BRICK_LINES[i]
  const k = interpolate(f, [s(a), s(a) + 10], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) })
  const out = interpolate(f, [s(b) - 6, s(b)], [1, 0], { extrapolateLeft: 'clamp' })
  const colors = ['#c8302a', '#2f6fb0', '#e8b43a', '#3a9a5a', '#7a4a9a', '#e07a2c', '#c8302a']
  const c = colors[i % colors.length]
  const dark = c === '#e8b43a'
  const inGame = f >= s(GAME_AT) && f < s(33)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: inGame ? 90 : 1440, display: 'flex', justifyContent: 'center', opacity: out }}>
      <div style={{ maxWidth: 900, padding: '22px 40px 26px', borderRadius: 26, background: c, boxShadow: `0 10px 0 rgba(0,0,0,.28), 0 20px 40px rgba(0,0,0,.2)`, transform: `translateY(${(1 - k) * 80}px) scale(${0.85 + 0.15 * k})`,
        fontFamily: ROUND, fontWeight: 900, fontSize: 58, lineHeight: 1.2, color: dark ? '#101114' : '#fff', textAlign: 'center' }}>{text}</div>
    </div>
  )
}

/** Miniature look: soft blur at the top and bottom of the 3D shots (tilt-shift). */
const TiltShift: React.FC = () => (
  <>
    <AbsoluteFill style={{ backdropFilter: 'blur(7px)', WebkitMaskImage: 'linear-gradient(180deg, #000 0%, transparent 26%, transparent 70%, #000 100%)', maskImage: 'linear-gradient(180deg, #000 0%, transparent 26%, transparent 70%, #000 100%)' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 62%, rgba(0,0,0,.22) 100%)' }} />
  </>
)

const Wipe: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame()
  // bricks sliding in as a transition: a band of coloured bars at shot ends
  const k = interpolate(f, [len - 8, len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) })
  const k2 = interpolate(f, [0, 8], [1, 0], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  const v = Math.max(k, k2)
  if (v <= 0) return null
  const cols = ['#c8302a', '#2f6fb0', '#e8b43a', '#3a9a5a', '#e07a2c', '#7a4a9a']
  return (
    <AbsoluteFill>
      {cols.map((c, i) => <div key={i} style={{ position: 'absolute', left: 0, width: '100%', top: `${i * 16.7}%`, height: '16.8%', background: c, transform: `translateX(${(1 - Math.min(1, v * 1.3 - i * 0.05)) * (i % 2 ? 100 : -100)}%)` }} />)}
    </AbsoluteFill>
  )
}

export const BrickReel: React.FC = () => {
  useFonts()
  const VOICE = false
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SHOTS.map(([a, b, Shot], i) => {
        const len = s(b) - s(a)
        const three = i < 5
        return (
          <Sequence key={i} from={s(a)} durationInFrames={len}>
            <Shot />
            {three && <TiltShift />}
            <Wipe len={i === SHOTS.length - 1 ? 9999 : len} />
          </Sequence>
        )
      })}
      <Subs />
      <Audio src={staticFile('brick/music.wav')} volume={0.9} />
      {VOICE && <Audio src={staticFile('brick/vo.wav')} />}
    </AbsoluteFill>
  )
}
