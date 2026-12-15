// Acting layer: keyframed key poses with snappy easing (anticipation, overshoot, holds), lip-sync from
// ElevenLabs word timings and keyframed cameras. Sits on top of kit.js poses; all times are planned seconds.
import { clamp, lerp, mix, FACES } from './kit.js'
import { blinking } from './scenes.js'

// easing: 'snap' overshoots and settles (backOut), 'ease' is in-out, 'out' decelerates, 'hold' stays on the previous key
const EASE = {
  lin: (x) => x,
  ease: (x) => x * x * (3 - 2 * x),
  out: (x) => 1 - (1 - x) ** 3,
  in: (x) => x ** 2.2,
  snap: (x) => { const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2 },
  hold: () => 0,
}

/** keys(t, [[t0, pose], [t1, pose, 'snap'], ...]): pose at time t, blended between neighbouring keys.
 *  A key's ease shapes the move INTO that key. Pose values are partial kit poses (unset fields use REST). */
export function keys(t, list) {
  if (t <= list[0][0]) return { ...list[0][1] }
  for (let i = 1; i < list.length; i++) {
    const [t0, a] = list[i - 1], [t1, b, e = 'ease'] = list[i]
    if (t < t1) return mix({ ...a }, { ...a, ...b }, EASE[e](clamp((t - t0) / (t1 - t0))))
  }
  const last = list[list.length - 1][1]; return { ...last }
}

/** camera keys: [[t, [px,py,pz, tx,ty,tz], ease], ...] -> array for look(). A key with ease 'cut' jumps there. */
export function camKeys(t, list) {
  let cur = list[0][1]
  for (let i = 1; i < list.length; i++) {
    const [t0, a] = list[i - 1], [t1, b, e = 'ease'] = list[i]
    if (e === 'cut') { if (t >= t1) { cur = b; continue } return a }
    if (t < t1) return a.map((v, j) => lerp(v, b[j], EASE[e](clamp((t - t0) / (t1 - t0)))))
    cur = b
  }
  return cur
}

// lip-sync: words = [[start, end], ...] in planned seconds. Mouth flaps about 9 times a second inside a word.
const mouthKey = (base, m) => {
  const k = `${base}~${m}`
  if (!FACES[k]) { FACES[k] = { ...FACES[base], mouth: m }; FACES[k + '_b'] = { ...FACES[k], eyes: FACES[base].eyes === 'dot' ? 'closed' : FACES[base].eyes } }
  return k
}
export function speak(base, t, words, seed = 0) {
  let m = null
  for (const [s, e] of words) if (t >= s && t < e) { const ph = (t - s) * 9.5; m = ['o', 'yell', 'o', 'line'][Math.floor(ph) % 4]; break }
  const k = m ? mouthKey(base, m) : base
  return FACES[k].eyes === 'dot' && blinking(t, seed) ? (FACES[k + '_b'] ? k + '_b' : k) : k
}
/** ElevenLabs word timings (real seconds) -> planned seconds for a scene whose clock runs k planned seconds per real second */
export const plannedWords = (words, k) => words.map(([s, e]) => [s * k, e * k])
