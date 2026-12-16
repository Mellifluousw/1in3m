// ЭЕШ Reel, Episode 2 path Б (retake year). Same kit and people. From 18 only mom and dad appear from the family;
// friends appear only inside his phone (overlays in EeshEp2B.tsx). Every world: { stage, make(stage) => render(t) }, t in design seconds.
import * as THREE from 'three'
import { D, clamp, lerp, smooth, easeOut, back, wobble, rng, block, ball, tube, add, group, paint, plastic, glowing, makeKid, mix, POSES, PROPS, makeRoom, makeStreet, INK } from './kit.js'
import { temuulen, mom, dad, lamp, aptBlock, face, look, sign, pose, fog, go, seatY, paper, pen } from './scenes.js'
import { keys, camKeys, speak } from './acting.js'
import { WORDS } from './scenes3.js'

const spans = (n, who, fallback) => (WORDS[n] && WORDS[n][who]) || fallback
const even = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 0.8) / n])
const shake = (c, t, at, amp = 0.2) => { const w = amp * wobble(t - at, 30, 6); return [c[0] + w, c[1] + w, ...c.slice(2)] }

// his room at home: desk with a book tower, lamp, curtains, a wall clock sign; mom and dad come in from the right
function room(scene, { night = true, chair = true } = {}) {
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#c9b49c', floor: '#9c6b43', lamps: 0 })
  const L = lamp(scene, 0, 8.6, 0, { power: night ? 90 : 60, dist: 30 }); PROPS.shelf(scene, -6, -8.2)
  const cur = group(scene, 6, 0, -8.8); add(cur, block(5, 6, 0.1, { r: 0.04 }), night ? '#1d2540' : '#9cc8f0', 0, 6.4, 0); for (const x of [-2.6, 2.6]) add(cur, block(1.2, 7, 0.3, { r: 0.1 }), '#8c3b3b', x, 6.2, 0.2)
  const tb = group(scene, 0, -0.8, 0); add(tb, block(7.4, 0.3, 3.6, { r: 0.1 }), '#c98850', 0, 2.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) add(tb, block(0.3, 1.65, 0.3, { r: 0.06 }), '#a8673a', a * 3.45, 1.625, b * 1.5)
  for (let i = 0; i < 6; i++) add(tb, block(1.4, 0.28, 1, { r: 0.04 }), ['#e84a5f', '#2aa7a0', '#f6b73c', '#4a7fe0', '#8d55ff', '#59b84a'][i], -2.85, 2.9 + i * 0.29, -0.6, 0, i * 9 - 18)
  paper(tb, 0.2, 2.78, 0.5, 8)
  if (chair) PROPS.chair(scene, 0, -2.6, 0, '#7a4a2a')
  const T = temuulen(17); pen(T); scene.add(T.root)
  return { tb, T, lampLight: L }
}
const SIT = (t, extra = {}) => ({ ...POSES.sit(t), x: 0, z: -2.45, y: seatY(), ...extra })
const writing = (t) => ({ armL: [60, 3, 30], armR: [61 + 3 * Math.sin(t * 13), 3 + 2 * Math.sin(t * 9), 30] })
const FRONT = [1.6, 6.0, 9.5, 0, 3.4, -2.2], FACE = [0.5, 4.8, 2.6, 0, 4.4, -2.45]
const clockSigns = (scene, labels, color = '#7fffb0') => labels.map((s, i) => { const m = sign(scene, s, 4.6, 7.6, -8.8, 3.2, 1.3, '#111', color); m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1.5, 1.5, 1.5) }); m.visible = i === 0; return m })

// ------------------------------------------------------------ 2. "Та нар Б гэж сонголоо": he slaps the desk, stands up, fist in the air
export const B2 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene)
  return (t) => {
    const up = 1.6
    if (t < up) pose(T, SIT(t, { ...writing(t), head: [18, 0, 0], face: face('focus', t) }))
    else { const k = smooth(up, up + 0.25, t); pose(T, mix(SIT(t, { armL: [100, 10, 20], armR: [100, 10, 20], lean: 20 }), { ...POSES.stand(t), x: 0, z: -3.4, armR: [170, 10, 40], armL: [20, 8, 20], lean: -6, head: [-6, 0, 0], face: 'go' }, k)) }
    look(camera, shake(camKeys(t, [[0, FRONT], [up, [1.2, 5.6, 8.4, 0, 3.6, -2.2], 'lin'], [up + 0.15, [0.6, 5.0, 4.6, 0, 5.0, -3.4], 'snap'], [3, [0.6, 5.0, 4.2, 0, 5.0, -3.4], 'lin']]), t, up, 0.18))
  } } }

// ------------------------------------------------------------ 3. friends went to university (story on his phone); he pushes the phone away and slams a book open
export const B3 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { tb, T } = room(scene)
  const book = group(tb, 0.4, 2.8, 0.6); const lid = group(book, -0.6, 0, 0); add(lid, block(1.2, 0.12, 1.6, { r: 0.03 }), '#2f6bb0', 0.6, 0.1, 0); add(book, block(1.2, 0.12, 1.6, { r: 0.03 }), '#2f6bb0', 0.6, 0, 0)
  return (t) => {
    const slam = 2.6, open = smooth(slam - 0.1, slam, t)
    lid.rotation.z = -open * Math.PI * 0.98
    if (t < 2.2) pose(T, SIT(t, { armL: [70, 4, 60], armR: [70, 4, 60], head: [26, 0, 0], face: face(t < 1 ? 'soft' : 'sad', t) }))
    else pose(T, SIT(t, { armL: [lerp(70, 40, open), 20, 20], armR: [lerp(120, 64, open), 6, 20], lean: 10 * open, head: [14, 0, 0], face: t > slam ? 'go' : 'focus' }))
    look(camera, shake(camKeys(t, [[0, FACE], [2.2, [0.6, 4.6, 2.2, 0, 4.4, -2.45], 'lin'], [2.2, FRONT, 'cut'], [slam, [1.4, 5.8, 8.6, 0, 3.4, -2.2], 'lin'], [slam + 0.1, [1.6, 4.4, 2.6, 0.4, 2.9, 0.4], 'snap'], [4, [1.5, 4.4, 2.4, 0.4, 2.9, 0.4], 'lin']]), t, slam, 0.12))
  } } }

// ------------------------------------------------------------ 4. dad drives a night taxi: street lights stream past, he yawns at a red light
export const B4 = { stage: { sky: '#101528', sun: 0.35, hemi: 0.7, shadow: [-30, 30, 30, -30] }, make(stage) {
  const { scene, camera } = stage
  makeStreet(scene, { road: 10, length: 260 }); fog(scene, '#101528', 20, 90)
  for (let i = 0; i < 10; i++) { aptBlock(scene, -60 + i * 14, -16, { w: 10, h: 20 + (i % 3) * 6, color: ['#d8c9b4', '#b9cbd8', '#e6b8a8'][i % 3] }); lamp(scene, -60 + i * 14, 7, -6, { color: '#ffcf8a', power: 30, dist: 18 }) }
  const car = group(scene)
  add(car, block(6, 1.6, 3, { r: 0.4 }), '#ffc928', 0, 1.3, 0); add(car, block(3.6, 1.4, 2.8, { r: 0.4 }), '#ffc928', -0.3, 2.7, 0)
  const gl = new THREE.MeshStandardMaterial({ color: '#9cc8f0', transparent: true, opacity: 0.25 }); const w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1), gl); w.position.set(-0.3, 2.75, 1.42); car.add(w)
  sign(car, 'ТАКСИ', -0.3, 3.7, 0, 1.8, 0.5, '#111', '#ffc928').material = new THREE.MeshBasicMaterial({ map: paint(180, 50, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 180, 50); g.fillStyle = '#ffc928'; g.font = "900 34px 'EeshFont'"; g.textAlign = 'center'; g.fillText('ТАКСИ', 90, 38) }), color: new THREE.Color(1.6, 1.6, 1.6) })
  for (const x of [-1.9, 1.9]) for (const z of [-1.5, 1.5]) add(car, tube(0.55, 0.4), '#222', x, 0.55, z, 90, 0, 0)
  for (const z of [-0.9, 0.9]) add(car, ball(0.25), glowing('#fff4d0', 2), 3.0, 1.4, z)
  const F = dad(); car.add(F.root); F.root.scale.setScalar(0.62)
  const photo = sign(car, 'Т', 0.9, 2.6, 0.9, 0.35, 0.45, '#2f7be0', '#fff')
  return (t) => {
    const stop = 2.2, x = t < stop ? -40 + 18 * t : -40 + 18 * stop
    car.position.set(x, 0, 2)
    const yawn = smooth(stop + 0.2, stop + 0.5, t) * (1 - smooth(stop + 1.3, stop + 1.6, t))
    pose(F, { ...POSES.sit(t), x: -0.5, z: 0.1, y: 0.35, yaw: 90, armL: [70, 4, 40], armR: [lerp(70, 160, yawn), 10, lerp(40, 120, yawn)], head: [lerp(6, -16, yawn), -40 * smooth(stop + 1.5, stop + 1.8, t), 0], face: yawn > 0.3 ? 'tired' : face('tired', t) === 'tired' ? 'tired' : 'focus' })
    photo.visible = t > stop + 1.4
    look(camera, camKeys(t, [[0, [x - 6, 3, 10, x + 1, 2.6, 2]], [stop, [x - 2, 3.2, 9, x, 2.6, 2], 'lin'], [stop, [x + 1.4, 3.3, 3.6, x - 0.5, 2.9, 2.1], 'cut'], [4, [x + 1.2, 3.3, 3.3, x - 0.5, 2.9, 2.1], 'lin']]))
  } } }

// ------------------------------------------------------------ 5. mom brings milk tea and strokes his hair (mom speaks)
export const B5 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene), M = mom(); scene.add(M.root)
  const cup = group(scene); add(cup, tube(0.3, 0.5, { top: 0.34 }), '#f4efe6', 0, 0.25, 0); add(cup, tube(0.27, 0.02), '#d8b48a', 0, 0.5, 0)
  return (t) => {
    const mw = spans(5, 'mom', even(1.0, 2.6, 6)), walk = smooth(0, 0.9, t), down = smooth(0.9, 1.2, t), pat = smooth(1.3, 1.6, t)
    pose(T, SIT(t, { ...writing(t), head: [lerp(18, -4, smooth(1.2, 1.6, t)), lerp(0, 30, smooth(1.2, 1.6, t)), 0], face: face(t > 1.4 ? 'soft' : 'focus', t) }))
    const g = go(walk, [7, -2.4], [1.7, -2.4])
    pose(M, { ...mix(g, POSES.stand(t, 1), smooth(0.8, 0.9, t)), x: g.x, z: g.z, yaw: -90, armR: [lerp(60, 20, down) + 120 * pat, 10, lerp(40, 30, down)], armL: [10, 8, 20], lean: 6 * down, head: [8, 0, 0], face: speak('soft', t, mw, 2) })
    M.root.updateMatrixWorld(true); const h = M.elbowR.localToWorld(new THREE.Vector3(0, -1.1, 0.45)); cup.position.set(lerp(h.x, 1.4, down), lerp(h.y - 0.3, 1.95, down), lerp(h.z, -0.4, down))
    look(camera, camKeys(t, [[0, FRONT], [0.9, [1.4, 5.8, 8.6, 0.6, 3.6, -2.2], 'lin'], [0.9, [-3.4, 5.4, 4.6, 0.9, 4.4, -2.4], 'cut'], [4, [-3.0, 5.3, 3.8, 0.9, 4.5, -2.4], 'lin']]))
  } } }

// ------------------------------------------------------------ 6. 06:00 alarm: he jolts awake at the desk, then test, test, test in snap cuts
export const B6 = { stage: { sky: '#3a4a6a', sun: 1.0 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene, { night: false }), clk = clockSigns(scene, ['06:00'], '#ff4b4b')
  const alarm = group(scene, 2.6, 1.95, -0.2); add(alarm, tube(0.45, 0.35), '#e8392f', 0, 0.4, 0, 90, 0, 0); for (const x of [-0.3, 0.3]) add(alarm, ball(0.2), '#ffc928', x, 0.85, 0)
  return (t) => {
    const wake = 0.7
    alarm.rotation.z = t < wake + 0.3 ? 0.25 * Math.sin(t * 60) : 0; alarm.position.y = 1.95 + (t < wake + 0.3 ? 0.06 * Math.abs(Math.sin(t * 50)) : 0); clk[0].visible = true
    if (t < wake) pose(T, SIT(t, { armL: [74, 12, 80], armR: [74, 12, 80], lean: 26, head: [34, 0, 6], face: 'tired' }))
    else { const j = Math.max(0, Math.sin(Math.min(1, (t - wake) / 0.35) * Math.PI)); pose(T, SIT(t, { ...(t < 1.4 ? { armL: [130, 30, 40], armR: [130, 30, 40] } : writing(t * 1.6)), y: seatY() + 0.8 * j, lean: t < 1.4 ? -10 : 16, head: [t < 1.4 ? -8 : 24, 0, 0], face: t < 1.4 ? 'scared' : 'go' })) }
    const cuts = [[0, [1.8, 4.4, 1.2, 2.6, 2.4, -0.2]], [wake, [1.8, 4.4, 1.2, 2.6, 2.4, -0.2], 'lin'], [wake, [0.5, 4.8, 3.2, 0, 4.4, -2.45], 'cut'], [1.4, [0.5, 4.8, 3.0, 0, 4.4, -2.45], 'lin'], [1.4, [2.6, 7.4, 4.2, 0, 2.4, -1.2], 'cut'], [2.0, [2.4, 7.2, 3.8, 0, 2.4, -1.2], 'lin'], [2.0, [-2.6, 5.4, 6, 0, 3.4, -2.2], 'cut'], [2.6, [-2.4, 5.4, 5.4, 0, 3.4, -2.2], 'lin'], [2.6, [0.4, 4.6, 1.8, 0.1, 3.0, -0.6], 'cut'], [3.2, [0.4, 4.4, 1.6, 0.1, 3.0, -0.6], 'lin']]
    look(camera, shake(camKeys(t, cuts), t, wake, 0.14))
  } } }

// ------------------------------------------------------------ 7. first practice test: bad score; he crumples the paper and throws it at the bin
export const B7 = { stage: { sky: '#3a4a6a', sun: 1.0 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene, { night: false })
  const bin = group(scene, 4.2, 0, 1.2); add(bin, tube(0.7, 1.6, { top: 0.85 }), '#5d6b7a', 0, 0.8, 0)
  const ballP = add(scene, ball(0.32), '#ffffff')
  return (t) => {
    const crush = 1.0, thr = 1.8
    if (t < thr) pose(T, SIT(t, { armL: [70, -4, 70 + 30 * smooth(crush, crush + 0.3, t)], armR: [70, -4, 70 + 30 * smooth(crush, crush + 0.3, t)], lean: 8, head: [10, 0, 0], face: t < crush ? 'shock' : 'wince' }))
    else { const k = smooth(thr, thr + 0.25, t); pose(T, SIT(t, { armR: [lerp(160, 60, k), 20, 10], armL: [40, 10, 20], twist: lerp(20, -20, k), head: [0, 30, 0], face: 'go' })) }
    T.root.updateMatrixWorld(true); const h = T.elbowR.localToWorld(new THREE.Vector3(0, -1.1, 0.45)), u = clamp((t - thr - 0.2) / 0.6)
    if (t < thr + 0.2) { ballP.position.copy(h); ballP.scale.setScalar(t < crush ? 0.01 : smooth(crush, crush + 0.3, t)) } else ballP.position.set(lerp(h.x, 4.2, u), lerp(h.y, 1.4, u) + 3 * u * (1 - u), lerp(h.z, 1.2, u))
    look(camera, camKeys(t, [[0, [0.4, 4.6, 2.0, 0, 3.6, -1.2]], [thr, [0.4, 4.6, 1.8, 0, 3.6, -1.2], 'lin'], [thr, [-1.6, 6.4, 9.5, 1.8, 2.6, -0.6], 'cut'], [3, [-1.2, 6.2, 8.8, 2.4, 2.2, 0.2], 'lin']]))
  } } }

// ------------------------------------------------------------ 8. friends invite him out (message overlay); the phone buzzes on the desk; he slams it face down
export const B8 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { tb, T } = room(scene)
  const ph = group(tb, 1.4, 2.8, 0.6); add(ph, block(0.6, 0.08, 1.0, { r: 0.06 }), '#222'); const scr = add(ph, block(0.52, 0.02, 0.9, { r: 0.02, shade: 0 }), glowing('#ff9ad5', 1.4), 0, 0.05, 0)
  return (t) => {
    const slam = 2.0
    ph.rotation.y = t < slam ? 0.12 * Math.sin(t * 50) : 0; ph.rotation.z = t > slam ? Math.PI : 0; ph.position.y = 2.8 + (t > slam ? 0.08 : 0); scr.visible = t < slam
    pose(T, SIT(t, t < 1.5 ? { ...writing(t), head: [18, 25 * smooth(0.4, 0.7, t), 0], face: face(t > 0.7 ? 'sideeye' : 'focus', t) } : { armR: [lerp(120, 70, smooth(1.85, slam, t)), 10, 40], armL: [60, 3, 30], lean: 14 * smooth(1.85, slam, t), head: [20, 0, 0], face: t > slam ? 'go' : 'focus' }))
    look(camera, shake(camKeys(t, [[0, FRONT], [1.5, [1.3, 5.8, 8.4, 0, 3.4, -2.2], 'lin'], [1.5, [2.2, 4.2, 2.6, 1.4, 2.8, 0.6], 'cut'], [3, [2.0, 4.2, 2.3, 1.4, 2.8, 0.6], 'lin']]), t, slam, 0.16))
  } } }

// ------------------------------------------------------------ 9. 02:00: asleep on his books; mom lays a blanket on him and switches off the lamp
export const B9 = { stage: { sky: '#12152a', sun: 0.4, hemi: 0.6 }, make(stage) {
  const { scene, camera } = stage, { T, lampLight } = room(scene), M = mom(); scene.add(M.root); clockSigns(scene, ['02:00'], '#ff4b4b')
  const blanket = add(scene, block(2.6, 0.2, 2.2, { r: 0.1 }), '#c75a4a'); blanket.visible = false
  const L = lampLight.children.find((c) => c.isPointLight)
  return (t) => {
    pose(T, SIT(t, { armL: [74, 12, 80], armR: [74, 12, 80], lean: 27, head: [36, 0, 5 + 2 * Math.sin(t * 2)], face: 'tired' }))
    const g = go(smooth(0, 1.2, t), [7, -1.6], [2.2, -2.0]), lay = smooth(1.4, 1.9, t)
    pose(M, { ...mix(g, POSES.stand(t, 1), smooth(1.1, 1.2, t)), x: g.x, z: g.z, yaw: -90, armL: [lerp(60, 90, lay), 10, 30], armR: [lerp(60, 90, lay), 10, 30], lean: 12 * lay, face: face('soft', t, 2) })
    blanket.visible = lay > 0.5; blanket.position.set(0, 4.3, -2.8); blanket.rotation.x = 0.5
    if (L) L.intensity = t > 2.8 ? 6 : 90
    look(camera, [lerp(3.4, 2.8, t / 4), 6.4, lerp(10, 8.6, t / 4), 0.4, 3.8, -2.2])
  } } }

// ------------------------------------------------------------ 10. months go by: fast writing, papers fly off the desk, he grins (score bars are overlays)
export const B10 = { stage: { sky: '#3a4a6a', sun: 1.0 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene, { night: false }), clk = clockSigns(scene, ['10 САР', '12 САР', '2 САР', '4 САР'], '#ffffff')
  const R = rng(3), sheets = Array.from({ length: 10 }, () => [add(scene, block(1.0, 0.02, 1.3, { r: 0.01, shade: 0 }), '#ffffff'), R() * 3, R() * 2 - 1])
  return (t) => {
    clk.forEach((s, i) => { s.visible = Math.min(3, Math.floor(t / 0.8)) === i })
    pose(T, SIT(t, { ...writing(t * 2.2), head: [22, 6 * Math.sin(t * 6), 0], face: t > 2.6 ? 'grin' : 'focus' }))
    sheets.forEach(([s, t0, dx], i) => { const u = (t - t0) % 1.2; s.position.set(0.4 + dx * u * 3, 1.98 + 4 * u - 5 * u * u, 0.4 + u * 2); s.rotation.set(u * 6, i, u * 4); s.visible = t > t0 && s.position.y > 0.1 })
    const a = t * 0.5; look(camera, [Math.sin(a) * 8, 6.2, Math.cos(a) * 8 + 1, 0, 3.4, -1.6])
  } } }

// ------------------------------------------------------------ 12. results: loading on his phone, then he leaps up; mom runs in and hugs him; dad at the door wipes his eyes
export const B12 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene), M = mom(), F = dad(); scene.add(M.root, F.root); PROPS.door(scene, 8, -6)
  return (t) => {
    const tw = spans(12, 'tem', null), yes = tw ? tw[tw.length - 1][0] : 1.5, mw = spans(12, 'mom', even(3.4, 4.6, 4)), run = smooth(yes + 0.3, yes + 1.2, t)
    if (t < yes) pose(T, SIT(t, { armL: [80, 6, 90], armR: [80, 6, 90], lean: 10, head: [24, 0, 0], face: 'worry' }))
    else { const h = Math.max(0, Math.sin(((t - yes) % 0.5) / 0.5 * Math.PI)) * (t < yes + 1.5 ? 1 : 0); pose(T, { ...POSES.cheer(t), x: 0, z: -3.6, y: 1.2 * h, face: 'happy' }) }
    const g = go(run, [9, -3.6], [1.8, -3.6]); pose(M, t < yes + 1.2 ? { ...g, armL: [120, 30, 20], armR: [120, 30, 20], face: 'happy', yaw: -90 } : { ...POSES.stand(t, 1), x: 1.8, z: -3.6, yaw: -90, armL: [92, -14, 74], armR: [92, -14, 74], lean: 8, head: [0, -20, 8], face: speak('happy', t, mw, 2) })
    pose(F, { ...POSES.stand(t, 2), x: 7, z: -5.2, yaw: -70, armR: t > yes + 1 ? [140, 10, 140] : [10, 6, 10], head: [10, 0, 0], face: t > yes + 1 ? 'sad' : 'smile' })
    look(camera, shake(camKeys(t, [[0, [0.4, 4.8, 2.6, 0, 4.0, -1.4]], [yes, [0.4, 4.8, 2.2, 0, 4.0, -1.4], 'lin'], [yes, [2.4, 6.4, 12, 1.6, 3.6, -3.4], 'cut'], [3.3, [2.0, 6.2, 10.5, 1.6, 3.8, -3.4], 'lin'], [3.3, [-0.6, 5.2, 2.6, 1.4, 5.0, -3.6], 'cut'], [4.9, [-0.5, 5.2, 2.3, 1.4, 5.0, -3.6], 'lin'], [4.9, [5.2, 5.6, -1.2, 7, 5.2, -5.2], 'cut'], [5.5, [5.4, 5.6, -1.6, 7, 5.2, -5.2], 'lin']]), t, yes, 0.2))
  } } }

// ------------------------------------------------------------ 13. two admission letters drop onto the desk; dad taps the medical one
export const B13 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { tb, T } = room(scene), F = dad(); scene.add(F.root)
  const L1 = group(tb, -0.9, 2.8, 0.7), L2 = group(tb, 1.1, 2.8, 0.7)
  add(L1, block(1.3, 0.03, 1.7, { r: 0.01, shade: 0 }), '#ffffff'); add(L1, block(1.0, 0.01, 0.3, { r: 0.01, shade: 0 }), '#8d55ff', 0, 0.02, -0.5)
  add(L2, block(1.3, 0.03, 1.7, { r: 0.01, shade: 0 }), '#ffffff'); add(L2, block(1.0, 0.01, 0.3, { r: 0.01, shade: 0 }), '#22a06b', 0, 0.02, -0.5)
  return (t) => {
    L1.position.y = 2.8 + Math.max(0, 4 * (1 - smooth(0, 0.4, t))); L2.position.y = 2.8 + Math.max(0, 4 * (1 - smooth(0.3, 0.7, t))); L1.rotation.y = 0.3 * (1 - smooth(0, 0.4, t)); L2.rotation.y = -0.3 * (1 - smooth(0.3, 0.7, t))
    const tap = smooth(1.2, 1.5, t)
    pose(F, { ...POSES.stand(t, 2), x: 2.6, z: 1.8, yaw: -150, armR: [lerp(10, 70, tap), 6, 10], lean: 14 * tap, head: [24, 0, 0], face: face(t > 1.5 ? 'smile' : 'focus', t, 2) })
    pose(T, SIT(t, { armL: [60, 3, 30], armR: [60, 3, 30], head: [20, lerp(0, -30, smooth(2.2, 2.6, t)), 0], face: face(t > 2.2 ? 'sideeye' : 'soft', t) }))
    look(camera, camKeys(t, [[0, [0.2, 6.4, 4.6, 0.1, 2.4, 0.6]], [1.8, [0.2, 6.2, 4.0, 0.1, 2.4, 0.6], 'lin'], [1.8, [-1.4, 5.0, 2.6, 0, 4.4, -2.45], 'cut'], [4, [-1.2, 5.0, 2.2, 0, 4.4, -2.45], 'lin']]))
  } } }

// ------------------------------------------------------------ 14. the choice: close-up at his desk, looking from one card to the other
export const B14 = { stage: { sky: '#2b2a3a', sun: 0.9 }, make(stage) {
  const { scene, camera } = stage, { T } = room(scene)
  return (t) => { const turn = Math.sin(t * 2.2); pose(T, { ...POSES.stand(t), x: 0, z: -3.6, armL: [10, 8, 20], armR: [80, 10, 110], head: [6, 26 * turn, 6 * turn], face: face(t < 1.5 ? 'focus' : t < 3 ? 'worry' : 'sideeye', t) }); look(camera, [0, lerp(6.0, 5.6, t / 5), lerp(3.4, 2.2, easeOut(t / 5)) - 3.6 + 3.6, 0, 4.3, -3.6]) } } }

// ------------------------------------------------------------ 15. split. A: he codes a small game at night, dad silent in the doorway. B: white coat, dad proud, he looks tired
export const B15A = { stage: { sky: '#12152a', sun: 0.5, hemi: 0.7 }, make(stage) {
  const { scene, camera } = stage, { tb, T } = room(scene, { night: true, chair: false }), F = dad(); scene.add(F.root); PROPS.chair(scene, 0, 2.55, 180, '#7a4a2a')
  const lap = group(tb, 0, 2.75, 0.2); add(lap, block(3, 0.12, 2, { r: 0.05 }), '#c9ccd3'); const lid = group(lap, 0, 0.06, -0.95); add(lid, block(3, 2, 0.1, { r: 0.05 }), '#c9ccd3', 0, 1, 0); lid.rotation.x = -14 * D
  const scr = add(lid, block(2.8, 1.8, 0.02, { r: 0.02, shade: 0 }), glowing('#7cf0a8', 1.2), 0, 1, 0.07)
  const glow = new THREE.PointLight('#9fe8ff', 6, 7, 1.8); glow.position.set(0, 4, -1); scene.add(glow)
  return (t) => { scr.material = glowing(Math.floor(t * 3) % 2 ? '#7cf0a8' : '#8fd0ff', 1.2)
    pose(T, { ...SIT(t, { ...writing(t * 1.4), head: [14, 0, 0], face: face('grin', t) }), yaw: 180, z: 2.45 })
    pose(F, { ...POSES.stand(t, 2), x: -2.6, z: 6.5, yaw: 160, armL: [60, -30, 120], armR: [60, -30, 120], head: [4, 0, 0], face: 'focus' })
    look(camera, [2.4, 6.2, -6.6, -2.2, 4.2, 3.2]) } } }
export const B15B = { stage: { sky: '#dfe8ee', sun: 1.2 }, make(stage) {
  const { scene, camera } = stage
  makeRoom(scene, { back: -9, w: 24, d: 26, wall: '#e9f2f4', floor: '#b9c8cf', lamps: 2 })
  const crossS = group(scene, -4, 8, -8.85); add(crossS, block(1.6, 0.5, 0.1), '#e8392f'); add(crossS, block(0.5, 1.6, 0.1), '#e8392f')
  const T = temuulen(17), F = dad(); scene.add(T.root, F.root)
  for (const x of [-1, 1]) add(T.trunk, block(0.62, 2.3, 1.12, { r: 0.08, y0: 0.95 }), '#ffffff', x * 0.72, 0, 0) // white coat over the blue star shirt
  return (t) => { pose(T, { ...POSES.stand(t, 1), x: -2.2, z: -2, yaw: 20, armL: [10, 8, 20], armR: [10, 8, 20], lean: 6, head: [lerp(0, 16, smooth(1.5, 2.5, t)), 0, 0], face: face(t > 2 ? 'tired' : 'smile', t, 1) })
    pose(F, { ...POSES.stand(t, 2), x: 0.6, z: -1.6, yaw: -40, armR: [170, 14, 10], armL: [70, -20, 60], head: [-6, 0, 0], face: 'happy' })
    look(camera, [-2.8, 5.8, 10, -2.8, 4, -2]) } } }
