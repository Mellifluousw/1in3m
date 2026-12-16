// ЭЕШ Reel, Episode 2 (path A, abroad). Same kit, same Temuulen, mom and dad as Ep1. From 18 only mom and dad appear
// from the family; friends appear only inside his phone (drawn as overlays in EeshEp2.tsx). "Гадаад" stays generic:
// signs abroad use made-up glyphs, no real country, flag or language.
import * as THREE from 'three'
import { D, clamp, lerp, smooth, easeOut, back, wobble, rng, block, ball, tube, add, group, paint, plastic, glowing, makeKid, mix, POSES, PROPS, makeRoom, makeStreet, INK } from './kit.js'
import { temuulen, mom, dad, lamp, aptBlock, face, look, sign, pose, fog, go, seatY, paper } from './scenes.js'
import { keys, camKeys, speak } from './acting.js'

// Lip-sync spans in planned seconds, filled by EeshEp2.tsx from public/voice2/timings.json (ElevenLabs word timings).
// Each entry: scene number -> { mom: [[s, e], ...], tem: [[s, e], ...] }. Missing entries fall back to the planned spans below.
export const WORDS = {}
const spans = (n, who, fallback) => (WORDS[n] && WORDS[n][who]) || fallback
const even = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 0.8) / n])

const ADULT = { skin: '#d9a078', pants: '#2e3240', shoes: '#222' }
// made-up glyph writing for signs abroad: strokes on a grid, never a real script
const glyphs = (g, x, y, size, n, color, seed) => {
  const R = rng(seed); g.strokeStyle = color; g.lineWidth = size * 0.14; g.lineCap = 'round'; g.lineJoin = 'round'
  for (let i = 0; i < n; i++) {
    const ox = x + i * size * 1.05; g.beginPath()
    for (let s = 0; s < 3; s++) { const a = [ox + R() * size * 0.8, y + R() * size], b = [ox + R() * size * 0.8, y + R() * size]; g.moveTo(...a); R() > 0.5 ? g.lineTo(...b) : g.quadraticCurveTo(ox + size * 0.4, y + size * 0.5, ...b) }
    g.stroke()
  }
}
const glyphSign = (parent, x, y, z, w, h, bg, fg, seed, { glow = 1, yaw = 0 } = {}) => {
  const map = paint(Math.round(w * 80), Math.round(h * 80), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); const n = Math.max(2, Math.floor(W / (H * 0.75))), s = H * 0.55; glyphs(g, (W - n * s * 1.05) / 2 + s * 0.1, H * 0.22, s, n, fg, seed) })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow > 1 ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(glow, glow, glow) }) : new THREE.MeshStandardMaterial({ map, roughness: 0.8 }))
  m.position.set(x, y, z); m.rotation.y = yaw * D; parent.add(m); return m
}
const pop = (t, at, len = 0.25) => Math.max(0.0001, back(clamp((t - at) / len)))

// falling streaks (rain) or flakes (snow) inside a box; positions are a pure function of t
function weather(parent, { n = 260, box = [-14, 14, 0, 18, -10, 8], snow = false, color = '#bcd6ff', speed = 26 } = {}) {
  const [x0, x1, y0, y1, z0, z1] = box, R = rng(n), geo = snow ? ball(0.09) : tube(0.025, 0.9, { seg: 5 }), mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: snow ? 0.95 : 0.45, depthWrite: false })
  const drops = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; parent.add(m); return [m, lerp(x0, x1, R()), R(), lerp(z0, z1, R()), R() * 6] })
  return (t) => { for (const [m, x, f, z, ph] of drops) { const y = y1 - ((f * (y1 - y0) + t * speed) % (y1 - y0)); m.position.set(x + (snow ? 0.4 * Math.sin(t * 1.3 + ph) : -0.12 * (y1 - y)), y, z); if (!snow) m.rotation.z = 0.12 } }
}

// a small dorm room abroad: narrow bed, desk, a dark window, takeout boxes and a torn shoe
function dorm(scene, { night = true } = {}) {
  makeRoom(scene, { back: -7, w: 16, d: 22, wall: '#aeb7c0', floor: '#76665a', lamps: 0 })
  lamp(scene, 1.5, 8.2, -1, { color: '#ffd9a0', power: 45, dist: 22 })
  const win = group(scene, 3.5, 5.6, -6.85); add(win, block(4, 3.2, 0.12, { r: 0.04 }), '#e8e8e8'); add(win, block(3.6, 2.8, 0.14, { r: 0.03 }), glowing(night ? '#1b2448' : '#9cc8f0', night ? 1 : 1.2), 0, 0, 0.02)
  add(win, block(0.12, 2.8, 0.18), '#e8e8e8', 0, 0, 0.04)
  const bed = group(scene, -3.4, 0, -3.6); add(bed, block(3.4, 1.4, 6.6, { r: 0.15 }), '#5d6b7a', 0, 0.7, 0); add(bed, block(3.2, 0.5, 6.4, { r: 0.2 }), '#e9edf2', 0, 1.6, 0); add(bed, block(2.4, 0.5, 1.2, { r: 0.24 }), '#ffffff', 0, 2.05, -2.4); add(bed, block(3.3, 0.35, 3.6, { r: 0.15 }), '#3f5f8f', 0, 1.95, 1.2)
  for (let i = 0; i < 3; i++) add(scene, block(1.1, 0.6, 1.1, { r: 0.1 }), i % 2 ? '#e9e2d3' : '#d8cdb8', 4.6 + (i % 2) * 0.3, 0.3 + i * 0.62, -3.2, 0, i * 14) // takeout boxes
  const shoe = group(scene, 1.6, 0, -4.2); shoe.rotation.y = 30 * D; add(shoe, block(0.95, 0.55, 1.5, { r: 0.18 }), '#ff4b3e', 0, 0.3, 0); add(shoe, block(1.0, 0.16, 1.55, { r: 0.06 }), '#ffffff', 0, 0.08, 0); add(shoe, ball(0.2), '#2a1d1a', 0.47, 0.34, 0.25).scale.set(0.3, 1, 1.2) // the hole
  return { bed }
}
const home = (scene) => {
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#c9b49c', floor: '#9c6b43', lamps: 0 })
  lamp(scene, 0, 8.6, 0, { power: 110, dist: 30 }); PROPS.shelf(scene, -6, -8.2)
  const cur = group(scene, 6, 0, -8.8); add(cur, block(5, 6, 0.1, { r: 0.04 }), '#1d2540', 0, 6.4, 0); for (const x of [-2.6, 2.6]) add(cur, block(1.2, 7, 0.3, { r: 0.1 }), '#8c3b3b', x, 6.2, 0.2)
}

// ------------------------------------------------------------ 2. "Ихэнх нь А гэлээ": a toy plane flies through the sky (comment bubbles are overlays)
export const E2 = {
  stage: { sky: '#86c9f5', shadow: [-30, 30, 30, -30] },
  make(stage) {
    const { scene, camera } = stage
    fog(scene, '#bfe3ff', 40, 160)
    for (const [x, y, z, s] of [[-14, 6, -30, 2], [12, 16, -40, 2.4], [-4, 26, -50, 2], [18, 2, -24, 1.6], [-20, 20, -44, 2.2]]) PROPS.cloud(scene, x, y, z, s)
    const P = group(scene), body = group(P)
    add(body, block(10, 2, 2, { r: 0.9 }), '#ffffff'); add(body, block(2.6, 1.6, 1.8, { r: 0.8 }), '#ffffff', 5.2, -0.05, 0)
    add(body, block(3.2, 0.3, 13, { r: 0.12 }), '#e8eef4', -0.4, -0.3, 0); add(body, block(1.6, 2.6, 0.3, { r: 0.12 }), '#2f7be0', -4.4, 1.6, 0); add(body, block(1.4, 0.25, 4.4, { r: 0.1 }), '#e8eef4', -4.4, 0.4, 0)
    add(body, block(9.6, 0.35, 2.06, { r: 0.1 }), '#2f7be0', 0, -0.35, 0)
    for (let i = 0; i < 7; i++) add(body, ball(0.22), '#1d2540', 3 - i * 1.1, 0.35, 1.0).scale.set(1, 1.3, 0.3)
    for (const z of [-3.4, 3.4]) add(body, tube(0.55, 1.6), '#9aa7b2', 0.6, -0.8, z, 0, 0, 90)
    return (t) => {
      const k = t / 3
      P.position.set(lerp(-22, 20, k), 3 + 3 * Math.sin(k * 3), -4); P.rotation.set(0.12 * Math.sin(k * 5), 0, 0.08 + 0.06 * Math.sin(k * 6))
      look(camera, [0, 2, 26, lerp(-6, 6, k), 4, -4])
    }
  },
}

// ------------------------------------------------------------ 3. Airport: mom hugs him too long and talks; dad hands over the envelope (the loan)
export const E3 = {
  stage: { sky: '#d6e4ee', shadow: [-20, 20, 20, -20] },
  make(stage) {
    const { scene, camera } = stage
    add(scene, block(48, 0.4, 40, { r: 0.05, shade: 0 }), '#cfd6de', 0, -0.2, 0)
    for (let i = -12; i <= 12; i++) add(scene, block(0.06, 0.02, 40, { r: 0.01, shade: 0 }), '#b9c2cc', i * 2, 0.01, 0)
    for (let i = -5; i <= 5; i++) add(scene, block(0.4, 14, 0.4, { r: 0.05 }), '#8f9bab', i * 4.4, 7, -10)
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(48, 14), new THREE.MeshBasicMaterial({ color: '#cfe8ff' })); glass.position.set(0, 7, -10.3); scene.add(glass)
    const plane = group(scene, 6, 3.2, -26); add(plane, block(22, 3, 3, { r: 1.4 }), '#ffffff'); add(plane, block(3.4, 0.3, 18, { r: 0.1 }), '#e8e8e8', 0, -0.4, 0); add(plane, block(2, 3.6, 0.3, { r: 0.1 }), '#2f7be0', -9.5, 2.4, 0)
    sign(scene, 'НИСЛЭГ ✈', -6, 11.2, -9.9, 7, 1.5, '#1d2540', '#ffc928')
    const board = group(scene, -6, 8.4, -9.8); add(board, block(7, 3.6, 0.2, { r: 0.05 }), '#1d2540'); for (let i = 0; i < 4; i++) glyphSign(board, 0, 1.1 - i * 0.75, 0.12, 6.4, 0.55, '#1d2540', '#ffc928', 30 + i, { glow: 1.4 })
    const bag = group(scene, 1.9, 0, 1.6); add(bag, block(2, 2.8, 1.1, { r: 0.22 }), '#e8392f', 0, 1.6, 0); add(bag, tube(0.07, 1.4), '#333', 0, 3.6, 0); for (const x of [-0.6, 0.6]) add(bag, ball(0.16), '#222', x, 0.18, 0)
    const T = temuulen(17), M = mom(), F = dad(); scene.add(T.root, M.root, F.root)
    const env = group(F.elbowR, 0, -1.05, 0.45); add(env, block(0.9, 0.12, 0.6, { r: 0.03, shade: 0 }), '#f1e3c4'); env.rotation.x = 20 * D
    const momTalk = () => spans(4, 'mom', even(2.6, 4.2, 5))
    return (t) => {
      const mw = momTalk(), m0 = mw[0][0], m1 = mw[mw.length - 1][1], rel = Math.max(m1 + 0.25, 3.1)
      const hug = keys(t, [
        [0, { x: -1.5, z: 0, yaw: 55, armL: [80, 40, 30], armR: [80, 40, 30], lean: -4, head: [0, 0, 0], face: 'soft' }],
        [0.35, { x: -1.15, z: 0, yaw: 55, armL: [92, -14, 74], armR: [92, -14, 74], lean: 5, sq: 0.97, head: [-2, -30, 10], face: 'sad' }, 'snap'],
        [rel, { x: -1.15, z: 0, yaw: 55, armL: [90, -12, 76], armR: [90, -12, 76], lean: 4, sq: 0.97, head: [0, -32, 14], face: 'sad' }],
        [rel + 0.4, { x: -1.5, z: 0, yaw: 55, armL: [70, 6, 60], armR: [70, 6, 60], lean: 2, head: [0, 0, 4], face: 'soft' }, 'ease'],
        [rel + 1.4, { x: -1.5, z: 0, yaw: 55, armL: [68, 6, 60], armR: [68, 6, 60], lean: 2, head: [0, 0, 4], face: 'soft' }],
      ])
      pose(M, { ...hug, face: speak(hug.face, t, momTalk(), 3) })
      const tp = keys(t, [
        [0, { x: 0.6, z: 0, yaw: -125, armL: [10, 8, 20], armR: [10, 8, 20], head: [0, 0, 0], face: 'smile' }],
        [0.4, { x: 0.6, z: 0, yaw: -125, armL: [70, 0, 60], armR: [70, 0, 60], lean: 6, head: [6, 0, -8], face: 'awkward' }, 'snap'],
        [rel, { x: 0.6, z: 0, yaw: -125, armL: [70, 0, 60], armR: [70, 0, 60], lean: 6, head: [6, 0, -8], face: 'soft' }],
        [rel + 0.4, { x: 0.6, z: 0, yaw: -40, armL: [10, 8, 20], armR: [40, 6, 40], head: [0, 20, 0], face: 'worry' }],
      ])
      pose(T, { ...tp, face: face(tp.face, t, 1) })
      const give = smooth(0.3, 0.7, t) * (1 - smooth(m0 - 0.6, m0 - 0.2, t))
      pose(F, { ...POSES.stand(t, 2), x: 3.2, z: -1.6, yaw: -70, armR: [lerp(10, 82, give), 6, lerp(20, 10, give)], head: [6, 0, 0], face: face(give > 0.5 ? 'soft' : 'worry', t, 2) })
      env.visible = t > 0.2 && t < m0 - 0.3
      look(camera, camKeys(t, [
        [0, [3.6, 5.6, 12, 1.4, 3.6, -0.6]], // wide: dad hands over the envelope (the loan)
        [m0 - 0.25, [3.0, 5.4, 10, 1.2, 3.7, -0.4], 'lin'],
        [m0 - 0.25, [1.2, 5.0, 5.6, -0.7, 4.7, 0], 'cut'], // close-up: mom's face over his shoulder while she talks
        [m1 + 0.2, [1.0, 5.0, 4.8, -0.7, 4.7, 0], 'lin'],
        [m1 + 0.2, [0.2, 5, 15, 0, 3.8, 0], 'cut'],
        [m1 + 2, [0.2, 4.8, 13, 0, 3.8, 0], 'lin'],
      ]))
    }
  },
}

// ------------------------------------------------------------ 4. A strange city in the rain at night; the suitcase is bigger than him and catches on a curb
export const E4 = {
  stage: { sky: '#121830', sun: 0.35, hemi: 0.7, shadow: [-30, 30, 30, -30] },
  make(stage) {
    const { scene, camera } = stage
    makeStreet(scene, { road: 8, length: 90 }); fog(scene, '#121830', 18, 80)
    const R = rng(4)
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const x = -30 + i * 12, z = s < 0 ? -14 : -24, h = 18 + R() * 16
      aptBlock(scene, x, z, { w: 9, h, d: 6, color: '#3c4258', win: '#1c2036', balconies: false })
      glyphSign(scene, x, 4 + R() * 6, z + 3.1, 5, 1.4, ['#ff3d7f', '#00b4d8', '#7c4dff', '#ff8c1a'][(i + (s > 0 ? 2 : 0)) % 4], '#ffffff', 10 + i * 2 + (s > 0 ? 1 : 0), { glow: 1.7 })
    }
    for (let i = 0; i < 5; i++) lamp(scene, -24 + i * 12, 7, -6, { color: '#ffcf8a', power: 30, dist: 18 })
    const rain = weather(scene, { n: 320, box: [-20, 20, 0, 20, -12, 10] })
    const T = temuulen(17); scene.add(T.root)
    const bag = group(scene); add(bag, block(2.2, 3.1, 1.3, { r: 0.24 }), '#e8392f', 0, 1.75, 0); add(bag, tube(0.07, 1.7), '#333', 0.6, 3.9, 0, 0, 0, -18); for (const z of [-0.4, 0.4]) add(bag, ball(0.18), '#222', -0.6, 0.18, z)
    return (t) => {
      const hit = 2.6, k = t < hit ? t / 4.4 : hit / 4.4 + Math.max(0, t - hit - 0.5) / 4.4, x = lerp(-8, 2, k)
      const stuck = t > hit && t < hit + 0.5
      const g = go(k, [-8, 1.2], [2, 1.2])
      // the suitcase catches the curb, he slips on the wet road and lands sitting in the rain
      const xh = lerp(-8, 2, hit / 4.4), fall = smooth(hit + 0.05, hit + 0.3, t)
      if (t < hit) pose(T, { ...g, armL: [-36, 8, 4], head: [8, 0, 0], face: face('sad', t) })
      else pose(T, mix({ ...POSES.stand(t), x: xh, z: 1.2, yaw: 70, lean: -24, armL: [60, 40, 10], armR: [90, 40, 10], legL: [40, 0, 10], head: [-14, 0, 0], face: 'scared' },
        { x: xh, z: 1.2, y: -1.55, yaw: 70, air: true, legL: [86, 6, 8], legR: [80, 10, 14], armL: [-34, 24, 10], armR: [-30, 24, 10], lean: -10 + 6 * wobble(t - hit - 0.3, 10, 4), head: [12, 30, 0], face: t > hit + 0.9 ? face('sad', t) : 'wince' }, fall))
      const tip = smooth(hit + 0.1, hit + 0.45, t)
      bag.position.set(xh - 2.4 - 0.6 * tip, 0.25 * Math.sin(tip * Math.PI), 1.2); bag.rotation.z = lerp(-0.32, -1.57, tip) - 0.1 * wobble(t - hit - 0.45, 18, 6)
      rain(t)
      const cx = Math.min(x, xh)
      look(camera, camKeys(t, [[0, [cx + 1.2, 3.8, 12, cx - 0.6, 4, 0]], [hit + 0.25, [xh + 1.2, 3.8, 12, xh - 0.6, 4, 0], 'lin'], [hit + 0.32, [xh + 2.2, 2.6, 6.5, xh - 0.4, 2.2, 1.2], 'snap'], [4.4, [xh + 2.0, 2.5, 5.8, xh - 0.4, 2.2, 1.2], 'lin']]))
    }
  },
}

// ------------------------------------------------------------ 5 + 9. Class abroad: in 5 he understands nothing; in 9, a year later, snow outside, he answers and the teacher nods
function classroom(stage, later) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -12, w: 26, d: 30, wall: '#e9e2d3', floor: '#b88a5e', lamps: 2 })
  const board = group(scene, -1, 6.4, -11.8); add(board, block(11, 4.2, 0.2, { r: 0.06 }), '#8a6a4a'); add(board, block(10.4, 3.7, 0.22, { r: 0.04 }), '#2f5e46', 0, 0, 0.02)
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.3), new THREE.MeshStandardMaterial({ transparent: true, map: paint(1000, 330, (g) => { for (let r = 0; r < 3; r++) glyphs(g, 40, 30 + r * 100, 64, 12 - r * 3, 'rgba(255,255,255,.9)', 77 + r) }) })); gl.position.set(0, 0, 0.15); board.add(gl)
  const win = group(scene, 12.85, 6.4, -4); win.rotation.y = -90 * D; add(win, block(6, 4.4, 0.15, { r: 0.04 }), '#ffffff'); add(win, block(5.6, 4, 0.16, { r: 0.03 }), glowing(later ? '#dfe8f2' : '#bfe0ff', 1.1), 0, 0, 0.02)
  const snow = later ? weather(scene, { n: 140, box: [13.4, 16, 2, 12, -8, 0], snow: true, color: '#ffffff', speed: 2.2 }) : null
  const months = later ? ['10', '12', '2', '4', '6'].map((m, i) => { const s = sign(scene, `${m} САР`, 7.5, 8.6, -11.85, 2.4, 1.1, '#ffffff', '#c8323c'); s.visible = i === 0; return s }) : []
  const T = temuulen(17), teacher = makeKid({ ...ADULT, shirt: '#5a5f7a', collar: '#ffffff', hair: ['short', '#5a4636'], glasses: '#333' }), mate = makeKid({ skin: '#f2c8a4', shirt: '#ff8c1a', pants: '#2e3240', hair: ['bob', '#3a2418'] })
  scene.add(T.root, teacher.root, mate.root)
  for (const x of [-2.4, 2.4]) { PROPS.desk(scene, x, 0); PROPS.chair(scene, x, -1.85, 0, '#8f9bab') }
  const book = add(scene, block(1.2, 0.3, 0.9, { r: 0.05 }), '#c8323c'); book.visible = false
  const qs = later ? [] : [2.45, 2.9, 3.35].map((at, i) => { const s = sign(scene, '?', -2.4 + (i - 1) * 1.1, 6.6 + (i % 2) * 0.6, -1.8, 0.9, 1.1, '#ffc928', INK); s.userData.at = at; return s })
  return (t) => {
    pose(mate, { ...POSES.sit(t, 2), x: 2.4, z: -1.75, y: seatY(), armR: [61 + 2 * Math.sin(t * 10), 3, 30], head: [20, 0, 0], face: face('focus', t, 2) })
    if (!later) {
      const b = Math.sin(t * 16), slam = 2.2
      if (t < 1.1) pose(teacher, { ...POSES.stand(t), x: -1, z: -8.5, yaw: 10, armR: [90 + 30 * b, 20, 30], armL: [40, 20, 60 + 20 * Math.sin(t * 13)], head: [0, 10 * b, 0], face: Math.floor(t * 9) % 2 ? 'talk' : 'focus' })
      else if (t < 1.8) pose(teacher, { ...go((t - 1.1) / 0.7, [-1, -8.5], [-5.0, -0.2]), armL: [60, 10, 70], face: 'focus' })
      else { const up = smooth(1.8, 2.05, t), down = smooth(2.05, slam, t)
        pose(teacher, { ...POSES.stand(t), x: -5.0, z: -0.2, yaw: 70, armL: [lerp(60, 170, up) - 95 * down, 10, 20], armR: [10, 8, 20], lean: 14 * down, head: [10, 0, 0], face: t > slam ? (Math.floor(t * 9) % 2 ? 'yell' : 'go') : 'focus' }) }
      teacher.root.updateMatrixWorld(true); const hand = teacher.elbowL.localToWorld(new THREE.Vector3(0, -1.1, 0.4))
      book.position.copy(t < slam ? hand : new THREE.Vector3(-3.4, 1.98, 0.1)); book.rotation.set(0, t < slam ? 0.3 : 0.4, 0); book.visible = t > 1.05
      const jump = t > slam ? Math.max(0, Math.sin(Math.min(1, (t - slam) / 0.3) * Math.PI)) * 0.7 : 0
      const tilt = Math.floor(t / 0.8) % 2 ? 1 : -1
      pose(T, { ...POSES.sit(t), x: -2.4, z: -1.75, y: seatY() + jump, armL: t > slam ? [120, 30, 40] : [60, 3, 30], armR: t > slam ? [120, 30, 40] : [60, 3, 30], head: [-4, 0, t > 0.8 && t < slam ? 12 * tilt : 0], face: t > slam ? 'scared' : face(t < 1 ? 'focus' : 'shock', t) })
      for (const s of qs) { const k = pop(t, s.userData.at); s.visible = t > s.userData.at; s.scale.setScalar(k); s.rotation.z = 0.2 * Math.sin(t * 5 + s.userData.at) }
      const shk = 0.18 * wobble(t - slam, 30, 6)
      const c = camKeys(t, [[0, [-0.4, 5.6, 10, -1.8, 4.2, -2]], [slam, [-1.4, 5.6, 7.6, -2.4, 4.0, -1.6], 'ease'], [slam + 0.08, [-1.2, 4.6, 3.4, -2.6, 3.8, -1.4], 'snap'], [4, [-1.2, 4.6, 3.1, -2.6, 3.8, -1.4], 'lin']])
      look(camera, [c[0] + shk, c[1] + shk, ...c.slice(2)])
    } else {
      months.forEach((s, i) => { s.visible = Math.min(4, Math.floor(t / 0.55)) === i })
      snow(t)
      const up = smooth(1.6, 1.9, t)
      pose(T, up < 0.5 ? { ...POSES.sit(t), x: -2.4, z: -1.75, y: seatY(), armR: [61 + 2 * Math.sin(t * 11), 3, 30], head: [18, 0, 0], face: face('focus', t) } : { ...POSES.stand(t), x: -2.4, z: -3.6, armR: [168, 14, 10], head: [-6, 0, 0], face: Math.floor(t * 9) % 2 && t < 3.2 ? 'talk' : 'grin' })
      const nod = t > 3 ? 8 * Math.sin((t - 3) * 10) : 0
      pose(teacher, { ...POSES.stand(t), x: -1, z: -8.5, yaw: 10, armR: t > 3 ? [80, 30, 70] : [10, 6, 10], head: [nod, -10, 0], face: t > 3 ? 'happy' : 'smile' })
      look(camera, camKeys(t, [[0, [4, 7, 15, 0, 4, -3]], [2.2, [2.4, 6, 11, -1, 4, -3], 'ease'], [4, [-0.6, 5.4, 4, -2.4, 4.6, -3.6], 'ease']]))
    }
  }
}
export const E5 = { stage: { sky: '#e9eef2' }, make: (st) => classroom(st, false) }
export const E9 = { stage: { sky: '#e9eef2' }, make: (st) => classroom(st, true) }

// ------------------------------------------------------------ 6. Restaurant kitchen at night: the plate tower grows, the clock reaches 02:00, the top plate falls
export const E6 = {
  stage: { sky: '#151a2a', sun: 0.6, hemi: 0.9 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -9, w: 22, d: 24, wall: '#9aa7b2', floor: '#5f6b78', lamps: 0 })
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) add(scene, block(2.3, 2.3, 0.05, { r: 0.02, shade: 0 }), (i + j) % 2 ? '#dfe5ea' : '#cfd7de', -9.2 + i * 2.35, 4 + j * 2.35, -8.85)
    lamp(scene, 0, 8.4, -3, { color: '#d8ecff', power: 70, dist: 24 })
    add(scene, block(14, 2.8, 2.6, { r: 0.08 }), '#c9ccd3', 0, 1.4, -5.6); add(scene, block(3.2, 0.3, 1.8, { r: 0.1 }), '#4f5a66', -0.5, 2.82, -5.5)
    add(scene, tube(0.08, 1.4), '#c0c6cc', -0.5, 3.6, -6.4); add(scene, tube(0.08, 1), '#c0c6cc', -0.5, 4.3, -6.0, 90)
    const times = ['23:00', '00:00', '01:00', '02:00'].map((s, i) => { const m = sign(scene, s, 5.2, 7.4, -8.8, 3.2, 1.3, '#111', i === 3 ? '#ff3a3a' : '#7fffb0'); m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1.5, 1.5, 1.5) }); m.visible = i === 0; return m })
    const plates = Array.from({ length: 26 }, (_, i) => add(scene, tube(0.75, 0.13, { seg: 28 }), i % 3 ? '#ffffff' : '#eef3f8', 3.4 + 0.06 * Math.sin(i * 1.7), 2.95 + i * 0.15, -5.4))
    const shards = Array.from({ length: 16 }, () => add(scene, block(0.45, 0.08, 0.3, { r: 0.02 }), '#ffffff'))
    const T = temuulen(17, { hat: ['band', '#ffffff'] }); scene.add(T.root)
    const apron = add(T.trunk, block(1.7, 1.9, 0.1, { r: 0.04, y0: 0.2 }), '#e8eef2', 0, 0, 0.53)
    return (t) => {
      const fall = 3.6, n = Math.min(26, Math.floor(8 + t * 5))
      times.forEach((s, i) => { s.visible = Math.min(3, Math.floor(t / 0.8)) === i })
      plates.forEach((p, i) => { p.visible = i < n; p.position.set(3.4 + 0.06 * Math.sin(i * 1.7) + (i > 14 ? 0.025 * (i - 14) * Math.sin(t * 6) : 0), 2.95 + i * 0.15, -5.4) })
      if (t > fall - 0.5 && t <= fall) for (let i = 12; i < n; i++) plates[i].rotation.z = 0.02 * (i - 11) * Math.sin((t - fall + 0.5) * 30)
      if (t > fall) for (let i = 12; i < n; i++) { const p = plates[i], u = Math.max(0, t - fall - (n - 1 - i) * 0.035), y0 = 2.95 + i * 0.15, y = y0 - 30 * u * u / 2, sp = 1 + (i % 4) * 0.4
        p.visible = y > 0.15; p.position.set(3.4 + sp * 2.2 * u, Math.max(0.1, y), -5.4 + (1.4 + (i % 3) * 0.8) * u); p.rotation.set(u * (6 + i % 5), 0, u * (4 + i % 3)) }
      const hitT = fall + Math.sqrt(2 * (2.95 + 25 * 0.15) / 30)
      shards.forEach((s, i) => { s.visible = t > hitT; const u = t - hitT, a = i * 0.39, r = 2 + (i % 4); s.position.set(3.4 + 2.4 * (hitT - fall) + Math.cos(a) * r * u, Math.max(0.05, (5 + i % 3) * u - 15 * u * u), -5.4 + 2 * (hitT - fall) + Math.sin(a) * r * u); s.rotation.set(u * 8 + i, i, u * 5) })
      const scrub = Math.sin(t * 13)
      const shocked = t > hitT
      pose(T, { ...POSES.stand(t), x: -0.5, z: -3.4, armL: t > fall ? [lerp(100, 140, smooth(hitT, hitT + 0.2, t)), 30, 60] : [62, 6, 50 + 16 * scrub], armR: t > fall ? [lerp(100, 140, smooth(hitT, hitT + 0.2, t)), 30, 60] : [62, 6, 50 - 16 * scrub], lean: t > fall ? -8 : 10, head: t > fall ? [-6, 40, 0] : [22, 0, 0], face: t > hitT ? 'scared' : t > fall ? 'shock' : 'tired' })
      apron.visible = true
      look(camera, camKeys(t, [[0, [1.5, 7.4, 13, 1, 3.6, -4.5]], [hitT, [1.2, 6.6, 9.5, 1, 3.6, -4.5], 'lin'], [hitT + 0.12, [-0.2, 5.0, 1.2, -0.5, 4.6, -3.4], 'snap'], [5, [-0.2, 5.0, 1.0, -0.5, 4.6, -3.4], 'lin']]))
    }
  },
}

// ------------------------------------------------------------ 7. Dorm at night: he reads dad's message (phone notification is an overlay); face lit by the screen
export const E7 = {
  stage: { sky: '#151a2a', sun: 0.5, hemi: 0.8 },
  make(stage) {
    const { scene, camera } = stage
    dorm(scene)
    const T = temuulen(17); scene.add(T.root)
    const ph = group(T.elbowR, 0, -1.0, 0.35); add(ph, block(0.55, 0.95, 0.08, { r: 0.06 }), '#222', 0, 0, 0, 70); add(ph, block(0.47, 0.82, 0.02, { r: 0.02, shade: 0 }), glowing('#cfe2ff', 1.3), 0, 0.03, 0.03, 70)
    const glow = new THREE.PointLight('#bcd6ff', 5, 5, 1.8); scene.add(glow)
    return (t) => {
      const sag = smooth(1.6, 3.2, t)
      pose(T, { ...POSES.sit(t), x: -3.4, z: 0.4, y: seatY() + 1.5, yaw: 20, armR: [70, 2, 70], armL: [50, 6, 40], lean: lerp(4, 14, sag), head: [lerp(16, 28, sag), 0, lerp(0, 6, sag)], face: face(t < 1.4 ? 'focus' : 'sad', t) })
      T.root.updateMatrixWorld(true); const p = T.elbowR.localToWorld(new THREE.Vector3(0, -1, 1)); glow.position.copy(p)
      look(camera, [lerp(-1.4, -2.0, t / 4), lerp(6.4, 6.1, t / 4), lerp(8.2, 6.2, easeOut(t / 4)), -3.1, 5.4, 0.4])
    }
  },
}

// ------------------------------------------------------------ 8. Video call: he holds the phone up and smiles; behind him the boxes and the torn shoe. Mom's side is E8M (picture in picture)
export const E8 = {
  stage: { sky: '#151a2a', sun: 0.5, hemi: 0.8 },
  make(stage) {
    const { scene, camera } = stage
    dorm(scene)
    const T = temuulen(17); scene.add(T.root)
    const temTalk = () => spans(11, 'tem', even(2.4, 3.9, 5))
    return (t) => {
      const talking = temTalk().some(([s, e]) => t >= s - 0.05 && t < e + 0.05)
      const tw = temTalk(), te = tw[tw.length - 1][1] + 0.15, base = t > te ? 'sad' : 'grin'
      pose(T, { ...POSES.stand(t), x: 2.6, z: -2.0, yaw: -10, armR: [120, 4, 20], armL: [6, 8, 10], head: [-4, 0, 0], face: speak(base, t, temTalk(), 1) })
      if (!talking && t > te) pose(T, { ...POSES.stand(t), x: 2.6, z: -2.0, yaw: -10, armR: [lerp(120, 20, smooth(te, te + 0.4, t)), 4, 20], armL: [6, 8, 10], head: [lerp(-4, 18, smooth(te, te + 0.5, t)), 0, 0], face: face('sad', t) })
      look(camera, [2.9, 5.4, 4.6, 2.2, 4.4, -3.5]) // from the phone: him in front, the shoe and the boxes behind
    }
  },
}
export const E8M = {
  stage: { sky: '#2b2a3a', sun: 0.9 },
  make(stage) {
    const { scene, camera } = stage
    home(scene)
    const M = mom(); scene.add(M.root)
    const momTalk = () => spans(11, 'mom', even(0.3, 2.0, 5))
    return (t) => {
      const base = t < 2.2 ? 'worry' : t < 4 ? 'soft' : 'worry' // half believes him
      pose(M, { ...POSES.stand(t, 1), x: 0, z: 0, armL: [40, 8, 100], armR: [10, 8, 20], head: [6, 0, t > 4 ? 8 : 0], face: speak(base, t, momTalk(), 4) })
      look(camera, [0, 4.7, lerp(4.2, 3.4, smooth(3.8, 5, t)), 0, 4.5, 0])
    }
  },
}

// ------------------------------------------------------------ 10. Alone in the dorm, scrolling his friends' stories (the story is an overlay)
export const E10 = {
  stage: { sky: '#151a2a', sun: 0.45, hemi: 0.7 },
  make(stage) {
    const { scene, camera } = stage
    dorm(scene)
    const T = temuulen(17); scene.add(T.root)
    const ph = group(T.elbowR, 0, -1.0, 0.35); add(ph, block(0.55, 0.95, 0.08, { r: 0.06 }), '#222', 0, 0, 0, 70); add(ph, block(0.47, 0.82, 0.02, { r: 0.02, shade: 0 }), glowing('#ffb3d0', 1.3), 0, 0.03, 0.03, 70)
    return (t) => {
      const swipe = Math.floor(t / 1.33)
      pose(T, { ...POSES.sit(t), x: -3.4, z: -2.2, y: seatY() + 1.5, yaw: 25, legL: [70, 4, 110], legR: [70, 4, 110], armR: [74, 2, 76], armL: [60 + (t % 1.33 < 0.15 ? 8 : 0), 6, 50], lean: 12, head: [24, 0, 4], face: face(swipe < 1 ? 'soft' : 'sad', t) })
      look(camera, [lerp(3.5, 0.2, easeOut(t / 4)), lerp(8, 6.6, t / 4), lerp(12, 7.4, easeOut(t / 4)), -3.2, 5.6, -2.2])
    }
  },
}

// ------------------------------------------------------------ 11. The choice: close-up by the dark window, looking from one card to the other
export const E11 = {
  stage: { sky: '#151a2a', sun: 0.6, hemi: 0.9 },
  make(stage) {
    const { scene, camera } = stage
    dorm(scene)
    const T = temuulen(17); scene.add(T.root)
    return (t) => {
      const turn = Math.sin(t * 2.2)
      pose(T, { ...POSES.stand(t), x: 2.2, z: -3.4, armL: [10, 8, 20], armR: [80, 10, 110], head: [6, 26 * turn, 6 * turn], face: face(t < 1.5 ? 'focus' : t < 3 ? 'worry' : 'sideeye', t) })
      look(camera, [2.2, lerp(6.0, 5.6, t / 5), lerp(3.4, 2.2, easeOut(t / 5)), 2.2, 4.3, -3.4])
    }
  },
}

// ------------------------------------------------------------ 12. Split screen. A: home, mom hugs him at the door, dad behind her reads the loan paper. B: diploma on a stage, empty seats
export const E12A = {
  stage: { sky: '#2b2a3a', sun: 0.9 },
  make(stage) {
    const { scene, camera } = stage
    home(scene); PROPS.door(scene, -4.5, -8.8)
    const T = temuulen(17), M = mom(), F = dad(); scene.add(T.root, M.root, F.root)
    const bag = group(scene, -3.2, 0, -2.2); add(bag, block(2, 2.8, 1.1, { r: 0.22 }), '#e8392f', 0, 1.6, 0)
    const pp = group(F.elbowR, 0, -1.05, 0.45); add(pp, block(0.9, 0.03, 1.2, { r: 0.01, shade: 0 }), '#ffffff'); pp.rotation.x = 60 * D
    return (t) => {
      pose(T, { ...POSES.stand(t), x: 0.4, z: -3, yaw: -125, armL: [80, 0, 60], armR: [80, 0, 60], lean: 6, head: [6, 0, -8], face: face('soft', t) })
      pose(M, { ...POSES.stand(t, 1), x: -1.3, z: -3.4, yaw: 55, armL: [92, -14, 74], armR: [92, -14, 74], lean: 12, sq: 0.97, head: [8, 0, 10], face: face('happy', t, 1) })
      pose(F, { ...POSES.stand(t, 2), x: 1.6, z: -6.0, yaw: -20, armR: [70, 4, 80], armL: [10, 6, 10], head: [26, 0, 0], face: face('worry', t, 2) })
      look(camera, [3.6, 6.2, 17, 3.6, 4.4, -3.4])
    }
  },
}
export const E12B = {
  stage: { sky: '#0e1020', sun: 0.7, hemi: 0.6 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -12, w: 30, d: 34, wall: '#3a2f4a', floor: '#6b4a34', lamps: 0 })
    add(scene, block(16, 1.4, 6, { r: 0.1 }), '#8a5a3a', 0, 0.7, -8)
    for (const x of [-7.5, 7.5]) add(scene, block(3, 11, 0.4, { r: 0.1 }), '#8c1f2f', x, 6.4, -11.5)
    const spot = new THREE.SpotLight('#fff1d6', 160, 30, 0.35, 0.5, 1.4); spot.position.set(0, 16, 2); spot.target.position.set(0, 1.4, -8); scene.add(spot, spot.target)
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) PROPS.chair(scene, -6.25 + c * 2.5, -1 + r * 2.6, 180, '#4a3a5a')
    const T = temuulen(17); scene.add(T.root)
    const cap = group(T.head, 0, 0.95, 0); add(cap, block(1.9, 0.12, 1.9, { r: 0.03 }), '#1a1a22', 0, 0.12, 0); add(cap, block(1.4, 0.4, 1.4, { r: 0.1 }), '#1a1a22'); add(cap, tube(0.03, 0.9), '#ffc928', 0.8, -0.3, 0.6)
    const dip = group(T.elbowR, 0, -1.05, 0.45); add(dip, tube(0.16, 1.3), '#f6f1e4', 0, 0, 0, 0, 0, 90); add(dip, tube(0.17, 0.2), '#c8323c', 0, 0, 0, 0, 0, 90)
    return (t) => {
      pose(T, { ...POSES.stand(t, 1), x: 0, y: 1.4, z: -8, armR: [lerp(30, 150, smooth(0.4, 0.9, t)), 20, 20], head: [lerp(-4, 10, smooth(2, 3, t)), 0, 0], face: face(t < 2 ? 'smile' : 'sad', t, 1) })
      look(camera, [-2.6, 6.2, 12, -2.6, 4, -6])
    }
  },
}

// ------------------------------------------------------------ v3: the bank. Dad signs the loan with the flat as collateral; the clerk SLAMS the stamp
export const EBANK = {
  stage: { sky: '#e6ebef', sun: 1.2 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#d9dee4', floor: '#8a96a3', lamps: 2 })
    sign(scene, 'БАНК', 0, 9.6, -8.85, 5, 1.5, '#1d4f8f', '#ffffff')
    add(scene, block(9, 2.6, 2.4, { r: 0.08 }), '#5d6b7a', 0, 1.3, -2.2); add(scene, block(9.2, 0.2, 2.6, { r: 0.06 }), '#e9edf2', 0, 2.7, -2.2)
    for (const x of [-3.2, 3.2]) add(scene, block(0.1, 2.4, 0.1), '#c9d3dc', x, 4, -1.2)
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.18 })); glass.position.set(0, 4, -1.15); scene.add(glass)
    const docs = paper(scene, 0.4, 2.82, -1.6, 6)
    const clerk = makeKid({ ...ADULT, shirt: '#ffffff', collar: '#1d4f8f', hair: ['bob', '#2a1d1a'], glasses: '#222' }), F = dad(); scene.add(clerk.root, F.root)
    PROPS.chair(scene, 0.2, 0.9, 180, '#3a4250')
    const stamp = group(scene); add(stamp, tube(0.32, 0.25), '#c8323c', 0, 0.12, 0); add(stamp, tube(0.1, 0.7), '#3a2a20', 0, 0.6, 0); add(stamp, ball(0.2), '#3a2a20', 0, 1.0, 0)
    const ink = add(scene, tube(0.33, 0.01, { seg: 24 }), '#c8323c', 0.9, 2.83, -1.7); ink.visible = false
    const pn = group(F.elbowR, 0, -1.05, 0.4); add(pn, tube(0.05, 0.8), '#222', 0, 0, 0, 70)
    return (t) => {
      const slam = 2.3, sc = Math.sin(t * 22)
      pose(F, { ...POSES.sit(t), x: 0.2, z: 1.0, y: seatY(), yaw: 180, armR: t < 1.7 ? [70, 4, 40 + 6 * sc] : [40, 6, 30], armL: [60, 4, 40], lean: t > slam ? -6 + 4 * wobble(t - slam, 14, 5) : 8, head: t > slam ? [-4, 0, 0] : [22, 0, 0], face: face(t > slam ? 'worry' : 'focus', t, 2) })
      const up = smooth(1.6, 2.1, t), down = smooth(2.1, slam, t)
      pose(clerk, { ...POSES.stand(t), x: 0.9, z: -4.6, armR: [lerp(30, 170, up) - 120 * down, 6, 20], armL: [50, 6, 50], lean: 10 * down, head: [16, 0, 0], face: t > slam ? 'smile' : 'focus' })
      clerk.root.updateMatrixWorld(true); const h = clerk.elbowR.localToWorld(new THREE.Vector3(0, -1.2, 0.3))
      stamp.position.set(t < slam ? h.x : 0.9, t < slam ? h.y - 0.4 : 2.83 + 0.6 * smooth(slam + 0.3, slam + 0.6, t), t < slam ? h.z : -1.7)
      ink.visible = t > slam; docs.position.y = 2.82 + (t > slam ? 0.25 * Math.max(0, Math.sin(Math.min(1, (t - slam) / 0.2) * Math.PI)) : 0)
      const shk = 0.22 * wobble(t - slam, 30, 6)
      const c = camKeys(t, [[0, [3.4, 6.5, 9, 0.3, 3.2, -1.2]], [1.5, [2.6, 6.0, 7.4, 0.3, 3.2, -1.2], 'lin'], [1.5, [1.6, 4.4, -0.4, 0.9, 2.9, -1.7], 'cut'], [slam, [1.5, 4.2, -0.7, 0.9, 2.9, -1.7], 'lin'], [slam + 0.35, [1.5, 4.2, -0.7, 0.9, 2.9, -1.7], 'lin'], [slam + 0.35, [-0.6, 4.6, -2.6, 0.2, 4.4, 1.0], 'cut'], [4, [-0.4, 4.6, -2.1, 0.2, 4.4, 1.0], 'lin']])
      look(camera, [c[0] + shk, c[1] + shk, ...c.slice(2)])
    }
  },
}

// ------------------------------------------------------------ v3: takeoff. The plane roars down the runway and lifts; cut inside, he looks out of the window, alone
export const EPLANE = {
  stage: { sky: '#f0b27a', sun: 1.6, shadow: [-40, 40, 40, -40] },
  make(stage) {
    const { scene, camera } = stage
    fog(scene, '#f0b27a', 60, 220)
    add(scene, block(400, 0.2, 200, { r: 0.05, shade: 0 }), '#9bb36a', 0, -0.1, 0); add(scene, block(400, 0.22, 14, { r: 0.05, shade: 0 }), '#4a4f5a', 0, 0, 0)
    for (let i = -40; i < 40; i++) add(scene, block(4, 0.24, 0.4, { r: 0.02, shade: 0 }), '#f2f2f2', i * 8, 0.01, 0)
    for (let i = 0; i < 12; i++) PROPS.cloud(scene, -120 + i * 24, 30 + (i % 3) * 6, -60 - (i % 2) * 20, 3)
    const P = group(scene)
    add(P, block(22, 3, 3, { r: 1.4 }), '#ffffff'); add(P, block(3.4, 0.3, 20, { r: 0.1 }), '#e8e8e8', 0, -0.4, 0); add(P, block(2.2, 4, 0.3, { r: 0.1 }), '#2f7be0', -9.5, 2.6, 0); add(P, block(21, 0.4, 3.06, { r: 0.1 }), '#2f7be0', 0, -0.4, 0)
    for (let i = 0; i < 12; i++) add(P, ball(0.28), '#1d2540', 7 - i * 1.3, 0.5, 1.5).scale.set(1, 1.3, 0.3)
    for (const z of [-5, 5]) add(P, tube(0.9, 2.6), '#9aa7b2', 1, -1.2, z, 0, 0, 90)
    // cabin
    const cab = group(scene, 0, 0, 200); add(cab, block(14, 10, 0.4), '#e9e2d3', 0, 5, -2); const win = add(cab, ball(1.3), glowing('#9cc8f0', 1.2), 2.2, 5, -1.75); win.scale.set(0.8, 1, 0.1)
    const clouds = group(cab, 2.2, 5, -2.6); for (let i = 0; i < 6; i++) add(clouds, ball(0.6), glowing('#ffffff', 1.3), i * 1.5, (i % 2) * 0.3, 0)
    add(cab, block(3, 3.4, 2.4, { r: 0.4 }), '#2f4f7a', 0, 1.7, 0.4)
    const T = temuulen(17); cab.add(T.root)
    return (t) => {
      const cut = 2.4
      if (t < cut) {
        const u = t / cut, x = -60 + 120 * u * u, lift = smooth(0.6, 1, u)
        P.position.set(x, 1.9 + 12 * lift * lift, 0); P.rotation.z = 0.2 * lift
        const shk = 0.12 * Math.sin(t * 60) * (1 - lift)
        look(camera, [x - 10 + shk, 2.2 + shk, 24, x + 4, 3 + 8 * lift, 0])
      } else {
        const u = t - cut
        clouds.position.x = 2.2 - u * 4
        pose(T, { ...POSES.sit(t), x: -0.2, z: 1.0, y: seatY() + 1.6, yaw: 20, head: [0, 40, 0], face: face(u > 0.8 ? 'sad' : 'worry', t) })
        look(camera, [-2.6, 6.2, 7.5, 0.6, 5.2, 0].map((v, i) => i === 2 ? v + 200 : i === 5 ? v + 200 : v))
      }
    }
  },
}

// ------------------------------------------------------------ v3: the boss. Shards on the floor, he yells and points; Temuulen bows his head
export const EBOSS = {
  stage: { sky: '#151a2a', sun: 0.6, hemi: 0.9 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -9, w: 22, d: 24, wall: '#9aa7b2', floor: '#5f6b78', lamps: 0 })
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) add(scene, block(2.3, 2.3, 0.05, { r: 0.02, shade: 0 }), (i + j) % 2 ? '#dfe5ea' : '#cfd7de', -9.2 + i * 2.35, 4 + j * 2.35, -8.85)
    lamp(scene, 0, 8.4, -3, { color: '#d8ecff', power: 70, dist: 24 })
    add(scene, block(14, 2.8, 2.6, { r: 0.08 }), '#c9ccd3', 0, 1.4, -5.6)
    const R = rng(5); for (let i = 0; i < 14; i++) add(scene, block(0.45, 0.08, 0.3, { r: 0.02 }), '#ffffff', -1 + R() * 4, 0.05, -2 + R() * 3, 0, R() * 180, 0)
    const boss = makeKid({ ...ADULT, skin: '#c98b62', shirt: '#2e2e36', collar: '#ffffff', hair: ['short', '#111'] }); boss.root.scale.setScalar(1.12); scene.add(boss.root)
    const apron = makeKid; void apron
    const T = temuulen(17, { hat: ['band', '#ffffff'] }); scene.add(T.root)
    const bill = add(scene, block(0.9, 0.04, 0.5, { r: 0.02, shade: 0 }), '#7cc576'); bill.visible = false
    return (t) => {
      const b = Math.sin(t * 17)
      const p = t < 1.3 ? { ...POSES.point(t), yaw: -60, face: 'yell' } : t < 2.2 ? { ...POSES.yell(t), yaw: -60 } : { ...POSES.stand(t), armR: [lerp(90, 40, smooth(2.2, 2.6, t)), 10, 30], yaw: -60, face: 'focus' }
      pose(boss, { ...p, x: 2.6, z: -1.6, head: [-6, 0, 4 * b] })
      pose(T, { ...POSES.stand(t), x: -1.4, z: -0.6, yaw: 60, armL: [20, -6, 30], armR: [20, -6, 30], lean: 10 + 3 * wobble(t - 0.2, 12, 4), head: [lerp(10, 34, smooth(0.4, 1.4, t)), 0, 0], face: face(t < 1 ? 'shock' : 'sad', t) })
      bill.visible = t > 2.5; bill.position.set(-0.4, 0.05 + Math.max(0, 1.6 - 6 * (t - 2.5)), -0.4); bill.rotation.y = t
      const shk = 0.08 * Math.sin(t * 40) * (t < 2.2 ? 1 : 0)
      const c = camKeys(t, [[0, [0.6, 6.4, 11, 0.6, 3.4, -1]], [1.3, [0.6, 6.0, 9.5, 0.6, 3.4, -1], 'lin'], [1.3, [-0.4, 6.0, 4.2, 2.6, 6.2, -1.6], 'cut'], [2.2, [-0.6, 5.8, 3.8, 2.6, 6.2, -1.6], 'lin'], [2.2, [0.4, 4.2, 4.4, -1.4, 4.2, -0.6], 'cut'], [4, [0.2, 4.0, 3.6, -1.4, 4.0, -0.6], 'lin']])
      look(camera, [c[0] + shk, c[1] + shk, ...c.slice(2)])
    }
  },
}
