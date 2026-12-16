# ЭЕШ Ep2: take voice clips made on elevenlabs.io (01.mp3 ... 13.mp3, 08a + 08b), put them in public/voice2/
# and get word timings from ElevenLabs forced alignment (falls back to an even split if alignment is unavailable).
# Usage: python3 voice2_import.py /path/to/clips
import json, os, subprocess, sys, uuid, urllib.request
from voice2 import LINES, GAP, OUT, dur

def align(path, text):
    b = uuid.uuid4().hex; body = b''
    for name, val, fn in (('file', open(path, 'rb').read(), os.path.basename(path)), ('text', text.encode(), None)):
        body += f'--{b}\r\nContent-Disposition: form-data; name="{name}"'.encode() + (f'; filename="{fn}"\r\nContent-Type: audio/mpeg'.encode() if fn else b'') + b'\r\n\r\n' + val + b'\r\n'
    body += f'--{b}--\r\n'.encode()
    req = urllib.request.Request('https://api.elevenlabs.io/v1/forced-alignment', data=body, headers={'Content-Type': f'multipart/form-data; boundary={b}'}, method='POST')
    with urllib.request.urlopen(req, timeout=120) as r: return [[w['start'], w['end']] for w in json.load(r)['words'] if w['text'].strip()]

def even(path, text):  # fallback: spread words by length over the clip, trimming 0.1 s each side
    ws = text.split(); L = sum(len(w) + 1 for w in ws); d = dur(path) - 0.2; t = 0.1; out = []
    for w in ws: s = (len(w) + 1) / L * d; out.append([t, t + s * 0.85]); t += s
    return out

def main(src):
    os.makedirs(OUT, exist_ok=True); timing = {}; ok = True
    for n, parts in LINES.items():
        files = [os.path.join(src, f'{n:02d}.mp3')] if len(parts) == 1 else [os.path.join(src, f'{n:02d}{c}.mp3') for c in 'ab']
        off, entry, caps = 0.0, {}, []
        for f, (who, text, cap) in zip(files, parts):
            try: ws = align(f, text)
            except Exception as e:
                if ok: print('alignment unavailable, using even split:', e); ok = False
                ws = even(f, text)
            ws = [[a + off, b + off] for a, b in ws]; entry.setdefault(who, []).extend(ws)
            k = 0
            for chunk in cap.split(' / '): caps.append(round(ws[min(k, len(ws) - 1)][0], 3)); k += len(chunk.split())
            off += dur(f) + GAP
        dst = os.path.join(OUT, f'{n:02d}.mp3')
        if len(files) == 1: subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', files[0], '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)
        else: subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', files[0], '-i', files[1], '-filter_complex', f'[0:a]aresample=44100,apad=pad_dur={GAP}[a];[1:a]aresample=44100[b];[a][b]concat=n=2:v=0:a=1', '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)
        entry = {w: [[round(a, 3), round(b, 3)] for a, b in v] for w, v in entry.items()}; entry['caps'] = caps
        timing[str(n)] = entry; print(n, f'{dur(dst):.2f}s', caps)
    json.dump(timing, open(os.path.join(OUT, 'timings.json'), 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main(sys.argv[1])
