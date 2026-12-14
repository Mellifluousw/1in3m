import React from 'react'
import { useThree } from '@react-three/fiber'
import { ThreeCanvas } from '@remotion/three'
import { interpolate, useCurrentFrame, useVideoConfig, Easing } from 'remotion'
import * as THREE from 'three'
import { Cart, Dog, Eagle, Flag, Kite, Lamp, Laundry, Meteor, Moto, Rider, River, Sign, Uyaa } from './decor2'
import { Birds, Car, Clouds, Herd, Meadow, Ovoo, Particles, Poles, RoundTree, Trees } from './decor'
import { Block, DUSK, Fence, Ger, House, Lives, Person, SNOW, STEPPE, Smoke, Terrain, heightAt } from './world'

type V3 = [number, number, number]
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const io = Easing.inOut(Easing.sin)

/** Moves the camera from `from` to `to` over the shot, looking from `lookA` to `lookB`. */
const Rig: React.FC<{ from: V3; to: V3; lookA: V3; lookB?: V3; fov?: number }> = ({ from, to, lookA, lookB, fov = 40 }) => {
  const f = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const t = io(Math.min(1, f / Math.max(1, durationInFrames - 1)))
  const p = lerp3(from, to, t), l = lerp3(lookA, lookB ?? lookA, t)
  cam.position.set(...p)
  cam.fov = fov
  cam.near = 0.1
  cam.far = 2000
  cam.updateProjectionMatrix()
  cam.lookAt(...l)
  return null
}

type Light = { sky: string; fog: string; fogNear: number; fogFar: number; sun: V3; sunColor: string; sunI: number; hemiSky: string; hemiGround: string; hemiI: number }
const GOLD: Light = { sky: '#e9b27a', fog: '#e6b585', fogNear: 60, fogFar: 330, sun: [-80, 40, -120], sunColor: '#ffc48a', sunI: 2.6, hemiSky: '#ffd9b0', hemiGround: '#5b4a30', hemiI: 1.1 }
const DAWN: Light = { sky: '#d9c3b5', fog: '#d6bfb0', fogNear: 30, fogFar: 220, sun: [60, 25, -80], sunColor: '#ffd2a8', sunI: 2.0, hemiSky: '#e8dcd4', hemiGround: '#6b5b48', hemiI: 1.2 }
const MORNING: Light = { sky: '#b9cde0', fog: '#c8d4df', fogNear: 40, fogFar: 260, sun: [50, 60, 40], sunColor: '#fff0d6', sunI: 2.3, hemiSky: '#dfe8f2', hemiGround: '#6a6450', hemiI: 1.2 }
const WINTER: Light = { sky: '#c9d3e3', fog: '#d4dbe6', fogNear: 20, fogFar: 160, sun: [-60, 18, -60], sunColor: '#ffd9b8', sunI: 1.8, hemiSky: '#e9eef6', hemiGround: '#9aa3b2', hemiI: 1.3 }
const NIGHT: Light = { sky: '#0d1220', fog: '#0f1424', fogNear: 30, fogFar: 260, sun: [40, 60, 20], sunColor: '#7f93c9', sunI: 0.35, hemiSky: '#33405e', hemiGround: '#0b0c12', hemiI: 0.45 }
const SUNSET: Light = { sky: '#e88a5a', fog: '#d9825c', fogNear: 50, fogFar: 300, sun: [0, 12, -200], sunColor: '#ffa070', sunI: 2.8, hemiSky: '#ffc09a', hemiGround: '#3a2a26', hemiI: 0.9 }

const Stage: React.FC<{ light: Light; children: React.ReactNode }> = ({ light, children }) => {
  const { width, height } = useVideoConfig()
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} style={{ background: light.sky }}>
      <color attach="background" args={[light.sky]} />
      <fog attach="fog" args={[light.fog, light.fogNear, light.fogFar]} />
      <hemisphereLight args={[light.hemiSky, light.hemiGround, light.hemiI]} />
      <directionalLight position={light.sun} color={light.sunColor} intensity={light.sunI} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-far={500} />
      {children}
    </ThreeCanvas>
  )
}

/** Sun disc low on the horizon. */
const SunDisc: React.FC<{ at: V3; color?: string; r?: number }> = ({ at, color = '#ffe0a8', r = 9 }) => (
  <mesh position={at}><circleGeometry args={[r, 20]} /><meshBasicMaterial color={color} fog={false} /></mesh>
)

const y = (x: number, z: number, seed = 1, rug = 1) => heightAt(x, z, seed, rug)
const sec = (f: number) => f / 30

// 2 · Aerial over the steppe, a lone ger far below.
export const Aerial: React.FC = () => {
  const f = useCurrentFrame()
  return (
    <Stage light={GOLD}>
      <Rig from={[26, 30, 40]} to={[12, 18, 6]} lookA={[0, 2, -30]} lookB={[0, 2, -34]} fov={45} />
      <Terrain size={700} seg={120} />
      <SunDisc at={[-120, 40, -330]} />
      <Ger position={[0, y(0, -30), -30]} rotation={0.6} smoke={sec(f)} />
      <Person position={[6, y(6, -26), -26]} coat="#7a3b2e" deel height={1.1} />
      <Herd at={[-10, -34]} n={26} r={7} t={sec(f)} />
      <Herd at={[14, -46]} n={6} r={4} t={sec(f)} kind="horse" s={3} />
      <Meadow t={f / 30} at={[0, -26]} r={45} grass={700} flowers={260} rocks={40} />
      <Trees spots={[[-40, -90, 2], [-46, -96, 2.2], [-36, -100, 1.8], [40, -110, 2.4], [46, -104, 2]]} />
      <Ovoo position={[-22, y(-22, -12) - 0.2, -12]} t={sec(f)} />
      <Clouds t={sec(f)} n={8} y={60} z={-200} />
      <Birds t={sec(f)} from={[-20, 20, -30]} dir={[3.5, 0.3, 0]} n={5} size={1.4} />
      <River pts={[[-120, -30], [-60, -44], [-20, -50], [20, -46], [60, -58], [120, -80]]} y={(x, z) => y(x, z) + 0.15} width={5} t={sec(f)} />
      <Rider position={[-30 + sec(f) * 5, y(-30 + sec(f) * 5, -20) , -20]} t={sec(f)} />
      <Rider position={[-34 + sec(f) * 5, y(-34 + sec(f) * 5, -22), -22]} t={sec(f) + 0.3} horse="#3a2a22" coat="#8a2a3a" />
      <Eagle center={[4, 14, -14]} r={9} t={sec(f)} size={1.8} />
      <Ger position={[30, y(30, -60), -60]} rotation={0.2} smoke={sec(f) + 1} />
      <Ger position={[36, y(36, -64), -64]} rotation={0.9} scale={0.9} />
      <Moto position={[3, y(3, -24), -24]} rotation={0.4} />
    </Stage>
  )
}

// 3 · Dawn at a ger: a mother holds her newborn at the door, smoke rising.
export const Newborn: React.FC = () => {
  const f = useCurrentFrame()
  return (
    <Stage light={DAWN}>
      <Rig from={[6, 3.0, 12]} to={[4.5, 2.6, 9]} lookA={[0, y(0, 0, 2) + 1.6, 0]} fov={38} />
      <Terrain size={500} seg={100} seed={2} />
      <SunDisc at={[90, 18, -260]} color="#ffe6c6" r={8} />
      <Ger position={[0, y(0, -2, 2), -2]} smoke={sec(f)} />
      <Ger position={[-14, y(-14, -18, 2), -18]} rotation={1.2} />
      <Person position={[0.4, y(0.4, 1, 2), 1]} coat="#9b3b46" deel arms="hold" height={1.05} />
      {/* the baby, wrapped */}
      <mesh position={[0.4, y(0.4, 1, 2) + 1.5, 1.35]} rotation={[0.3, 0, 0.6]}>
        <capsuleGeometry args={[0.13, 0.28, 3, 6]} />
        <meshStandardMaterial color="#e9e1d2" flatShading />
      </mesh>
      <Meadow t={f / 30} at={[0, 0]} r={22} grass={500} flowers={140} rocks={14} seed={2} avoid={(x, z) => z > 4 || Math.hypot(x, z + 2) < 4.2 || Math.hypot(x + 14, z + 18) < 5} />
      <Herd at={[-8, -10]} n={10} r={4} t={sec(f)} seed={2} />
      <Fence from={[-4, 4]} to={[-12, -4]} y={y(-6, 2, 2)} />
      <Trees spots={[[-30, -60, 2.2], [-26, -66, 2], [24, -70, 2.4]]} seed={2} />
      <Clouds t={sec(f)} n={6} y={45} z={-200} color="#fff0e2" />
      <Particles t={sec(f)} n={120} box={[[-6, 0, -6], [8, 6, 10]]} fall={-0.15} drift={0.6} color="#fff3d6" size={0.035} />
      <Uyaa position={[3.5, y(3.5, -4, 2), -4]} rotation={-0.4} t={sec(f)} />
      <Laundry position={[-6.5, y(-6.5, -3, 2), -3]} rotation={0.5} t={sec(f)} />
      <Dog position={[2.2, y(2.2, 2.4, 2), 2.4]} rotation={-2.4} tail={sec(f) * 6} />
      <Cart position={[-4.5, y(-4.5, -7, 2), -7]} rotation={0.8} />
      <Eagle center={[0, 18, -20]} r={14} t={sec(f)} size={1.4} phase={2} />
    </Stage>
  )
}

// 4 · Children run across the steppe, camera tracking beside them.
export const Running: React.FC = () => {
  const f = useCurrentFrame()
  const run = sec(f) * 4.5
  const kids: [number, string, number][] = [[0, '#c4473a', 0.62], [1.5, '#2f6f8f', 0.55], [-1.3, '#d9a53a', 0.7]]
  return (
    <Stage light={GOLD}>
      <Rig from={[run - 3, y(run, 5, 4, 0.6) + 1.3, 5.5]} to={[run - 2, y(run, 5, 4, 0.6) + 1.2, 5]} lookA={[run + 1, y(run, 0, 4, 0.6) + 0.8, 0]} fov={45} />
      <Terrain size={600} seg={110} seed={4} rugged={0.6} />
      <SunDisc at={[-160, 30, -300]} />
      <Ger position={[30, y(30, -40, 4, 0.6), -40]} />
      {kids.map(([dz, c, h], i) => {
        const x = run * 1.0 + i * 1.4 - 1, z = dz
        return <Person key={i} position={[x, y(x, z, 4, 0.6), z]} rotation={Math.PI / 2} coat={c} height={h} walk={sec(f) * 13 + i * 2} arms={i === 1 ? 'wave' : 'down'} />
      })}
      <Meadow t={f / 30} at={[8, -6]} r={30} grass={1500} flowers={320} rocks={20} seed={4} rug={0.6} avoid={(x, z) => z > 1.6} />
      <Herd at={[22, -14]} n={6} r={5} t={sec(f)} kind="horse" seed={4} rug={0.6} />
      <Herd at={[24, -30]} n={18} r={6} t={sec(f)} seed={4} rug={0.6} s={5} />
      <Clouds t={sec(f)} n={7} y={50} z={-200} />
      <Birds t={sec(f)} from={[run - 4, 9, -8]} dir={[5, 0.4, 0]} n={4} size={0.8} />
      <Dog position={[run * 1.0 + 1.8, y(run + 1.8, 0.6, 4, 0.6), 0.6]} rotation={Math.PI / 2} run={sec(f) * 15} color="#c9b48a" tail={sec(f) * 10} scale={0.7} />
      <Kite anchor={[run * 1.0 + 1.4, y(run + 1.4, 0.7, 4, 0.6) + 1.2, 0.7]} t={sec(f)} />
      <River pts={[[-40, -14], [0, -10], [30, -16], [80, -12]]} y={(x, z) => y(x, z, 4, 0.6) - 0.05} width={3} t={sec(f)} />
      <Ger position={[38, y(38, -44, 4, 0.6), -44]} rotation={1.1} smoke={sec(f) + 2} />
    </Stage>
  )
}

// 5 · Ulaanbaatar morning: apartment blocks, chimney smoke, one warm kitchen window.
export const City: React.FC = () => {
  const f = useCurrentFrame()
  return (
    <Stage light={MORNING}>
      <Rig from={[-26, 3, 48]} to={[-12, 9, 34]} lookA={[0, 9, 0]} lookB={[0, 10, 0]} fov={42} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#8a8578" flatShading /></mesh>
      <Block position={[0, 0, 0]} w={16} h={22} lit={0.12} seed={2} litOne={[6, 4]} />
      <Block position={[-22, 0, -14]} w={14} h={30} color="#c7b9a2" lit={0.1} seed={5} />
      <Block position={[20, 0, -20]} w={14} h={26} color="#a9a59d" lit={0.1} seed={8} />
      <Block position={[0, 0, -45]} w={30} h={40} color="#9aa0a8" lit={0.08} seed={9} />
      <Smoke at={[24, 26, -20]} t={sec(f)} color="#c9c6c0" n={8} />
      <Smoke at={[-18, 30, -14]} t={sec(f) + 1.3} color="#c9c6c0" n={8} />
      {/* grandmother and the little girl at the lit window */}
      <Person position={[-1.6, 9.6 - 1, 2.2]} coat="#6b4a7a" height={0.62} arms="hold" />
      <Person position={[-0.7, 9.6 - 1, 2.2]} coat="#e06a7a" height={0.38} />
      <Person position={[8, 0, 8]} coat="#3d4f6a" walk={sec(f) * 7} rotation={-Math.PI / 2} />
      <Person position={[-4 + sec(f) * 1.1, 0, 12]} coat="#a8443a" walk={sec(f) * 7} rotation={Math.PI / 2} height={0.95} />
      <Person position={[-3.3 + sec(f) * 1.1, 0, 12.4]} coat="#e0b04a" walk={sec(f) * 8} rotation={Math.PI / 2} height={0.5} bag="#2f5f8a" />
      <mesh position={[0, 0.02, 18]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[200, 7]} /><meshStandardMaterial color="#4a4a50" /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-60 + i * 10, 0.04, 18]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3, 0.25]} /><meshBasicMaterial color="#e8e2d0" /></mesh>)}
      <Car position={[-30 + sec(f) * 9, 0, 17]} rotation={0} color="#b8323a" />
      <Car position={[20 - sec(f) * 7, 0, 19.5]} rotation={Math.PI} color="#e8e4dc" />
      {[-14, -8, 8, 14].map((x, i) => <RoundTree key={i} position={[x, 0, 9]} color={i % 2 ? '#7a8f3e' : '#8a9a48'} />)}
      <Particles t={sec(f)} n={160} box={[[-30, 0, -10], [20, 30, 30]]} fall={-0.3} color="#f6efe0" size={0.07} />
      <Birds t={sec(f)} from={[-30, 28, -6]} dir={[4, 0.3, 0]} n={6} size={1.1} color="#3a3a40" />
      {[[-40, -30, 12, 20, '#b8a993'], [40, -40, 14, 34, '#9aa6b0'], [-60, -60, 18, 26, '#c3b6a0'], [55, -70, 16, 44, '#8f98a2']].map(([x, z, w, h, c], i) => <Block key={i} position={[x as number, 0, z as number]} w={w as number} h={h as number} color={c as string} lit={0.08} seed={20 + i} />)}
      <Sign position={[-4, 3.2, 2.7]} color="#e05a8a" w={4} />
      <Sign position={[5, 3.2, 2.7]} color="#3fb0c0" w={3} />
      <Lamp position={[-10, 0, 15]} on={false} />
      <Lamp position={[10, 0, 15]} on={false} />
      <Dog position={[6 + sec(f) * 0.4, 0, 11]} rotation={0.2} run={sec(f) * 8} color="#6a5a48" scale={0.9} />
      <Moto position={[-50 + sec(f) * 12, 0, 18.5]} color="#2f5fa8" rider="#3a3a3a" />
    </Stage>
  )
}

// 6 · Provincial town on a cold morning: a child walks to school through snow.
export const Winter: React.FC = () => {
  const f = useCurrentFrame()
  const z = 6 - sec(f) * 1.2
  return (
    <Stage light={WINTER}>
      <Rig from={[3.5, 2.2, 14]} to={[3, 2.2, 10.5]} lookA={[0, 1, z - 3]} fov={40} />
      <Terrain size={500} seg={90} seed={6} pal={SNOW} rugged={0.8} flat={(x, zz) => (Math.abs(x) < 8 && zz > -60 ? 0.05 : 1)} />
      <SunDisc at={[-120, 18, -200]} color="#ffe2c4" r={7} />
      <House position={[-6, 0, -4]} rotation={0.2} color="#8e6c52" roof="#3b5b7a" lit />
      <House position={[6.5, 0, -12]} rotation={-0.3} color="#b48a5a" roof="#7a3b2e" />
      <House position={[-7, 0, -22]} rotation={0.1} color="#9b7b66" roof="#2f5a4a" lit />
      <Block position={[2, 0, -48]} w={16} h={10} color="#cfc3b1" lit={0.2} seed={4} />
      <Smoke at={[-5, 3.5, -4]} t={sec(f)} />
      <Person position={[0, 0.05, z]} rotation={Math.PI} coat="#c94f3c" height={0.6} walk={sec(f) * 8} bag="#2f5f8a" hatColor="#2f5f8a" />
      <Trees spots={[[-12, -8, 1.3], [11, -4, 1.1], [12, -26, 1.4], [-13, -30, 1.2], [-20, -50, 2], [22, -56, 2.2], [-30, -70, 2.4]]} snow color="#3a5038" seed={6} rug={0.8} />
      <Fence from={[-3.5, 4]} to={[-3.5, -20]} y={0.05} />
      <Fence from={[3.5, 2]} to={[3.5, -18]} y={0.05} />
      <Poles from={[5.5, 6]} to={[5.5, -50]} n={6} seed={6} rug={0.8} flat={(x, zz) => (Math.abs(x) < 8 && zz > -60 ? 0.05 : 1)} />
      <Herd at={[-18, -16]} n={8} r={4} t={sec(f)} kind="horse" seed={6} rug={0.8} s={9} />
      <Particles t={sec(f)} n={700} box={[[-10, 0, -25], [10, 12, 14]]} fall={1.1} color="#ffffff" size={0.05} />
      <Dog position={[1.4, 0.05, z + 0.8]} rotation={Math.PI} run={sec(f) * 10} color="#3a2e26" tail={sec(f) * 8} scale={0.9} />
      <Flag position={[3.5, 0, -46]} t={sec(f)} h={7} />
      <Person position={[1.6, 0.05, z - 6]} rotation={Math.PI} coat="#3f7fd0" height={0.62} walk={sec(f) * 8 + 1} bag="#c8302a" />
      <Person position={[-1.2, 0.05, z - 9]} rotation={Math.PI} coat="#7a4a8a" height={0.58} walk={sec(f) * 8 + 2} bag="#e8d24a" />
      <Smoke at={[6.5, 3.5, -12]} t={sec(f) + 0.7} />
      <Smoke at={[-7, 3.5, -22]} t={sec(f) + 1.4} />
      <mesh position={[-5, 0.5, 2]}><coneGeometry args={[1.1, 1, 6]} /><meshStandardMaterial color="#1e1e22" flatShading /></mesh>
    </Stage>
  )
}

// 7 · Night bus through the city; one person by the window.
export const Bus: React.FC = () => {
  const f = useCurrentFrame()
  const bx = -14 + sec(f) * 6.5
  return (
    <Stage light={{ ...NIGHT, hemiI: 0.9 }}>
      <Rig from={[-1, 3.4, 18]} to={[1.5, 3.2, 16]} lookA={[-2, 2, 0]} lookB={[1, 2, 0]} fov={42} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[600, 600]} /><meshStandardMaterial color="#14161d" /></mesh>
      {Array.from({ length: 8 }, (_, i) => <Block key={i} position={[-60 + i * 18, 0, -16 - (i % 3) * 6]} w={14} h={14 + (i * 7) % 20} lit={0.35} seed={i + 2} night color="#2a2d36" />)}
      {Array.from({ length: 10 }, (_, i) => (
        <group key={i} position={[-60 + i * 14, 0, -4]}>
          <mesh position={[0, 3, 0]}><cylinderGeometry args={[0.07, 0.07, 6, 5]} /><meshStandardMaterial color="#444" /></mesh>
          <mesh position={[0, 6, 0]}><boxGeometry args={[0.6, 0.2, 0.4]} /><meshBasicMaterial color="#ffd49a" /></mesh>
          <pointLight position={[0, 5.6, 0]} color="#ffb870" intensity={18} distance={14} />
        </group>
      ))}
      <mesh position={[30, 40, -120]}><circleGeometry args={[5, 16]} /><meshBasicMaterial color="#f3ead2" fog={false} /></mesh>
      {Array.from({ length: 80 }, (_, i) => <mesh key={i} position={[(Math.sin(i * 12.9) * 160), 30 + (i * 37) % 70, -150 - (i * 53) % 60]}><boxGeometry args={[0.4, 0.4, 0.4]} /><meshBasicMaterial color="#c9cfe6" fog={false} /></mesh>)}
      <Car position={[12 - sec(f) * 9, 0, 3.5]} rotation={Math.PI} color="#8a2a30" lights />
      <Particles t={sec(f)} n={200} box={[[-12, 0, -2], [12, 9, 12]]} fall={0.9} color="#dfe6f5" size={0.04} />
      <group position={[bx, 0, 0]}>
        <mesh position={[0, 1.7, 0]}><boxGeometry args={[11, 2.8, 2.5]} /><meshStandardMaterial color="#4f8a68" emissive="#1d3a2a" emissiveIntensity={0.8} flatShading /></mesh>
        <mesh position={[0, 0.5, 1.3]}><boxGeometry args={[11.1, 0.3, 0.05]} /><meshBasicMaterial color="#d9c48a" /></mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[-4.3 + i * 1.7, 2.2, 1.26]}><planeGeometry args={[1.4, 1]} /><meshStandardMaterial color="#ffe0a8" emissive="#ffcf86" emissiveIntensity={1.6} /></mesh>
        ))}
        <Person position={[1.6, 1.15, 0.9]} rotation={0.2} coat="#2a2f3a" height={0.7} />
        <Person position={[-2.6, 1.15, 0.7]} rotation={0.2} coat="#5a3a4a" height={0.66} />
        <Person position={[-0.6, 1.15, 0.6]} rotation={-0.2} coat="#3a4a3a" height={0.72} />
        <pointLight position={[0, 2.4, 0]} color="#ffd9a0" intensity={8} distance={8} />
      </group>
      {[[-30, 4.5, '#e05a8a'], [-6, 6, '#3fb0c0'], [18, 5, '#e8d24a'], [40, 7, '#7ad07a']].map(([x, h, c], i) => <Sign key={i} position={[x as number, h as number, -9]} color={c as string} w={4} />)}
      <Car position={[-30 + sec(f) * 11, 0, 5.5]} color="#e8e4dc" lights />
      <Person position={[6 - sec(f) * 0.9, 0, 6.5]} rotation={-Math.PI / 2} coat="#5a5a6a" walk={sec(f) * 6} />
      <Person position={[-8 + sec(f) * 0.8, 0, 7]} rotation={Math.PI / 2} coat="#8a3a3a" walk={sec(f) * 6 + 1} height={0.95} />
    </Stage>
  )
}

// 8 · A grandmother walks her grandchild home; a father comes back from work.
export const Family: React.FC = () => {
  const f = useCurrentFrame()
  const w = sec(f) * 0.9
  return (
    <Stage light={GOLD}>
      <Rig from={[w - 4, y(w, 8, 7, 0.7) + 1.7, 8.5]} to={[w - 2.5, y(w, 7, 7, 0.7) + 1.6, 7]} lookA={[w + 0.5, y(w, 0, 7, 0.7) + 1.1, 0]} fov={36} />
      <Terrain size={500} seg={100} seed={7} rugged={0.7} />
      <SunDisc at={[-110, 22, -260]} />
      <Ger position={[14, y(14, -8, 7, 0.7), -8]} rotation={-0.8} smoke={sec(f)} />
      <Person position={[w, y(w, 0, 7, 0.7), 0]} rotation={Math.PI / 2} coat="#5e3b5a" deel height={0.98} walk={sec(f) * 5} arms="hold" />
      <Person position={[w, y(w, 0.55, 7, 0.7), 0.55]} rotation={Math.PI / 2} coat="#e0a03a" height={0.5} walk={sec(f) * 6.5} arms="up" />
      <Person position={[12 - sec(f) * 1.2, y(12 - sec(f) * 1.2, -4, 7, 0.7), -4]} rotation={-Math.PI / 2} coat="#2c3e5a" walk={sec(f) * 5} />
      <Meadow t={f / 30} at={[3, -6]} r={24} grass={800} flowers={300} rocks={18} seed={7} rug={0.7} avoid={(x, z) => z > 1.8} />
      <Herd at={[20, -18]} n={22} r={6} t={sec(f)} seed={7} rug={0.7} s={11} />
      <Fence from={[10, -2]} to={[18, -2]} y={y(14, -2, 7, 0.7)} />
      <Ger position={[22, y(22, -12, 7, 0.7), -12]} rotation={0.4} scale={0.9} />
      <Trees spots={[[-30, -60, 2.2], [-24, -64, 2], [36, -70, 2.4], [42, -66, 2]]} seed={7} rug={0.7} />
      <Clouds t={sec(f)} n={6} y={45} z={-200} />
      <Particles t={sec(f)} n={140} box={[[-6, 0, -4], [10, 5, 6]]} fall={-0.12} color="#fff1cc" size={0.035} />
      <Dog position={[w + 1.4, y(w + 1.4, 1.2, 7, 0.7), 1.2]} rotation={Math.PI / 2} run={sec(f) * 9} color="#2e2620" tail={sec(f) * 9} />
      <Laundry position={[16, y(16, -11, 7, 0.7), -11]} rotation={0.3} t={sec(f)} />
      <Moto position={[12, y(12, -9, 7, 0.7), -9]} rotation={1.2} />
      <Eagle center={[6, 16, -16]} r={10} t={sec(f)} size={1.6} />
    </Stage>
  )
}

// 9 · Graduation day: caps in the air, friends together.
export const Graduation: React.FC = () => {
  const f = useCurrentFrame()
  const t = sec(f)
  const caps = Array.from({ length: 7 }, (_, i) => {
    const up = Math.max(0, t - 1.2)
    return [(-3 + i) * 0.9 + Math.sin(i) * 0.4, 2 + up * 5.5 - up * up * 1.8, Math.cos(i * 2) * 0.6, up * (3 + i)] as const
  })
  return (
    <Stage light={MORNING}>
      <Rig from={[0, 1.8, 13]} to={[0, 2.2, 10]} lookA={[0, 2.2, 0]} lookB={[0, 3.4, 0]} fov={42} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><meshStandardMaterial color="#7f9a5a" flatShading /></mesh>
      <group position={[0, 0, -14]}>
        <mesh position={[0, 5, 0]} castShadow><boxGeometry args={[24, 10, 4]} /><meshStandardMaterial color="#d8cbb4" flatShading /></mesh>
        {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-10.5 + i * 3, 4, 2.2]}><cylinderGeometry args={[0.45, 0.45, 8, 8]} /><meshStandardMaterial color="#efe6d4" flatShading /></mesh>)}
        <mesh position={[0, 11, 0]}><coneGeometry args={[14, 3, 4]} /><meshStandardMaterial color="#cbbda5" flatShading /></mesh>
      </group>
      {Array.from({ length: 7 }, (_, i) => (
        <Person key={i} position={[(-3 + i) * 0.9, 0, Math.cos(i * 2) * 0.6]} coat="#1e2230" height={0.95 + (i % 3) * 0.04} arms={t > 1.0 ? 'up' : 'down'} cap={t < 1.2} skin={i % 2 ? '#c99a74' : '#b8865f'} />
      ))}
      <Meadow t={f / 30} at={[0, 0]} r={18} grass={500} flowers={180} rocks={0} flat={() => 0} grassColor="#5f7a3a" avoid={(x, z) => Math.abs(x) < 4.5 && Math.abs(z) < 2} />
      {[-11, -7, 7, 11].map((x, i) => <RoundTree key={i} position={[x, 0, -6]} scale={1.3} />)}
      {Array.from({ length: 3 }, (_, i) => <mesh key={i} position={[-6 + i * 6, 12 + i * 0.3, -11.5]}><cylinderGeometry args={[0.05, 0.05, 4, 5]} /><meshStandardMaterial color="#888" /></mesh>)}
      <mesh position={[0.9, 13.4, -11.5]}><planeGeometry args={[1.8, 0.9]} /><meshStandardMaterial color="#c8302a" side={2} /></mesh>
      {Array.from({ length: 90 }, (_, i) => {
        const up = Math.max(0, t - 1.4)
        const x = Math.sin(i * 7.1) * 6, z0 = Math.cos(i * 3.3) * 2, h = 7 - ((up * (1 + (i % 5) * 0.2) + (i % 13) * 0.3) % 8)
        return t > 1.4 ? <mesh key={'c' + i} position={[x + Math.sin(t * 2 + i) * 0.3, h, z0]} rotation={[t * 3 + i, t * 2 + i, 0]}><planeGeometry args={[0.12, 0.08]} /><meshBasicMaterial color={['#d78b55', '#e8d24a', '#3f7fd0', '#e8e4d8', '#c8302a'][i % 5]} side={2} /></mesh> : null
      })}
      <Clouds t={t} n={6} y={40} z={-150} />
      {t >= 1.2 && caps.map(([x, yy, z, r], i) => (
        <mesh key={i} position={[x, yy, z]} rotation={[r, r * 0.7, 0]}><boxGeometry args={[0.5, 0.05, 0.5]} /><meshStandardMaterial color="#1b1b22" flatShading /></mesh>
      ))}
      {[[-6, 3.5, '#8a3a3a'], [-5.2, 3.8, '#3a5a7a'], [5.4, 3.4, '#6b4a7a'], [6.2, 3.7, '#2f5f4a']].map(([x, z, c], i) => <Person key={'p' + i} position={[x as number, 0, z as number]} rotation={i < 2 ? 0.6 : -0.6} coat={c as string} height={1.0} arms={i % 2 ? 'up' : 'hold'} />)}
      {[[-5.6, 3.6], [5.8, 3.5]].map(([x, z], i) => <mesh key={'b' + i} position={[x, 1.55, z + 0.4]}><icosahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color={['#e8504a', '#e8d24a'][i]} flatShading /></mesh>)}
      <Flag position={[-9, 0, -9]} t={t} h={8} />
      <mesh position={[0, 8.4, -11.8]}><boxGeometry args={[10, 1.4, 0.1]} /><meshStandardMaterial color="#2f5fa8" /></mesh>
      <mesh position={[0, 8.4, -11.7]}><planeGeometry args={[9.2, 0.6]} /><meshBasicMaterial color="#e8d24a" /></mesh>
    </Stage>
  )
}

// 10 · Night over the land: lives light up one by one, then everywhere.
export const LivesShot: React.FC<{ dive?: boolean }> = ({ dive }) => {
  const f = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const on = interpolate(f, [0, durationInFrames * 0.75], [0.002, 1], { extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) })
  return (
    <Stage light={{ ...NIGHT, fogFar: 600 }}>
      {dive
        ? <Rig from={[0, 70, 120]} to={[0.6, 2.2, -18]} lookA={[0, 0, -40]} lookB={[0.6, 1.2, -20]} fov={55} />
        : <Rig from={[0, 40, 80]} to={[0, 140, 220]} lookA={[0, 0, -20]} lookB={[0, 0, -40]} fov={55} />}
      <Terrain size={900} seg={120} pal={DUSK} rugged={0.3} />
      {Array.from({ length: 60 }, (_, i) => <mesh key={i} position={[(Math.sin(i * 12.9) * 500), 120 + (i * 37) % 160, -400 - (i * 53) % 100]}><boxGeometry args={[0.8, 0.8, 0.8]} /><meshBasicMaterial color="#c9cfe6" fog={false} /></mesh>)}
      <mesh position={[-120, 160, -420]}><circleGeometry args={[12, 20]} /><meshBasicMaterial color="#f3ead2" fog={false} /></mesh>
      <Lives n={5000} on={dive ? 1 : on} radius={260} />
      {dive && <mesh position={[0.6, heightAt(0.6, -20, 1, 0.3) + 0.8, -20]}><boxGeometry args={[0.6, 0.6, 0.6]} /><meshBasicMaterial color="#d78b55" /></mesh>}
      <Meteor t={f / 30} start={1.2} from={[80, 150, -380]} />
      <Meteor t={f / 30} start={3.4} from={[20, 170, -400]} dir={[-50, -30, 0]} />
    </Stage>
  )
}

// 12 · Sunset: one person on a hill looking at the horizon.
export const Hill: React.FC = () => {
  const f = useCurrentFrame()
  const a = 0.5 + sec(f) * 0.035
  const h0 = heightAt(0, 0, 11) + 3
  return (
    <Stage light={SUNSET}>
      <Rig from={[Math.sin(a * 0.3) * 8, h0 + 3.6, 24]} to={[Math.sin(a * 0.3 + 0.1) * 7, h0 + 3.8, 20]} lookA={[0, h0 + 5.5, -30]} fov={34} />
      <Terrain size={800} seg={120} seed={11} pal={DUSK} />
      {/* the hill */}
      <mesh position={[0, h0 - 4, 0]}><icosahedronGeometry args={[9, 1]} /><meshStandardMaterial color="#4a4632" flatShading /></mesh>
      <SunDisc at={[0, 14, -320]} color="#ffd29a" r={16} />
      <Person position={[0, h0 + 4.4, 0]} rotation={Math.PI} coat="#2b2530" deel height={1} />
      <Ger position={[-30, y(-30, -70, 11), -70]} scale={1.2} smoke={sec(f)} />
      <Herd at={[24, -60]} n={16} r={7} t={sec(f)} seed={11} />
      <Ovoo position={[3.2, h0 + 3.2, -1.5]} t={sec(f)} />
      <Clouds t={sec(f)} n={8} y={40} z={-260} color="#ffb88a" />
      <Birds t={sec(f)} from={[-40, h0 + 22, -80]} dir={[5, 0.4, 0]} n={7} size={1.5} color="#3a2424" />
      <Particles t={sec(f)} n={160} box={[[-8, h0, -10], [8, h0 + 10, 16]]} fall={-0.12} color="#ffd8a8" size={0.04} />
      <Rider position={[-30 + sec(f) * 2.5, y(-30 + sec(f) * 2.5, -50, 11) , -50]} t={sec(f) * 0.5} horse="#2a1e18" coat="#3a2a2a" />
      {Array.from({ length: 40 }, (_, i) => <mesh key={'s' + i} position={[Math.sin(i * 9.1) * 200, 80 + (i * 29) % 90, -330]}><boxGeometry args={[0.6, 0.6, 0.6]} /><meshBasicMaterial color="#fff1d8" transparent opacity={Math.min(1, Math.max(0, sec(f) - 5 - (i % 5) * 0.6) / 2)} fog={false} /></mesh>)}
      <pointLight position={[-30, y(-30, -70, 11) + 2, -66]} color="#ffb060" intensity={14} distance={20} />
      <Dog position={[1.2, h0 + 4.4, 0.6]} rotation={Math.PI} color="#2a2420" />
    </Stage>
  )
}
