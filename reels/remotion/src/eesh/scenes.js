// ЭЕШ Reel scenes 1-6, built with the blocky kit. Each scene: { stage: makeStage options, make(stage, dur) => renderAt(t) }.
// Everything is a function of t (seconds since the scene started), so any frame renders the same on its own.
import * as THREE from 'three'
import { keys, camKeys } from './acting.js'
import { D, clamp, lerp, smooth, easeOut, back, wobble, rng, track, block, ball, tube, add, group, paint, plastic, glowing, FACES, makeKid, pose as rawPose, mix, POSES, PROPS, makeRoom, makeStreet, INK } from './kit.js'

const FONT = "900 80px 'EeshFont'"

// ------------------------------------------------------------ Temuulen: same clothes, hair and star badge at every age; only size and head ratio change
const TEM = { skin: '#e6ad84', shirt: '#2f7be0', pants: '#353a4d', shoes: '#ff4b3e', sole: '#ffffff', hair: ['swoop', '#1a1414'], badge: ['star', '#ffc928'], face: { blush: true, brow: '#1a1414' } }
const AGE = { 0: [0.4, 1.6], 6: [0.62, 1.3], 12: [0.82, 1.12], 17: [1, 1] } // [body scale, head scale]
export function temuulen(age, extra = {}) {
  const K = makeKid({ ...TEM, ...extra }), [s, h] = AGE[age]
  K.root.scale.setScalar(s); K.head.scale.setScalar(h); K.head.position.y = 0.63 * h
  return K
}
const MOM = { skin: '#e8b48c', shirt: '#c8323c', collar: '#f2c94c', pants: '#3a3046', skirt: '#7a2a40', shoes: '#4a2f22', hair: ['buns', '#1d1616'], face: { brow: '#1d1616' } }
const DAD = { skin: '#d9a078', shirt: '#3c8a5a', pants: '#2e3240', shoes: '#3a2a20', hair: ['short', '#1d1616'], glasses: '#2a2a2a', face: { brow: '#1d1616' } }
export const mom = () => makeKid(MOM)
export const dad = () => makeKid(DAD)

// blinking: every face with dot eyes gets a closed-eye twin
export { face, look, sign, blinking }

// ------------------------------------------------------------ physics layer: breathing, weight and a hand-held camera on top of every pose
let NOW = 0
export const setNow = (t) => { NOW = t }
export function pose(K, p) {
  const ph = NOW * 2.6 + K.root.id * 1.7, breath = Math.sin(ph)
  const head = p.head || [0, 0, 0]
  rawPose(K, { ...p, sq: (p.sq ?? 1) * (1 + 0.018 * breath), head: [head[0] + 2.5 * Math.sin(ph - 0.9), head[1], head[2]] })
}
// a weighty hop: up-stretch, hang, squash on landing, settle. Returns { y, sq } for a hop of height h every period seconds
export const hop = (t, h = 1.2, period = 0.55) => { const u = (t % period) / period, air = u < 0.7, k = u / 0.7
  return air ? { y: h * 4 * k * (1 - k), sq: 1 + 0.12 * Math.sin(k * Math.PI) * (k < 0.5 ? 1 : -0.4) } : { y: 0, sq: 1 - 0.16 * Math.sin((u - 0.7) / 0.3 * Math.PI) } }
for (const k of Object.keys(FACES)) if (FACES[k].eyes === 'dot') FACES[k + '_b'] = { ...FACES[k], eyes: 'closed' }
const blinking = (t, seed = 0) => ((t + seed * 0.77) % 2.3) > 2.16
const face = (name, t, seed) => (FACES[name].eyes === 'dot' && blinking(t, seed) ? name + '_b' : name)
// Legs driven by distance walked, not by time: the planted foot stays put on the ground while the body passes over it.
// s = distance so far, L = leg length (2 x body scale). A run adds a knee dip under load and a short flight between steps.
export const gait = (s, L, { run = false, S = run ? 0.6 : 0.46, seed = 0 } = {}) => {
  const duty = run ? 0.34 : 0.5, ph = s * duty / (2 * L * S) + seed, a = Math.asin(S) / D, mod = (x) => ((x % 1) + 1) % 1
  const leg = (p) => {
    if (p < duty) { const b = (run ? 34 : 8) * Math.sin(p / duty * Math.PI); return [b / 2 + Math.asin(S * (1 - 2 * p / duty) / Math.cos(b / 2 * D)) / D, 2, b] } // planted
    const q = (p - duty) / (1 - duty); return [lerp(-a, a, q * q * (3 - 2 * q)) + (run ? 26 : 16) * Math.sin(q * Math.PI), 2, (run ? 105 : 68) * Math.sin(q ** 0.8 * Math.PI)] // swinging through
  }
  const pL = mod(ph), pR = mod(ph + 0.5), w = mod(pL * 2) / 2, c = Math.cos(pL * 2 * Math.PI), A = run ? 52 : 26, air = w > duty ? (w - duty) / (0.5 - duty) : 0
  return { legL: leg(pL), legR: leg(pR), armL: [6 - A * c, 8, run ? 78 : 18], armR: [6 + A * c, 8, run ? 78 : 18], lean: run ? 13 : 4, twist: (run ? 10 : 5) * c, roll: 2 * Math.sin(pL * 2 * Math.PI), y: 0.1 * L * 4 * air * (1 - air), head: [run ? -8 : 0, (run ? -8 : -4) * c, 0] }
}
// walk or run in a straight line from a to b while k goes 0..1, facing the way he moves
export const go = (k, a, b, { scale = 1, ...o } = {}) => { const dx = b[0] - a[0], dz = b[1] - a[1]; return { ...gait(Math.hypot(dx, dz) * k, 2 * scale, o), x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), yaw: Math.atan2(dx, dz) / D } }
export const seatY = (scale = 1) => -0.97 * scale // puts the hips at chair height, soles on the floor
const yard = (x) => lerp(0.18, -0.12, smooth(2.8, 3.2, Math.abs(x))) // ground height in makeStreet({ road: 0.01 }): path in the middle, grass beside it
const REAL = 1.6, G = 30 // scene seconds -> seconds on screen; gravity for people 5.3 units tall
// a ball thrown up at v, bouncing: height and how hard it is pressed against the ground (0..1)
const bounce = (sec, v, e = 0.62) => { let T = 2 * v / G; while (sec > T && v > 1) { sec -= T; v *= e; T = 2 * v / G } if (v <= 1) return [0, 0]; const near = Math.min(sec, T - sec); return [v * sec - G * sec * sec / 2, Math.min(1, v / 14) * clamp(1 - near / 0.05)] }


// ------------------------------------------------------------ detail helpers
export const pen = (K, color = '#2f6bb0') => { const g = group(K.elbowR, 0, -0.95, 0.35); add(g, tube(0.06, 0.9, { seg: 8 }), color, 0, 0, 0, 70, 0, 0); add(g, tube(0.065, 0.18, { seg: 8 }), '#ffffff', 0, 0.2, 0.42, 70, 0, 0); return g }
export const lamp = (parent, x, y, z, { color = '#ffb565', power = 40, shade = '#2a2a2e', dist = 26 } = {}) => {
  const g = group(parent, x, y, z); add(g, tube(0.03, 2.4), '#222', 0, 1.2, 0); add(g, tube(0.35, 0.8, { top: 0.9 > 0 ? 0.2 : 0.2, seg: 20 }), shade, 0, -0.2, 0)
  add(g, ball(0.22), glowing(color, 2.2), 0, -0.55, 0).castShadow = false
  const L = new THREE.PointLight(color, power, dist, 1.6); L.position.set(0, -0.8, 0); g.add(L); return g
}
// a Soviet-style apartment block (Ulaanbaatar khoroolol): panel seams, framed windows (a few lit), balconies, entrance canopy, roof parapet and water tank
export const aptBlock = (parent, x, z, { w = 12, h = 26, d = 8, color = '#d8c9b4', win = '#5a7088', yaw = 0, balconies = true } = {}) => {
  const g = group(parent, x, 0, z); g.rotation.y = yaw * D
  const cols = Math.max(3, Math.round(w / 2.2)), rows = Math.max(3, Math.round(h / 2.8)), seed = Math.round(x * 13 + z * 7)
  const faceTex = (cw) => paint(64 * cols, 64 * rows, (c, W, H) => {
    const cw2 = W / cols, rh = H / rows; c.fillStyle = color; c.fillRect(0, 0, W, H)
    const grd = c.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, 'rgba(255,255,255,.08)'); grd.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = grd; c.fillRect(0, 0, W, H)
    c.fillStyle = 'rgba(0,0,0,.10)'; for (let j = 0; j <= rows; j++) c.fillRect(0, j * rh - 1, W, 2); for (let i = 0; i <= cols; i++) c.fillRect(i * cw2 - 1, 0, 2, H)
    for (let i = 0; i < cw; i++) for (let j = 1; j < rows; j++) {
      const lit = ((i * 7 + j * 13 + seed) % 11) === 0, wx = i * cw2 + cw2 * 0.22, wy = j * rh + rh * 0.22, ww = cw2 * 0.56, wh = rh * 0.52
      c.fillStyle = '#f2efe8'; c.fillRect(wx - 3, wy - 3, ww + 6, wh + 6)
      const gl = c.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, lit ? '#ffe2a0' : '#8fb0cc'); gl.addColorStop(1, lit ? '#f0a860' : win); c.fillStyle = gl; c.fillRect(wx, wy, ww, wh)
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(wx + ww / 2 - 1, wy, 2, wh); c.fillRect(wx, wy + wh * 0.35, ww, 2)
      if (((i * 5 + j * 3 + seed) % 7) === 0) { c.fillStyle = '#c75a4a'; c.fillRect(wx, wy, ww * 0.4, wh) } // curtains
    }
    c.fillStyle = 'rgba(40,30,20,.35)'; c.fillRect(0, H - rh, W, rh) // ground floor
  })
  const map = faceTex(cols); map.wrapS = THREE.RepeatWrapping; map.repeat.set(4, 1) // the block's u runs around all four sides
  add(g, block(w, h, d, { r: 0.08 }), plastic('#ffffff', { map }), 0, h / 2, 0)
  add(g, block(w + 0.5, 0.6, d + 0.5, { r: 0.06 }), '#8c8478', 0, h + 0.3, 0); add(g, block(w + 0.4, 0.8, d + 0.4, { r: 0.06 }), '#7d756a', 0, 0.4, 0)
  add(g, block(2.4, 2, 2.4, { r: 0.1 }), '#9aa1a8', w * 0.25, h + 1.6, -d * 0.1); add(g, tube(0.5, 1.4), '#6f767d', -w * 0.25, h + 1.3, 0)
  const rh = h / rows, cw = w / cols
  if (balconies) for (let j = 2; j < rows; j += 1) for (let i = 0; i < cols; i += 2) if (((i + j + seed) % 3) !== 0) {
    const bx = -w / 2 + (i + 0.5) * cw, by = j * rh + 0.1
    add(g, block(cw * 0.9, 0.18, 0.9, { r: 0.04 }), '#e9e4da', bx, by, d / 2 + 0.45)
    add(g, block(cw * 0.9, rh * 0.38, 0.08, { r: 0.03 }), ((i + j) % 4) ? '#cfc8bb' : '#8fa6b8', bx, by + rh * 0.19, d / 2 + 0.88)
  }
  add(g, block(3, 0.2, 1.6, { r: 0.05 }), '#5a5e66', 0, 3, d / 2 + 0.8); add(g, block(1.6, 2.6, 0.1, { r: 0.04 }), '#3d4a5a', 0, 1.3, d / 2 + 0.02)
  return g
}
export const fog = (scene, color, near = 30, far = 120) => { scene.fog = new THREE.Fog(color, near, far) }
export const flag = (parent, x, z, t0 = 0) => { const g = group(parent, x, 0, z); add(g, tube(0.12, 12), '#d8d8d8', 0, 6, 0); const f = group(g, 0, 10.8, 0)
  const map = paint(300, 150, (c) => { c.fillStyle = '#c4272f'; c.fillRect(0, 0, 300, 150); c.fillStyle = '#015197'; c.fillRect(100, 0, 100, 150) })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8, 12, 1), new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.8 })); m.position.x = 1.8; f.add(m)
  return (t) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1.8) / 3.6; p.setZ(i, Math.sin(u * 5 - t * 6 + t0) * 0.25 * u) } p.needsUpdate = true } }
export const paper = (parent, x, y, z, yaw = 0) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D; add(g, block(1.1, 0.03, 1.45, { r: 0.01, shade: 0 }), '#ffffff', 0, 0, 0)
  for (let i = 0; i < 6; i++) add(g, block(0.8 - (i % 3) * 0.15, 0.01, 0.05, { r: 0.004, shade: 0 }), '#9aa3b0', -0.05, 0.02, -0.55 + i * 0.2); return g }

const look = (cam, [px, py, pz, tx, ty, tz]) => { const n = (a, b) => 0.035 * Math.sin(NOW * a) + 0.02 * Math.sin(NOW * b + 1)
  cam.position.set(px + n(1.3, 2.9), py + n(1.7, 3.3), pz); cam.lookAt(tx + n(0.9, 2.1) * 0.6, ty + n(1.1, 2.5) * 0.6, tz) }
const sign = (parent, text, x, y, z, w, h, bg = '#ffffff', fg = INK) => {
  const map = paint(Math.round(w * 100), Math.round(h * 100), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = FONT.replace('80px', Math.round(H * 0.62) + 'px'); g.fillText(text, W / 2, H / 2 + H * 0.04, W * 0.92)
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.8 }))
  m.position.set(x, y, z); parent.add(m); return m
}

// ------------------------------------------------------------ 1. Born: a baby pops up on a soft blanket in a warm room
export const S1 = {
  stage: { sky: '#3a3550', sun: 1.2 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -10, w: 22, d: 26, wall: '#e8c4a2', floor: '#b98352', lamps: 0 })
    lamp(scene, 3.2, 7.4, 1.5, { power: 70 })
    for (let i = 0; i < 9; i++) add(scene, tube(0.09, 3.2), '#f4efe6', -4 + i, 1.6, -2.4)
    add(scene, block(9, 0.25, 0.3, { r: 0.08 }), '#f4efe6', 0, 3.25, -2.4)
    const mobile = group(scene, 0, 6.2, 0.4); add(mobile, tube(0.03, 1.6), '#ddd', 0, 0.8, 0)
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = group(mobile, Math.cos(a) * 1.3, -0.5 - (i % 2) * 0.3, Math.sin(a) * 1.3); add(m, tube(0.015, 0.8), '#ddd', 0, 0.4, 0); add(m, ball(0.28), ['#ffc928', '#ff6f91', '#22c08b', '#7fb0ff'][i]) }
    PROPS.shelf(scene, -6.5, -9.2, 0, 5)
    add(scene, block(9, 0.3, 7, { r: 0.15 }), '#ffffff', 0, 0.15, 0)            // blanket
    add(scene, block(8.4, 0.32, 6.4, { r: 0.15 }), '#8fd0ff', 0, 0.2, 0)
    for (let i = 0; i < 5; i++) add(scene, ball(0.22), ['#ffc928', '#ff6f91', '#22c08b', '#ff5040', '#2f7be0'][i], -3 + i * 1.5, 0.5, 2.6)
    const toy = group(scene, 3, 0.36, -1); add(toy, block(1, 1, 1, { r: 0.15 }), '#ffc928', 0, 0.5, 0); add(toy, block(0.8, 0.8, 0.8, { r: 0.15 }), '#ff5040', 0, 1.4, 0)
    const baby = temuulen(0, { pants: '#ffffff', shoes: '#f2c9a8', sole: '#f2c9a8' }) ; scene.add(baby.root) // diaper, bare feet
    return (t) => {
      const k = back(smooth(0.5, 0.95, t))
      baby.root.visible = t > 0.48
      const q = 1 + 0.35 * Math.max(-0.6, Math.min(0.6, -Math.sin(Math.min(1, (t - 0.5) / 0.45) * Math.PI * 2) * (t > 0.5 ? 1 : 0))) + 0.22 * wobble(t - 0.95, 14, 5), sc = 0.4 * Math.max(0.001, k)
      baby.root.scale.set(sc / Math.sqrt(q), sc * q, sc / Math.sqrt(q)) // stretch up as he pops in, squash as he lands, jiggle
      const happy = t > 0.95
      pose(baby, { ...POSES.sit(t), legL: [86, 22, 6], legR: [86, 22, 6], y: -0.25 * Math.max(0.001, k), x: 0, z: 0.4, armL: [60 + (happy ? 40 * Math.sin(t * 10) : 0), 30, 30], armR: [60 - (happy ? 40 * Math.sin(t * 10) : 0), 30, 30], head: [-6, 6 * Math.sin(t * 2), 0], face: happy ? face('happy', t) : 'shock' })
      mobile.rotation.y = t * 0.6
      look(camera, [0, lerp(5.2, 4.4, smooth(0, 2, t)), lerp(10, 7, easeOut(t / 2)), 0, 1.4, 0])
    }
  },
}

// ------------------------------------------------------------ 2. First day of school: age 6, huge backpack, walks to the school door
export const S2 = {
  stage: { sky: '#7cc6ff', shadow: [-24, 24, 24, -30] },
  make(stage) {
    const { scene, camera } = stage
    makeStreet(scene, { road: 0.01, length: 80 }); fog(scene, '#bfe0f5', 30, 110)
    const school = PROPS.house(scene, 0, -16, 0, '#f2d27a', '#2f6bb0'); school.scale.set(1.9, 1, 1)
    sign(scene, 'СУРГУУЛЬ', 0, 9.5, -11.8, 9, 1.6, '#2f6bb0', '#ffffff')
    PROPS.tree(scene, -11, -10, 1.2); PROPS.tree(scene, 11, -9, 1.1); PROPS.bush(scene, -7, -6); PROPS.bush(scene, 7, -6)
    PROPS.cloud(scene, -8, 22, -30, 1.4); PROPS.cloud(scene, 9, 25, -34, 1.2)
    aptBlock(scene, -16, -30, { w: 14, h: 22 }); aptBlock(scene, 15, -32, { w: 12, h: 28, color: '#e6b8a8' }); aptBlock(scene, -2, -48, { w: 22, h: 30, color: '#b9cbd8' }); aptBlock(scene, 26, -50, { w: 14, h: 36, color: '#e8d6a0' })
    const wave = flag(scene, 7.5, -8)
    for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) { add(scene, block(0.25, 1.6, 0.25, { r: 0.05 }), '#e8e2d6', i * 1.6, 0.8, -6.5) }
    add(scene, block(19, 0.2, 0.2, { r: 0.05 }), '#e8e2d6', 0, 1.3, -6.5)
    const others = [makeKid({ skin: '#dca07a', shirt: '#ff6f91', skirt: '#3a3f55', hair: ['pony', '#1d1616'], pack: '#8d55ff' }), makeKid({ skin: '#e6ad84', shirt: '#22c08b', pants: '#2e3a5a', hair: ['short', '#1d1616'], pack: '#ffc928' })]
    others.forEach((k) => { k.root.scale.setScalar(0.62); k.head.scale.setScalar(1.3); k.head.position.y = 0.63 * 1.3; scene.add(k.root) })
    const kid = temuulen(6, { pack: '#ff7a1a' }); scene.add(kid.root)
    const packs = kid.trunk.children.filter((m) => m.material && m.material.color && m.material.color.getHexString() === 'ff7a1a'); packs.forEach((m) => { m.scale.multiplyScalar(1.25); m.userData.y0 = m.position.y }) // extra-big backpack
    return (t) => {
      const x = lerp(3.5, -1.5, t / 1.5)
      pose(kid, { ...go(t / 1.5, [3.5, 2], [-1.5, -2], { scale: 0.62 }), y: yard(x), head: [0, -60, 0], face: face('grin', t) }) // heads for the door, turns his face to us
      wave(t)
      for (const m of packs) m.position.y = m.userData.y0 + 0.07 * Math.sin(t * 11 * 2 - 0.9) // the big backpack bounces a beat behind him
      const o0 = go(t / 1.5, [-2, 0.6], [-3.4, -4.6], { scale: 0.62, seed: 0.3 }), o1 = go(t / 1.5, [-6.4, 2.4], [-5.6, -3.2], { scale: 0.62, seed: 0.7 })
      pose(others[0], { ...o0, y: yard(o0.x), face: face('smile', t, 1) })
      pose(others[1], { ...o1, y: yard(o1.x), face: face('happy', t, 2) })
      look(camera, [lerp(5, 4.2, t / 1.5), 2.2, lerp(13, 11, t / 1.5), 0, 5.2, -4])
    }
  },
}

// ------------------------------------------------------------ 3. Age 12: playing ball with friends in the yard
export const S3 = {
  stage: { sky: '#8fd3ff', shadow: [-24, 24, 24, -30] },
  make(stage) {
    const { scene, camera } = stage
    makeStreet(scene, { road: 0.01, length: 80 }); fog(scene, '#bfe0f5', 30, 120)
    aptBlock(scene, -14, -34, { w: 16, h: 24, yaw: 12 }); aptBlock(scene, 15, -36, { w: 14, h: 30, color: '#e0cfb2', yaw: -14 }); aptBlock(scene, 0, -52, { w: 22, h: 34, color: '#b9cbd8' }); aptBlock(scene, -30, -56, { w: 14, h: 28, color: '#e6b8a8', yaw: 20 }); aptBlock(scene, 30, -60, { w: 16, h: 40, color: '#e8d6a0', yaw: -20 })
    const sw = group(scene, -9, 0, -5); for (const x of [-2, 2]) add(sw, tube(0.12, 5.2), '#ff5040', x, 2.6, 0, 0, 0, x * 4); add(sw, tube(0.12, 4.6), '#ff5040', 0, 5.1, 0, 0, 0, 90); add(sw, block(1.4, 0.15, 0.6, { r: 0.05 }), '#ffc928', 0, 1.2, 0)
    add(scene, block(4, 0.5, 4, { r: 0.15 }), '#e8d28a', 9, 0.25, -3)
    PROPS.tree(scene, -14, -6); PROPS.tree(scene, 14, -8, 1.2); PROPS.cloud(scene, 4, 24, -34, 1.5)
    const goal = group(scene, 0, 0, -9); for (const x of [-4, 4]) add(goal, tube(0.18, 4.4), '#ffffff', x, 2.2, 0); add(goal, tube(0.18, 8.2), '#ffffff', 0, 4.4, 0, 0, 0, 90)
    const kid = temuulen(12); scene.add(kid.root)
    const f1 = makeKid({ skin: '#dca07a', shirt: '#ffc928', pants: '#2e3a5a', hair: ['spiky', '#231a16'] }); f1.root.scale.setScalar(0.8); scene.add(f1.root)
    const f2 = makeKid({ skin: '#f0c19a', shirt: '#22c08b', stripe: '#ffffff', pants: '#3a3f55', hair: ['pony', '#2a1d1a'] }); f2.root.scale.setScalar(0.78); scene.add(f2.root)
    const ballM = add(scene, ball(0.55), plastic('#ffffff', { map: paint(128, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = INK; for (let i = 0; i < 6; i++) g.fillRect(i * 22, (i % 2) * 30, 12, 16) }) }))
    return (t) => {
      const kick = 0.45
      const from = [-1.9, 4.2], at = [-0.75, 1.75], run = go(Math.min(1, t / kick), from, at, { scale: 0.82, run: true, seed: 0.1 }), turn = lerp(run.yaw, 20, smooth(kick + 0.2, kick + 0.6, t)), gy = yard(at[0])
      const kickPose = { legR: [-20, 4, 30], legL: [95 * (1 - smooth(kick, kick + 0.35, t)), 6, 10], armL: [60, 30, 20], armR: [-40, 20, 10], lean: -12, sq: 1.06 } // leg swings through and hangs
      const hp = hop(Math.max(0, t - kick - 0.45), 1.1, 0.5)
      pose(kid, t < kick ? { ...run, y: run.y + gy, head: [-4, -50, 0], face: face('grin', t) } : t < kick + 0.45 ? { ...kickPose, x: at[0], z: at[1], y: gy, yaw: turn, face: 'go' } : { ...POSES.cheer(t), y: hp.y + gy, sq: hp.sq, x: at[0], z: at[1], yaw: turn, face: 'happy' })
      const bt = Math.max(0, t - kick)
      const [by, press] = bt > 0 ? bounce(bt * REAL, 13.5) : [0, 0], roll = (1 - Math.exp(-2 * bt)) / (1 - Math.exp(-2.1)) * 7.6, bx = -0.2 + 0.427 * roll, bq = 1 - 0.3 * press
      ballM.position.set(bx, yard(bx) + 0.55 * bq + by, 0.3 - 0.904 * roll)
      ballM.scale.set(1 / Math.sqrt(bq), bq, 1 / Math.sqrt(bq)); ballM.rotation.x = -roll / 0.55
      const chase = go(t / 1.5, [4.7, 2.6], [3.7, -5.2], { scale: 0.8, run: true, seed: 0.4 })
      pose(f1, { ...chase, y: chase.y + yard(chase.x), face: face('yell', t, 1) })
      pose(f2, { ...POSES.cheer(t, 2), x: -4.5, z: -2, y: yard(-4.5), yaw: 30, face: 'happy' })
      const a = lerp(-12, 8, t / 1.5) * D
      look(camera, [Math.sin(a) * 13, 5.5, Math.cos(a) * 13, 0, 2.6, -1])
    }
  },
}

// ------------------------------------------------------------ 4. Age 17: mom and dad count money for tutoring at the table
export const S4 = {
  stage: { sky: '#2b2a3a', sun: 0.9 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#c9b49c', floor: '#9c6b43', lamps: 0 })
    lamp(scene, 0, 8.6, 0, { power: 110, dist: 30 }); PROPS.shelf(scene, -6, -8.2) // sign hangs above it
    const cur = group(scene, 6, 0, -8.8); add(cur, block(5, 6, 0.1, { r: 0.04 }), '#1d2540', 0, 6.4, 0); for (const x of [-2.6, 2.6]) add(cur, block(1.2, 7, 0.3, { r: 0.1 }), '#8c3b3b', x, 6.2, 0.2)
    const cal = group(scene, 1.6, 6.6, -8.8); add(cal, block(1.6, 2, 0.06, { r: 0.02 }), '#ffffff'); add(cal, block(1.6, 0.5, 0.07, { r: 0.02 }), '#c8323c', 0, 0.75, 0.01)
    const table = group(scene, 0, -0.8, 0) // top at y 1.95
    add(table, block(7.4, 0.3, 3.6, { r: 0.1 }), '#c98850', 0, 2.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) add(table, block(0.3, 1.65, 0.3, { r: 0.06 }), '#a8673a', a * 3.45, 1.625, b * 1.5)
    const bill = '#7cc576', billDark = '#4f9a56'
    const stacks = []
    for (let i = 0; i < 4; i++) { const g = group(table, -2.4 + i * 0.9, 2.75, 0.6 + (i % 2) * 0.3); for (let j = 0; j < 3 + i; j++) add(g, block(0.75, 0.07, 0.42, { r: 0.02, shade: 0 }), j % 2 ? bill : billDark, 0, j * 0.08, 0, 0, (j * 7) % 13 - 6); stacks.push(g) }
    for (const x of [-2.6, 2.6]) { add(table, tube(0.22, 0.45, { top: 0.25 }), '#f4efe6', x, 2.98, -1); }
    const book = group(table, 2.2, 2.78, 0.9); add(book, block(1.1, 0.12, 0.8, { r: 0.03 }), '#2f6bb0', 0, 0, 0, 0, 12)
    const flying = add(table, block(0.75, 0.05, 0.42, { r: 0.02, shade: 0 }), bill, 0, 3, 0)
    sign(scene, 'ДАВТЛАГА  ₮', -5, 5.6, -8.75, 4.4, 1.1, '#ffffff', '#c8323c')
    const M = makeKid({ ...MOM, skirt: null, pants: MOM.skirt }), F = dad(), T = temuulen(17); scene.add(M.root, F.root, T.root) // a block skirt cannot sit down
    for (const x of [-2.15, 2.15]) PROPS.chair(scene, x, -2.55, 0, '#7a4a2a') // parents sit on real chairs, clear of the table
    return (t) => {
      const c = (t * 3.2) % 1 // dad flicks one bill per beat
      pose(F, { ...POSES.sit(t), x: 2.15, z: -2.45, y: seatY(), armR: [62 + 22 * Math.sin(c * Math.PI), 2, 30], armL: [60, 2, 30], head: [14, 0, 0], face: face('focus', t, 2) })
      flying.position.set(lerp(1.4, 0.5, c), 2.85 + 0.6 * Math.sin(c * Math.PI), lerp(-0.4, 0.4, c)); flying.rotation.z = Math.sin(c * Math.PI) * 0.6
      pose(M, { ...POSES.sit(t, 1), x: -2.15, z: -2.45, y: seatY(), armL: [60, 2, 32], armR: [62, 2, 34], head: [10, 12, -6], face: face('worry', t, 3) })
      pose(T, { ...POSES.stand(t, 2), x: 0, z: -5.4, head: [22, 0, 0], armL: [10, 8, 20], armR: [10, 8, 20], face: face('worry', t, 1) })
      look(camera, [lerp(1.2, 0.4, t / 2), lerp(12.5, 11.5, t / 2), lerp(14, 11.5, easeOut(t / 2)), 0, 2.9, -2.2])
    }
  },
}

// ------------------------------------------------------------ 5 + 6. Exam hall with a ticking clock; in 6 the camera snaps to his face for the FAIL
function hall(stage, failScene) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -22, w: 28, d: 40, wall: '#d6dbe0', floor: '#8f9aa6', lamps: 2 })
  for (const z of [-16, -8]) { PROPS.window(scene, -13.9, 6.5, z, 90); const beam = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.2), new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(-7, 3.6, z); beam.rotation.set(-Math.PI / 2, 0, 0); beam.rotation.y = 0; beam.rotation.x = -Math.PI / 2 + 0.5; scene.add(beam) }
  const proctor = makeKid({ skin: '#d9a078', shirt: '#4a4f66', pants: '#2e3240', shoes: '#222', hair: ['bob', '#1d1616'], glasses: '#222' }); scene.add(proctor.root)
  sign(scene, 'ЭЕШ 2026', -7, 10.2, -21.8, 9, 1.6, '#2f6bb0', '#ffffff')
  const clock = group(scene, -8.5, 6.2, -21.7); clock.scale.setScalar(2.2); PROPS.clock(clock, 0, 0, 0, 10, 0)
  const hand = group(clock, 0, 0, 0.18); add(hand, block(0.07, 0.75, 0.04, { r: 0.02, shade: 0 }), '#e8392f', 0, 0.3, 0)
  const R = rng(9), kids = []
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const x = -7.5 + col * 5, z = -15 + row * 6
    PROPS.desk(scene, x, z, 0, { paper: false, pencil: null }); PROPS.chair(scene, x, z - 1.85, 0, '#8f9bab'); paper(scene, x + 0.2, 1.93, z + 0.1, (col * 17 + row * 5) % 14 - 7)
    if (row === 2 && col === 1) continue // Temuulen's seat
    const k = makeKid({ skin: ['#e6ad84', '#d99f76', '#f0c19a'][Math.floor(R() * 3)], shirt: ['#ffffff', '#ffc928', '#22c08b', '#ff6f91', '#8d55ff'][Math.floor(R() * 5)], pants: '#353a4d', hair: [['short', 'bob', 'pony', 'spiky'][Math.floor(R() * 4)], '#1d1616'] })
    k.root.scale.setScalar(0.92); pen(k, ['#2f6bb0', '#222', '#e8392f'][Math.floor(R() * 3)]); scene.add(k.root); kids.push([k, x, z - 1.75, R() * 6])
  }
  const T = temuulen(17); pen(T); scene.add(T.root)
  return (t) => {
    pose(proctor, { ...(failScene ? { ...POSES.stand(t), x: 2, z: -20 } : go(t / 1.5, [6.5, -20], [2, -20], { S: 0.36 })), face: 'focus' })
    hand.rotation.z = failScene ? -96 * D : -(90 + Math.floor(t) * 6 + 6 * clamp((t % 1) * 12)) * D // ticks once a second; frozen in the silence
    for (const [k, x, z, s] of kids) pose(k, { ...POSES.sit(t, s), x, z, y: seatY(0.92), armL: [70, 3, 20], armR: [71 + 2 * Math.sin(t * 9 + s), 3 + 2 * Math.sin(t * 6 + s), 20], head: [24, 0, 0], face: face('focus', t, s) })
    if (!failScene) {
      pose(T, { ...POSES.sit(t), x: -2.5, z: -4.75, y: seatY(), armL: [60, 3, 30], armR: [61 + 2 * Math.sin(t * 11), 3 + 2 * Math.sin(t * 7), 30], head: [16 - 12 * smooth(0.6, 1, t), 0, 0], face: face(t < 0.8 ? 'focus' : 'worry', t) })
      look(camera, [lerp(-0.5, -2.2, easeOut(t / 1.5)), lerp(7.6, 6.0, t / 1.5), lerp(10, 3.6, easeOut(t / 1.5)), -2.4, 3.0, -7.5])
    } else {
      // the take: lean in to read, a squash of dread, SNAP back with hands to his head, hold, then slump over the desk and sob
      const SIT = { air: true, legL: [90, 2, 90], legR: [90, 2, 90], x: -2.5, z: -4.75, y: seatY() }
      const p = keys(t, [
        [0, { ...SIT, armL: [64, 3, 30], armR: [64, 3, 30], lean: 4, head: [14, 0, 0], face: 'worry' }],
        [0.17, { ...SIT, armL: [60, 4, 36], armR: [60, 4, 36], lean: 14, sq: 0.9, head: [26, 0, 0], face: 'worry' }, 'in'],
        [0.3, { ...SIT, armL: [146, 36, 128], armR: [146, 36, 128], lean: -12, sq: 1.12, head: [-12, 0, 0], face: 'shock' }, 'snap'],
        [0.6, { ...SIT, armL: [140, 32, 130], armR: [142, 34, 128], lean: -8, sq: 1.04, head: [-6, 0, 4], face: 'shock' }, 'ease'],
        [0.95, { ...SIT, armL: [74, 12, 80], armR: [74, 12, 80], lean: 24, sq: 0.9, head: [34, 0, 0], face: 'sad' }, 'out'],
        [1.5, { ...SIT, armL: [72, 12, 82], armR: [72, 12, 82], lean: 27, sq: 0.9, head: [36, 0, 5], face: 'sad' }],
      ])
      const sob = t > 1 ? Math.max(0, Math.sin(t * 15)) * 1.6 : 0
      pose(T, { ...p, lean: p.lean + sob - 6 * wobble(t - 0.3, 12, 5), face: face(p.face, t) })
      const shake = 0.14 * wobble(t - 0.3, 30, 6)
      const c = camKeys(t, [
        [0, [-2.5, 4.6, 1.8, -2.5, 3.7, -4.75]],
        [0.25, [-2.5, 4.5, 1.3, -2.5, 3.7, -4.75], 'lin'],
        [0.36, [-2.4, 4.3, -0.4, -2.5, 3.95, -4.75], 'snap'], // punch-in on the hit
        [0.62, [-2.4, 4.3, -0.5, -2.5, 3.9, -4.75], 'lin'],
        [0.62, [-1.2, 9.6, 3.2, -2.5, 2.5, -4.75], 'cut'],    // cut wide and high: small and alone at his desk
        [1.5, [-1.4, 9.0, 2.4, -2.5, 2.6, -4.75], 'lin'],    // crane up: small and alone at his desk
      ])
      look(camera, [c[0] + shake, c[1] + shake * 0.5, ...c.slice(2)])
    }
  }
}
export const S5 = { stage: { sky: '#e9eef2' }, make: (st) => hall(st, false) }
export const S6 = { stage: { sky: '#e9eef2' }, make: (st) => hall(st, true) }
