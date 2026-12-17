// ЭЕШ Reel, Episode 3 (path Б of Ep2: he stays abroad for the diploma). Same kit and people; from 18 only mom and dad from the family,
// friends only inside his phone (overlays in EeshEp3.tsx). Every world: { stage, make(stage) => render(t) }, t in design seconds.
import * as THREE from 'three'
import { D, clamp, lerp, smooth, easeOut, back, wobble, rng, block, ball, tube, add, group, glowing, makeKid, POSES, PROPS, makeRoom } from './kit.js'
import { temuulen, mom, dad, lamp, face, look, sign, pose, go, seatY, paper } from './scenes.js'
import { camKeys, speak } from './acting.js'
import { WORDS, E10, E12A, E12B } from './scenes3.js'

const spans = (n, who, fallback) => (WORDS[n] && WORDS[n][who]) || fallback
const even = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 0.8) / n])
const shake = (c, t, at, amp = 0.2) => { const w = amp * wobble(t - at, 30, 6); return [c[0] + w, c[1] + w, ...c.slice(2)] }
const ADULT = { skin: '#d9a078', pants: '#2e3240', shoes: '#222' }

// his dorm abroad (same room as Ep2): narrow bed, dark or bright window, takeout boxes
function dorm(scene, { night = true } = {}) {
  makeRoom(scene, { back: -7, w: 16, d: 22, wall: '#aeb7c0', floor: '#76665a', lamps: 0 })
  lamp(scene, 1.5, 8.2, -1, { color: '#ffd9a0', power: night ? 45 : 70, dist: 22 })
  const win = group(scene, 3.5, 5.6, -6.85); add(win, block(4, 3.2, 0.12, { r: 0.04 }), '#e8e8e8'); add(win, block(3.6, 2.8, 0.14, { r: 0.03 }), glowing(night ? '#1b2448' : '#9cc8f0', night ? 1 : 1.2), 0, 0, 0.02)
  const bed = group(scene, -3.4, 0, -3.6); add(bed, block(3.4, 1.4, 6.6, { r: 0.15 }), '#5d6b7a', 0, 0.7, 0); add(bed, block(3.2, 0.5, 6.4, { r: 0.2 }), '#e9edf2', 0, 1.6, 0); add(bed, block(2.4, 0.5, 1.2, { r: 0.24 }), '#ffffff', 0, 2.0, -2.4)
  for (let i = 0; i < 3; i++) add(scene, block(1.1, 0.6, 1.1, { r: 0.1 }), i % 2 ? '#e9e2d3' : '#d8cdb8', 4.6 + (i % 2) * 0.3, 0.3 + i * 0.62, -3.2, 0, i * 14)
}
const phoneIn = (K, color = '#cfe2ff') => { const ph = group(K.elbowR, 0, -1.0, 0.35); add(ph, block(0.55, 0.95, 0.08, { r: 0.06 }), '#222', 0, 0, 0, 70); add(ph, block(0.47, 0.82, 0.02, { r: 0.02, shade: 0 }), glowing(color, 1.3), 0, 0.03, 0.03, 70); return ph }
const ON_BED = (t, extra = {}) => ({ ...POSES.sit(t), x: -3.4, z: 0.4, y: seatY() + 1.5, yaw: 20, armR: [70, 2, 70], armL: [50, 6, 40], ...extra })

// ------------------------------------------------------------ 3. university results: he reads the email on the bed, then leaps up cheering
export const GUNI = { stage: { sky: '#9cc8f0', sun: 1.1 }, make(stage) {
  const { scene, camera } = stage; dorm(scene, { night: false })
  const T = temuulen(17); scene.add(T.root); phoneIn(T)
  return (t) => {
    const tw = spans(3, 'tem', null), yes = tw ? tw[tw.length - 1][0] : 2.2
    if (t < yes) pose(T, ON_BED(t, { lean: 10, head: [22, 0, 0], face: face(t < yes - 0.8 ? 'focus' : 'worry', t) }))
    else { const u = t - yes, h = Math.max(0, Math.sin((u % 0.45) / 0.45 * Math.PI)) * (u < 1.4 ? 1.3 : 0); pose(T, { ...POSES.cheer(t), x: -1.2, z: 0.6, y: h, yaw: 10, face: 'happy' }) }
    look(camera, shake(camKeys(t, [[0, [-1.6, 6.4, 7.6, -3.2, 4.6, 0.4]], [yes, [-2.0, 6.0, 5.8, -3.2, 4.8, 0.4], 'lin'], [yes, [1.6, 5.4, 12.5, -1.0, 4.2, 0.4], 'cut'], [yes + 2, [1.2, 5.6, 11.5, -1.0, 4.6, 0.4], 'lin']]), t, yes, 0.2))
  } } }

// ------------------------------------------------------------ 6 + 11. night warehouse. 6: he carries boxes, the box tower topples on him. 11: shift after shift (clock signs), no topple
function warehouse(stage, montage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -12, w: 30, d: 34, wall: '#7d858c', floor: '#6a6e72', lamps: 0 })
  for (const x of [-8, 8]) lamp(scene, x, 10.5, -2, { color: '#fff1d0', power: 70, dist: 30 })
  const R = rng(5), brown = ['#c79a62', '#b98a52', '#d3a872']
  for (const x of [-10, -5, 5, 10]) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) add(scene, block(1.5, 1.3, 1.5, { r: 0.08 }), brown[(r + c) % 3], x + (c - 1) * 1.6, 0.65 + r * 1.35, -10)
  for (const x of [-10, -5, 5, 10]) for (const y of [2.7, 5.4]) add(scene, block(5.2, 0.15, 2, { r: 0.03 }), '#e07a2a', x, y - 0.05, -10)
  sign(scene, 'АГУУЛАХ', 0, 9.6, -11.9, 4.6, 1.3, '#e07a2a', '#111')
  const clk = montage ? ['23:00', '02:00', '05:00'].map((s, i) => { const m = sign(scene, s, -4.5, 8.8, -11.9, 3, 1.3, '#111', '#7fffb0'); m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1.5, 1.5, 1.5) }); m.visible = i === 0; return m }) : []
  // the tower next to him: 7 boxes; in scene 6 they fall at `hit`
  const tower = Array.from({ length: 7 }, (_, i) => { const b = add(scene, block(1.5, 1.3, 1.5, { r: 0.08 }), brown[i % 3]); return [b, R() * 2 - 1, R() * 2 - 1, R()] })
  const held = add(scene, block(1.5, 1.3, 1.5, { r: 0.08 }), '#d3a872')
  const T = temuulen(17); scene.add(T.root)
  return (t) => {
    const hit = 2.6
    clk.forEach((s, i) => { s.visible = Math.min(2, Math.floor(t / 1.2)) === i })
    tower.forEach(([b, vx, vz, s], i) => {
      const y0 = 0.65 + i * 1.32
      if (montage || t < hit - 0.25) { b.position.set(2.6, y0, -2.4); b.rotation.set(0, i * 0.12, 0); return }
      const u = t - (hit - 0.25) - (6 - i) * 0.03, rest = 0.65 + (i % 2) * 0.2, fall = Math.max(0, u)
      const y = Math.max(rest, y0 - 15 * fall * fall), land = y === rest
      b.position.set(2.6 - (1.8 + 2.2 * s) * Math.min(fall, 0.7) + vx * 0.6 * Math.min(fall, 0.7), y, -2.4 + vz * 2.2 * Math.min(fall, 0.7)); b.rotation.set(land ? 0 : fall * 5 * vz, i * 0.12 + Math.min(fall, 0.7) * 3 * vx, land ? 0.3 * vx : -fall * 6)
    })
    if (montage) {
      const lap = (t % 1.2) / 1.2, dir = Math.floor(t / 0.6) % 2, k = (t % 0.6) / 0.6, g = go(k, dir ? [4, 0] : [-4, 0], dir ? [-4, 0] : [4, 0], { run: true })
      pose(T, { ...g, armL: [80, 6, 40], armR: [80, 6, 40], lean: 14, face: face(lap > 0.5 ? 'tired' : 'focus', t) })
      T.root.updateMatrixWorld(true); held.position.copy(T.elbowR.localToWorld(new THREE.Vector3(-0.7, -0.6, 1.0))); held.rotation.set(0, g.yaw * D, 0)
      look(camera, [Math.sin(t * 0.6) * 3, 7.2, 13, 0, 3.6, -1])
    } else {
      const walk = smooth(0, 1.8, t), g = go(walk, [-6, 1.5], [0.6, -1.2])
      if (t < hit) pose(T, { ...(t < 1.8 ? g : { ...POSES.stand(t), x: 0.6, z: -1.2, yaw: 70 }), armL: [80, 6, 40], armR: [80, 6, 40], lean: 10, head: [t > hit - 0.5 ? -14 : 6, t > hit - 0.5 ? 30 : 0, 0], face: face(t > hit - 0.5 ? 'scared' : 'tired', t) })
      else pose(T, { ...POSES.panic(t), x: 0.6 - 0.8 * smooth(hit, hit + 0.3, t), z: -1.2, yaw: 70, y: 0 })
      T.root.updateMatrixWorld(true)
      if (t < hit) { held.position.copy(T.elbowR.localToWorld(new THREE.Vector3(-0.7, -0.6, 1.0))); held.rotation.set(0, 0.6, 0) }
      else { const u = t - hit; held.position.set(-0.6, Math.max(0.65, 3 - 14 * u * u), 0.4); held.rotation.set(0, 0.6, Math.min(u, 0.25) * 4) }
      look(camera, shake(camKeys(t, [[0, [-3, 6.6, 12, -1.5, 3.8, -1]], [hit - 0.5, [-1, 6.0, 9.5, 1.2, 4.2, -1.6], 'ease'], [hit - 0.05, [-0.6, 5.6, 8.4, 1.2, 4.4, -1.6], 'lin'], [4, [-0.2, 5.0, 8.0, 0.8, 3.2, -1.4], 'ease']]), t, hit, 0.3))
    }
  }
}
export const GWORK = { stage: { sky: '#1a1d24', sun: 0.6, hemi: 0.8 }, make: (st) => warehouse(st, false) }
export const GSHIFT = { stage: { sky: '#1a1d24', sun: 0.6, hemi: 0.8 }, make: (st) => warehouse(st, true) }

// ------------------------------------------------------------ 10. the night call: he answers on the bed; at "эмнэлэгт" he jumps up and the cup on the stool tips over
export const GNEWS = { stage: { sky: '#151a2a', sun: 0.5, hemi: 0.8 }, make(stage) {
  const { scene, camera } = stage; dorm(scene)
  const T = temuulen(17); scene.add(T.root); phoneIn(T, '#9fe8b0')
  add(scene, block(1.4, 1.9, 1.4, { r: 0.1 }), '#5d6b7a', -0.6, 0.95, 1.6)
  const cup = group(scene); add(cup, tube(0.28, 0.6, { top: 0.32 }), '#f4efe6', 0, 0.3, 0); add(cup, tube(0.27, 0.02), '#8a5a35', 0, 0.58, 0)
  const spill = add(scene, tube(0.9, 0.02, { seg: 24 }), '#8a5a35', -0.2, 0.02, 2.7); spill.visible = false
  const glow = new THREE.PointLight('#bcffd0', 5, 5, 1.8); scene.add(glow)
  return (t) => {
    const mw = spans(10, 'mom', null), hit = mw && mw[2] ? mw[2][0] : 1.6
    if (t < hit) pose(T, ON_BED(t, { lean: 6, head: [16, 0, 0], face: face(t < 0.8 ? 'smile' : 'worry', t) }))
    else pose(T, { ...POSES.stand(t), x: -2.2, z: 0.9, yaw: 30, armR: [60, 4, 70], armL: [30, 20, 30], lean: -6, head: [6, 0, 0], face: 'scared' })
    T.root.updateMatrixWorld(true); glow.position.copy(T.elbowR.localToWorld(new THREE.Vector3(0, -1, 1)))
    const u = Math.max(0, t - hit - 0.1), tip = Math.min(1, u / 0.25), fall = Math.max(0, u - 0.25)
    cup.position.set(-0.6 + 0.4 * tip + 0.5 * Math.min(fall, 0.4), Math.max(0.3, 1.9 - 14 * fall * fall), 1.6 + 1.0 * Math.min(fall, 0.4)); cup.rotation.set(tip * 1.5, 0, 0); spill.visible = fall > 0.38
    spill.scale.setScalar(Math.min(1, (fall - 0.38) * 3 + 0.2))
    look(camera, shake(camKeys(t, [[0, [-1.2, 6.2, 8.2, -2.6, 5.0, 0.4]], [hit, [-1.6, 6.0, 6.6, -2.6, 5.2, 0.4], 'lin'], [hit, [2.6, 4.2, 6.4, -0.6, 2.2, 1.6], 'cut'], [hit + 1.2, [2.4, 4.0, 6.0, -0.6, 1.6, 2.0], 'lin'], [hit + 1.2, [-0.4, 5.6, 5.2, -2.2, 5.0, 0.9], 'cut'], [5, [-0.6, 5.5, 4.6, -2.2, 5.0, 0.9], 'lin']]), t, hit, 0.25))
  } } }

// ------------------------------------------------------------ 12. hospital: he runs in; dad lies in bed, says nothing, takes his hand; mom stands on the other side
export const GHOSP = { stage: { sky: '#dfe8ee', sun: 1.0 }, make(stage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -8, w: 20, d: 24, wall: '#cfe3df', floor: '#b9c8cf', lamps: 2 })
  const bed = group(scene, 0, 0, 0); add(bed, block(3.6, 1.6, 6.6, { r: 0.12 }), '#e9edf2', 0, 0.8, 0); add(bed, block(3.4, 0.4, 6.4, { r: 0.18 }), '#ffffff', 0, 1.8, 0); add(bed, block(2.4, 0.5, 1.2, { r: 0.24 }), '#ffffff', 0, 2.25, -2.5); add(bed, block(3.7, 2.4, 0.2, { r: 0.08 }), '#9fb3bd', 0, 2.2, -3.3)
  const pole = group(scene, 2.6, 0, -2.6); add(pole, tube(0.06, 6.4), '#c9ccd3', 0, 3.2, 0); add(pole, block(0.7, 1.0, 0.25, { r: 0.12 }), '#e8f4ff', 0, 6, 0)
  const mon = group(scene, -2.8, 4.6, -7.6); add(mon, block(2, 1.4, 0.3, { r: 0.08 }), '#2a2e36'); const scr = add(mon, block(1.8, 1.2, 0.02, { r: 0.02, shade: 0 }), glowing('#0c2a1a', 1), 0, 0, 0.16)
  const line = Array.from({ length: 12 }, (_, i) => add(mon, block(0.14, 0.06, 0.02, { shade: 0 }), glowing('#4bff8a', 1.5), -0.8 + i * 0.145, 0, 0.18))
  PROPS.door(scene, 6.5, -7.85)
  const F = dad(), M = mom(), T = temuulen(17); scene.add(F.root, M.root, T.root)
  const blanket = group(scene); add(blanket, block(3.3, 0.3, 3.0, { r: 0.14 }), '#9cc8f0'); for (const sx of [-1, 1]) add(blanket, block(0.2, 1.3, 3.0, { r: 0.08 }), '#9cc8f0', sx * 1.6, -0.55, 0)
  return (t) => {
    line.forEach((b, i) => { const p = (i / 12 + t * 0.8) % 1; b.position.y = p > 0.45 && p < 0.55 ? 0.35 * Math.sin((p - 0.45) * 31) : 0 })
    pose(F, { ...POSES.stand(t, 2), x: 0, y: 2.6, z: 2.6, yaw: 0, armL: [4, 6, 8], armR: [t > 2.3 ? 30 : 4, 6, 8], head: [0, t > 1.4 ? -24 : 0, 0], face: face(t > 2.4 ? 'soft' : 'tired', t, 2) })
    F.root.rotation.x = -Math.PI / 2; blanket.position.set(0, 2.6 + 0.62, 1.3)
    pose(M, { ...POSES.stand(t, 1), x: 2.3, z: -3.0, yaw: -60, armL: [40, -10, 60], armR: [40, -10, 60], head: [16, 0, 0], face: face('worry', t, 1) })
    const run = smooth(0, 1.2, t)
    if (t < 1.2) pose(T, { ...go(run, [6.5, -5.6], [2.2, 0.9], { run: true }), face: 'scared' })
    else pose(T, { ...POSES.stand(t), x: 2.2, z: 0.9, yaw: -90, armR: [lerp(10, 55, smooth(1.6, 2.2, t)), 6, 10], armL: [10, 8, 10], lean: 10, head: [22, 0, 0], face: face(t > 2.6 ? 'soft' : 'sad', t) })
    look(camera, camKeys(t, [[0, [-5, 7.6, 11, 0.5, 3.4, -1.5]], [1.3, [-4.6, 7.2, 9.8, 0, 3.4, -1]], [1.3, [-5.2, 6.2, 3.4, 0.8, 3.6, -0.8], 'cut'], [2.6, [-4.8, 6.0, 3.0, 0.8, 3.6, -0.8], 'lin'], [2.6, [-2.6, 7.0, 4.6, 0.9, 3.4, -0.8], 'cut'], [5, [-2.3, 6.8, 4.0, 0.9, 3.4, -0.9], 'lin']]))
  } } }

// ------------------------------------------------------------ 13. back home: dad at the table with tea, smiling; mom beside him; he stands by the window with the return ticket
export const GHEAL = { stage: { sky: '#2b2a3a', sun: 1.0 }, make(stage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#c9b49c', floor: '#9c6b43', lamps: 1 })
  lamp(scene, 0, 8.6, 0, { power: 90, dist: 30 }); PROPS.shelf(scene, -6, -8.2); PROPS.window(scene, 6.5, 5.4, -8.8)
  const tb = group(scene, -2, 0, -2); add(tb, block(5, 0.3, 3, { r: 0.1 }), '#c98850', 0, 2.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) add(tb, block(0.3, 2.5, 0.3, { r: 0.06 }), '#a8673a', a * 2.2, 1.25, b * 1.2)
  PROPS.cup(tb, -1.0, 2.75, 0.4); PROPS.chair(scene, -3.2, -4.2, 0, '#7a4a2a')
  const F = dad(), M = mom(), T = temuulen(17); scene.add(F.root, M.root, T.root)
  const tk = group(T.elbowR, 0, -1.05, 0.45); add(tk, block(0.7, 0.03, 1.1, { r: 0.01, shade: 0 }), '#ffffff'); add(tk, block(0.7, 0.04, 0.25, { r: 0.01, shade: 0 }), '#2f7be0', 0, 0.01, -0.4); tk.rotation.x = 70 * D
  return (t) => {
    pose(F, { ...POSES.sit(t, 2), x: -3.2, z: -4.0, y: seatY(), yaw: 0, armR: [58, 4, 30], head: [-2, 0, 0], face: face(t > 0.4 && t < 2 ? 'happy' : 'smile', t, 2) })
    pose(M, { ...POSES.stand(t, 1), x: -0.6, z: -4.2, yaw: -30, armL: [50, -10, 60], armR: [10, 8, 20], head: [6, -10, 0], face: face('happy', t, 1) })
    pose(T, { ...POSES.stand(t), x: 4.8, z: -5.4, yaw: -45, armR: [70, 4, 60], armL: [10, 8, 10], head: [lerp(-4, 24, smooth(1.6, 2.4, t)), lerp(-30, 0, smooth(1.6, 2.4, t)), 0], face: face(t > 2.0 ? 'worry' : 'soft', t) })
    look(camera, camKeys(t, [[0, [-1.5, 6.6, 9.5, -1.6, 3.8, -4]], [1.7, [-0.6, 6.4, 8.6, -1.0, 3.8, -4], 'lin'], [1.7, [2.8, 6.0, -1.4, 4.8, 4.6, -5.4], 'cut'], [4, [3.2, 5.8, -2.4, 4.8, 4.8, -5.4], 'lin']]))
  } } }

// ------------------------------------------------------------ 15. split worlds with the subject moved to its side of the screen: А diploma alone (left), Б home with family (right)
const recam = (W, cam) => ({ stage: W.stage, make(st, ...a) { const r = W.make(st, ...a); return (t) => { r(t); look(st.camera, cam) } } })
export const G15A = recam(E12B, [2.6, 6.2, 12, 2.6, 4, -6])
export const G15B = recam(E12A, [-4.2, 6.2, 17, -4.2, 4.4, -3.4])

// ------------------------------------------------------------ v2 brief: noodles on the bed while he scrolls the stories (wraps Ep2's E10)
const withProps = (W, fn) => ({ stage: W.stage, make(st, ...a) { const extra = fn(st.scene); const r = W.make(st, ...a); return (t) => { r(t); extra && extra(t) } } })
export const GNOODLE = withProps(E10, (scene) => {
  const cup = group(scene, -1.9, 1.85, -0.9); add(cup, tube(0.42, 0.75, { top: 0.5 }), '#ffffff', 0, 0.37, 0); add(cup, tube(0.43, 0.22), '#e8392f', 0, 0.5, 0); add(cup, tube(0.47, 0.02), '#f2d28a', 0, 0.75, 0)
  add(cup, tube(0.03, 1.1), '#d8b48a', 0.12, 1.0, 0, 0, 0, 12); add(cup, tube(0.03, 1.1), '#d8b48a', 0.22, 1.0, 0, 0, 0, 16)
  const steam = [0, 1, 2].map((i) => add(cup, ball(0.16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), 0, 1, 0))
  return (t) => steam.forEach((s, i) => { const u = (t * 0.6 + i / 3) % 1; s.position.set(0.15 * Math.sin(u * 7 + i), 0.9 + u * 1.6, 0); s.scale.setScalar(0.6 + u * 1.4); s.material.opacity = 0.5 * (1 - u) })
})

// ------------------------------------------------------------ graduation: classmates in caps, the professor hands him the diploma, he lifts it high, caps fly
export const GGRAD = { stage: { sky: '#1a1430', sun: 0.8, hemi: 0.8 }, make(stage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -12, w: 30, d: 34, wall: '#3a2f5a', floor: '#6b4a34', lamps: 0 })
  add(scene, block(16, 1.4, 6, { r: 0.1 }), '#8a5a3a', 0, 0.7, -8)
  for (const x of [-7.5, 7.5]) add(scene, block(3, 11, 0.4, { r: 0.1 }), '#8c1f2f', x, 6.4, -11.5)
  sign(scene, 'ТӨГСӨЛТИЙН БАЯР', 0, 9.4, -11.8, 9, 1.4, '#ffc928', '#1a1430')
  const spot = new THREE.SpotLight('#fff1d6', 180, 30, 0.4, 0.5, 1.4); spot.position.set(0, 16, 2); spot.target.position.set(0, 1.4, -8); scene.add(spot, spot.target)
  const hemi = new THREE.PointLight('#ffd9a0', 40, 40, 1.6); hemi.position.set(0, 9, 6); scene.add(hemi)
  const capOn = (K, c = '#1a1a22') => { const g = group(K.head, 0, 0.95, 0); add(g, block(1.9, 0.12, 1.9, { r: 0.03 }), c, 0, 0.12, 0); add(g, block(1.4, 0.4, 1.4, { r: 0.1 }), c); add(g, tube(0.03, 0.9), '#ffc928', 0.8, -0.3, 0.6); return g }
  const shirts = ['#ff8c1a', '#22c08b', '#8d55ff', '#e84a5f', '#2aa7a0', '#f6b73c']
  const mates = Array.from({ length: 6 }, (_, i) => { const K = makeKid({ skin: ['#f2c8a4', '#d9a078', '#e6ad84'][i % 3], shirt: shirts[i], pants: '#2e3240', hair: [i % 2 ? 'bob' : 'short', '#2a1d1a'] }); scene.add(K.root); capOn(K); PROPS.chair(scene, -6.25 + i * 2.5, 1.6, 180, '#4a3a5a'); return K })
  const prof = makeKid({ ...ADULT, shirt: '#4a2f6a', collar: '#ffc928', hair: ['short', '#c9c9c9'], glasses: '#222' }); scene.add(prof.root)
  const T = temuulen(17); scene.add(T.root); const tcap = capOn(T)
  const dip = group(scene); add(dip, tube(0.16, 1.3), '#f6f1e4', 0, 0, 0, 0, 0, 90); add(dip, tube(0.17, 0.2), '#c8323c', 0, 0, 0, 0, 0, 90)
  const flying = mates.map((K) => { const g = group(scene); add(g, block(1.9, 0.12, 1.9, { r: 0.03 }), '#1a1a22'); g.visible = false; return g })
  return (t) => {
    const tw = spans(17, 'tem', null), give = tw && tw[5] ? tw[5][0] : 1.6, toss = give + 1.0
    mates.forEach((K, i) => { const up = t > toss; pose(K, up ? { ...POSES.cheer(t, i), x: -6.25 + i * 2.5, z: 1.4, yaw: 180, face: 'happy' } : { ...POSES.sit(t, i), x: -6.25 + i * 2.5, z: 1.45, y: seatY(), yaw: 180, armL: [60, 4, 30], armR: [60, 4, 30], face: face('smile', t, i) })
      K.head.children[K.head.children.length - 1].visible = !up
      const f = flying[i], u = t - toss; f.visible = up; if (up) { f.position.set(-6.25 + i * 2.5 + Math.sin(i) * u, 6.2 + 12 * u - 9 * u * u, 1.4); f.rotation.set(u * 4 + i, u * 3, u * 2) } })
    pose(prof, { ...POSES.stand(t), x: 1.6, y: 1.4, z: -8.6, yaw: -70, armR: [t < give ? lerp(10, 80, smooth(give - 0.6, give - 0.2, t)) : 20, 6, 20], face: 'smile' })
    const walk = smooth(0, give - 0.3, t)
    if (t < give) pose(T, { ...go(walk, [-5, -8.2], [-0.2, -8.2]), y: 1.4 })
    else pose(T, { ...POSES.stand(t), x: -0.2, y: 1.4 + (t > give + 0.2 && t < give + 0.6 ? 0.6 * Math.sin((t - give - 0.2) / 0.4 * Math.PI) : 0), z: -8.2, yaw: 20, armR: [lerp(70, 170, smooth(give + 0.1, give + 0.35, t)), 14, 20], armL: [t > toss ? 160 : 10, 14, 20], head: [-8, 0, 0], face: 'happy' })
    T.root.updateMatrixWorld(true); prof.root.updateMatrixWorld(true)
    dip.position.copy((t < give ? prof.elbowR : T.elbowR).localToWorld(new THREE.Vector3(0, -1.05, 0.45)))
    look(camera, shake(camKeys(t, [[0, [-1.5, 7.5, 16, -1, 3.6, -6]], [give - 0.2, [-1, 6.8, 12, -0.4, 4, -7], 'ease'], [give, [0.8, 5.0, -2.2, -0.2, 5.6, -8.2], 'cut'], [toss, [0.8, 5.0, -2.8, -0.2, 5.6, -8.2], 'lin'], [toss, [0, 5.2, 9.5, 0, 6.5, -2], 'cut'], [toss + 2, [0, 5.0, 8.5, 0, 7.5, -2], 'lin']]), t, give, 0.2))
  } } }

// ------------------------------------------------------------ split 15: his first day at work. А in Seoul, Б in Ulaanbaatar; same office kit, same welcome, so neither looks "right"
function office(stage, { city, wall, view, flag, side }) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -9, w: 24, d: 26, wall, floor: '#8a8f96', lamps: 2 })
  const win = group(scene, 0, 5.6, -8.85); add(win, block(10, 4.6, 0.12, { r: 0.04 }), '#e8e8e8'); add(win, block(9.6, 4.2, 0.14, { r: 0.03 }), glowing(view, 1.1), 0, 0, 0.02)
  for (let i = 0; i < 7; i++) add(win, block(0.9 + (i % 3) * 0.3, 1.2 + ((i * 37) % 5) * 0.5, 0.05, { r: 0.02, shade: 0 }), '#5a6a80', -4.2 + i * 1.4, -2.1 + (1.2 + ((i * 37) % 5) * 0.5) / 2, 0.1)
  sign(scene, city, side * 3.6, 9.4, -8.8, city.length > 6 ? 6.4 : 3.6, 1.3, '#111', '#ffffff')
  flag(group(scene, side * 3.6, 7.6, -8.8))
  PROPS.desk(scene, side * 2.4, -2.6, 0, { paper: false }); PROPS.chair(scene, side * 2.4, -4.4, 0, '#3a4250')
  const mon = group(scene, side * 2.4, 1.9, -3.4); add(mon, block(2.2, 1.4, 0.15, { r: 0.05 }), '#222', 0, 1.0, 0); add(mon, block(2.0, 1.2, 0.02, { r: 0.02, shade: 0 }), glowing('#8fd0ff', 1.2), 0, 1.0, 0.09); add(mon, tube(0.08, 0.4), '#444', 0, 0.2, 0)
  const T = temuulen(17), boss = makeKid({ ...ADULT, shirt: '#ffffff', collar: '#2a3a5a', hair: ['short', '#2a1d1a'] }); scene.add(T.root, boss.root)
  const badge = add(T.trunk, block(0.5, 0.65, 0.05, { r: 0.04 }), '#ffffff', 0.45, 0.6, 0.6); add(T.trunk, tube(0.03, 1.4), '#2f7be0', 0.45, 1.3, 0.58, 0, 0, 0)
  return (t) => {
    const shake2 = smooth(0.8, 1.0, t) - smooth(2.0, 2.2, t), sit = t > 2.6
    badge.visible = t > 1.2
    pose(boss, { ...POSES.stand(t, 1), x: side * 4.6, z: -1.2, yaw: side * -100, armR: [lerp(10, 80, shake2) + (shake2 > 0.5 ? 6 * Math.sin(t * 18) : 0), 6, 20], face: 'smile' })
    if (!sit) pose(T, { ...POSES.stand(t), x: side * 2.6, z: -1.0, yaw: side * 80, armR: [lerp(10, 80, shake2) + (shake2 > 0.5 ? 6 * Math.sin(t * 18) : 0), 6, 20], face: face('grin', t) })
    else pose(T, { ...POSES.sit(t), x: side * 2.4, z: -4.3, y: seatY(), yaw: 0, armL: [61, 3, 30], armR: [61 + 3 * Math.sin(t * 13), 3, 30], head: [8, 0, 0], face: face('smile', t) })
    look(camera, [side * -0.6, 6.4, 12, side * -0.6, 4.6, -2.6])
  }
}
const korea = (g) => { add(g, block(2.4, 1.6, 0.1, { r: 0.03 }), '#ffffff'); add(g, tube(0.42, 0.04, { seg: 32 }), '#d0312d', 0, 0.12, 0.06, 90, 0, 0); add(g, tube(0.42, 0.03, { seg: 32 }), '#0047a0', 0, -0.12, 0.06, 90, 0, 0) }
const mongolia = (g) => { add(g, block(0.8, 1.6, 0.1, { r: 0.02 }), '#c4272f', -0.8, 0, 0); add(g, block(0.8, 1.6, 0.1, { r: 0.02 }), '#015197', 0, 0, 0); add(g, block(0.8, 1.6, 0.1, { r: 0.02 }), '#c4272f', 0.8, 0, 0); add(g, block(0.3, 0.9, 0.05, { r: 0.02 }), '#f9cf02', -0.8, 0, 0.07) }
export const GJOBA = { stage: { sky: '#cfe2f0', sun: 1.1 }, make: (st) => office(st, { city: 'СЕУЛ', wall: '#dfe5ea', view: '#9cc8f0', flag: korea, side: -1 }) }
export const GJOBB = { stage: { sky: '#cfe2f0', sun: 1.1 }, make: (st) => office(st, { city: 'УЛААНБААТАР', wall: '#e8e0d2', view: '#a8d4f5', flag: mongolia, side: 1 }) }
