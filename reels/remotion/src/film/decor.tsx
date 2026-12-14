// Decorations that fill the low-poly world: grass, flowers, rocks, trees, herds, clouds, birds, snow, dust motes.
import React, { useMemo, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { heightAt } from './world'

type V3 = [number, number, number]
const rnd = (i: number, s = 0) => {
  const h = Math.sin(i * 91.37 + s * 12.9898 + 7.13) * 43758.5453
  return h - Math.floor(h)
}

type Ground = { seed?: number; rug?: number; flat?: (x: number, z: number) => number }
const gy = (x: number, z: number, g: Ground) => heightAt(x, z, g.seed ?? 1, g.rug ?? 1) * (g.flat ? g.flat(x, z) : 1)

/** Instanced copies of one geometry, placed by a function. */
const Inst: React.FC<{ geo: THREE.BufferGeometry; color: string; n: number; place: (i: number, m: THREE.Object3D) => void; cast?: boolean; basic?: boolean; colorAt?: (i: number) => string }> = ({ geo, color, n, place, cast, basic, colorAt }) => {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    for (let i = 0; i < n; i++) {
      place(i, o)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      if (colorAt) m.setColorAt(i, new THREE.Color(colorAt(i)))
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} castShadow={cast} frustumCulled={false}>
      {basic ? <meshBasicMaterial color={colorAt ? '#fff' : color} /> : <meshStandardMaterial color={colorAt ? '#fff' : color} flatShading roughness={1} />}
    </instancedMesh>
  )
}

/** Grass tufts, wild flowers and rocks scattered on the ground in a ring around `at`. */
export const Meadow: React.FC<Ground & { at?: [number, number]; r?: number; grass?: number; flowers?: number; rocks?: number; grassColor?: string; flowerColors?: string[]; s?: number; avoid?: (x: number, z: number) => boolean; t?: number }> = ({ t = 0, at = [0, 0], r = 40, grass = 500, flowers = 160, rocks = 30, grassColor = '#6f7d33', flowerColors = ['#e8d24a', '#f2efe6', '#c46aa8', '#e07a4a'], s = 1, avoid, ...g }) => {
  const pos = (i: number, salt: number): [number, number] => {
    for (let k = 0; k < 6; k++) {
      const a = rnd(i * 7 + k, salt + s) * Math.PI * 2, d = Math.sqrt(rnd(i * 13 + k, salt + s + 1)) * r
      const x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d
      if (!avoid || !avoid(x, z)) return [x, z]
    }
    return [at[0] + 999, at[1]]
  }
  const geos = useMemo(() => ({ grass: new THREE.ConeGeometry(0.1, 0.36, 3), flower: new THREE.OctahedronGeometry(0.09, 0), rock: new THREE.DodecahedronGeometry(0.5, 0) }), [])
  return (
    <group>
      <Inst geo={geos.grass} color={grassColor} n={grass} place={(i, o) => { const [x, z] = pos(i, 1); o.position.set(x, gy(x, z, g) + 0.2, z); o.rotation.set((rnd(i, 4) - 0.5) * 0.5, rnd(i, 5) * 3, (rnd(i, 6) - 0.5) * 0.5 + Math.sin(t * 1.6 + x * 0.35 + z * 0.2) * 0.22); o.scale.setScalar(0.7 + rnd(i, 7) * 0.9) }}
        colorAt={(i) => (rnd(i, 8) > 0.5 ? grassColor : '#8f9a45')} />
      <Inst geo={geos.flower} color="#fff" n={flowers} basic place={(i, o) => { const [x, z] = pos(i, 2); o.position.set(x, gy(x, z, g) + 0.18, z); o.rotation.set(0, 0, 0); o.scale.setScalar(0.8 + rnd(i, 9) * 0.8) }}
        colorAt={(i) => flowerColors[Math.floor(rnd(i, 10) * flowerColors.length)]} />
      <Inst geo={geos.rock} color="#8d8577" n={rocks} cast place={(i, o) => { const [x, z] = pos(i, 3); o.position.set(x, gy(x, z, g) + 0.05, z); o.rotation.set(rnd(i, 11) * 3, rnd(i, 12) * 3, 0); o.scale.set(0.6 + rnd(i, 13) * 1.6, 0.4 + rnd(i, 14) * 0.7, 0.6 + rnd(i, 15) * 1.4) }}
        colorAt={(i) => (rnd(i, 16) > 0.5 ? '#8d8577' : '#7a7468')} />
    </group>
  )
}

/** Larch / pine trees, a few clusters. */
export const Trees: React.FC<Ground & { spots: [number, number, number?][]; snow?: boolean; color?: string }> = ({ spots, snow, color = '#3f5a35', ...g }) => (
  <group>
    {spots.map(([x, z, sc = 1], i) => {
      const h = gy(x, z, g)
      return (
        <group key={i} position={[x, h, z]} scale={sc * (0.8 + rnd(i, 3) * 0.5)}>
          <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.12, 0.16, 1.2, 5]} /><meshStandardMaterial color="#5a4030" flatShading /></mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[0, 1.6 + k * 0.9, 0]} castShadow><coneGeometry args={[1.25 - k * 0.32, 1.6, 6]} /><meshStandardMaterial color={snow && k === 2 ? '#eef2f6' : color} flatShading /></mesh>
          ))}
        </group>
      )
    })}
  </group>
)

/** Sheep, goats or horses grazing, with a small bob. */
export const Herd: React.FC<Ground & { at: [number, number]; n?: number; r?: number; t: number; kind?: 'sheep' | 'horse'; s?: number }> = ({ at, n = 14, r = 6, t, kind = 'sheep', s = 1, ...g }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const a = rnd(i, s) * Math.PI * 2, d = Math.sqrt(rnd(i, s + 1)) * r
      const x = at[0] + Math.cos(a) * d + Math.sin(t * 0.3 + i) * 0.2, z = at[1] + Math.sin(a) * d
      const rot = rnd(i, s + 2) * Math.PI * 2
      const bob = Math.max(0, Math.sin(t * 2 + i * 1.7)) * 0.08
      const h = gy(x, z, g)
      if (kind === 'horse') {
        const c = ['#6b4a32', '#3a2a22', '#a8835a', '#e8e0d2'][i % 4]
        return (
          <group key={i} position={[x, h, z]} rotation={[0, rot, 0]}>
            <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[1.5, 0.6, 0.5]} /><meshStandardMaterial color={c} flatShading /></mesh>
            <mesh position={[0.85, 1.5 - bob * 4, 0]} rotation={[0, 0, -0.9 + bob * 3]} castShadow><boxGeometry args={[0.7, 0.32, 0.3]} /><meshStandardMaterial color={c} flatShading /></mesh>
            {[[-0.55, -0.18], [-0.55, 0.18], [0.55, -0.18], [0.55, 0.18]].map(([lx, lz], k) => <mesh key={k} position={[lx, 0.42, lz]}><boxGeometry args={[0.14, 0.85, 0.14]} /><meshStandardMaterial color={c} /></mesh>)}
            <mesh position={[-0.82, 1.0, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.12, 0.6, 0.1]} /><meshStandardMaterial color="#1c1714" /></mesh>
          </group>
        )
      }
      const wool = i % 5 === 0 ? '#3a3330' : i % 3 === 0 ? '#d8c9ae' : '#efe9dc'
      return (
        <group key={i} position={[x, h, z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow><icosahedronGeometry args={[0.38, 0]} /><meshStandardMaterial color={wool} flatShading /></mesh>
          <mesh position={[0.4, 0.42 - bob, 0]}><boxGeometry args={[0.24, 0.2, 0.18]} /><meshStandardMaterial color="#2d2724" flatShading /></mesh>
          {[[-0.18, -0.14], [-0.18, 0.14], [0.18, -0.14], [0.18, 0.14]].map(([lx, lz], k) => <mesh key={k} position={[lx, 0.12, lz]}><boxGeometry args={[0.07, 0.25, 0.07]} /><meshStandardMaterial color="#2d2724" /></mesh>)}
        </group>
      )
    })}
  </group>
)

/** Soft low-poly clouds drifting slowly. */
export const Clouds: React.FC<{ t: number; n?: number; y?: number; z?: number; spread?: number; color?: string; speed?: number; s?: number }> = ({ t, n = 7, y = 55, z = -180, spread = 260, color = '#fff6ea', speed = 1.2, s = 1 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const x = ((rnd(i, s) - 0.5) * spread + t * speed * (0.6 + rnd(i, s + 1)) + spread) % spread - spread / 2
      const sc = 6 + rnd(i, s + 2) * 9
      return (
        <group key={i} position={[x, y + rnd(i, s + 3) * 30, z - rnd(i, s + 4) * 120]} scale={[sc * 1.6, sc * 0.7, sc]}>
          {[[0, 0, 0, 1], [0.9, -0.15, 0.1, 0.75], [-0.85, -0.2, 0, 0.7], [0.3, 0.35, -0.1, 0.65]].map(([cx, cy, cz, r], k) => (
            <mesh key={k} position={[cx, cy, cz]}><icosahedronGeometry args={[r, 0]} /><meshStandardMaterial color={color} flatShading fog={false} emissive={color} emissiveIntensity={0.25} /></mesh>
          ))}
        </group>
      )
    })}
  </group>
)

/** A small flock flapping across the sky. */
export const Birds: React.FC<{ t: number; from: V3; dir?: V3; n?: number; color?: string; size?: number }> = ({ t, from, dir = [3, 0.2, 0], n = 5, color = '#2a2420', size = 1 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const off: V3 = [-(i % 2 ? i : -i) * 0.6 * size - i * 0.9 * size, -i * 0.25 * size, i * 0.5 * size]
      const p: V3 = [from[0] + dir[0] * t + off[0], from[1] + dir[1] * t + off[1] + Math.sin(t * 2 + i) * 0.2, from[2] + dir[2] * t + off[2]]
      const flap = Math.sin(t * 9 + i * 1.3) * 0.6
      return (
        <group key={i} position={p} scale={size}>
          <mesh rotation={[0, 0, flap]} position={[0, 0, 0.35]}><boxGeometry args={[0.15, 0.03, 0.7]} /><meshBasicMaterial color={color} /></mesh>
          <mesh rotation={[0, 0, flap]} position={[0, 0, -0.35]}><boxGeometry args={[0.15, 0.03, 0.7]} /><meshBasicMaterial color={color} /></mesh>
          <mesh><boxGeometry args={[0.4, 0.08, 0.12]} /><meshBasicMaterial color={color} /></mesh>
        </group>
      )
    })}
  </group>
)

/** Falling snow (or floating motes) inside a box around the camera's view. */
export const Particles: React.FC<{ t: number; n?: number; box: [V3, V3]; fall?: number; color?: string; size?: number; drift?: number; s?: number }> = ({ t, n = 400, box, fall = 1.2, color = '#ffffff', size = 0.06, drift = 0.4, s = 1 }) => {
  const geo = useMemo(() => new THREE.OctahedronGeometry(size, 0), [size])
  const [a, b] = box
  return (
    <Inst geo={geo} color={color} n={n} basic place={(i, o) => {
      const h = b[1] - a[1]
      const yy = ((rnd(i, s + 1) * h - t * fall * (0.6 + rnd(i, s + 2) * 0.8)) % h + h) % h + a[1]
      o.position.set(a[0] + rnd(i, s) * (b[0] - a[0]) + Math.sin(t * 0.8 + i) * drift, yy, a[2] + rnd(i, s + 3) * (b[2] - a[2]))
      o.rotation.set(t + i, t * 0.7 + i, 0)
      o.scale.setScalar(0.6 + rnd(i, s + 4) * 0.9)
    }} />
  )
}

/** An ovoo: a stone cairn with a pole and blue silk scarves. */
export const Ovoo: React.FC<{ position: V3; t: number }> = ({ position, t }) => (
  <group position={position}>
    <mesh position={[0, 0.6, 0]} castShadow><coneGeometry args={[1.4, 1.6, 7]} /><meshStandardMaterial color="#8a8070" flatShading /></mesh>
    <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.05, 0.06, 2.6, 5]} /><meshStandardMaterial color="#6b5a44" /></mesh>
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[0.35 + k * 0.05, 2.9 - k * 0.35, 0]} rotation={[0, 0, -0.3 + Math.sin(t * 3 + k) * 0.25]}><planeGeometry args={[0.7, 0.14]} /><meshStandardMaterial color={['#3f7fd0', '#5f9ae0', '#e8e4d8'][k]} side={THREE.DoubleSide} /></mesh>
    ))}
  </group>
)

/** Wooden poles with a sagging wire. */
export const Poles: React.FC<Ground & { from: [number, number]; to: [number, number]; n?: number }> = ({ from, to, n = 6, ...g }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const k = i / (n - 1), x = from[0] + (to[0] - from[0]) * k, z = from[1] + (to[1] - from[1]) * k
      return (
        <group key={i} position={[x, gy(x, z, g), z]}>
          <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.08, 0.1, 5, 5]} /><meshStandardMaterial color="#5a4632" flatShading /></mesh>
          <mesh position={[0, 4.7, 0]}><boxGeometry args={[1.2, 0.08, 0.08]} /><meshStandardMaterial color="#5a4632" /></mesh>
        </group>
      )
    })}
  </group>
)

/** Simple low-poly car. */
export const Car: React.FC<{ position: V3; rotation?: number; color?: string; lights?: boolean }> = ({ position, rotation = 0, color = '#c9c2b4', lights }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[3.6, 0.7, 1.6]} /><meshStandardMaterial color={color} flatShading /></mesh>
    <mesh position={[-0.2, 1.1, 0]}><boxGeometry args={[2, 0.5, 1.45]} /><meshStandardMaterial color="#2b3440" flatShading /></mesh>
    {[[-1.2, -0.8], [-1.2, 0.8], [1.2, -0.8], [1.2, 0.8]].map(([x, z], k) => <mesh key={k} position={[x, 0.3, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.2, 8]} /><meshStandardMaterial color="#1a1a1e" /></mesh>)}
    {lights && <mesh position={[1.81, 0.6, 0]}><boxGeometry args={[0.05, 0.2, 1.3]} /><meshBasicMaterial color="#fff2c8" /></mesh>}
  </group>
)

/** Bare winter-street lamp or a city tree: a round crown. */
export const RoundTree: React.FC<{ position: V3; color?: string; scale?: number }> = ({ position, color = '#6a7f3a', scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.12, 0.16, 2, 5]} /><meshStandardMaterial color="#5a4030" /></mesh>
    <mesh position={[0, 2.6, 0]} castShadow><icosahedronGeometry args={[1.2, 0]} /><meshStandardMaterial color={color} flatShading /></mesh>
  </group>
)
