import { playScore, score } from '../keepsake/music'

/** Soft music under the ending film: the same original, on-device piece as the keepsake film, seeded by the life. */
const KEY = '1in3m.filmSound.v1'
const LENGTH = 240

export function soundOn(): boolean {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}
export function saveSound(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode */ }
}

/** Starts the music; returns a stop function that fades it out. Browsers that block audio until a tap get resumed on the next tap or key. */
export function startFilmMusic(seed: string): () => void {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return () => {}
  let ac: AudioContext
  try { ac = new AC() } catch { return () => {} }
  const out = ac.createGain()
  out.gain.value = 0.55
  out.connect(ac.destination)
  const stopScore = playScore(ac, out, score(seed, LENGTH), LENGTH)
  const wake = () => { if (ac.state === 'suspended') void ac.resume() }
  window.addEventListener('pointerdown', wake)
  window.addEventListener('keydown', wake)
  let done = false
  return () => {
    if (done) return
    done = true
    window.removeEventListener('pointerdown', wake)
    window.removeEventListener('keydown', wake)
    const t = ac.currentTime
    out.gain.cancelScheduledValues(t)
    out.gain.setValueAtTime(out.gain.value, t)
    out.gain.linearRampToValueAtTime(0, t + 1.2)
    setTimeout(() => { stopScore(); void ac.close() }, 1300)
  }
}
