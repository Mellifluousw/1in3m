// ЭЕШ Reel, Episode 4 (path А of Ep3: he stays and works in Korea). Same kit and people. Family on screen: mom and dad only, dad never speaks;
// friends only inside his phone (overlays in EeshEp4.tsx). Every world: { stage, make(stage) => render(t) }, t in design seconds.
import * as THREE from 'three'
import { D, lerp, smooth, easeOut, wobble, block, tube, add, group, glowing, makeKid, POSES, PROPS, makeRoom } from './kit.js'
import { temuulen, mom, dad, lamp, face, look, sign, pose, go, seatY } from './scenes.js'
import { camKeys } from './acting.js'
import { GJOBA } from './scenes4.js'

const shake = (c, t, at, amp = 0.2) => { const w = amp * wobble(t - at, 30, 6); return [c[0] + w, c[1] + w, ...c.slice(2)] }
const ADULT = { skin: '#d9a078', pants: '#2e3240', shoes: '#222' }
const recam = (W, cam) => ({ stage: W.stage, make(st, ...a) { const r = W.make(st, ...a); return (t) => { r(t); look(st.camera, cam) } } })

// the Seoul office: a big window with the skyline (lit at night), a row of desks with monitors at the back
function officeRoom(scene, { night = false, desks = true } = {}) {
  makeRoom(scene, { back: -9, w: 26, d: 28, wall: night ? '#8f98a8' : '#dfe5ea', floor: '#8a8f96', lamps: night ? 0 : 2 })
  if (night) lamp(scene, 0, 9.4, -1, { color: '#e8f0ff', power: 60, dist: 26 })
  const win = group(scene, 0, 5.8, -8.85); add(win, block(12, 5, 0.12, { r: 0.04 }), '#e8e8e8'); add(win, block(11.6, 4.6, 0.14, { r: 0.03 }), glowing(night ? '#141a38' : '#9cc8f0', night ? 1 : 1.1), 0, 0, 0.02)
  for (let i = 0; i < 9; i++) {
    const h = 1.3 + ((i * 37) % 5) * 0.55, x = -5.2 + i * 1.3; add(win, block(1.0, h, 0.05, { r: 0.02, shade: 0 }), night ? '#26304f' : '#5a6a80', x, -2.3 + h / 2, 0.1)
    if (night) for (let j = 0; j < Math.floor(h / 0.45); j++) if ((i * 7 + j * 3) % 4) add(win, block(0.18, 0.16, 0.02, { shade: 0 }), glowing('#ffd98a', 1.4), x + ((i + j) % 2 ? 0.22 : -0.22), -2.1 + j * 0.45, 0.14)
  }
  sign(scene, 'СЕУЛ', -8.6, 9.6, -8.8, 3.6, 1.3, '#111', '#ffffff')
  if (desks) for (const x of [-7.5, 7.5]) { PROPS.desk(scene, x, -5.4, 0, { paper: false }); monitor(scene, x, -6.1) }
}
function monitor(scene, x, z, color = '#8fd0ff') { const m = group(scene, x, 1.9, z); add(m, block(2.2, 1.4, 0.15, { r: 0.05 }), '#222', 0, 1.0, 0); add(m, block(2.0, 1.2, 0.02, { r: 0.02, shade: 0 }), glowing(color, 1.2), 0, 1.0, 0.09); add(m, tube(0.08, 0.4), '#444', 0, 0.2, 0); return m }
const clockSign = (scene, text, x, y) => { const m = sign(scene, text, x, y, -8.75, 3, 1.2, '#111', '#7fffb0'); m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1.5, 1.5, 1.5) }); return m }
const worker = (scene, shirt, hair = 'short') => { const K = makeKid({ ...ADULT, shirt, hair: [hair, '#2a1d1a'] }); scene.add(K.root); return K }

// ------------------------------------------------------------ 3. the interview: three people behind a long table, his hands shake on his knees
export const GINTERVIEW = { stage: { sky: '#cfe2f0', sun: 1.1 }, make(stage) {
  const { scene, camera } = stage; officeRoom(scene, { desks: false })
  add(scene, block(9, 0.25, 2.2, { r: 0.08 }), '#c98850', 0, 2.6, -4.2); add(scene, block(8.6, 2.4, 0.2, { r: 0.05 }), '#a8673a', 0, 1.25, -3.3)
  const panel = [worker(scene, '#ffffff'), worker(scene, '#3a4a7a', 'bob'), worker(scene, '#5a5f6a')]
  panel.forEach((_, i) => PROPS.chair(scene, -2.8 + i * 2.8, -6.0, 0, '#3a4250')); PROPS.chair(scene, 0, 1.4, 180, '#3a4250')
  const T = temuulen(17); scene.add(T.root); add(T.trunk, block(0.28, 1.2, 0.08, { r: 0.04 }), '#1d2540', 0, 0.55, 0.62) // a tie over the star shirt
  return (t) => {
    panel.forEach((K, i) => pose(K, { ...POSES.sit(t, i), x: -2.8 + i * 2.8, z: -5.8, y: seatY(), yaw: 0, armL: [70, 4, 60], armR: [70 + (i === 1 ? 5 * Math.sin(t * 9) : 0), 4, 60], head: [t > 3 ? 8 * Math.sin((t - 3) * 9) : 6, (i - 1) * -10, 0], face: face(t > 3 ? 'smile' : 'focus', t, i) }))
    const tr = 3 * Math.sin(t * 40)
    pose(T, { ...POSES.sit(t), x: 0, z: 1.2, y: seatY(), yaw: 180, armL: [62 + tr, 4, 36], armR: [62 - tr, 4, 36], head: [4, 4 * Math.sin(t * 5), 0], face: face('worry', t) })
    look(camera, camKeys(t, [[0, [-5.5, 7.4, 9.5, 0, 3.6, -3]], [1.8, [-4.6, 7.0, 8.4, 0, 3.6, -3], 'lin'], [1.8, [1.1, 4.6, -2.6, 0, 3.0, 1.4], 'cut'], [2.9, [0.9, 4.4, -1.9, 0, 3.1, 1.4], 'lin'], [2.9, [2.6, 5.4, -4.0, 0, 2.5, 0.2], 'cut'], [5, [2.2, 5.0, -3.4, 0, 2.5, 0.2], 'lin']]))
  } } }

// ------------------------------------------------------------ 4. hired: first day, handshake and badge (Ep3's Seoul office, framed in the middle)
export const GHIRED = recam(GJOBA, [-2.8, 6.2, 9.6, -3.0, 4.2, -2.2])

// ------------------------------------------------------------ 5. Ulaanbaatar: dad reads the "loan paid" message, wipes his eyes, turns away; mom puts a hand on his shoulder
export const GDADSMS = { stage: { sky: '#2b2a3a', sun: 0.95 }, make(stage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#c9b49c', floor: '#9c6b43', lamps: 0 })
  lamp(scene, 0, 8.6, 0, { power: 95, dist: 30 }); PROPS.shelf(scene, -6, -8.2); PROPS.window(scene, 6, 5.4, -8.8); PROPS.chair(scene, 0, -2.4, 0, '#7a4a2a')
  const F = dad(), M = mom(); scene.add(F.root, M.root)
  const ph = group(F.elbowR, 0, -1.0, 0.35); add(ph, block(0.55, 0.95, 0.08, { r: 0.06 }), '#222', 0, 0, 0, 70); add(ph, block(0.47, 0.82, 0.02, { r: 0.02, shade: 0 }), glowing('#bff5d0', 1.3), 0, 0.03, 0.03, 70)
  const glow = new THREE.PointLight('#bff5d0', 4, 5, 1.8); scene.add(glow)
  return (t) => {
    const wipe = smooth(3.0, 3.4, t)
    pose(F, { ...POSES.sit(t, 2), x: 0, z: -2.2, y: seatY(), yaw: lerp(0, 35, wipe), armR: [lerp(74, 40, wipe), 2, lerp(76, 30, wipe)], armL: [lerp(50, 128, wipe), lerp(6, -16, wipe), lerp(40, 112, wipe)], lean: lerp(8, 2, wipe), head: [lerp(24, 10, wipe), 0, 0], face: face(t > 3.0 ? 'sad' : t > 1.8 ? 'soft' : 'focus', t, 2) })
    F.root.updateMatrixWorld(true); glow.position.copy(F.elbowR.localToWorld(new THREE.Vector3(0, -1, 1)))
    const walk = smooth(2.6, 3.6, t), g = go(walk, [5.6, -4.6], [1.7, -3.6])
    pose(M, { ...(t < 3.6 ? g : { ...POSES.stand(t, 1), x: 1.7, z: -3.6, yaw: -70 }), ...(t > 3.5 ? { armR: [62, -8, 40], armL: [10, 8, 20] } : {}), face: face('soft', t, 1) })
    look(camera, camKeys(t, [[0, [2.6, 6.2, 7.6, 0, 3.8, -2.2]], [2.0, [1.6, 5.8, 5.4, 0, 4.0, -2.2], 'ease'], [2.8, [1.2, 5.4, 3.4, 0, 4.3, -2.2], 'ease'], [2.8, [-2.6, 6.0, 5.6, 0.6, 4.0, -2.6], 'cut'], [6, [-2.2, 5.8, 4.8, 0.7, 4.2, -2.8], 'lin']]))
  } } }

// ------------------------------------------------------------ 6 + 7 + 9. his desk in the Seoul office. night: the boss slams a tower of folders down; scold: the boss yells in front of everyone; promo: the team cheers
function deskScene(stage, mode) {
  const { scene, camera } = stage, night = mode === 'night'; officeRoom(scene, { night })
  PROPS.desk(scene, 0, -1.6, 0, { paper: true }); PROPS.chair(scene, 0, -3.5, 0, '#3a4250')
  const mon = monitor(scene, -1.05, -2.2); mon.rotation.y = 180 * D
  const T = temuulen(17), boss = worker(scene, '#ffffff'); scene.add(T.root); add(boss.trunk, block(0.28, 1.2, 0.08, { r: 0.04 }), '#8c1f2f', 0, 0.55, 0.62)
  const mates = mode === 'night' ? [] : [worker(scene, '#ff8c1a', 'bob'), worker(scene, '#22c08b'), worker(scene, '#8d55ff', 'bob')]
  const clk = night ? ['20:00', '22:00', '00:00'].map((s, i) => { const m = clockSign(scene, s, 7.6, 9.2); m.visible = i === 0; return m }) : []
  const pile = night ? Array.from({ length: 9 }, (_, i) => add(scene, block(1.5, 0.22, 1.1, { r: 0.03 }), ['#e8a03a', '#d0566a', '#4a8fd0'][i % 3])) : []
  const badge = mode === 'promo' ? add(T.trunk, block(0.5, 0.65, 0.05, { r: 0.04 }), '#ffc928', 0.45, 0.6, 0.66) : null
  return (t) => {
    if (mode === 'night') {
      const slam = 1.9, down = smooth(slam - 0.25, slam, t), jolt = t > slam && t < slam + 0.35 ? 0.5 * Math.sin((t - slam) / 0.35 * Math.PI) : 0
      clk.forEach((s, i) => { s.visible = (t < 1.2 ? 0 : t < 3.0 ? 1 : 2) === i })
      const b = t < 0.9 ? { ...POSES.stand(t), x: 5, z: -2.6, yaw: -90 } : t < 1.65 ? go((t - 0.9) / 0.75, [5, -2.6], [2.4, -2.2]) : t < 2.8 ? { ...POSES.stand(t), x: 2.4, z: -2.2, yaw: -80 } : go(Math.min(1, (t - 2.8) / 1.0), [2.4, -2.2], [8.5, -3.2])
      const hold = t < 2.4; pose(boss, { ...b, ...(hold ? { armL: [lerp(110, 62, down), 4, 40], armR: [lerp(110, 62, down), 4, 40], lean: 10 * down } : {}), face: t < 2.4 ? 'focus' : 'smile' })
      boss.root.updateMatrixWorld(true); const h = boss.elbowR.localToWorld(new THREE.Vector3(-0.6, -0.9, 0.6))
      pile.forEach((p, i) => { const on = t >= slam; p.position.set(on ? 1.0 + 0.05 * Math.sin(i * 5) : h.x, (on ? 1.95 : h.y) + 0.12 + i * 0.23, on ? -1.6 : h.z); p.rotation.y = 0.15 * Math.sin(i * 3) })
      const tired = smooth(2.8, 4.2, t)
      pose(T, { ...POSES.sit(t), x: 0, z: -3.3, y: seatY() + jolt, armL: [61, 3, 30], armR: [61 + 3 * Math.sin(t * 13), 3, 30], lean: lerp(4, 12, tired), head: [lerp(6, 24, tired), t > 1.2 && t < 2.8 ? 26 : 0, 0], face: face(t > slam && t < slam + 0.7 ? 'scared' : t > 2.8 ? 'tired' : 'focus', t) })
      look(camera, shake(camKeys(t, [[0, [-4.6, 6.6, 8.4, 0.4, 3.6, -3]], [slam - 0.1, [-3.0, 6.0, 5.8, 0.8, 3.6, -2.4], 'ease'], [slam + 0.05, [-1.4, 4.8, 3.6, 0.8, 3.2, -2.0], 'snap'], [2.8, [-1.4, 4.8, 3.4, 0.7, 3.3, -2.2], 'lin'], [2.8, [-3.8, 5.8, 6.6, 1.5, 4.9, -3.2], 'cut'], [5, [-3.2, 5.5, 5.2, 1.7, 5.0, -3.2], 'lin']]), t, slam, 0.28))
    } else if (mode === 'scold') {
      const start = 1.4, on = t > start
      mates.forEach((K, i) => pose(K, { ...POSES.stand(t, i), x: [-6.6, -4.2, 6.4][i], z: [-3.0, -4.6, -3.6][i], yaw: [70, 50, -70][i], head: [0, 0, 0], face: face(on ? 'worry' : 'smile', t, i) }))
      pose(boss, on ? { ...POSES.point(t), x: 2.9, z: -1.2, yaw: -70 } : { ...go(smooth(0.2, start, t), [7.5, -1.4], [2.9, -1.2], { run: true }), face: 'focus' })
      pose(T, { ...POSES.stand(t), x: -0.2, z: -0.2 + 0.2, yaw: 60, armL: [6, 4, 10], armR: [6, 4, 10], lean: on ? 10 + 2 * Math.sin(t * 17) : 0, head: [on ? 28 : 0, 0, 0], face: face(on ? 'sad' : 'worry', t) })
      look(camera, shake(shake(camKeys(t, [[0, [-3, 7, 12, 1, 3.8, -1.5]], [start, [-1, 6.4, 10, 1.2, 4.0, -1.2], 'ease'], [start + 0.08, [1.0, 5.4, 7.4, 1.4, 4.0, -0.8], 'snap'], [2.8, [1.0, 5.3, 6.8, 1.4, 4.0, -0.8], 'lin'], [2.8, [2.6, 5.0, 4.6, -0.2, 4.3, 0], 'cut'], [5, [2.2, 4.9, 3.8, -0.2, 4.3, 0], 'lin']]), t, start, 0.25), t, 2.0, 0.15))
    } else {
      const up = 1.6
      mates.forEach((K, i) => pose(K, t > up ? { ...POSES.cheer(t, i), x: [-3.6, 3.4, 5.6][i], z: [-2.2, -3.6, -1.2][i], yaw: [50, -30, -60][i], face: 'happy' } : { ...POSES.stand(t, i), x: [-3.6, 3.4, 5.6][i], z: [-2.2, -3.6, -1.2][i], yaw: [60, -40, -70][i], face: face('smile', t, i) }))
      const sh = smooth(0.5, 0.8, t) - smooth(1.4, 1.6, t)
      pose(boss, { ...POSES.stand(t), x: 2.0, z: 0.6, yaw: -90, armR: [lerp(10, 80, sh) + (sh > 0.5 ? 6 * Math.sin(t * 18) : 0), 6, 20], face: 'happy' })
      const hop = t > up ? Math.max(0, Math.sin(((t - up) % 0.5) / 0.5 * Math.PI)) * (t < up + 1.0 ? 0.9 : 0) : 0
      pose(T, t < up ? { ...POSES.stand(t), x: -0.2, z: 0.6, yaw: 80, armR: [lerp(10, 80, sh) + (sh > 0.5 ? 6 * Math.sin(t * 18) : 0), 6, 20], face: face('grin', t) } : { ...POSES.cheer(t), x: -0.2, z: 0.6, y: hop, yaw: 0, face: 'happy' })
      badge.visible = t > up
      look(camera, shake(camKeys(t, [[0, [-3.6, 6.2, 8.8, 0.8, 4.0, -0.2]], [up, [-2.8, 5.8, 7.6, 0.6, 4.2, 0.2], 'lin'], [up, [0, 5.4, 9.6, 0, 4.6, 0], 'cut'], [up + 2.5, [0, 5.2, 8.4, 0, 4.8, 0], 'lin']]), t, up, 0.2))
    }
  }
}
export const GNIGHT = { stage: { sky: '#10142a', sun: 0.55, hemi: 0.8 }, make: (st) => deskScene(st, 'night') }
export const GSCOLD = { stage: { sky: '#cfe2f0', sun: 1.1 }, make: (st) => deskScene(st, 'scold') }
export const GPROMO = { stage: { sky: '#cfe2f0', sun: 1.1 }, make: (st) => deskScene(st, 'promo') }

// ------------------------------------------------------------ 13. split. А: leading the team in Seoul at night (left half); Б: a small new office in Ulaanbaatar, mom and dad drop in with lunch (right half)
export const G13A = { stage: { sky: '#10142a', sun: 0.7, hemi: 0.9 }, make(stage) {
  const { scene, camera } = stage; officeRoom(scene, { night: true, desks: false })
  add(scene, block(6.4, 0.25, 2.4, { r: 0.08 }), '#5d6b7a', -2.6, 2.6, -1.8); add(scene, block(0.5, 2.4, 1.6, { r: 0.05 }), '#3a4250', -2.6, 1.25, -1.8)
  const T = temuulen(17), team = [worker(scene, '#ff8c1a', 'bob'), worker(scene, '#22c08b')]; scene.add(T.root)
  return (t) => {
    team.forEach((K, i) => pose(K, { ...POSES.stand(t, i), x: [-5.2, -0.4][i], z: -2.6, yaw: [50, -50][i], head: [6 * Math.sin(t * 5 + i), 0, 0], face: face('smile', t, i) }))
    pose(T, { ...POSES.stand(t), x: -2.8, z: -4.2, armR: [90 + 12 * Math.sin(t * 5), 20, 30], armL: [40, 14, 60], face: face('grin', t) })
    look(camera, [0.6, 6.4, 11, 0.6, 4.5, -2.6])
  } } }
export const G13B = { stage: { sky: '#cfe2f0', sun: 1.1 }, make(stage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#e8e0d2', floor: '#a8845a', lamps: 1 })
  PROPS.window(scene, 4.8, 5.6, -8.8); sign(scene, 'УЛААНБААТАР', 3.4, 9.6, -8.8, 6.0, 1.2, '#111', '#ffffff')
  PROPS.desk(scene, 1.6, -2.6, 0, { paper: true }); monitor(scene, 1.0, -3.2).rotation.y = 180 * D; PROPS.chair(scene, 1.6, -4.5, 0, '#7a4a2a')
  const T = temuulen(17), M = mom(), F = dad(); scene.add(T.root, M.root, F.root)
  const box = add(scene, block(1.1, 0.6, 0.8, { r: 0.08 }), '#c8323c')
  return (t) => {
    pose(T, { ...POSES.sit(t), x: 1.6, z: -4.3, y: seatY(), armL: [61, 3, 30], armR: [61 + 3 * Math.sin(t * 13), 3, 30], head: [t > 2 ? -4 : 8, t > 2 ? 24 : 0, 0], face: face(t > 2 ? 'smile' : 'focus', t) })
    pose(M, { ...POSES.stand(t, 1), x: 3.6, z: -4.0, yaw: -50, armL: [66, -6, 50], armR: [66, -6, 50], face: face('happy', t, 1) }); M.root.updateMatrixWorld(true)
    const h = M.elbowR.localToWorld(new THREE.Vector3(-0.5, -1.0, 0.6)); box.position.copy(h)
    pose(F, { ...POSES.stand(t, 2), x: 0.6, z: -6.4, yaw: 15, armR: [10, 6, 10], face: face('smile', t, 2) })
    look(camera, [-0.4, 6.4, 11, -0.4, 4.5, -2.6])
  } } }
