// ЭЕШ Reel scenes 7-13. Same kit and people as scenes.js. Neither path wins: A is hard but new, B is lonely but improving.
import * as THREE from 'three'
import { D, clamp, lerp, smooth, easeOut, back, block, ball, tube, add, group, paint, plastic, glowing, makeKid, mix, POSES, PROPS, makeRoom, makeStreet, INK } from './kit.js'
import { temuulen, mom, dad, pen, lamp, aptBlock, paper, face, look, sign, pose, hop, fog, go, seatY } from './scenes.js'
import { wobble } from './kit.js'
import { keys, camKeys, speak, plannedWords } from './acting.js'

const FONT = (px) => `900 ${px}px 'EeshFont'`
const screen = (w, h, draw) => new THREE.MeshBasicMaterial({ map: paint(w, h, draw), color: new THREE.Color(1.15, 1.15, 1.15) })
const talking = (t, base = 'talk') => (Math.floor(t * 9) % 2 ? base : 'worry')

// home at night: warm pendant lamp, curtains, shelf (same flat as scene 4)
function home(scene, { table = true } = {}) {
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#c9b49c', floor: '#9c6b43', lamps: 0 })
  lamp(scene, 0, 8.6, 0, { power: 110, dist: 30 }); PROPS.shelf(scene, -6, -8.2)
  const cur = group(scene, 6, 0, -8.8); add(cur, block(5, 6, 0.1, { r: 0.04 }), '#1d2540', 0, 6.4, 0); for (const x of [-2.6, 2.6]) add(cur, block(1.2, 7, 0.3, { r: 0.1 }), '#8c3b3b', x, 6.2, 0.2)
  if (table) { const tb = group(scene, 0, -0.8, 0); add(tb, block(7.4, 0.3, 3.6, { r: 0.1 }), '#c98850', 0, 2.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) add(tb, block(0.3, 1.65, 0.3, { r: 0.06 }), '#a8673a', a * 3.45, 1.625, b * 1.5); return tb }
}

// ------------------------------------------------------------ 7. Close-up: his sad face, mom behind him asks
export const S7 = {
  stage: { sky: '#2b2a3a', sun: 0.9 },
  make(stage, _dur, k = 0.625) {
    const { scene, camera } = stage
    home(scene, { table: false }); PROPS.chair(scene, 0, 1.1, 0, '#7a4a2a')
    const T = temuulen(17), M = mom(); scene.add(T.root, M.root)
    const phone = group(T.elbowR, 0, -0.95, 0.4); add(phone, block(0.5, 0.9, 0.08, { r: 0.05 }), '#222', 0, 0, 0, 70)
    // ElevenLabs word timings of 07.mp3 (real seconds): Хүү минь... | хэдэн оноо вэ?
    const W1 = plannedWords([[0.24, 0.4], [0.48, 0.95]], k), W2 = plannedWords([[1.36, 1.6], [1.68, 1.96], [2.0, 2.5]], k)
    const SIT = { air: true, legL: [90, 2, 90], legR: [90, 2, 90], x: 0, z: 1.2, y: seatY() }
    return (t) => {
      // him: slumped on the phone; her voice makes him flinch, the phone drops out of sight, then the guilty side-eye
      const p = keys(t, [
        [0, { ...SIT, armL: [50, 6, 40], armR: [62, 4, 60], lean: 8, head: [20, 0, 0], face: 'sad' }],
        [0.22, { ...SIT, armL: [50, 6, 40], armR: [64, 4, 62], lean: 9, head: [22, 0, 0], face: 'sad' }],
        [0.34, { ...SIT, armL: [44, 10, 56], armR: [18, 14, 30], lean: -8, sq: 1.08, head: [-6, 24, 0], face: 'shock' }, 'snap'],
        [0.62, { ...SIT, armL: [44, 10, 56], armR: [16, 14, 28], lean: -5, sq: 1.02, head: [-2, 26, 0], face: 'shock' }],
        [0.9, { ...SIT, armL: [40, 8, 50], armR: [14, 12, 26], lean: 4, sq: 0.97, head: [8, 22, -4], face: 'awkward' }, 'out'],
        [2, { ...SIT, armL: [40, 8, 50], armR: [14, 12, 26], lean: 6, sq: 0.96, head: [12, 20, -6], face: 'awkward' }],
      ])
      pose(T, { ...p, face: face(p.face, t) })
      // her: walks in talking, plants her feet (lean back, then forward), hands together, then leans in with hands on hips
      if (t < 0.42) pose(M, { ...go(clamp((t + 0.08) / 0.5), [5.6, -1.0], [3.0, -1.0]), face: speak('soft', t, W1, 2) })
      else {
        const m = keys(t, [
          [0.42, { x: 3.0, z: -1.0, yaw: -40, lean: -8, armL: [10, 10, 20], armR: [10, 10, 20], head: [4, -10, 0], face: 'soft' }],
          [0.6, { x: 3.0, z: -1.0, yaw: -12, lean: 5, armL: [46, 8, 104], armR: [46, 8, 104], head: [8, -16, 6], face: 'soft' }, 'snap'],
          [0.82, { x: 3.0, z: -1.0, yaw: -12, lean: 4, armL: [44, 8, 106], armR: [44, 8, 106], head: [8, -16, 8], face: 'worry' }],
          [1.0, { x: 3.0, z: -1.0, yaw: -8, lean: 10, sq: 0.97, armL: [-12, 36, 96], armR: [-12, 36, 96], head: [10, -18, 12], face: 'worry' }, 'snap'],
          [2, { x: 3.0, z: -1.0, yaw: -8, lean: 11, sq: 0.97, armL: [-12, 36, 98], armR: [-12, 36, 98], head: [11, -18, 14], face: 'worry' }],
        ])
        pose(M, { ...m, face: speak(m.face, t, t < 0.8 ? W1 : W2, 2) })
      }
      look(camera, camKeys(t, [
        [0, [0.9, 4.5, 8.6, 1.0, 3.4, -0.2]],
        [1.0, [0.9, 4.3, 7.6, 1.0, 3.5, -0.2], 'lin'],
        [1.0, [1.6, 4.9, 5.0, 3.0, 4.5, -1.0], 'cut'],
        [1.14, [1.8, 4.9, 3.9, 3.0, 4.6, -1.0], 'snap'], // punch-in on her question
        [2, [1.9, 4.9, 3.6, 3.0, 4.6, -1.0], 'lin'],
      ]))
    }
  },
}

// ------------------------------------------------------------ 8. At home, laptop: universities and Korea; his friends passed
export const S8 = {
  stage: { sky: '#232338', sun: 0.8 },
  make(stage) {
    const { scene, camera } = stage
    const tb = home(scene)
    const lap = group(tb, 0, 2.75, 0.2); add(lap, block(3, 0.12, 2, { r: 0.05 }), '#c9ccd3', 0, 0, 0)
    const lid = group(lap, 0, 0.06, -0.95); add(lid, block(3, 2, 0.1, { r: 0.05 }), '#c9ccd3', 0, 1, 0)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.8), screen(560, 360, (g, W, H) => {
      g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f6bb0'; g.fillRect(0, 0, W, 54)
      g.fillStyle = '#fff'; g.font = FONT(30); g.fillText('ИХ СУРГУУЛЬ · ТЭНЦСЭН', 20, 38)
      const rows = [['МУИС', '✓'], ['ШУТИС', '✓'], ['ГАДААД · Хэл', '✈']]
      rows.forEach(([a, b], i) => { g.fillStyle = i === 2 ? '#ffe3e3' : '#ffffff'; g.fillRect(16, 72 + i * 92, W - 32, 78); g.fillStyle = INK; g.font = FONT(32); g.fillText(a, 34, 122 + i * 92); g.fillStyle = i === 2 ? '#c8323c' : '#22a06b'; g.fillText(b, W - 70, 122 + i * 92) })
    }))
    scr.position.set(0, 1, 0.06); lid.add(scr); lid.rotation.x = -14 * D
    const glow = new THREE.PointLight('#bcd6ff', 6, 6, 1.8); glow.position.set(0, 4, 1.6); tb.add(glow)
    const T = temuulen(17); scene.add(T.root); PROPS.chair(scene, 0, 2.55, 180, '#7a4a2a')
    return (t) => {
      pose(T, { ...POSES.sit(t), x: 0, z: 2.45, y: seatY(), yaw: 180, armL: [65, 0, 30], armR: [67 + 3 * Math.sin(t * 9), 0, 30], head: [16, 0, 0] })
      if (t < 1.2) look(camera, [lerp(2.4, 1.8, t), 5.3, lerp(-4.7, -4.1, t), 0, 2.7, 2.45]) // his face lit by the screen
      else { const k = easeOut((t - 1.2) / 1.8); look(camera, [lerp(2.9, 2.1, k), lerp(5.8, 5.0, k), lerp(5.8, 4.0, k), -0.2, 3.0, -0.7]) } // over his shoulder onto the screen
    }
  },
}

// ------------------------------------------------------------ 9. The choice: his face up close, thinking (cards are drawn on top in Eesh.tsx)
export const S9 = {
  stage: { sky: '#232338', sun: 0.8 },
  make(stage) {
    const { scene, camera } = stage
    home(scene, { table: false })
    const T = temuulen(17); scene.add(T.root)
    return (t) => {
      const turn = Math.sin(t * 2.2) // looks at A, then B
      pose(T, { ...POSES.stand(t), x: 0, z: 0, armL: [10, 8, 20], armR: [80, 10, 110], head: [6, 26 * turn, 6 * turn], face: face(t < 1 ? 'focus' : t < 2 ? 'worry' : 'sideeye', t) })
      look(camera, [0, lerp(6.0, 5.6, t / 3), lerp(6.6, 5.2, easeOut(t / 3)), 0, 4.3, 0])
    }
  },
}

// ------------------------------------------------------------ 10. Path A montage: airport, Seoul, class by day, dishes by night, a first friend
function seoulBlock(parent, x, z, h, sign1, color) {
  const b = aptBlock(parent, x, z, { w: 8, h, d: 6, color: '#4a4f66', win: '#20243a', balconies: false })
  const side = x < 0 ? 1 : -1 // signs hang on the street side of the block
  for (const y of [h * 0.3, h * 0.62]) { const s = sign(parent, sign1, x + side * 4.06, y, z, 4.6, 1.3, color, '#ffffff'); s.rotation.y = side * Math.PI / 2; s.material = new THREE.MeshBasicMaterial({ map: s.material.map, color: new THREE.Color(1.7, 1.7, 1.7), fog: false }) }
  return b
}
export const S10 = {
  stage: { sky: '#9ccbea', shadow: [-30, 30, 30, -30] },
  make(stage) {
    const { scene, camera, sun } = stage
    const T = temuulen(17); scene.add(T.root)
    // set 0 airport (x 0)
    const air = group(scene, 0, 0, 0); add(air, block(40, 0.4, 30, { r: 0.05, shade: 0 }), '#cfd6de', 0, -0.2, 0)
    for (let i = -4; i <= 4; i++) add(air, block(0.4, 12, 0.4, { r: 0.05 }), '#8f9bab', i * 4, 6, -8)
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(36, 12), new THREE.MeshBasicMaterial({ color: '#bfe3ff' })); glass.position.set(0, 6, -8.3); air.add(glass)
    const plane = group(air, 4, 4, -22); add(plane, block(18, 2.6, 2.6, { r: 1.2 }), '#ffffff'); add(plane, block(3, 0.3, 14, { r: 0.1 }), '#e8e8e8', 0, -0.3, 0); add(plane, block(1.6, 3, 0.3, { r: 0.1 }), '#2f6bb0', -8, 2, 0)
    const bag = group(air, 1.6, 0, 1); add(bag, block(1.6, 2.2, 0.9, { r: 0.18 }), '#e8392f', 0, 1.3, 0); add(bag, tube(0.06, 1.2), '#333', 0, 2.9, 0); for (const x of [-0.5, 0.5]) add(bag, ball(0.14), '#222', x, 0.15, 0)
    // set 1 Seoul at night (x 80)
    const seoul = group(scene, 80, 0, 0); makeStreet(seoul, { road: 8, length: 60 })
    seoulBlock(seoul, -10, -10, 22, 'CAFE', '#ff3d7f'); seoulBlock(seoul, 10, -12, 28, 'KARAOKE', '#7c4dff'); seoulBlock(seoul, -11, -26, 30, '24/7', '#00b4d8'); seoulBlock(seoul, 11, -30, 34, 'CHICKEN', '#ff8c1a')
    const tower = group(seoul, 0, 0, -60); add(tower, tube(0.6, 30, { top: 0.3 }), '#dfe6ee', 0, 15, 0); add(tower, ball(1.6), glowing('#ffe0a8', 1.4), 0, 26, 0)
    // set 2 language class (x 160)
    const cls = group(scene, 160, 0, 0); add(cls, block(24, 0.4, 24, { r: 0.05, shade: 0 }), '#c99566', 0, -0.2, 0); add(cls, block(24, 12, 0.4), '#e9e2d3', 0, 6, -8)
    const board = sign(cls, 'A B C D', 0, 6.4, -7.7, 9, 3.2, '#2f5e46', '#ffffff')
    for (const x of [-2.1, 2.1]) { PROPS.desk(cls, x, -1); PROPS.chair(cls, x, -2.85, 0, '#8f9bab') } const mate = makeKid({ skin: '#f2c8a4', shirt: '#ff8c1a', pants: '#2e3240', hair: ['bob', '#3a2418'] }); cls.add(mate.root)
    // set 3 kitchen at night (x 240)
    const kit = group(scene, 240, 0, 0); add(kit, block(24, 0.4, 24, { r: 0.05, shade: 0 }), '#6e7a86', 0, -0.2, 0); add(kit, block(24, 12, 0.4), '#9aa7b2', 0, 6, -9)
    add(kit, block(10, 2.8, 2.6, { r: 0.08 }), '#c9ccd3', 0, 1.4, -4.4); add(kit, block(3, 0.3, 1.8, { r: 0.1 }), '#5f6b78', 0, 2.82, -4.3)
    for (let i = 0; i < 6; i++) add(kit, tube(0.7, 0.12, { seg: 24 }), '#ffffff', 2.6 + (i % 3) * 0.1, 2.9 + i * 0.13, -4.2)
    for (let i = 0; i < 4; i++) add(kit, tube(0.6, 0.1, { seg: 24 }), '#e8eef4', -2.6, 2.9 + i * 0.12, -4.0)
    lamp(kit, 0, 8.4, -3, { color: '#d8ecff', power: 60 })
    // set 4 first friend (x 320), street at dusk
    const fr = group(scene, 320, 0, 0); makeStreet(fr, { road: 8, length: 60 }); seoulBlock(fr, -10, -12, 24, '24/7', '#00b4d8'); seoulBlock(fr, 10, -14, 26, 'CAFE', '#ff3d7f')
    const friend = makeKid({ skin: '#c98b62', shirt: '#22c08b', pants: '#3a3f55', hair: ['curly', '#1d1414'], hat: ['cap', '#222831'] }); fr.add(friend.root)
    const shots = [['#9ccbea', 0], ['#141a33', 80], ['#a8d8f0', 160], ['#0f1426', 240], ['#e8a274', 320]]
    return (t) => {
      const i = clamp(Math.floor(t), 0, 4), u = t - i, X = shots[i][1]
      scene.background.set(shots[i][0]); if (!scene.fog) fog(scene, shots[i][0], 30, 120); scene.fog.color.set(shots[i][0]); sun.intensity = i === 1 || i === 3 ? 0.5 : 2.2
      sun.position.set(X - 26, 20, 12); sun.target.position.set(X, 0, 0); sun.target.updateMatrixWorld()
      T.root.visible = true
      if (i === 0) { const g = go(u, [-4.6, 1], [0.6, 1]); pose(T, { ...g, armL: [-32, 6, 4], face: face('focus', u) }); bag.position.set(g.x - 1.9, 0, 2.6); bag.rotation.z = -0.25; look(camera, [X + g.x + 1.2, 5, 11.5 - u, X + g.x, 3.2, 0]) }
      if (i === 1) { pose(T, { ...go(u, [X, 5], [X, 0.2]), head: [-24, 0, 0], face: 'shock' }); look(camera, [X + 3, 3 + u, 13, X, 9, -10]) }
      if (i === 2) { pose(T, { ...POSES.sit(u), x: X - 2.1, z: -2.75, y: seatY(), armR: [60 + 2 * Math.sin(u * 11), 4, 30], face: face('focus', u) }); pose(mate, { ...POSES.sit(u, 2), x: 2.1, z: -2.75, y: seatY(), face: face('smile', u, 2) }); look(camera, [X + 0.5, 5.6, 9.5 - u, X, 3.0, -2]) }
      if (i === 3) { pose(T, { ...POSES.stand(u), x: X, z: -6.4, armL: [60, 10, 40 + 20 * Math.sin(u * 14)], armR: [60, 10, 40 - 20 * Math.sin(u * 14)], head: [24, 0, 0], face: 'tired' }); look(camera, [X + 1.5, 6.2, 3.5 - u, X, 4, -5]) }
      if (i === 4) {
        const wind = smooth(0.15, 0.4, u), hit = 0.5, jig = wobble(u - hit, 18, 6) // wind up, slap, recoil
        const arm = (s) => [lerp(20, 175, wind) - 25 * jig, 10, lerp(40, 5, wind)]
        pose(T, { ...POSES.stand(u), armR: arm(1), lean: -6 * wind + 8 * jig, sq: 1 - 0.06 * jig, x: X - 1.4, z: 0, yaw: 40, face: u > hit ? 'happy' : face('soft', u) })
        pose(friend, { ...POSES.stand(u, 3), armL: arm(-1), lean: -6 * wind + 8 * jig, sq: 1 - 0.06 * jig, x: 1.4, z: 0, yaw: -40, face: u > hit ? 'happy' : 'grin' })
        look(camera, [X + 0.12 * jig, 5.2, 10 - u * 1.5, X, 4.2, 0])
      }
    }
  },
}

// ------------------------------------------------------------ 11. Path B montage: studying at home, friends' stories on the phone, mom brings tea, a better practice score
export const S11 = {
  stage: { sky: '#232338', sun: 0.8 },
  make(stage) {
    const { scene, camera } = stage
    const tb = home(scene)
    for (let i = 0; i < 5; i++) add(tb, block(1.4, 0.28, 1, { r: 0.04 }), ['#e84a5f', '#2aa7a0', '#f6b73c', '#4a7fe0', '#8d55ff'][i], -2.85, 2.9 + i * 0.29, -0.6, 0, i * 9 - 18)
    paper(tb, 0.2, 2.78, 0.5, 8)
    const score = group(tb, 1.6, 2.78, 0.2); const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), screen(320, 220, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.font = FONT(30); g.fillText('СОРИЛ', 20, 44); g.fillStyle = '#9aa3b0'; g.font = FONT(44); g.fillText('520', 20, 120); g.fillStyle = '#22a06b'; g.font = FONT(64); g.fillText('→ 610', 110, 130) }))
    sp.rotation.x = -Math.PI / 2; score.add(sp)
    const cup = group(scene, 0, 0, 0); add(cup, tube(0.28, 0.5, { top: 0.32 }), '#f4efe6', 0, 0.25, 0)
    const T = temuulen(17), M = mom(); pen(T); scene.add(T.root, M.root); PROPS.chair(scene, 0, -2.6, 0, '#7a4a2a')
    const phone = group(T.elbowL, 0, -0.95, 0.35); add(phone, block(0.55, 0.95, 0.08, { r: 0.06 }), '#222', 0, 0, 0, 70)
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.86), screen(120, 216, (g, W, H) => { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#ff7eb3'); s.addColorStop(1, '#7c4dff'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = FONT(18); g.fillText('Гадаад ✈', 14, 40); g.beginPath(); g.arc(60, 120, 30, 0, Math.PI * 2); g.fill() }))
    st.position.set(0, 0.03, 0.05); st.rotation.x = -Math.PI / 2 + 20 * D; phone.add(st)
    return (t) => {
      const ph = t < 1.5 ? 0 : t < 3 ? 1 : t < 4 ? 2 : 3
      phone.visible = false // the story itself is drawn as a phone overlay in Eesh.tsx
      pose(T, { ...POSES.sit(t), x: 0, z: -2.45, y: seatY(), armL: ph === 1 ? [66, 4, 50] : [60, 3, 30], armR: [61 + 2 * Math.sin(t * 10), 3 + 2 * Math.sin(t * 7), 30], head: [ph === 1 ? 26 : 20, ph === 2 ? 30 : 0, 0], face: face(ph === 0 ? 'focus' : ph === 1 ? 'sad' : ph === 2 ? 'soft' : 'smile', t) })
      // mom walks in with the tea, stops at the table, sets the cup down
      const mk = smooth(2.8, 3.65, t), down = smooth(3.6, 3.9, t), g = go(mk, [9, -0.6], [5.2, -0.6]), still = smooth(0.8, 1, mk)
      M.root.visible = cup.visible = t >= 3 && t < 4; pose(M, { ...mix(g, POSES.stand(t, 1), still), x: g.x, z: g.z, yaw: -90, armR: [lerp(60, 22, down), 0, lerp(30, 45, down)], lean: 8 * down, face: face('soft', t, 2) })
      M.root.updateMatrixWorld(true); const hand = M.elbowR.localToWorld(new THREE.Vector3(0, -1.1, 0.45)) // the cup rides in her hand until it is on the table
      cup.position.set(lerp(hand.x, 3.1, down), lerp(hand.y, 1.95, down), lerp(hand.z, 0.6, down)); if (t >= 4) cup.visible = true
      const cams = [[2.5, 6.2, 8.5, 0, 3, -2.2], [0.4, 4.4, 3.2, 0, 3.4, -2.5], [1.2, 5.8, 11, 2.3, 3.2, -1], [1.8, 5.8, 1.6, 1.6, 2, 0.15]]
      const c = cams[ph], push = (t - [0, 1.5, 3, 4][ph]) * 0.3
      look(camera, [c[0], c[1], c[2] - push, c[3], c[4], c[5]])
    }
  },
}

// ------------------------------------------------------------ 12. Split screen: each half is its own world; the two Temuulens turn to each other
export const S12A = {
  stage: { sky: '#141a33', sun: 0.6 },
  make(stage) {
    const { scene, camera } = stage
    makeStreet(scene, { road: 8, length: 60 }); fog(scene, '#141a33', 25, 90); seoulBlock(scene, -9, -12, 24, 'CAFE', '#ff3d7f'); seoulBlock(scene, 9, -14, 30, 'KARAOKE', '#7c4dff')
    const T = temuulen(17); scene.add(T.root)
    return (t) => { pose(T, { ...POSES.stand(t), x: 0, z: 0, yaw: lerp(0, 60, smooth(0.8, 1.8, t)), face: face('soft', t) }); look(camera, [1.4, 5.2, 9, 1.4, 4.4, 0]) }
  },
}
export const S12B = {
  stage: { sky: '#232338', sun: 0.8 },
  make(stage) {
    const { scene, camera } = stage
    home(scene)
    const T = temuulen(17); scene.add(T.root)
    return (t) => { pose(T, { ...POSES.stand(t, 1), x: 0, z: 3, yaw: lerp(0, -60, smooth(0.8, 1.8, t)), face: face('soft', t, 1) }); look(camera, [-1.4, 5.2, 12, -1.4, 4.4, 3]) }
  },
}
