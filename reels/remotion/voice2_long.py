# ЭЕШ Ep2 voiceover on the ElevenLabs free plan: free built-in voices only, and they need context to speak Mongolian well.
# So each speaker's lines are read in ONE long take, then cut into per-scene clips by the character timestamps.
# Usage: EL_TEM=<voice id> EL_MOM=<voice id> python3 voice2_long.py
import json, os, subprocess, base64, urllib.request
import voice2
from voice2 import GAP, OUT, dur
LINES = {'b': voice2.LINES_B, '3': voice2.LINES_3}.get(os.environ.get('EL_SET', ''), voice2.LINES)

MOM_EXTRA = 'Ээж нь чамайг их санаж байна шүү, миний хүү.'  # extra context so the voice stays in Mongolian; cut away

def take(vid, text, path):
    body = {'text': text, 'model_id': os.environ.get('EL_MODEL', 'eleven_v3'), 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.8}}
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_128', data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
    r = json.load(urllib.request.urlopen(req, timeout=300)); open(path, 'wb').write(base64.b64decode(r['audio_base64']))
    a = r['alignment']; return a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']

def cut(src, a, b, dst):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', src, '-af', 'afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse', '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)

def main():
    os.makedirs(OUT, exist_ok=True)
    pieces = {'tem': [], 'mom': []}  # (scene, part index, text, caption)
    for n, parts in LINES.items():
        for j, (who, text, cap) in enumerate(parts): pieces[who].append((n, j, text, cap))
    clips = {}
    for who, items in pieces.items():
        full, spans = '', []
        for it in items: s = len(full) + (1 if full else 0); full = (full + ' ' if full else '') + it[2]; spans.append((s, len(full)))
        if who == 'mom': full += ' ' + MOM_EXTRA
        long = os.path.join(OUT, f'long_{who}.mp3'); ch, st, en = take(os.environ['EL_' + who.upper()], full, long)
        for (n, j, text, cap), (a, b) in zip(items, spans):
            t0 = max(0, st[a] - 0.06); nxt = st[b + 1] if b + 1 < len(st) else en[-1] + 0.3; t1 = min(nxt - 0.02, en[b - 1] + 0.35)
            p = os.path.join(OUT, f'{n:02d}_{j}.mp3'); cut(long, t0, t1, p)
            words, cur = [], None
            for c, s, e in zip(ch[a:b], st[a:b], en[a:b]):
                if c.isspace():
                    if cur: words.append(cur); cur = None
                elif cur: cur[1] = e - t0
                else: cur = [s - t0, e - t0]
            if cur: words.append(cur)
            clips[(n, j)] = (p, words, who, cap)
        os.remove(long)
    timing = {}
    for n, parts in LINES.items():
        off, entry, caps, files = 0.0, {}, [], []
        for j in range(len(parts)):
            p, words, who, cap = clips[(n, j)]; ws = [[a + off, b + off] for a, b in words]; entry.setdefault(who, []).extend(ws)
            k = 0
            for chunk in cap.split(' / '): caps.append(round(ws[min(k, len(ws) - 1)][0], 3)); k += len(chunk.split())
            files.append(p); off += dur(p) + GAP
        dst = os.path.join(OUT, f'{n:02d}.mp3')
        if len(files) == 1: os.replace(files[0], dst)
        else:
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', files[0], '-i', files[1], '-filter_complex', f'[0:a]apad=pad_dur={GAP}[a];[a][1:a]concat=n=2:v=0:a=1', '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)
            for f in files: os.remove(f)
        timing[str(n)] = {**{w: [[round(a, 3), round(b, 3)] for a, b in v] for w, v in entry.items()}, 'caps': caps}
        print(n, f'{dur(dst):.2f}s', caps)
    json.dump(timing, open(os.path.join(OUT, 'timings.json'), 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main()
