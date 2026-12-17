# Ep3 voiceover with OmniVoice (k2-fsa, runs locally on CPU; the engine behind VoiceStudio), cloning the Ep2 voices from
# our own Ep2 clips so the episodes sound the same. Word timings come from ElevenLabs speech-to-text (scribe), which also
# checks each take: a take that reads back badly is made again (up to TRIES times) and the closest one is kept.
# Usage (in a venv with `pip install omnivoice`): python voice_omni.py [scene numbers...]
# Needs huggingface.co + us.aws.cdn.hf.co for the first model download (set HF_HUB_DISABLE_XET=1).
import json, os, sys, subprocess, difflib, torch, soundfile as sf
from omnivoice import OmniVoice
from voice2 import LINES_3, GAP, dur

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'public', 'voice3')
REF = {  # voice -> (reference clip, its exact words)
    'tem': (os.path.join(ROOT, 'public/voice2b/02.mp3'), 'Та нар Б гэж сонголоо. Тэгэхээр чи үлдэж, дахин эеш өгнө.'),
    'mom': (os.path.join(ROOT, 'public/voice2b/05.mp3'), 'Хүү минь, цайгаа уучих. Ээж нь чамд итгэж байна.'),
}
TRIES, GOOD = 3, 0.9
norm = lambda s: ''.join(c for c in s.lower() if c.isalpha())

def stt(path):
    d = json.loads(subprocess.check_output(['curl', '-sS', '-X', 'POST', 'https://api.elevenlabs.io/v1/speech-to-text', '-F', 'model_id=scribe_v1', '-F', 'language_code=mon', '-F', f'file=@{path}']))
    return d.get('text', ''), [[w['start'], w['end']] for w in d.get('words', []) if w.get('type') == 'word']

def main():
    torch.set_num_threads(os.cpu_count() or 4)
    m = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32)
    prompts = {w: m.create_voice_clone_prompt(ref_audio=a, ref_text=t) for w, (a, t) in REF.items()}
    os.makedirs(OUT, exist_ok=True)
    tp = os.path.join(OUT, 'timings.json'); timing = json.load(open(tp)) if os.path.exists(tp) else {}
    only = {int(a) for a in sys.argv[1:]}
    for n, parts in LINES_3.items():
        if only and n not in only: continue
        files, entry, caps, off = [], {}, [], 0.0
        for j, (who, text, cap) in enumerate(parts):
            best = None
            for k in range(TRIES):
                wav = m.generate(text=text, language='Mongolian', voice_clone_prompt=prompts[who])[0]
                p = os.path.join(OUT, f'_{n:02d}_{j}_{k}.mp3'); sf.write('/tmp/_omni.wav', wav, 24000)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_omni.wav', '-c:a', 'libmp3lame', '-b:a', '160k', p], check=True)
                got, words = stt(p); score = difflib.SequenceMatcher(None, norm(text), norm(got)).ratio()
                print(n, j, k, round(score, 2), got, flush=True)
                if not best or score > best[0]: best = (score, p, words)
                if score >= GOOD and len(words) == len(text.split()): break
            score, p, words = best
            # caption chunk starts: the word that begins each chunk (falls back to an even spread if word counts differ)
            nw = len(text.split()); ws = words if len(words) == nw else [[i * dur(p) / nw, (i + 0.8) * dur(p) / nw] for i in range(nw)]
            ws = [[a + off, b + off] for a, b in ws]; entry.setdefault(who, []).extend(ws)
            c = 0
            for chunk in cap.split(' / '): caps.append(round(ws[min(c, len(ws) - 1)][0], 3)); c += len(chunk.split())
            files.append(p); off += dur(p) + GAP
        dst = os.path.join(OUT, f'{n:02d}.mp3')
        if len(files) == 1: os.replace(files[0], dst)
        else: subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', files[0], '-i', files[1], '-filter_complex', f'[0:a]apad=pad_dur={GAP}[a];[a][1:a]concat=n=2:v=0:a=1', '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)
        for f in os.listdir(OUT):
            if f.startswith(f'_{n:02d}_'): os.remove(os.path.join(OUT, f))
        timing[str(n)] = {**{w: [[round(a, 3), round(b, 3)] for a, b in v] for w, v in entry.items()}, 'caps': caps}
        json.dump(timing, open(tp, 'w'), ensure_ascii=False, indent=1)
        print('scene', n, f'{dur(dst):.2f}s', flush=True)

if __name__ == '__main__': main()
