# ЭЕШ Ep2 voiceover: ElevenLabs TTS with word timings -> public/voice2/NN.mp3 + public/voice2/timings.json.
# The API key comes from the environment's network secret (added to requests to api.elevenlabs.io by the proxy).
# Usage: python3 voice2.py [scene numbers...]   (no numbers = all 13)
import json, os, re, subprocess, sys, urllib.request, base64

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('EL_OUT') or os.path.join(ROOT, 'public', 'voice2')
API = 'https://api.elevenlabs.io'
MODEL = os.environ.get('EL_MODEL', 'eleven_v3')
VOICES = {'tem': 'Bilguun - Calm', 'mom': 'Ariunaa'}
SET = {'stability': 0.5, 'similarity_boost': 0.8}

# scene: (who, tts text, caption with " / " breaks). Scene 8 is two speakers in one file.
LINES = {
    1: [('tem', 'Өмнөх ангид чи эешдээ унасан. Найзууд чинь бүгд тэнцсэн.', 'Өмнөх ангид / чи ЭЕШ-дээ унасан. / Найзууд чинь / бүгд тэнцсэн.')],
    2: [('tem', 'Та нар А гэж сонголоо. Тэгэхээр чи хэлний бэлтгэлд гадаад явна.', 'Та нар / А гэж сонголоо. / Тэгэхээр чи / хэлний бэлтгэлд / гадаад явна.')],
    3: [('tem', 'Гэхдээ мөнгө хаанаас? Аав чинь банкнаас зээл авлаа. Байраа барьцаалж байж.', 'Гэхдээ / мөнгө хаанаас? / Аав чинь / банкнаас / зээл авлаа. / Байраа / барьцаалж байж.')],
    4: [('tem', 'Онгоцны тийз, сургалтын төлбөр, бүгд тэр зээлээр.', 'Онгоцны тийз, / сургалтын төлбөр, / бүгд тэр зээлээр.'), ('mom', 'Хүү минь, хоолоо цагт нь идээрэй.', 'Хүү минь, / хоолоо цагт нь / идээрэй.')],
    5: [('tem', 'Чи анх удаа онгоцонд суулаа. Ганцаараа.', 'Чи анх удаа / онгоцонд суулаа. / Ганцаараа.')],
    6: [('tem', 'Арван найман настай. Танихгүй хот, танихгүй хэл. Нэг ч найзгүй.', 'Арван найман / настай. / Танихгүй хот, / танихгүй хэл. / Нэг ч найзгүй.')],
    7: [('tem', 'Өдөр нь хэлний сургууль. Багш юу яриад байгааг чи огт ойлгосонгүй.', 'Өдөр нь / хэлний сургууль. / Багш юу / яриад байгааг / чи огт / ойлгосонгүй.')],
    8: [('tem', 'Шөнө нь ресторанд аяга угаана. Цалин чинь байрны мөнгөнд л хүрнэ.', 'Шөнө нь / ресторанд / аяга угаана. / Цалин чинь / байрны мөнгөнд / л хүрнэ.')],
    9: [('tem', 'Тэгтэл... Хагарсан аяганы мөнгийг эзэн чинь цалингаас чинь хаслаа.', 'Тэгтэл... / Хагарсан / аяганы мөнгийг / эзэн чинь / цалингаас чинь / хаслаа.')],
    10: [('tem', 'Сар бүр аавын чинь мессеж ирнэ. Зээлийн төлбөрөө дахиад төллөө гэж.', 'Сар бүр / аавын чинь / мессеж ирнэ. / Зээлийн төлбөрөө / дахиад төллөө гэж.')],
    11: [('mom', 'Хүү минь, гайгүй байна уу? Хоолоо идэж байна уу?', 'Хүү минь, / гайгүй байна уу? / Хоолоо идэж / байна уу?'), ('tem', 'Гайгүй ээ, ээж ээ. Бүх юм сайхан.', 'Гайгүй ээ, / ээж ээ. / Бүх юм сайхан.')],
    12: [('tem', 'Нэг жил өнгөрлөө. Хэл чинь орж, багш чинь чамайг магтдаг боллоо.', 'Нэг жил / өнгөрлөө. / Хэл чинь орж, / багш чинь / чамайг магтдаг / боллоо.')],
    13: [('tem', 'Гэвч орой бүр найзуудынхаа стори харна. Тэд гэртээ, ээжийнхээ хоолыг идэж байна.', 'Гэвч орой бүр / найзуудынхаа / стори харна. / Тэд гэртээ, / ээжийнхээ хоолыг / идэж байна.')],
    14: [('tem', 'Одоо сонголт чинь. Гэртээ буцах уу? Энд үлдэж сурах уу?', 'Одоо / сонголт чинь. / Гэртээ / буцах уу? / Энд үлдэж / сурах уу?')],
    15: [('tem', 'А бол ээжийнхээ хажууд. Гэхдээ зээл дуусаагүй. Б бол диплом авна. Гэхдээ ганцаараа.', 'А бол / ээжийнхээ хажууд. / Гэхдээ зээл / дуусаагүй. / Б бол / диплом авна. / Гэхдээ / ганцаараа.')],
    16: [('tem', 'Ван ин три эм. Чи бол Тэмүүлэн. А юу, Б юу? Коммент бич.', 'Ван ин три эм. / Чи бол Тэмүүлэн. / А юу, Б юу? / Коммент бич.')],
}
GAP = 0.3  # seconds between two speakers in one scene

def call(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None, headers={'Content-Type': 'application/json'}, method='POST' if body else 'GET')
    with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)

def voice_ids():
    if os.environ.get('EL_TEM') and os.environ.get('EL_MOM'): return {'tem': os.environ['EL_TEM'], 'mom': os.environ['EL_MOM']}
    mine = call('/v1/voices')['voices']; ids = {}
    for who, name in VOICES.items():
        hit = [v for v in mine if v['name'].strip().lower() == name.lower()] or [v for v in mine if v['name'].lower().startswith(name.split(' ')[0].lower())]
        if not hit:
            shared = call('/v1/shared-voices?page_size=20&search=' + urllib.parse.quote(name.split(' ')[0]))['voices']
            hit = [{'voice_id': v['voice_id'], 'name': v['name']} for v in shared if v['name'].lower().startswith(name.split(' ')[0].lower())]
        if not hit: sys.exit(f'voice not found: {name}')
        ids[who] = hit[0]['voice_id']; print(who, '->', hit[0]['name'], hit[0]['voice_id'])
    return ids

def words_from(al, offset):
    chars, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    out, cur = [], None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            if cur: out.append(cur); cur = None
        elif cur: cur[1] = e + offset
        else: cur = [s + offset, e + offset]
    if cur: out.append(cur)
    return out

def tts(vid, text, path):
    r = call(f'/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_128', {'text': text, 'model_id': MODEL, 'voice_settings': SET})
    open(path, 'wb').write(base64.b64decode(r['audio_base64']))
    return r.get('normalized_alignment') or r['alignment']

def dur(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]).decode())

import urllib.parse
def main():
    os.makedirs(OUT, exist_ok=True)
    want = [int(a) for a in sys.argv[1:]] or list(LINES)
    tf = os.path.join(OUT, 'timings.json'); timing = json.load(open(tf)) if os.path.exists(tf) else {}
    ids = voice_ids()
    for n in want:
        parts, off, entry, caps = [], 0.0, {}, []
        for j, (who, text, cap) in enumerate(LINES[n]):
            p = os.path.join(OUT, f'{n:02d}_{j}.mp3'); al = tts(ids[who], text, p)
            ws = words_from(al, off); entry.setdefault(who, []).extend(ws)
            k = 0
            for chunk in cap.split(' / '): caps.append(round(ws[min(k, len(ws) - 1)][0], 3)); k += len(chunk.split())
            parts.append(p); off += dur(p) + GAP
        dst = os.path.join(OUT, f'{n:02d}.mp3')
        if len(parts) == 1: os.replace(parts[0], dst)
        else:
            sil = os.path.join(OUT, 'gap.mp3'); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r=44100:cl=mono', '-t', str(GAP), '-c:a', 'libmp3lame', '-b:a', '128k', sil], check=True)
            seq = []; [seq.extend([p, sil]) for p in parts]; seq = seq[:-1]
            inputs = sum([['-i', p] for p in seq], [])
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', ''.join(f'[{i}:a]' for i in range(len(seq))) + f'concat=n={len(seq)}:v=0:a=1', '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)
            for p in parts + [sil]: os.remove(p)
        entry = {w: [[round(a, 3), round(b, 3)] for a, b in v] for w, v in entry.items()}; entry['caps'] = caps
        timing[str(n)] = entry; print(n, f'{dur(dst):.2f}s', caps)
    json.dump(timing, open(tf, 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main()

# Episode 2, path Б (retake year). Scenes 1 and 16 reuse the path А clips (same words).
LINES_B = {
    2: [('tem', 'Та нар Б гэж сонголоо. Тэгэхээр чи үлдэж, дахин эеш өгнө.', 'Та нар / Б гэж сонголоо. / Тэгэхээр чи үлдэж, / дахин ЭЕШ өгнө.')],
    3: [('tem', 'Найзууд чинь их сургуульд орлоо. Чи гэртээ үлдлээ.', 'Найзууд чинь / их сургуульд / орлоо. / Чи гэртээ / үлдлээ.')],
    4: [('tem', 'Давтлагын мөнгөний төлөө аав чинь шөнө такси барина.', 'Давтлагын / мөнгөний төлөө / аав чинь / шөнө / такси барина.')],
    5: [('mom', 'Хүү минь, цайгаа уучих. Ээж нь чамд итгэж байна.', 'Хүү минь, / цайгаа уучих. / Ээж нь / чамд итгэж байна.')],
    6: [('tem', 'Өглөө зургаад босно. Тест, тест, тест.', 'Өглөө / зургаад босно. / Тест, / тест, / тест.')],
    7: [('tem', 'Эхний сорил... Дахиад муу.', 'Эхний сорил... / Дахиад муу.')],
    8: [('tem', 'Найзууд чинь дуудна. Чи утсаа хөмөрнө.', 'Найзууд чинь / дуудна. / Чи утсаа / хөмөрнө.')],
    9: [('tem', 'Шөнө хоёр цаг. Чи номон дээрээ унтчихна.', 'Шөнө / хоёр цаг. / Чи номон дээрээ / унтчихна.')],
    10: [('tem', 'Гэхдээ сар бүр оноо чинь өснө.', 'Гэхдээ / сар бүр / оноо чинь / өснө.')],
    11: [('tem', 'Дахиад эешийн өдөр. Яг тэр анги, яг тэр суудал.', 'Дахиад / ЭЕШ-ийн өдөр. / Яг тэр анги, / яг тэр суудал.')],
    12: [('tem', 'Хариу гарлаа. Чи... тэнцлээ!', 'Хариу гарлаа. / Чи... / тэнцлээ!'), ('mom', 'Хүү минь! Тэнцсэн юм уу!', 'Хүү минь! / Тэнцсэн юм уу!')],
    13: [('tem', 'Гэхдээ аав чинь эмч бол гэнэ. Чи харин тоглоом хийхийг хүснэ.', 'Гэхдээ / аав чинь / эмч бол гэнэ. / Чи харин / тоглоом хийхийг / хүснэ.')],
    14: [('tem', 'Өөрийн хүсэл үү? Аавын хүсэл үү?', 'Өөрийн / хүсэл үү? / Аавын / хүсэл үү?')],
    15: [('tem', 'А бол хүссэнээ сурна. Гэхдээ аав чинь дуугүй. Б бол аав чинь бахархана. Гэхдээ чи өөрөө?', 'А бол / хүссэнээ сурна. / Гэхдээ / аав чинь дуугүй. / Б бол / аав чинь / бахархана. / Гэхдээ / чи өөрөө?')],
}

# Ep3: path Б of Ep2 ("Энд үлдэх"), he stays abroad for the diploma. Scene 2 (shout-out), 16 (end) and the like/follow line reuse voice2b clips.
LINES_3 = {
    1: [('tem', 'Өмнөх ангид чи Солонгост ганцаараа хэл сурсан. Та нар Б гэж сонголоо. Чи үлдэнэ.', 'Өмнөх ангид / чи Солонгост / ганцаараа / хэл сурсан. / Та нар / Б гэж сонголоо. / Чи үлдэнэ.')],
    3: [('tem', 'Их сургуулийн шалгалт. Хариу ирлээ. Чи тэнцлээ!', 'Их сургуулийн / шалгалт. / Хариу ирлээ. / Чи тэнцлээ!')],
    4: [('tem', 'Гэхдээ төлбөр нь хэлний сургуулиас хэд дахин үнэтэй.', 'Гэхдээ / төлбөр нь / хэлний сургуулиас / хэд дахин / үнэтэй.')],
    5: [('tem', 'Аав чинь зээлээ дахиад сунгалаа.', 'Аав чинь / зээлээ / дахиад сунгалаа.')],
    6: [('tem', 'Өдөр нь лекц. Шөнө нь агуулахад ачаа зөөнө.', 'Өдөр нь / лекц. / Шөнө нь / агуулахад / ачаа зөөнө.')],
    7: [('tem', 'Цагаан сар ирлээ. Найзууд чинь гэртээ бууз идэж байна. Чи ганцаараа.', 'Цагаан сар / ирлээ. / Найзууд чинь / гэртээ / бууз идэж байна. / Чи ганцаараа.')],
    8: [('mom', 'Хүү минь, энэ жил ч ирэхгүй юу?', 'Хүү минь, / энэ жил ч / ирэхгүй юу?'), ('tem', 'Дараа жил ирнэ ээ, ээж ээ.', 'Дараа жил / ирнэ ээ, / ээж ээ.')],
    9: [('tem', 'Жил жилээр өнгөрлөө. Өдөр сурч, шөнө ажилласаар чи ангидаа хамгийн сайн нь боллоо.', 'Жил жилээр / өнгөрлөө. / Өдөр сурч, / шөнө ажилласаар / чи ангидаа / хамгийн сайн нь / боллоо.')],
    17: [('tem', 'Дөрвөн жилийн дараа... Чи бакалаврын дипломоо гартаа авлаа!', 'Дөрвөн жилийн / дараа... / Чи бакалаврын / дипломоо / гартаа авлаа!')],
    10: [('mom', 'Хүү минь... Аав чинь эмнэлэгт хэвтлээ.', 'Хүү минь... / Аав чинь / эмнэлэгт / хэвтлээ.')],
    11: [('tem', 'Тийзний мөнгө чамд алга. Чи долоо хоног шөнөжин ажиллалаа.', 'Тийзний мөнгө / чамд алга. / Чи долоо хоног / шөнөжин / ажиллалаа.')],
    12: [('tem', 'Аав чинь юу ч хэлсэнгүй. Зүгээр л гарыг чинь атгалаа.', 'Аав чинь / юу ч хэлсэнгүй. / Зүгээр л / гарыг чинь / атгалаа.')],
    13: [('tem', 'Аав чинь эдгэрлээ. Одоо чи хаана ажиллах вэ?', 'Аав чинь / эдгэрлээ. / Одоо чи / хаана / ажиллах вэ?')],
    14: [('tem', 'Солонгост үлдэж ажиллах уу? Монголдоо буцаж ажиллах уу?', 'Солонгост / үлдэж ажиллах уу? / Монголдоо / буцаж ажиллах уу?')],
    15: [('tem', 'А бол Солонгост ажилд орно. Цалин сайн, гэхдээ гэрээсээ хол. Б бол Монголдоо ажилд орно. Гэр бүлийнхэндээ ойр, гэхдээ бүгдийг шинээр эхэлнэ.', 'А бол / Солонгост / ажилд орно. / Цалин сайн, / гэхдээ гэрээсээ хол. / Б бол / Монголдоо / ажилд орно. / Гэр бүлийнхэндээ ойр, / гэхдээ бүгдийг / шинээр эхэлнэ.')],
}
