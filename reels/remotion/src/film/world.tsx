// Low-poly Mongolia: terrain, mountains, gers, blocks, people. Flat shaded, warm palette.
import React, { useMemo } from 'react'
import * as THREE from 'three'

// ---------- noise ----------
const hash = (x: number, y: number, s = 0) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return h - Math.floor(h)
}
const smooth = (t: number) => t * t * (3 - 2 * t)
export const noise = (x: number, y: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s)
  const u = smooth(xf), v = smooth(yf)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export const fbm = (x: number, y: number, s = 0) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.28 + noise(x * 4.3, y * 4.3, s + 2) * 0.17

export type Palette = { low: string; high: string; peak?: string }
export const STEPPE: Palette = { low: '#7d8a3c', high: '#b49a5a', peak: '#8a7a6e' }
export const SNOW: Palette = { low: '#e6e9ef', high: '#cfd6e2', peak: '#f4f6fa' }
export const DUSK: Palette = { low: '#3a4630', high: '#5b5a3c', peak: '#4b4450' }

/** Rolling low-poly ground with mountains toward the back (negative z). Height at (x,z) from `heightAt`. */
export const heightAt = (x: number, z: number, seed = 1, rugged = 1) => {
  const hills = fbm(x * 0.03, z * 0.03, seed) * 6
  const back = Math.max(0, -z - 60) / 60
  const mountains = Math.pow(fbm(x * 0.018, z * 0.018, seed + 9), 2) * 70 * Math.min(1, back) * rugged
  return hills + mountains - 3
}

export const Terrain: React.FC<{ size?: number; seg?: number; seed?: number; pal?: Palette; rugged?: number; flat?: (x: number, z: number) => number }> = ({ size = 400, seg = 90, seed = 1, pal = STEPPE, rugged = 1, flat }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg).toNonIndexed()
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position as THREE.BufferAttribute
    const colors: number[] = []
    const lo = new THREE.Color(pal.low), hi = new THREE.Color(pal.high), pk = new THREE.Color(pal.peak ?? pal.high)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      let h = heightAt(x, z, seed, rugged)
      if (flat) h *= flat(x, z)
      pos.setY(i, h)
    }
    // colour per triangle (flat look)
    for (let i = 0; i < pos.count; i += 3) {
      const h = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
      const t = Math.min(1, Math.max(0, (h + 2) / 10))
      const c = lo.clone().lerp(hi, t)
      if (h > 18) c.lerp(pk, Math.min(1, (h - 18) / 20))
      c.offsetHSL(0, 0, (hash(i, 3, seed) - 0.5) * 0.04)
      for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [size, seg, seed, pal, rugged, flat])
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={1} />
    </mesh>
  )
}

/** A ger: white felt walls, low cone roof, orange door, a little chimney. */
export const Ger: React.FC<{ position: [number, number, number]; rotation?: number; scale?: number; door?: string; smoke?: number }> = ({ position, rotation = 0, scale = 1, door = '#c8642c', smoke }) => (
  <group position={position} rotation={[0, rotation, 0]} scale={scale}>
    <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[2.2, 2.2, 1.6, 10]} />
      <meshStandardMaterial color="#efe8da" flatShading roughness={1} />
    </mesh>
    <mesh position={[0, 0.25, 0]}>
      <cylinderGeometry args={[2.23, 2.23, 0.12, 10]} />
      <meshStandardMaterial color="#6e4a32" flatShading />
    </mesh>
    <mesh position={[0, 2.05, 0]} castShadow>
      <coneGeometry args={[2.45, 0.95, 10]} />
      <meshStandardMaterial color="#e3dccd" flatShading roughness={1} />
    </mesh>
    <mesh position={[0, 2.55, 0]}>
      <cylinderGeometry args={[0.35, 0.35, 0.12, 8]} />
      <meshStandardMaterial color="#b8452f" flatShading />
    </mesh>
    <mesh position={[0, 0.65, 2.16]}>
      <boxGeometry args={[0.7, 1.2, 0.12]} />
      <meshStandardMaterial color={door} flatShading emissive={door} emissiveIntensity={0.15} />
    </mesh>
    <mesh position={[0.9, 2.6, -0.4]}>
      <cylinderGeometry args={[0.08, 0.08, 1.1, 5]} />
      <meshStandardMaterial color="#555" flatShading />
    </mesh>
    {smoke !== undefined && <Smoke at={[0.9, 3.2, -0.4]} t={smoke} />}
  </group>
)

/** Slow puffs of smoke; t in seconds. */
export const Smoke: React.FC<{ at: [number, number, number]; t: number; color?: string; n?: number }> = ({ at, t, color = '#d9d6d0', n = 6 }) => (
  <group position={at}>
    {Array.from({ length: n }, (_, i) => {
      const life = ((t * 0.35 + i / n) % 1)
      return (
        <mesh key={i} position={[life * 1.4 + Math.sin(i * 3 + t) * 0.15, life * 3, 0]} scale={0.18 + life * 0.5}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={color} flatShading transparent opacity={0.55 * (1 - life)} />
        </mesh>
      )
    })}
  </group>
)

/** Soviet-style apartment block with a grid of windows; `lit` is the share of warm windows. */
export const Block: React.FC<{ position: [number, number, number]; w?: number; h?: number; d?: number; lit?: number; seed?: number; color?: string; night?: boolean; litOne?: [number, number] }> = ({ position, w = 12, h = 15, d = 5, lit = 0.3, seed = 1, color = '#b9b2a6', night, litOne }) => {
  const cols = Math.floor(w / 1.5), rows = Math.floor(h / 1.6)
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} flatShading roughness={1} />
      </mesh>
      {Array.from({ length: rows * cols }, (_, i) => {
        const r = Math.floor(i / cols), c = i % cols
        const on = (litOne && litOne[0] === r && litOne[1] === c) || hash(r, c, seed) < lit
        const col = on ? '#ffcf86' : night ? '#20232d' : '#5d6b7a'
        return (
          <mesh key={i} position={[-w / 2 + 0.75 + c * 1.5 + (w - cols * 1.5) / 2, 1 + r * 1.6, d / 2 + 0.01]}>
            <planeGeometry args={[0.8, 0.95]} />
            <meshStandardMaterial color={col} emissive={on ? '#ffb85c' : '#000'} emissiveIntensity={on ? (night ? 2.2 : 0.6) : 0} />
          </mesh>
        )
      })}
    </group>
  )
}

export const House: React.FC<{ position: [number, number, number]; color?: string; roof?: string; rotation?: number; lit?: boolean }> = ({ position, color = '#a9825e', roof = '#3f6a5a', rotation = 0, lit }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.4, 2.2, 2.8]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
    <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[2.7, 1.3, 4]} />
      <meshStandardMaterial color={roof} flatShading />
    </mesh>
    <mesh position={[0.8, 1.2, 1.41]}>
      <planeGeometry args={[0.8, 0.8]} />
      <meshStandardMaterial color={lit ? '#ffcf86' : '#55636e'} emissive={lit ? '#ffb85c' : '#000'} emissiveIntensity={lit ? 1.4 : 0} />
    </mesh>
  </group>
)

export const Fence: React.FC<{ from: [number, number]; to: [number, number]; y?: number }> = ({ from, to, y = 0 }) => {
  const n = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.6))
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1)
        return (
          <mesh key={i} position={[from[0] + (to[0] - from[0]) * t, y + 0.9, from[1] + (to[1] - from[1]) * t]}>
            <boxGeometry args={[0.18, 1.8, 0.12]} />
            <meshStandardMaterial color="#6d5038" flatShading />
          </mesh>
        )
      })}
    </group>
  )
}

/** A low-poly person. `walk` is the walk-cycle phase in radians (undefined = standing). */
export type PersonProps = {
  position: [number, number, number]; rotation?: number; height?: number; coat?: string; pants?: string; skin?: string; hair?: string
  walk?: number; deel?: boolean; arms?: 'down' | 'hold' | 'up' | 'wave'; cap?: boolean; bag?: string; hatColor?: string
}
export const Person: React.FC<PersonProps> = ({ position, rotation = 0, height = 1, coat = '#3d6f9a', pants = '#2c2f38', skin = '#c99a74', hair = '#1d1a1a', walk, deel, arms = 'down', cap, bag, hatColor }) => {
  const sw = walk === undefined ? 0 : Math.sin(walk) * 0.55
  const bob = walk === undefined ? 0 : Math.abs(Math.cos(walk)) * 0.05
  const armRot = (side: number) => arms === 'up' ? -2.6 : arms === 'hold' ? -1.1 : arms === 'wave' && side > 0 ? -2.4 : -sw * side * 0.8
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={height}>
      <group position={[0, bob, 0]}>
        {/* legs */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.13, 0.8, 0]} rotation={[sw * s, 0, 0]}>
            <mesh position={[0, -0.4, 0]} castShadow>
              <boxGeometry args={[0.18, 0.8, 0.2]} />
              <meshStandardMaterial color={deel ? coat : pants} flatShading />
            </mesh>
            <mesh position={[0, -0.78, 0.05]}>
              <boxGeometry args={[0.2, 0.1, 0.3]} />
              <meshStandardMaterial color="#2a2220" flatShading />
            </mesh>
          </group>
        ))}
        {/* body */}
        <mesh position={[0, deel ? 1.05 : 1.15, 0]} castShadow>
          {deel ? <cylinderGeometry args={[0.24, 0.36, 0.9, 6]} /> : <boxGeometry args={[0.5, 0.7, 0.3]} />}
          <meshStandardMaterial color={coat} flatShading />
        </mesh>
        {deel && <mesh position={[0, 1.02, 0]}><cylinderGeometry args={[0.31, 0.31, 0.08, 6]} /><meshStandardMaterial color="#d9a53a" flatShading /></mesh>}
        {bag && <mesh position={[0, 1.2, -0.22]}><boxGeometry args={[0.4, 0.45, 0.16]} /><meshStandardMaterial color={bag} flatShading /></mesh>}
        {/* arms */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.32, 1.45, 0]} rotation={[armRot(s), 0, s * 0.08]}>
            <mesh position={[0, -0.32, 0]} castShadow>
              <boxGeometry args={[0.14, 0.62, 0.16]} />
              <meshStandardMaterial color={coat} flatShading />
            </mesh>
          </group>
        ))}
        {/* head */}
        <mesh position={[0, 1.75, 0]} castShadow>
          <icosahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={skin} flatShading />
        </mesh>
        <mesh position={[0, 1.86, -0.03]}>
          <icosahedronGeometry args={[0.19, 0]} />
          <meshStandardMaterial color={hatColor ?? hair} flatShading />
        </mesh>
        {cap && (
          <group position={[0, 1.97, 0]}>
            <mesh><boxGeometry args={[0.5, 0.04, 0.5]} /><meshStandardMaterial color="#1b1b22" flatShading /></mesh>
          </group>
        )}
      </group>
    </group>
  )
}

/** Thousands of small lights over the land: every light is a life. */
export const Lives: React.FC<{ n: number; on: number; radius: number; seed?: number; size?: number }> = ({ n, on, radius, seed = 3, size = 0.35 }) => {
  const geo = useMemo(() => new THREE.BoxGeometry(size, size, size), [size])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffc27a' }), [])
  const ref = React.useRef<THREE.InstancedMesh>(null)
  const pts = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = hash(i, 1, seed) * Math.PI * 2, r = Math.sqrt(hash(i, 2, seed)) * radius
    const x = Math.cos(a) * r, z = Math.sin(a) * r - 20
    // cluster: a third of the lights near the city in the middle
    const city = i % 3 === 0
    const cx = city ? Math.cos(a) * r * 0.12 : x, cz = city ? Math.sin(a) * r * 0.12 - 20 : z
    return [cx, heightAt(cx, cz, 1, 0.3) + 0.6, cz, hash(i, 5, seed)] as const
  }), [n, radius, seed])
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    pts.forEach((p, i) => {
      const s = p[3] < on ? 1 : 0.0001
      m.makeScale(s, s, s).setPosition(p[0], p[1], p[2])
      ref.current?.setMatrixAt(i, m)
    })
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mat, n]} />
}
