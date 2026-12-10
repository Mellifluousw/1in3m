/**
 * Music for the keepsake film: an original, gentle piece composed on the device with the Web Audio API.
 * No samples or recordings are bundled, so there is nothing to license. Each life gets its own melody
 * (seeded), over a slow pentatonic progression with a low drone, a warm pad and soft plucked notes.
 */

export type Voice = 'drone' | 'pad' | 'pluck' | 'bell'
export interface Note {
  voice: Voice
  /** Start, in seconds from the beginning of the film. */
  t: number
  /** Length in seconds. */
  d: number
  /** Frequency in Hz. */
  f: number
  /** Peak gain, 0–1, before the master volume. */
  v: number
}

const BPM = 72
const BEAT = 60 / BPM
const BAR = BEAT * 4
/** D major pentatonic (D E F# A B), in semitones above D. */
const PENTA = [0, 2, 4, 7, 9]
const D3 = 146.83
const hz = (semi: number) => D3 * Math.pow(2, semi / 12)

/** Chords as semitones above D: D, Bm, G, A — calm and open, resolving home at the end. */
const PROGRESSION = [
  [0, 7, 12, 16],
  [-3, 4, 9, 14],
  [-7, 0, 5, 12],
  [-5, 2, 7, 14],
]

function rng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519)
    h = Math.imul(h ^ (h >>> 13), 3266489917)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

/** The whole piece as a list of notes, the same every time for the same seed and length. */
export function score(seed: string, duration: number): Note[] {
  const r = rng(`${seed}|music`)
  const out: Note[] = []
  const bars = Math.ceil(duration / BAR)
  // A low drone on D for the whole film, like a held bowed string.
  out.push({ voice: 'drone', t: 0, d: duration, f: hz(-12), v: 0.16 })
  // A four-note motif for this life, varied as the piece goes on.
  const motif = Array.from({ length: 4 }, () => PENTA[Math.floor(r() * PENTA.length)] + 12)
  for (let b = 0; b < bars; b++) {
    const t0 = b * BAR
    const last = b === bars - 1
    const chord = last ? PROGRESSION[0] : PROGRESSION[b % PROGRESSION.length]
    for (const s of chord) out.push({ voice: 'pad', t: t0, d: BAR + 0.6, f: hz(s), v: 0.07 })
    if (b === 0 || last) continue
    // Plucked melody: eighths drawn from the motif, with rests so it breathes.
    const busy = b >= 2 ? 0.75 : 0.45
    for (let i = 0; i < 8; i++) {
      if (r() > busy) continue
      const base = motif[(i + b) % motif.length]
      const step = r() < 0.3 ? PENTA[Math.floor(r() * PENTA.length)] - 12 : 0
      out.push({ voice: 'pluck', t: t0 + (i * BEAT) / 2, d: BEAT * 1.6, f: hz(base + step), v: 0.11 + r() * 0.05 })
    }
    // A soft bell on the first beat of every other bar.
    if (b % 2 === 1) out.push({ voice: 'bell', t: t0, d: BEAT * 3, f: hz(motif[0] + 12), v: 0.05 })
  }
  // End on the home note.
  out.push({ voice: 'bell', t: Math.max(0, duration - BAR), d: BAR, f: hz(24), v: 0.06 })
  return out.filter((n) => n.t < duration).map((n) => ({ ...n, d: Math.min(n.d, duration - n.t + 1) }))
}

/** Master gain over time: fades in over 2 s and out over the last 3 s. */
export function masterAt(t: number, duration: number, peak = 0.5) {
  return peak * Math.max(0, Math.min(1, t / 2, (duration - t) / 3))
}

/** Schedules the piece on an audio context, starting now, into the given destination. Returns a stop function. */
export function playScore(ac: AudioContext, dest: AudioNode, notes: Note[], duration: number): () => void {
  const t0 = ac.currentTime + 0.05
  const master = ac.createGain()
  master.gain.setValueAtTime(0, t0)
  master.gain.linearRampToValueAtTime(masterAt(2, duration), t0 + 2)
  master.gain.setValueAtTime(masterAt(duration - 3, duration), t0 + Math.max(2, duration - 3))
  master.gain.linearRampToValueAtTime(0, t0 + duration)
  const tone = ac.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 2600
  // A short echo gives the room some air.
  const echo = ac.createDelay(1)
  echo.delayTime.value = BEAT * 0.75
  const fb = ac.createGain()
  fb.gain.value = 0.28
  echo.connect(fb).connect(echo)
  tone.connect(master)
  tone.connect(echo)
  echo.connect(master)
  master.connect(dest)

  const nodes: AudioScheduledSourceNode[] = []
  for (const n of notes) {
    const start = t0 + n.t, end = start + n.d
    const g = ac.createGain()
    g.connect(tone)
    const osc = (type: OscillatorType, f: number, detune = 0) => {
      const o = ac.createOscillator()
      o.type = type
      o.frequency.value = f
      o.detune.value = detune
      o.connect(g)
      o.start(start)
      o.stop(end + 0.05)
      nodes.push(o)
    }
    g.gain.setValueAtTime(0, start)
    if (n.voice === 'drone' || n.voice === 'pad') {
      // Slow swell in and out.
      const att = n.voice === 'drone' ? 3 : 1.2
      g.gain.linearRampToValueAtTime(n.v, start + Math.min(att, n.d / 2))
      g.gain.setValueAtTime(n.v, Math.max(start + Math.min(att, n.d / 2), end - 1))
      g.gain.linearRampToValueAtTime(0, end)
      osc('sine', n.f)
      osc('triangle', n.f, n.voice === 'pad' ? 6 : -4)
    } else {
      // Plucks and bells: quick attack, long natural decay.
      g.gain.linearRampToValueAtTime(n.v, start + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, end)
      if (n.voice === 'pluck') {
        osc('triangle', n.f)
        osc('sine', n.f * 2, 3)
      } else {
        osc('sine', n.f)
        osc('sine', n.f * 2.76)
      }
    }
  }
  return () => {
    for (const o of nodes) {
      try {
        o.stop()
      } catch {
        /* already stopped */
      }
    }
    master.disconnect()
  }
}
