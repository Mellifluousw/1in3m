// ЭЕШ Reel scenes 1-6, built with the blocky kit. Each scene: { stage: makeStage options, make(stage, dur) => renderAt(t) }.
// Everything is a function of t (seconds since the scene started), so any frame renders the same on its own.
import * as THREE from 'three'
import { D, clamp, lerp, smooth, easeOut, back, wobble, rng, track, block, ball, tube, add, group, paint, plastic, glowing, FACES, makeKid, pose, mix, POSES, PROPS, makeRoom, makeStreet, INK } from './kit.js'

const FONT = "900 80px 'MontserratX'"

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
for (const k of Object.keys(FACES)) if (FACES[k].eyes === 'dot') FACES[k + '_b'] = { ...FACES[k], eyes: 'closed' }
const blinking = (t, seed = 0) => ((t + seed * 0.77) % 2.3) > 2.16
const face = (name, t, seed) => (FACES[name].eyes === 'dot' && blinking(t, seed) ? name + '_b' : name)
const walk = (t, speed = 9, f = 'happy', seed = 0) => ({ ...mix(POSES.stand(t, seed), POSES.run(t * speed + seed), 0.6), lean: 5, face: face(f, t, seed) })

const look = (cam, [px, py, pz, tx, ty, tz]) => { cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz) }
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
  stage: { sky: '#f6e7cb' },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -10, w: 22, d: 26, wall: '#fbe3d0', floor: '#e2b07e' })
    PROPS.window(scene, -5, 6.5, -9.8)
    add(scene, block(9, 0.3, 7, { r: 0.15 }), '#ffffff', 0, 0.15, 0)            // blanket
    add(scene, block(8.4, 0.32, 6.4, { r: 0.15 }), '#8fd0ff', 0, 0.2, 0)
    for (let i = 0; i < 5; i++) add(scene, ball(0.22), ['#ffc928', '#ff6f91', '#22c08b', '#ff5040', '#2f7be0'][i], -3 + i * 1.5, 0.5, 2.6)
    const toy = group(scene, 3, 0.36, -1); add(toy, block(1, 1, 1, { r: 0.15 }), '#ffc928', 0, 0.5, 0); add(toy, block(0.8, 0.8, 0.8, { r: 0.15 }), '#ff5040', 0, 1.4, 0)
    const baby = temuulen(0, { pants: '#ffffff', shoes: '#f2c9a8', sole: '#f2c9a8' }) ; scene.add(baby.root) // diaper, bare feet
    return (t) => {
      const k = back(smooth(0.5, 0.95, t))
      baby.root.visible = t > 0.48
      baby.root.scale.setScalar(0.4 * Math.max(0.001, k))
      const happy = t > 0.95
      pose(baby, { ...POSES.sit(t), legL: [86, 22, 6], legR: [86, 22, 6], y: 0.36, x: 0, z: 0.4, armL: [60 + (happy ? 40 * Math.sin(t * 10) : 0), 30, 30], armR: [60 - (happy ? 40 * Math.sin(t * 10) : 0), 30, 30], head: [-6, 6 * Math.sin(t * 2), 0], face: happy ? face('happy', t) : 'shock' })
      look(camera, [0, lerp(5.2, 4.4, smooth(0, 2, t)), lerp(10, 7, easeOut(t / 2)), 0, 1.4, 0])
    }
  },
}

// ------------------------------------------------------------ 2. First day of school: age 6, huge backpack, walks to the school door
export const S2 = {
  stage: { sky: '#7cc6ff', shadow: [-24, 24, 24, -30] },
  make(stage) {
    const { scene, camera } = stage
    makeStreet(scene, { road: 0.01, length: 80 })
    const school = PROPS.house(scene, 0, -16, 0, '#f2d27a', '#2f6bb0'); school.scale.set(1.9, 1, 1)
    sign(scene, 'СУРГУУЛЬ', 0, 9.5, -11.8, 9, 1.6, '#2f6bb0', '#ffffff')
    PROPS.tree(scene, -11, -10, 1.2); PROPS.tree(scene, 11, -9, 1.1); PROPS.bush(scene, -7, -6); PROPS.bush(scene, 7, -6)
    PROPS.cloud(scene, -8, 22, -30, 1.4); PROPS.cloud(scene, 9, 25, -34, 1.2)
    const kid = temuulen(6, { pack: '#ff7a1a' }); scene.add(kid.root)
    kid.trunk.children.filter((m) => m.material && m.material.color && m.material.color.getHexString() === 'ff7a1a').forEach((m) => m.scale.multiplyScalar(1.25)) // extra-big backpack
    return (t) => {
      const x = lerp(3.5, -1.5, t / 1.5), z = lerp(2, -2, t / 1.5)
      pose(kid, { ...walk(t, 11, 'grin'), x, z, yaw: -125, head: [0, -60, 0] }) // heads for the door, turns his face to us
      look(camera, [lerp(5, 4.2, t / 1.5), 2.2, lerp(13, 11, t / 1.5), 0, 5.2, -4])
    }
  },
}

// ------------------------------------------------------------ 3. Age 12: playing ball with friends in the yard
export const S3 = {
  stage: { sky: '#8fd3ff', shadow: [-24, 24, 24, -30] },
  make(stage) {
    const { scene, camera } = stage
    makeStreet(scene, { road: 0.01, length: 80 })
    PROPS.house(scene, -10, -20, 15, '#9ad0f5', '#b5413b'); PROPS.house(scene, 10, -22, -15, '#f4a3a3', '#5b4a8a')
    PROPS.tree(scene, -14, -6); PROPS.tree(scene, 14, -8, 1.2); PROPS.cloud(scene, 4, 24, -34, 1.5)
    const goal = group(scene, 0, 0, -9); for (const x of [-4, 4]) add(goal, tube(0.18, 4.4), '#ffffff', x, 2.2, 0); add(goal, tube(0.18, 8.2), '#ffffff', 0, 4.4, 0, 0, 0, 90)
    const kid = temuulen(12); scene.add(kid.root)
    const f1 = makeKid({ skin: '#dca07a', shirt: '#ffc928', pants: '#2e3a5a', hair: ['spiky', '#231a16'] }); f1.root.scale.setScalar(0.8); scene.add(f1.root)
    const f2 = makeKid({ skin: '#f0c19a', shirt: '#22c08b', stripe: '#ffffff', pants: '#3a3f55', hair: ['pony', '#2a1d1a'] }); f2.root.scale.setScalar(0.78); scene.add(f2.root)
    const ballM = add(scene, ball(0.55), plastic('#ffffff', { map: paint(128, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = INK; for (let i = 0; i < 6; i++) g.fillRect(i * 22, (i % 2) * 30, 12, 16) }) }))
    return (t) => {
      const kick = 0.45
      const kx = lerp(-1.5, -0.6, smooth(0, kick, t))
      pose(kid, t < kick ? { ...POSES.run(t * 14), x: kx, z: 1.5, yaw: 20, face: face('grin', t) } : { ...mix(POSES.land(), POSES.cheer(t), smooth(kick + 0.15, kick + 0.5, t)), x: kx, z: 1.5, yaw: 20, face: 'happy' })
      const bt = Math.max(0, t - kick)
      ballM.position.set(lerp(-0.2, 3.2, easeOut(bt / 0.9)), 0.55 + 3.2 * Math.max(0, Math.sin(Math.min(bt / 0.9, 1) * Math.PI)), lerp(2.2, -5, easeOut(bt / 0.9)))
      ballM.rotation.x = -bt * 12
      pose(f1, { ...POSES.run(t * 13 + 1), x: lerp(5, 3.5, t / 1.5), z: lerp(-1, -3.5, t / 1.5), yaw: -150, face: face('yell', t, 1) })
      pose(f2, { ...POSES.cheer(t, 2), x: -4.5, z: -2, yaw: 30, face: 'happy' })
      const a = lerp(-12, 8, t / 1.5) * D
      look(camera, [Math.sin(a) * 13, 5.5, Math.cos(a) * 13, 0, 2.6, -1])
    }
  },
}

// ------------------------------------------------------------ 4. Age 17: mom and dad count money for tutoring at the table
export const S4 = {
  stage: { sky: '#f3e3c6', sun: 1.6 },
  make(stage) {
    const { scene, camera } = stage
    makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#efe0f5', floor: '#c99566' })
    PROPS.window(scene, 6, 6.8, -8.8); PROPS.shelf(scene, -6, -8.2) // sign hangs above it
    const table = group(scene, 0, 0, 0)
    add(table, block(7, 0.3, 3.6, { r: 0.1 }), '#c98850', 0, 2.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) add(table, block(0.3, 2.5, 0.3, { r: 0.06 }), '#a8673a', a * 3.1, 1.25, b * 1.5)
    const bill = '#7cc576', billDark = '#4f9a56'
    const stacks = []
    for (let i = 0; i < 4; i++) { const g = group(table, -2.4 + i * 0.9, 2.75, 0.6 + (i % 2) * 0.3); for (let j = 0; j < 3 + i; j++) add(g, block(0.75, 0.07, 0.42, { r: 0.02, shade: 0 }), j % 2 ? bill : billDark, 0, j * 0.08, 0, 0, (j * 7) % 13 - 6); stacks.push(g) }
    const flying = add(table, block(0.75, 0.05, 0.42, { r: 0.02, shade: 0 }), bill, 0, 3, 0)
    sign(scene, 'ДАВТЛАГА  ₮', -5, 5.6, -8.75, 4.4, 1.1, '#ffffff', '#c8323c')
    const M = mom(), F = dad(), T = temuulen(17); scene.add(M.root, F.root, T.root)
    return (t) => {
      const c = (t * 3.2) % 1 // dad flicks one bill per beat
      pose(F, { ...POSES.sit(t), x: 1.9, z: -1.6, y: 0.1, armR: [70 + 25 * Math.sin(c * Math.PI), 10, 40], armL: [55, 6, 40], head: [14, 0, 0], face: face('focus', t, 2) })
      flying.position.set(lerp(1.4, 0.5, c), 2.85 + 0.6 * Math.sin(c * Math.PI), lerp(-0.4, 0.4, c)); flying.rotation.z = Math.sin(c * Math.PI) * 0.6
      pose(M, { ...POSES.sit(t, 1), x: -1.9, z: -1.6, y: 0.1, armL: [60, 4, 70], armR: [40, 4, 80], head: [10, 12, -6], face: face('worry', t, 3) })
      pose(T, { ...POSES.stand(t, 2), x: 0, z: -4.4, head: [22, 0, 0], armL: [10, 8, 20], armR: [10, 8, 20], face: face('worry', t, 1) })
      look(camera, [lerp(1.2, 0.4, t / 2), lerp(12.5, 11.5, t / 2), lerp(14, 11.5, easeOut(t / 2)), 0, 3.6, -2.2])
    }
  },
}

// ------------------------------------------------------------ 5 + 6. Exam hall with a ticking clock; in 6 the camera snaps to his face for the FAIL
function hall(stage, failScene) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -22, w: 28, d: 40, wall: '#e9eef2', floor: '#b8c4cf' })
  sign(scene, 'ЭЕШ 2026', -7, 10.2, -21.8, 9, 1.6, '#2f6bb0', '#ffffff')
  const clock = group(scene, -8.5, 6.2, -21.7); clock.scale.setScalar(2.2); PROPS.clock(clock, 0, 0, 0, 10, 0)
  const hand = group(clock, 0, 0, 0.18); add(hand, block(0.07, 0.75, 0.04, { r: 0.02, shade: 0 }), '#e8392f', 0, 0.3, 0)
  const R = rng(9), kids = []
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const x = -7.5 + col * 5, z = -15 + row * 6
    PROPS.desk(scene, x, z); PROPS.chair(scene, x, z - 1.7, 0, '#8f9bab')
    if (row === 2 && col === 1) continue // Temuulen's seat
    const k = makeKid({ skin: ['#e6ad84', '#d99f76', '#f0c19a'][Math.floor(R() * 3)], shirt: ['#ffffff', '#ffc928', '#22c08b', '#ff6f91', '#8d55ff'][Math.floor(R() * 5)], pants: '#353a4d', hair: [['short', 'bob', 'pony', 'spiky'][Math.floor(R() * 4)], '#1d1616'] })
    k.root.scale.setScalar(0.92); scene.add(k.root); kids.push([k, x, z - 1.6, R() * 6])
  }
  const T = temuulen(17); scene.add(T.root)
  return (t) => {
    hand.rotation.z = failScene ? -96 * D : -(90 + Math.floor(t) * 6 + 6 * clamp((t % 1) * 12)) * D // ticks once a second; frozen in the silence
    for (const [k, x, z, s] of kids) pose(k, { ...POSES.sit(t, s), x, z, y: 0.05, armL: [55, 4, 70], armR: [62 + 6 * Math.sin(t * 9 + s), 4, 60], head: [24, 0, 0], face: face('focus', t, s) })
    if (!failScene) {
      pose(T, { ...POSES.sit(t), x: -2.5, z: -2.6, y: 0.05, armL: [55, 4, 70], armR: [60 + 4 * Math.sin(t * 11), 4, 64], head: [16 - 10 * smooth(0.6, 1, t), 0, 0], face: face(t < 0.8 ? 'focus' : 'worry', t) })
      look(camera, [lerp(-0.5, -2.0, easeOut(t / 1.5)), lerp(8.4, 6.8, t / 1.5), lerp(12, 5.5, easeOut(t / 1.5)), -2, 4.1, -6])
    } else {
      const hit = 0.22 // the FAIL lands here
      pose(T, { ...POSES.sit(t), x: -2.5, z: -2.6, y: 0.05, armL: [55, 4, 70], armR: [55, 4, 70], lean: -6 * wobble(t - hit, 12, 5), head: [-8, 0, 0], face: t < hit ? 'worry' : 'shock' })
      const shake = 0.12 * wobble(t - hit, 30, 6)
      look(camera, [-2.5 + shake, 5.0, lerp(3.4, 2.6, easeOut((t - hit) / 1.2)), -2.5, 4.55, -2.6])
    }
  }
}
export const S5 = { stage: { sky: '#e9eef2' }, make: (st) => hall(st, false) }
export const S6 = { stage: { sky: '#e9eef2' }, make: (st) => hall(st, true) }
