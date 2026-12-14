// Second detail kit: dogs, riders, eagle, river, laundry, cart, motorbike, hitching post, flags, kites, lamps, signs.
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { Person } from './world'

type V3 = [number, number, number]
const M: React.FC<{ c: string; basic?: boolean; e?: number }> = ({ c, basic, e }) =>
  basic ? <meshBasicMaterial color={c} /> : <meshStandardMaterial color={c} flatShading emissive={e ? c : undefined} emissiveIntensity={e} />

/** A dog; `run` animates legs and bob. */
export const Dog: React.FC<{ position: V3; rotation?: number; color?: string; run?: number; tail?: number; scale?: number }> = ({ position, rotation = 0, color = '#5a4330', run, tail = 0, scale = 1 }) => {
  const sw = run === undefined ? 0 : Math.sin(run) * 0.7
  const bob = run === undefined ? 0 : Math.abs(Math.cos(run)) * 0.06
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <group position={[0, bob, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow><boxGeometry args={[0.7, 0.28, 0.26]} /><M c={color} /></mesh>
        <mesh position={[0.42, 0.6, 0]} castShadow><boxGeometry args={[0.26, 0.24, 0.22]} /><M c={color} /></mesh>
        <mesh position={[0.58, 0.56, 0]}><boxGeometry args={[0.14, 0.1, 0.12]} /><M c="#2a1f18" /></mesh>
        {[-0.07, 0.07].map((z, i) => <mesh key={i} position={[0.38, 0.76, z]}><coneGeometry args={[0.05, 0.12, 3]} /><M c="#2a1f18" /></mesh>)}
        <mesh position={[-0.42, 0.55, 0]} rotation={[0, 0, 0.9 + Math.sin(tail) * 0.3]}><boxGeometry args={[0.06, 0.3, 0.06]} /><M c={color} /></mesh>
        {[[0.25, -0.09, 1], [0.25, 0.09, -1], [-0.25, -0.09, -1], [-0.25, 0.09, 1]].map(([x, z, s], i) => (
          <mesh key={i} position={[x, 0.16, z]} rotation={[0, 0, sw * s]}><boxGeometry args={[0.07, 0.32, 0.07]} /><M c={color} /></mesh>
        ))}
      </group>
    </group>
  )
}

/** A horse with a rider in a deel, galloping. */
export const Rider: React.FC<{ position: V3; rotation?: number; t: number; horse?: string; coat?: string }> = ({ position, rotation = 0, t, horse = '#6b4a32', coat = '#2f5f8a' }) => {
  const g = t * 11, sw = Math.sin(g) * 0.6, bob = Math.abs(Math.cos(g)) * 0.12
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group position={[0, bob, 0]}>
        <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[1.5, 0.6, 0.5]} /><M c={horse} /></mesh>
        <mesh position={[0.9, 1.6, 0]} rotation={[0, 0, -0.5]} castShadow><boxGeometry args={[0.7, 0.32, 0.3]} /><M c={horse} /></mesh>
        <mesh position={[-0.85, 1.25, 0]} rotation={[0, 0, 1.1 + sw * 0.3]}><boxGeometry args={[0.12, 0.7, 0.1]} /><M c="#1c1714" /></mesh>
        {[[-0.55, -0.18, 1], [-0.55, 0.18, -1], [0.55, -0.18, -1], [0.55, 0.18, 1]].map(([x, z, s], k) => (
          <group key={k} position={[x, 0.85, z]} rotation={[0, 0, sw * s]}><mesh position={[0, -0.42, 0]}><boxGeometry args={[0.14, 0.85, 0.14]} /><M c={horse} /></mesh></group>
        ))}
        <group position={[0.05, 0.9, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.8}>
          <Person position={[0, 0.2, 0]} coat={coat} deel hatColor="#8a2a2a" arms="hold" />
        </group>
      </group>
    </group>
  )
}

/** A big bird of prey circling. */
export const Eagle: React.FC<{ center: V3; r: number; t: number; speed?: number; size?: number; phase?: number }> = ({ center, r, t, speed = 0.25, size = 1.4, phase = 0 }) => {
  const a = t * speed + phase
  const flap = Math.sin(t * 2.2) * 0.25
  return (
    <group position={[center[0] + Math.cos(a) * r, center[1] + Math.sin(t * 0.6) * 1.5, center[2] + Math.sin(a) * r]} rotation={[0, -a, 0.25]} scale={size}>
      <mesh><boxGeometry args={[0.3, 0.14, 1.0]} /><M c="#3a2a1e" basic /></mesh>
      <mesh position={[0, 0, 0.6]}><boxGeometry args={[0.18, 0.14, 0.22]} /><M c="#e8e0d0" basic /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.1, 0, 0]} rotation={[0, 0, s * flap]}><boxGeometry args={[2.0, 0.05, 0.6]} /><M c="#2a1e16" basic /></mesh>
      ))}
    </group>
  )
}

/** A winding river ribbon on the ground (flat plane strips). */
export const River: React.FC<{ pts: [number, number][]; y?: (x: number, z: number) => number; width?: number; color?: string; t?: number }> = ({ pts, y = () => 0, width = 4, color = '#6f9fc0', t = 0 }) => {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)))
    const N = 120, pos: number[] = [], idx: number[] = []
    for (let i = 0; i <= N; i++) {
      const p = curve.getPoint(i / N), d = curve.getTangent(i / N)
      const nx = -d.z, nz = d.x, w = width * (0.8 + 0.4 * Math.sin(i * 0.3))
      for (const s of [-1, 1]) { const x = p.x + nx * w / 2 * s, z = p.z + nz * w / 2 * s; pos.push(x, y(x, z) + 0.08, z) }
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    return g
  }, [pts, width, y])
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.25} metalness={0.1} emissive={color} emissiveIntensity={0.15 + Math.sin(t * 2) * 0.03} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Laundry on a line between two poles, swaying. */
export const Laundry: React.FC<{ position: V3; rotation?: number; t: number; len?: number }> = ({ position, rotation = 0, t, len = 4 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {[0, len].map((x, i) => <mesh key={i} position={[x, 0.9, 0]}><cylinderGeometry args={[0.04, 0.05, 1.8, 5]} /><M c="#6b5a44" /></mesh>)}
    <mesh position={[len / 2, 1.75, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.01, 0.01, len, 3]} /><M c="#d0c8b8" /></mesh>
    {['#c8302a', '#3f7fd0', '#e8d24a', '#efe9dc', '#7a4a8a'].map((c, i) => (
      <mesh key={i} position={[0.5 + i * (len - 1) / 4, 1.45, 0]} rotation={[Math.sin(t * 2.5 + i) * 0.25, 0, 0]}><planeGeometry args={[0.5, 0.6]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} flatShading /></mesh>
    ))}
  </group>
)

/** Wooden cart with two wheels. */
export const Cart: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.8, 0]} castShadow><boxGeometry args={[1.8, 0.3, 1.1]} /><M c="#8a6a48" /></mesh>
    <mesh position={[1.6, 0.65, 0.3]} rotation={[0, 0, -0.15]}><boxGeometry args={[1.6, 0.08, 0.08]} /><M c="#6b5034" /></mesh>
    <mesh position={[1.6, 0.65, -0.3]} rotation={[0, 0, -0.15]}><boxGeometry args={[1.6, 0.08, 0.08]} /><M c="#6b5034" /></mesh>
    {[-0.62, 0.62].map((z, i) => <mesh key={i} position={[0, 0.55, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.55, 0.55, 0.08, 10]} /><M c="#5a4030" /></mesh>)}
    <mesh position={[0, 1.05, 0]}><boxGeometry args={[1.2, 0.2, 0.8]} /><M c="#e9e1d2" /></mesh>
  </group>
)

/** Motorbike, parked or moving. */
export const Moto: React.FC<{ position: V3; rotation?: number; color?: string; rider?: string }> = ({ position, rotation = 0, color = '#b8323a', rider }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {[-0.6, 0.6].map((x, i) => <mesh key={i} position={[x, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.12, 10]} /><M c="#1a1a1e" /></mesh>)}
    <mesh position={[0, 0.7, 0]} castShadow><boxGeometry args={[1.1, 0.3, 0.3]} /><M c={color} /></mesh>
    <mesh position={[0.55, 1.0, 0]}><boxGeometry args={[0.08, 0.5, 0.6]} /><M c="#2a2a2e" /></mesh>
    {rider && <group position={[-0.1, 0.45, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.85}><Person position={[0, 0, 0]} coat={rider} arms="hold" /></group>}
  </group>
)

/** Hitching rope (uyaa) with a tied horse. */
export const Uyaa: React.FC<{ position: V3; rotation?: number; t: number }> = ({ position, rotation = 0, t }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {[0, 3].map((x, i) => <mesh key={i} position={[x, 0.7, 0]}><cylinderGeometry args={[0.06, 0.07, 1.4, 5]} /><M c="#5a4632" /></mesh>)}
    <mesh position={[1.5, 1.3, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.02, 3, 3]} /><M c="#c8b89a" /></mesh>
    <group position={[1.4, 0, 1.0]} rotation={[0, Math.PI / 2 + Math.sin(t * 0.7) * 0.08, 0]}>
      <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[1.5, 0.6, 0.5]} /><M c="#a8835a" /></mesh>
      <mesh position={[0.85, 1.5 + Math.sin(t * 1.3) * 0.05, 0]} rotation={[0, 0, -0.7]}><boxGeometry args={[0.7, 0.32, 0.3]} /><M c="#a8835a" /></mesh>
      <mesh position={[0, 1.5, 0]}><boxGeometry args={[0.5, 0.12, 0.55]} /><M c="#7a2a2a" /></mesh>
      {[[-0.55, -0.18], [-0.55, 0.18], [0.55, -0.18], [0.55, 0.18]].map(([lx, lz], k) => <mesh key={k} position={[lx, 0.42, lz]}><boxGeometry args={[0.14, 0.85, 0.14]} /><M c="#a8835a" /></mesh>)}
      <mesh position={[-0.82, 1.0, 0]} rotation={[0, 0, 0.4 + Math.sin(t * 3) * 0.15]}><boxGeometry args={[0.12, 0.6, 0.1]} /><M c="#2a1e16" /></mesh>
    </group>
  </group>
)

/** Waving flag on a pole. */
export const Flag: React.FC<{ position: V3; t: number; h?: number; colors?: string[] }> = ({ position, t, h = 6, colors = ['#c8302a', '#2f5fa8', '#c8302a'] }) => (
  <group position={position}>
    <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.05, 0.06, h, 6]} /><M c="#9a9a9a" /></mesh>
    {colors.map((c, i) => (
      <mesh key={i} position={[0.3 + i * 0.6, h - 0.5, 0]} rotation={[0, Math.sin(t * 3 + i * 0.8) * 0.35, 0]}><planeGeometry args={[0.6, 1]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} /></mesh>
    ))}
  </group>
)

/** A kite on a string. */
export const Kite: React.FC<{ anchor: V3; t: number; color?: string }> = ({ anchor, t, color = '#e0503a' }) => {
  const p: V3 = [anchor[0] + 3 + Math.sin(t * 1.1) * 0.6, anchor[1] + 3.6 + Math.sin(t * 1.7) * 0.5, anchor[2] - 3]
  const mid: V3 = [(anchor[0] + p[0]) / 2, (anchor[1] + p[1]) / 2, (anchor[2] + p[2]) / 2]
  const len = Math.hypot(p[0] - anchor[0], p[1] - anchor[1], p[2] - anchor[2])
  const dir = new THREE.Vector3(p[0] - anchor[0], p[1] - anchor[1], p[2] - anchor[2]).normalize()
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  return (
    <group>
      <mesh position={mid} quaternion={q}><cylinderGeometry args={[0.01, 0.01, len, 3]} /><M c="#f0ead8" basic /></mesh>
      <mesh position={p} rotation={[0, 0, Math.PI / 4 + Math.sin(t * 2) * 0.2]}><planeGeometry args={[0.9, 0.9]} /><meshStandardMaterial color={color} side={THREE.DoubleSide} /></mesh>
      {[0, 1, 2].map((k) => <mesh key={k} position={[p[0] - 0.1 * k, p[1] - 0.7 - k * 0.35, p[2]]} rotation={[0, 0, Math.sin(t * 4 + k) * 0.5]}><planeGeometry args={[0.18, 0.1]} /><M c={['#e8d24a', '#3f7fd0', '#e8d24a'][k]} basic /></mesh>)}
    </group>
  )
}

/** Street lamp with a warm glow. */
export const Lamp: React.FC<{ position: V3; on?: boolean }> = ({ position, on = true }) => (
  <group position={position}>
    <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.07, 0.09, 5, 6]} /><M c="#3a3a40" /></mesh>
    <mesh position={[0.4, 5, 0]}><boxGeometry args={[0.9, 0.08, 0.08]} /><M c="#3a3a40" /></mesh>
    <mesh position={[0.8, 4.85, 0]}><boxGeometry args={[0.4, 0.15, 0.3]} /><M c={on ? '#ffd49a' : '#888'} basic={on} /></mesh>
    {on && <pointLight position={[0.8, 4.5, 0]} color="#ffb870" intensity={10} distance={10} />}
  </group>
)

/** Glowing shop sign (coloured bars, no readable text). */
export const Sign: React.FC<{ position: V3; color?: string; w?: number }> = ({ position, color = '#e05a8a', w = 3 }) => (
  <group position={position}>
    <mesh><boxGeometry args={[w, 0.7, 0.1]} /><M c="#1a1a22" /></mesh>
    <mesh position={[0, 0, 0.06]}><planeGeometry args={[w * 0.85, 0.35]} /><M c={color} basic /></mesh>
  </group>
)

/** Shooting star streak. */
export const Meteor: React.FC<{ t: number; start: number; from: V3; dir?: V3 }> = ({ t, start, from, dir = [-60, -25, 0] }) => {
  const k = (t - start) / 0.8
  if (k < 0 || k > 1) return null
  const p: V3 = [from[0] + dir[0] * k, from[1] + dir[1] * k, from[2] + dir[2] * k]
  return (
    <group position={p} rotation={[0, 0, Math.atan2(dir[1], dir[0])]}>
      <mesh position={[-3, 0, 0]}><boxGeometry args={[6, 0.25, 0.25]} /><meshBasicMaterial color="#fff6dc" transparent opacity={1 - k} fog={false} /></mesh>
    </group>
  )
}
