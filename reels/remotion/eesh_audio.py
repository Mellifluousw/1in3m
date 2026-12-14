# Original music + SFX for the ЭЕШ reel, synthesized from scratch (no samples, no third-party audio).
# Writes public/eesh/{music1,music2,click,tick,hit,pop,whoosh}.wav at 44.1 kHz.
import numpy as np, wave, os
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public', 'eesh')
rng = np.random.default_rng(7)

def save(name, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.9
    if x.ndim == 1: x = np.stack([x, x], 1)
    with wave.open(os.path.join(OUT, name), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())

def env(n, a=0.01, r=0.3):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / r)
def note(f, dur, kind='pluck', vol=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'pluck':  # soft piano-ish: a few harmonics, fast decay
        s = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 for k in (1, 2, 3, 4)) * env(n, 0.005, 0.55)
    else:  # warm pad: detuned saws softened
        s = sum(np.sin(2 * np.pi * f * d * t + np.sin(2 * np.pi * 0.2 * t)) for d in (0.997, 1.0, 1.003)) / 3
        s *= np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.8)
    return s * vol
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def reverb(x, mix=0.25):
    y = x.copy()
    for d, g in ((0.031, .5), (0.047, .42), (0.071, .35), (0.113, .28), (0.173, .2)):
        k = int(d * SR); y[k:] += x[:-k] * g
    return x * (1 - mix) + y * mix
def track(seconds, chords, bpm, mel, pad_vol=0.35, pl_vol=0.5):
    n = int(seconds * SR); x = np.zeros(n); beat = 60 / bpm; bar = beat * 4
    for i in range(int(seconds / bar) + 1):
        root = chords[i % len(chords)]; s = int(i * bar * SR)
        for m in (root, root + 7, root + 12, root + (3 if i % 2 else 4) + 12):
            p = note(hz(m), bar + 0.8, 'pad', pad_vol / 4); e = min(n, s + len(p)); x[s:e] += p[:e - s]
        for j, step in enumerate(mel):
            if step is None: continue
            p = note(hz(root + 24 + step), 1.2, 'pluck', pl_vol); st = int((i * bar + j * beat / 2) * SR); e = min(n, st + len(p))
            if st < n: x[st:e] += p[:e - st]
    return reverb(x * np.minimum(1, np.arange(n) / SR / 0.5) * np.minimum(1, (seconds - np.arange(n) / SR) / 1.2))

# part 1 (birth → exam): warm and light, a little tense at the end
save('music1.wav', track(22, [48, 55, 57, 53], 96, [0, None, 7, None, 4, None, 7, 12]))
# part 2 (after the FAIL → end): slower, minor, then opening up; neither hopeful nor sad
save('music2.wav', track(45, [45, 41, 48, 43], 78, [0, None, None, 3, 7, None, 10, None], pad_vol=0.4, pl_vol=0.42))

t = lambda d: np.arange(int(d * SR)) / SR
c = t(0.06); save('click.wav', np.sin(2 * np.pi * 2400 * c) * np.exp(-c / 0.006) + rng.normal(0, 1, len(c)) * np.exp(-c / 0.003) * 0.5)
c = t(0.08); save('tick.wav', (np.sin(2 * np.pi * 3200 * c) + 0.6 * np.sin(2 * np.pi * 5100 * c)) * np.exp(-c / 0.008))
c = t(2.2); boom = np.sin(2 * np.pi * (48 + 60 * np.exp(-c / 0.08)) * c) * np.exp(-c / 0.5); noise = rng.normal(0, 1, len(c)) * np.exp(-c / 0.04)
save('hit.wav', reverb(boom + 0.35 * noise, 0.4))
c = t(0.25); save('pop.wav', np.sin(2 * np.pi * (300 + 900 * c / 0.25) * c) * np.exp(-c / 0.06))
c = t(0.5); w = rng.normal(0, 1, len(c)); w = np.convolve(w, np.ones(40) / 40, 'same'); save('whoosh.wav', w * np.sin(np.pi * c / 0.5) ** 2)
print('ok')
