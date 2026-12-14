// Toy-brick kit: studded plates and bricks with a plastic sheen, a brick ger, toy figures, trees, sheep, buildings.
// Original designs (no brand shapes): bricks are generic studded blocks, figures are simple rounded toys.
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

export type V3 = [number, number, number]
export const U = 1 // one stud pitch
export const PLATE = 0.4 // plate height
export const BRICK = 1.2 // brick height

const hash = (i: number, s = 0) => { const h = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return h - Math.floor(h) }
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)

/** Drop-in offset for a brick that falls from above and snaps into place, with a tiny bounce. */
export const drop = (t: number, at: number, dur = 0.45, h = 7) => {
  const k = (t - at) / dur
  if (k <= 0) return { y: h, s: 0 }
  if (k >= 1.25) return { y: 0, s: 1 }
  if (k < 1) return { y: (1 - ease(k)) * h, s: 1 }
  return { y: Math.sin((k - 1) / 0.25 * Math.PI) * 0.12, s: 1 }
}

export const Plastic: React.FC<{ color: string; trans?: boolean }> = ({ color, trans }) => (
  <meshPhysicalMaterial color={color} roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.25} transparent={trans} opacity={trans ? 0.55 : 1} />
)

const studGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 14)

/** A single brick w×d studs, h plates tall (3 plates = 1 brick), with studs on top. */
export const Brick: React.FC<{ p: V3; w?: number; d?: number; h?: number; color: string; studs?: boolean; rot?: number; trans?: boolean }> = ({ p, w = 2, d = 2, h = 3, color, studs = true, rot = 0, trans }) => {
  const H = h * PLATE
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * U - 0.02, H - 0.01, d * U - 0.02]} />
        <Plastic color={color} trans={trans} />
      </mesh>
      {studs && Array.from({ length: w * d }, (_, i) => (
        <mesh key={i} geometry={studGeo} position={[(i % w - (w - 1) / 2) * U, H + 0.09, (Math.floor(i / w) - (d - 1) / 2) * U]} castShadow>
          <Plastic color={color} trans={trans} />
        </mesh>
      ))}
    </group>
  )
}

/** A big studded baseplate made of tiles that drop in as a wave from the centre. Heights are stepped (voxel hills). */
export const Ground: React.FC<{ n: number; t: number; start?: number; speed?: number; colors?: string[]; height?: (x: number, z: number) => number; color?: (x: number, z: number, h: number) => string; center?: [number, number] }> = ({ n, t, start = -9, speed = 0.06, colors = ['#4f9a3c', '#5aa845', '#468c35'], height = () => 0, color, center = [0, 0] }) => {
  const tiles = useMemo(() => {
    const out: { x: number; z: number; h: number; c: string; at: number }[] = []
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = (i - n / 2) * 2 + 1, z = (j - n / 2) * 2 + 1
      const h = height(x, z)
      const c = color ? color(x, z, h) : colors[Math.floor(hash(i * 97 + j, 3) * colors.length)]
      out.push({ x, z, h, c, at: start + Math.hypot(x - center[0], z - center[1]) * speed + hash(i * 31 + j) * 0.15 })
    }
    return out
  }, [n, start, speed, colors, height, color, center])
  const byColor = useMemo(() => {
    const m = new Map<string, typeof tiles>()
    for (const tl of tiles) { if (!m.has(tl.c)) m.set(tl.c, []); m.get(tl.c)!.push(tl) }
    return [...m.entries()]
  }, [tiles])
  return <>{byColor.map(([c, list]) => <TileSet key={c} color={c} list={list} t={t} />)}</>
}

const tileGeo = new THREE.BoxGeometry(2 * U - 0.03, 1, 2 * U - 0.03)
const TileSet: React.FC<{ color: string; list: { x: number; z: number; h: number; at: number }[]; t: number }> = ({ color, list, t }) => {
  const box = useRef<THREE.InstancedMesh>(null), stud = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    list.forEach((tl, i) => {
      const dz = drop(t, tl.at, 0.5, 10)
      const top = PLATE * (1 + tl.h)
      o.position.set(tl.x, top / 2 - 0.0 + dz.y, tl.z); o.scale.set(dz.s, top, dz.s); o.rotation.set(0, 0, 0); o.updateMatrix()
      box.current!.setMatrixAt(i, o.matrix)
      for (let k = 0; k < 4; k++) {
        o.position.set(tl.x + (k % 2 - 0.5) * U, top + 0.09 + dz.y, tl.z + (Math.floor(k / 2) - 0.5) * U); o.scale.set(dz.s, dz.s, dz.s); o.updateMatrix()
        stud.current!.setMatrixAt(i * 4 + k, o.matrix)
      }
    })
    box.current!.instanceMatrix.needsUpdate = true; stud.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={box} args={[tileGeo, undefined, list.length]} castShadow receiveShadow frustumCulled={false}><Plastic color={color} /></instancedMesh>
      <instancedMesh ref={stud} args={[studGeo, undefined, list.length * 4]} castShadow frustumCulled={false}><Plastic color={color} /></instancedMesh>
    </group>
  )
}

/** Brick ger: white round wall built ring by ring, red roof cone, orange door, chimney with smoke puffs. */
export const Ger: React.FC<{ p: V3; t: number; at?: number; rot?: number; scale?: number; smoke?: boolean }> = ({ p, t, at = 0, rot = 0, scale = 1, smoke = true }) => {
  const rings = [0, 1, 2].map((k) => drop(t, at + k * 0.18, 0.4))
  const roof = drop(t, at + 0.6, 0.45), door = drop(t, at + 0.8, 0.4), top = drop(t, at + 0.95, 0.4)
  return (
    <group position={p} rotation={[0, rot, 0]} scale={scale}>
      {rings.map((r, k) => (
        <group key={k} position={[0, k * BRICK + r.y, 0]} scale={r.s}>
          <mesh position={[0, BRICK / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[3.0, 3.0, BRICK - 0.02, 24]} /><Plastic color={k === 1 ? '#e8e2d6' : '#f6f3ec'} /></mesh>
          {k === 1 && <mesh position={[0, BRICK / 2, 0]}><cylinderGeometry args={[3.02, 3.02, 0.22, 24]} /><Plastic color="#b8302a" /></mesh>}
        </group>
      ))}
      <group position={[0, 3 * BRICK + roof.y, 0]} scale={roof.s}>
        <mesh position={[0, 0.9, 0]} castShadow><coneGeometry args={[3.4, 1.8, 24]} /><Plastic color="#f6f3ec" /></mesh>
        <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[3.42, 3.42, 0.22, 24]} /><Plastic color="#b8302a" /></mesh>
      </group>
      <group position={[0, 3 * BRICK + 1.8 + top.y, 0]} scale={top.s}>
        <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.6, 0.6, 0.4, 14]} /><Plastic color="#c8642c" /></mesh>
        <mesh position={[1.1, 0.6, 0.4]}><cylinderGeometry args={[0.22, 0.22, 1.6, 10]} /><Plastic color="#3a3a40" /></mesh>
        {smoke && t > at + 1.3 && [0, 1, 2, 3].map((k) => {
          const u = ((t - at) * 0.5 + k / 4) % 1
          return <mesh key={k} position={[1.1 + u * 0.8, 1.5 + u * 3, 0.4]} scale={0.25 + u * 0.5}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#e6e2da" transparent opacity={0.85 * (1 - u)} flatShading /></mesh>
        })}
      </group>
      <group position={[0, door.y, 3.0]} scale={door.s}>
        <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[1.4, 2.4, 0.3]} /><Plastic color="#e07a2c" /></mesh>
        <mesh position={[0, 1.2, 0.16]}><boxGeometry args={[0.9, 1.8, 0.05]} /><Plastic color="#b85a1c" /></mesh>
      </group>
    </group>
  )
}

/** Original toy figure: round head with a hair cap, block torso, tube arms, ball hands, block legs. */
export type FigProps = { p: V3; rot?: number; size?: number; shirt?: string; legs?: string; skin?: string; hair?: string; walk?: number; wave?: number; hold?: boolean; hat?: string; deel?: boolean; at?: number; t?: number }
export const Fig: React.FC<FigProps> = ({ p, rot = 0, size = 1, shirt = '#2f6fb0', legs = '#2a2e3a', skin = '#e2b48c', hair = '#2a1d18', walk, wave, hold, hat, deel, at, t = 0 }) => {
  const dz = at === undefined ? { y: 0, s: 1 } : drop(t, at, 0.5, 6)
  const sw = walk === undefined ? 0 : Math.sin(walk) * 0.5
  const armR = wave !== undefined ? -2.6 + Math.sin(wave) * 0.35 : hold ? -1.2 : sw
  return (
    <group position={[p[0], p[1] + dz.y, p[2]]} rotation={[0, rot, 0]} scale={size * dz.s}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.22, 1.0, 0]} rotation={[sw * s, 0, 0]}>
          <mesh position={[0, -0.5, 0]} castShadow><boxGeometry args={[0.4, 1.0, 0.45]} /><Plastic color={deel ? shirt : legs} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.55, 0]} castShadow>{deel ? <cylinderGeometry args={[0.42, 0.55, 1.1, 8]} /> : <boxGeometry args={[0.95, 1.1, 0.5]} />}<Plastic color={shirt} /></mesh>
      {deel && <mesh position={[0, 1.3, 0]}><cylinderGeometry args={[0.5, 0.5, 0.14, 8]} /><Plastic color="#e8b43a" /></mesh>}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.6, 2.0, 0]} rotation={[s > 0 ? armR : (hold ? -1.2 : -sw), 0, s * 0.1]}>
          <mesh position={[0, -0.42, 0]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.85, 8]} /><Plastic color={shirt} /></mesh>
          <mesh position={[0, -0.9, 0]}><sphereGeometry args={[0.16, 10, 8]} /><Plastic color={skin} /></mesh>
        </group>
      ))}
      <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.18, 0.18, 0.15, 10]} /><Plastic color={skin} /></mesh>
      <mesh position={[0, 2.62, 0]} castShadow><sphereGeometry args={[0.42, 16, 12]} /><Plastic color={skin} /></mesh>
      {/* face: two dot eyes and a small smile */}
      {[-0.14, 0.14].map((x, i) => <mesh key={i} position={[x, 2.68, 0.39]}><sphereGeometry args={[0.045, 6, 6]} /><meshBasicMaterial color="#1a1412" /></mesh>)}
      <mesh position={[0, 2.5, 0.38]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.1, 0.022, 4, 10, Math.PI]} /><meshBasicMaterial color="#1a1412" /></mesh>
      <mesh position={[0, 2.8, -0.04]} scale={[1, 0.75, 1]}><sphereGeometry args={[0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Plastic color={hat ?? hair} /></mesh>
      {hat && <mesh position={[0, 3.02, 0]}><coneGeometry args={[0.2, 0.3, 8]} /><Plastic color="#e8b43a" /></mesh>}
    </group>
  )
}

/** Stepped brick tree. */
export const Tree: React.FC<{ p: V3; t: number; at?: number; s?: number; snow?: boolean }> = ({ p, t, at = 0, s = 1, snow }) => {
  const parts = [0, 1, 2, 3].map((k) => drop(t, at + k * 0.1, 0.35))
  return (
    <group position={p} scale={s}>
      <group position={[0, parts[0].y, 0]} scale={parts[0].s}><Brick p={[0, 0, 0]} w={1} d={1} h={3} color="#7a4a2a" studs={false} /></group>
      {[[3, 1.2], [2, 2.4], [1, 3.6]].map(([w, y], k) => (
        <group key={k} position={[0, y + parts[k + 1].y, 0]} scale={parts[k + 1].s}><Brick p={[0, 0, 0]} w={w} d={w} h={3} color={snow && k === 2 ? '#f2f4f8' : k % 2 ? '#2f7a3a' : '#3a8a44'} /></group>
      ))}
    </group>
  )
}

/** Brick sheep. */
export const Sheep: React.FC<{ p: V3; rot?: number; t: number; at?: number; dark?: boolean }> = ({ p, rot = 0, t, at = 0, dark }) => {
  const dz = drop(t, at, 0.4, 5)
  const nod = Math.max(0, Math.sin(t * 2 + p[0])) * 0.15
  return (
    <group position={[p[0], p[1] + dz.y, p[2]]} rotation={[0, rot, 0]} scale={dz.s}>
      <Brick p={[0, 0.6, 0]} w={2} d={1} h={3} color={dark ? '#3a3330' : '#f4f1ea'} />
      <mesh position={[1.2, 1.4 - nod, 0]} castShadow><boxGeometry args={[0.6, 0.6, 0.6]} /><Plastic color="#2a2422" /></mesh>
      {[[-0.6, -0.25], [-0.6, 0.25], [0.6, -0.25], [0.6, 0.25]].map(([x, z], k) => <mesh key={k} position={[x, 0.3, z]}><cylinderGeometry args={[0.13, 0.13, 0.6, 8]} /><Plastic color="#2a2422" /></mesh>)}
    </group>
  )
}

/** Brick building (apartment or school) that builds floor by floor. */
export const Building: React.FC<{ p: V3; t: number; at?: number; w?: number; d?: number; floors?: number; color?: string; win?: string; lit?: number; school?: boolean }> = ({ p, t, at = 0, w = 8, d = 4, floors = 6, color = '#d9cdb8', win = '#7fb0d8', lit = 0, school }) => (
  <group position={p}>
    {Array.from({ length: floors }, (_, f) => {
      const dz = drop(t, at + f * 0.15, 0.4, 8)
      return (
        <group key={f} position={[0, f * BRICK * 2 + dz.y, 0]} scale={[1, dz.s, 1]}>
          <Brick p={[0, 0, 0]} w={w} d={d} h={6} color={f === floors - 1 && school ? '#b8302a' : color} studs={f === floors - 1} />
          {Array.from({ length: Math.floor(w / 2) }, (_, i) => (
            <mesh key={i} position={[(i - (w / 2 - 1) / 2) * 2, BRICK, d / 2 + 0.02]}>
              <planeGeometry args={[1.1, 1.2]} />
              <meshPhysicalMaterial color={hash(f * 13 + i, 5) < lit ? '#ffd38a' : win} emissive={hash(f * 13 + i, 5) < lit ? '#ffb85a' : '#000'} emissiveIntensity={0.8} roughness={0.1} clearcoat={1} />
            </mesh>
          ))}
        </group>
      )
    })}
  </group>
)

/** Simple brick car. */
export const Car: React.FC<{ p: V3; rot?: number; color?: string }> = ({ p, rot = 0, color = '#c8302a' }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <Brick p={[0, 0.45, 0]} w={4} d={2} h={2} color={color} studs={false} />
    <Brick p={[-0.3, 1.25, 0]} w={2} d={2} h={2} color="#9fd0ea" trans />
    {[[-1.2, -1.05], [-1.2, 1.05], [1.2, -1.05], [1.2, 1.05]].map(([x, z], k) => <mesh key={k} position={[x, 0.42, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.42, 0.42, 0.3, 14]} /><Plastic color="#1e1e22" /></mesh>)}
  </group>
)

/** Brick cloud. */
export const Cloud: React.FC<{ p: V3; t: number; s?: number }> = ({ p, t, s = 1 }) => (
  <group position={[p[0] + Math.sin(t * 0.2 + p[2]) * 1.5, p[1], p[2]]} scale={s}>
    <Brick p={[0, 0, 0]} w={6} d={3} h={3} color="#ffffff" />
    <Brick p={[0.5, 1.2, 0]} w={3} d={2} h={3} color="#ffffff" />
  </group>
)
