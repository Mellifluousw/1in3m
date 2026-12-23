// ЭЕШ Reel, Episode 2 (path A: abroad). 13 scenes, 1080x1920, 30 fps, about 57 s. Same look, captions and sound as Ep1 (Eesh.tsx).
// Voice: public/voice2/NN.mp3 (+ public/voice2/timings.json with ElevenLabs word timings). Without them the planned times are used.
import React from 'react'
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, CalculateMetadataFunction } from 'remotion'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
import { FPS, FONT, SAFE_CX, OUTLINE, World, Flash, Fail, EndCard, useFonts, fx, At, clamp01 } from './Eesh'
// @ts-expect-error plain JS scenes
import { S6 } from './scenes.js'
// @ts-expect-error plain JS scenes
import { E2, E3, E4, E5, E6, E7, E8, E8M, E9, E10, E11, E12A, E12B, EBANK, EPLANE, EBOSS, WORDS } from './scenes3.js'

type W = { stage: object; make: (st: unknown, dur: number, k?: number) => (t: number) => void }
// cap: on-screen caption, " / " marks a caption break. tts: what ElevenLabs reads ("эеш" so it is said as one word). pace < 1 = slow motion
type Scene = { id: string; design: number; secs: number; cap: string; tts: string; voice: 'tem' | 'mom' | 'both'; world?: W; pace?: number; tag?: string }
export const SCENES2: Scene[] = [
  { id: 'recap', secs: 4, design: 3.5, cap: "Өмнөх ангид / чи ЭЕШ-дээ унасан. / Найзууд чинь / бүгд тэнцсэн.", tts: "Өмнөх ангид чи эешдээ унасан. Найзууд чинь бүгд тэнцсэн.", voice: 'tem', world: S6, pace: 0.625, tag: "Өмнөх анги" },
  { id: 'vote', secs: 4, design: 3, cap: "Та нар / А гэж сонголоо. / Тэгэхээр чи / хэлний бэлтгэлд / гадаад явна.", tts: "Та нар А гэж сонголоо. Тэгэхээр чи хэлний бэлтгэлд гадаад явна.", voice: 'tem', world: E2, tag: "2-р анги" },
  { id: 'bank', secs: 4.5, design: 4, cap: "Гэхдээ / мөнгө хаанаас? / Аав чинь / банкнаас / зээл авлаа. / Байраа / барьцаалж байж.", tts: "Гэхдээ мөнгө хаанаас? Аав чинь банкнаас зээл авлаа. Байраа барьцаалж байж.", voice: 'tem', world: EBANK, tag: "Улаанбаатар · Банк" },
  { id: 'airport', secs: 6, design: 4.5, cap: "Онгоцны тийз, / сургалтын төлбөр, / бүгд тэр зээлээр. / Хүү минь, / хоолоо цагт нь / идээрэй.", tts: "Онгоцны тийз, сургалтын төлбөр, бүгд тэр зээлээр. | Хүү минь, хоолоо цагт нь идээрэй.", voice: 'both', world: E3, tag: "Улаанбаатар · Нисэх буудал" },
  { id: 'plane', secs: 4, design: 4, cap: "Чи анх удаа / онгоцонд суулаа. / Ганцаараа.", tts: "Чи анх удаа онгоцонд суулаа. Ганцаараа.", voice: 'tem', world: EPLANE },
  { id: 'rain', secs: 5, design: 4.4, cap: "Арван найман / настай. / Танихгүй хот, / танихгүй хэл. / Нэг ч найзгүй.", tts: "Арван найман настай. Танихгүй хот, танихгүй хэл. Нэг ч найзгүй.", voice: 'tem', world: E4, tag: "Гадаад · 1-р өдөр" },
  { id: 'class', secs: 5, design: 4, cap: "Өдөр нь / хэлний сургууль. / Багш юу / яриад байгааг / чи огт / ойлгосонгүй.", tts: "Өдөр нь хэлний сургууль. Багш юу яриад байгааг чи огт ойлгосонгүй.", voice: 'tem', world: E5, tag: "Хэлний сургууль" },
  { id: 'kitchen', secs: 5, design: 5, cap: "Шөнө нь / ресторанд / аяга угаана. / Цалин чинь / байрны мөнгөнд / л хүрнэ.", tts: "Шөнө нь ресторанд аяга угаана. Цалин чинь байрны мөнгөнд л хүрнэ.", voice: 'tem', world: E6, tag: "Ресторан · Шөнө" },
  { id: 'boss', secs: 4.5, design: 4, cap: "Тэгтэл... / Хагарсан / аяганы мөнгийг / эзэн чинь / цалингаас чинь / хаслаа.", tts: "Тэгтэл... Хагарсан аяганы мөнгийг эзэн чинь цалингаас чинь хаслаа.", voice: 'tem', world: EBOSS, tag: "Ресторан · Шөнө" },
  { id: 'msg', secs: 5, design: 4, cap: "Сар бүр / аавын чинь / мессеж ирнэ. / Зээлийн төлбөрөө / дахиад төллөө гэж.", tts: "Сар бүр аавын чинь мессеж ирнэ. Зээлийн төлбөрөө дахиад төллөө гэж.", voice: 'tem', world: E7, tag: "Дотуур байр" },
  { id: 'call', secs: 6, design: 5, cap: "Хүү минь, / гайгүй байна уу? / Хоолоо идэж / байна уу? / Гайгүй ээ, / ээж ээ. / Бүх юм сайхан.", tts: "Хүү минь, гайгүй байна уу? Хоолоо идэж байна уу? | Гайгүй ээ, ээж ээ. Бүх юм сайхан.", voice: 'both', world: E8, tag: "Ээжтэйгээ видео дуудлага" },
  { id: 'year', secs: 5, design: 4, cap: "Нэг жил / өнгөрлөө. / Хэл чинь орж, / багш чинь / чамайг магтдаг / боллоо.", tts: "Нэг жил өнгөрлөө. Хэл чинь орж, багш чинь чамайг магтдаг боллоо.", voice: 'tem', world: E9, tag: "1 жилийн дараа" },
  { id: 'stories', secs: 5.5, design: 4, cap: "Гэвч орой бүр / найзуудынхаа / стори харна. / Тэд гэртээ, / ээжийнхээ хоолыг / идэж байна.", tts: "Гэвч орой бүр найзуудынхаа стори харна. Тэд гэртээ, ээжийнхээ хоолыг идэж байна.", voice: 'tem', world: E10, tag: "Дотуур байр · Орой" },
  { id: 'choice', secs: 5, design: 5, cap: "Одоо / сонголт чинь. / Гэртээ / буцах уу? / Энд үлдэж / сурах уу?", tts: "Одоо сонголт чинь. Гэртээ буцах уу? Энд үлдэж сурах уу?", voice: 'tem', world: E11, tag: "Сонголт" },
  { id: 'split', secs: 6.5, design: 6, cap: "А бол / ээжийнхээ хажууд. / Гэхдээ зээл / дуусаагүй. / Б бол / диплом авна. / Гэхдээ / ганцаараа.", tts: "А бол ээжийнхээ хажууд. Гэхдээ зээл дуусаагүй. Б бол диплом авна. Гэхдээ ганцаараа.", voice: 'tem' },
  { id: 'end', secs: 5, design: 5, cap: "Ван ин три эм. / Чи бол Тэмүүлэн. / А юу, Б юу? / Коммент бич.", tts: "Ван ин три эм. Чи бол Тэмүүлэн. А юу, Б юу? Коммент бич.", voice: 'tem' },
]

// timings.json (real seconds, made by voice2.py): { "3": { "mom": [[s, e]...], "caps": [start of each caption chunk] }, ... }
type Timing = Record<string, { mom?: number[][]; tem?: number[][]; caps?: number[] }>
type Props = { durs: number[]; hasVoice: boolean[]; timing: Timing }
// how long each scene's animation was designed for (v1 timing); it stretches over the real (voice-fitted) length
const planned = SCENES2.map((s) => Math.round(s.secs * FPS))
export const EP2_LEN = planned.reduce((a, b) => a + b, 0)
export const ep2Defaults: Props = { durs: planned, hasVoice: SCENES2.map(() => false), timing: {} }
const vfile = (i: number) => staticFile(`voice2/${String(i + 1).padStart(2, '0')}.mp3`)

export const calcEp2: CalculateMetadataFunction<Props> = async () => {
  const got = await Promise.all(SCENES2.map(async (s, i) => {
    try { const sec = await getAudioDurationInSeconds(vfile(i)); return [Math.round(Math.max(sec + 0.35, s.secs) * FPS), true] as const } catch (_e) { return [Math.round(s.secs * FPS), false] as const }
  }))
  let timing: Timing = {}
  try { const r = await fetch(staticFile('voice2/timings.json')); if (r.ok) timing = await r.json() } catch (_e) { /* planned spans */ }
  const durs = got.map((g) => g[0])
  return { durationInFrames: durs.reduce((a, b) => a + b, 0), props: { durs, hasVoice: got.map((g) => g[1]), timing } }
}

// ------------------------------------------------------------ captions: the script's own breaks; timed by voice when timings exist, else by length
export const Caption2: React.FC<{ text: string; frames: number; starts?: number[] }> = ({ text, frames, starts }) => {
  const f = useCurrentFrame(), cs = text.split(' / ')
  let at: number[]
  if (starts && starts.length === cs.length) at = starts.map((s) => s * FPS)
  else { const w = cs.map((c) => c.length + 4), sum = w.reduce((a, b) => a + b, 0); let acc = 0; at = w.map((x) => { const a = acc; acc += x / sum * frames; return a }) }
  let i = 0; while (i < cs.length - 1 && f >= at[i + 1]) i++
  const pop = interpolate(f - at[i], [0, 4, 7], [0.7, 1.08, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' })
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - 395, width: 790, top: 1130, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ ...OUTLINE, fontSize: Math.min(78, 790 / (0.66 * cs[i].length)), whiteSpace: 'nowrap', lineHeight: 1.05, textAlign: 'center', transform: `scale(${pop})` }}>{cs[i]}</div>
    </div>
  )
}
export const T = (k: number) => useCurrentFrame() * k / FPS // planned seconds inside a scene
export const popAt = (t: number, at: number, len = 0.22) => interpolate(t - at, [0, len * 0.6, len], [0.4, 1.1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
export const Tag: React.FC<{ k: number; text: string; at?: number; color?: string }> = ({ k, text, at = 0.15, color = '#ffc928' }) => {
  const t = T(k)
  return <div style={{ position: 'absolute', left: 60, top: 260, padding: '10px 30px', borderRadius: 26, background: color, border: '6px solid #111', fontFamily: FONT, fontWeight: 900, fontSize: 64, color: '#111', transform: `scale(${popAt(t, at)}) rotate(-4deg)`, opacity: t > at ? 1 : 0 }}>{text}</div>
}

// where and when: a small dark label just above the captions
export const Place: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(), o = interpolate(f, [4, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), x = interpolate(f, [4, 10], [-40, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <div style={{ position: 'absolute', left: 60 + x, top: 1040, opacity: o, padding: '10px 26px', borderRadius: 22, background: 'rgba(17,17,17,.72)', borderLeft: '10px solid #ffc928', fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#fff' }}>📍 {text}</div>
}

// impacts: the whole picture shakes on a hit; every scene opens with a quick punch-in
const HITS: Record<string, number[]> = { bank: [2.3], rain: [2.6], class: [2.2], kitchen: [4.27], boss: [0.15, 1.3] }
export const Impact: React.FC<{ k: number; hits: number[]; children: React.ReactNode }> = ({ k, hits, children }) => {
  const f = useCurrentFrame(), t = f * k / FPS
  let dx = 0, dy = 0
  for (const h of hits) { const u = t - h; if (u > 0 && u < 0.6) { const a = Math.exp(-u * 9) * 26; dx += a * Math.sin(u * 70); dy += a * Math.cos(u * 55) } }
  const sc = interpolate(f, [0, 7], [1.08, 1], { extrapolateRight: 'clamp' })
  return <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${sc})` }}>{children}</AbsoluteFill>
}
// bank: the loan contract with the flat as collateral; the stamp lands on it
const Contract: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), y = interpolate(t, [0.3, 0.6], [80, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), st = 2.3
  if (t < 0.3) return null
  return (
    <div style={{ position: 'absolute', left: 60, top: 250 + y, width: 470, padding: '26px 30px', background: '#fffdf6', borderRadius: 18, border: '5px solid #111', boxShadow: '0 16px 40px rgba(0,0,0,.4)', transform: 'rotate(-3deg)', fontFamily: FONT, fontWeight: 900, color: '#111' }}>
      <div style={{ fontSize: 44 }}>ЗЭЭЛИЙН ГЭРЭЭ</div>
      <div style={{ fontSize: 32, color: '#555', marginTop: 10 }}>Зээлдэгч: Аав</div>
      <div style={{ fontSize: 32, color: '#555' }}>Барьцаа: <span style={{ color: '#c8323c' }}>Байр 🏠</span></div>
      {t > st && <div style={{ position: 'absolute', right: 20, bottom: 14, padding: '6px 18px', border: '7px solid #c8323c', borderRadius: 14, color: '#c8323c', fontSize: 50, transform: `rotate(-14deg) scale(${popAt(t, st, 0.18)})` }}>БАТЛАВ</div>}
    </div>
  )
}
// boss: the pay slip gets a red stamp
const Docked: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), st = 2.6
  if (t < st) return null
  return <div style={{ position: 'absolute', left: SAFE_CX - 330, width: 660, top: 330, textAlign: 'center', padding: '14px 10px', border: '12px solid #e8392f', borderRadius: 24, background: 'rgba(17,17,17,.35)', ...OUTLINE, color: '#ff4b4b', fontSize: 78, transform: `rotate(-8deg) scale(${popAt(t, st, 0.2)})` }}>ЦАЛИНГААС ХАСАВ</div>
}

// 2: comment bubbles pile up, almost all "А"
export const Bubbles: React.FC<{ k: number; major?: string; big?: string }> = ({ k, major = 'А', big = 'Гадаад ✈' }) => {
  const t = T(k)
  const B = [[90, 300, 'M'], [520, 380, 'M'], [260, 520, 'M'], [600, 640, 'm'], [80, 760, 'M'], [430, 820, 'M'], [210, 980, 'M'], [620, 1000, 'M'], [380, 300, 'M'], [120, 1080, 'm'], [540, 520, 'M'], [330, 680, 'M']].map(([x, y, w]) => [x, y, w === 'M' ? major : major === 'А' ? 'Б' : 'А'] as const)
  return (
    <>
      {B.map(([x, y, l], i) => { const at = 0.1 + i * 0.13, s = popAt(t, at)
        return <div key={i} style={{ position: 'absolute', left: x, top: y, padding: '12px 26px', borderRadius: 30, background: '#fff', border: '5px solid #111', boxShadow: '0 8px 0 rgba(0,0,0,.35)', fontFamily: FONT, fontWeight: 900, fontSize: 58, color: l === 'А' ? '#2f7be0' : '#e8392f', transform: `scale(${s})`, opacity: t > at ? 1 : 0 }}>{l}</div> })}
      {t > 2 && <div style={{ position: 'absolute', left: SAFE_CX - 300, width: 600, top: 520, textAlign: 'center', ...OUTLINE, fontSize: 120, color: '#ffc928', transform: `scale(${popAt(t, 2)})` }}>{big}</div>}
    </>
  )
}

// 7: dad's message drops in from the top
export const Notice: React.FC<{ k: number; who?: string; text?: string; icon?: string }> = ({ k, who = 'Аав', text = 'Энэ сарын зээлийн төлбөрийг төллөө 👍', icon = '💬' }) => {
  const t = T(k), y = interpolate(t, [0.3, 0.55, 0.65], [-220, 20, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <div style={{ position: 'absolute', left: 40, width: 770, top: 250 + y, opacity: t > 0.3 ? 1 : 0, borderRadius: 40, background: 'rgba(245,246,250,.96)', boxShadow: '0 20px 60px rgba(0,0,0,.5)', padding: '26px 30px', display: 'flex', gap: 24, alignItems: 'center' }}>
      <div style={{ width: 96, height: 96, borderRadius: 24, background: '#22c08b', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54 }}>{icon}</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, color: '#111' }}>
        <div style={{ fontSize: 44 }}>{who}</div>
        <div style={{ fontSize: 40, color: '#333', lineHeight: 1.15 }}>{text}</div>
      </div>
    </div>
  )
}

// 8: mom on the video call, picture in picture; the last second cuts to her face full screen
export const Call: React.FC<{ k: number; dur: number }> = ({ k, dur }) => {
  const t = T(k), tw = WORDS[11]?.tem, full = t >= (tw ? tw[tw.length - 1][1] + 0.15 : 4.05)
  const style: React.CSSProperties = full ? { position: 'absolute', inset: 0 } : { position: 'absolute', left: 40, top: 250, width: 330, height: 586, borderRadius: 40, overflow: 'hidden', border: '8px solid #111', boxShadow: '0 20px 60px rgba(0,0,0,.5)' }
  return (
    <>
      <div style={style}><div style={full ? { position: 'absolute', inset: 0 } : { position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: 'scale(0.3056)', transformOrigin: '0 0' }}>
        <World world={E8M} dur={dur} k={k} />
      </div></div>
      {!full && <div style={{ position: 'absolute', left: 60, top: 760, fontFamily: FONT, fontWeight: 900, fontSize: 36, color: '#fff', WebkitTextStroke: '6px #111', paintOrder: 'stroke fill' }}>Ээж · {`00:0${Math.min(9, Math.floor(t))}`}</div>}
    </>
  )
}

// 9: language level bar climbs (a generic band, not a named test)
export const Level: React.FC<{ k: number; label?: string; from?: number; to?: number; lo?: number; hi?: number; fmt?: (v: number) => string }> = ({ k, label = 'Хэлний түвшин', from = 4, to = 6.5, lo = 3, hi = 7, fmt = (v) => v.toFixed(1) }) => {
  const t = T(k), v = interpolate(t, [0.3, 3.2], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), w = (v - lo) / (hi - lo)
  return (
    <div style={{ position: 'absolute', left: 60, width: 730, top: 260, padding: 24, borderRadius: 30, background: 'rgba(255,255,255,.95)', border: '6px solid #111' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: '#111' }}><span>{label}</span><span style={{ color: '#22a06b' }}>{fmt(v)}</span></div>
      <div style={{ marginTop: 16, height: 44, borderRadius: 22, background: '#e3e6ec', overflow: 'hidden' }}><div style={{ width: `${w * 100}%`, height: '100%', background: 'linear-gradient(90deg,#ffc928,#22c08b)' }} /></div>
    </div>
  )
}

// 10: friends' stories at home with their families (only on the phone)
// at: when each story opens, in design seconds
export const Stories: React.FC<{ k: number; items?: string[][]; plate?: boolean; at?: number[] }> = ({ k, items, plate = true, at = [0.2, 1.4, 2.6] }) => {
  const t = T(k), i = t >= at[2] ? 2 : t >= at[1] ? 1 : 0, rise = interpolate(t, [0.2, 0.5], [80, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const S = (items ?? [['Болд', 'Ээжийн бууз', '#ff9a5a', '#c2410c'], ['Сараа', 'Гэртээ ирлээ', '#ff7eb3', '#7c4dff'], ['Тэмүүжин', 'Ээжийн хоол', '#ffc928', '#e8392f']])[i]
  if (t < 0.2) return null
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - 170, top: 250 + rise, width: 340, height: 620, borderRadius: 54, background: '#111', padding: 14, boxShadow: '0 30px 80px rgba(0,0,0,.6)' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 42, overflow: 'hidden', background: `linear-gradient(170deg, ${S[2]} 0%, ${S[3]} 100%)` }}>
        <div style={{ position: 'absolute', top: 18, left: 16, right: 16, display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((j) => <div key={j} style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,.35)' }}><div style={{ width: `${(j < i ? 1 : clamp01((t - at[j]) / 1.2)) * 100}%`, height: 6, borderRadius: 3, background: '#fff' }} /></div>)}
        </div>
        <div style={{ position: 'absolute', top: 40, left: 18, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT, fontWeight: 900, fontSize: 30, color: '#fff' }}><div style={{ width: 54, height: 54, borderRadius: 27, background: '#2f7be0', border: '4px solid #fff' }} />{S[0]}</div>
        <div style={{ position: 'absolute', top: 170, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: '#fff', lineHeight: 1.1 }}>{S[1]}</div>
        {/* a table seen from above: a steaming plate of buuz */}
        {plate && <div style={{ position: 'absolute', bottom: 60, left: 40, width: 232, height: 232, borderRadius: 116, background: '#fff', boxShadow: '0 10px 0 rgba(0,0,0,.2)' }}>
          {Array.from({ length: 7 }, (_, j) => { const a = j / 7 * Math.PI * 2, r = j === 6 ? 0 : 66; return <div key={j} style={{ position: 'absolute', left: 116 - 30 + (j === 6 ? 0 : Math.cos(a) * r), top: 116 - 26 + (j === 6 ? 0 : Math.sin(a) * r), width: 60, height: 52, borderRadius: '50% 50% 44% 44%', background: '#f6ead2', border: '3px solid #d9c49c' }} /> })}
        </div>}
      </div>
    </div>
  )
}

export const Choice2: React.FC<{ k: number; a?: string; b?: string }> = ({ k, a = 'Гэртээ буцах 🏠', b = 'Энд үлдэх ✈' }) => {
  const t = T(k) * FPS
  const card = (i: number, letter: string, text: string, color: string) => {
    const at = 6 + i * 22, s = interpolate(t - at, [0, 6, 10], [0.6, 1.06, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), pick = Math.sin(t / 30 * 2.2) * (i ? -1 : 1) > 0.3
    return (
      <div key={i} style={{ position: 'absolute', left: 40, width: 770, top: 250 + i * 250, height: 210, borderRadius: 36, background: '#fff', border: `8px solid ${pick ? color : '#111'}`, boxShadow: `0 12px 0 #111${pick ? `, 0 0 50px ${color}` : ''}`, display: 'flex', alignItems: 'center', gap: 28, padding: '0 30px', transform: `scale(${s})`, opacity: t > at ? 1 : 0 }}>
        <div style={{ width: 130, height: 130, borderRadius: 30, background: color, color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{letter}</div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 56, lineHeight: 1.05, color: '#111' }}>{text}</div>
      </div>
    )
  }
  return <>{card(0, 'А', a, '#2f7be0')}{card(1, 'Б', b, '#e8392f')}</>
}

export const Split2: React.FC<{ dur: number; k: number; wa?: unknown; wb?: unknown }> = ({ dur, k, wa = E12A, wb = E12B }) => (
  <>
    <World world={wa as never} dur={dur} k={k} style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 50% 0 0)', filter: 'saturate(1.08)' }} />
    <World world={wb as never} dur={dur} k={k} style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 0 0 50%)', filter: 'saturate(1.08)' }} />
    <div style={{ position: 'absolute', left: 536, top: 0, width: 8, height: 1920, background: '#fff', boxShadow: '0 0 30px rgba(0,0,0,.6)' }} />
    {(['А', 'Б'] as const).map((l, i) => (
      <div key={l} style={{ position: 'absolute', top: 260, left: i ? 570 : 380, width: 130, height: 130, borderRadius: 30, background: i ? '#e8392f' : '#2f7be0', border: '6px solid #111', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 90, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{l}</div>
    ))}
  </>
)

export const EeshEp2: React.FC<Props> = ({ durs, hasVoice, timing }) => {
  const ready = useFonts()
  if (!ready) return null
  let at = 0
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SCENES2.map((s, i) => {
        const from = at; at += durs[i]
        const k = (s.pace ?? 1) * (s.design * FPS) / durs[i] // animation clock: planned seconds stretched over the real scene length
        const tm = timing?.[String(i + 1)]
        if (tm) WORDS[i + 1] = { mom: tm.mom?.map(([a, b]) => [a * k, b * k]), tem: tm.tem?.map(([a, b]) => [a * k, b * k]) }
        const dur = durs[i] / FPS
        return (
          <Sequence key={i} from={from} durationInFrames={durs[i]} name={`${i + 1}. ${s.cap}`}>
            <Impact k={k} hits={HITS[s.id] ?? []}>
              {s.id === 'split' ? <Split2 dur={dur} k={k} /> : s.id === 'end' ? <EndCard k={k} /> : s.world ? <World world={s.world} dur={dur} k={k} style={{ filter: s.id === 'recap' ? 'saturate(0) contrast(1.15)' : i >= 9 && s.id !== 'year' ? 'saturate(.9)' : 'saturate(1.08)' }} /> : null}
            </Impact>
            {s.id === 'recap' && <Fail k={k} />}
            {s.id === 'vote' && <Bubbles k={k} />}
            {s.id === 'bank' && <Contract k={k} />}
            {s.id === 'rain' && <Tag k={k} text="18" />}
            {s.id === 'kitchen' && <Flash at={(3.6 + 0.69) * FPS} k={k} len={5} />}
            {s.id === 'boss' && <Docked k={k} />}
            {s.id === 'msg' && <Notice k={k} />}
            {s.id === 'call' && <Call k={k} dur={dur} />}
            {s.id === 'year' && <Level k={k} />}
            {s.id === 'stories' && <Stories k={k} />}
            {s.id === 'choice' && <Choice2 k={k} />}
            {s.tag && <Place text={s.tag} />}
            <Caption2 text={s.cap} frames={durs[i]} starts={tm?.caps} />
            {hasVoice?.[i] && <Audio src={vfile(i)} />}
            <Sfx2 id={s.id} k={k} />
          </Sequence>
        )
      })}
      <Music2 durs={durs} />
    </AbsoluteFill>
  )
}

const Sfx2: React.FC<{ id: string; k: number }> = ({ id, k }) => {
  const f = (planned: number) => planned * FPS / k
  if (id === 'recap') return <><At f={0} src={fx('whoosh')} vol={0.5} /><At f={7 / k} src={fx('hit')} vol={0.8} /></>
  if (id === 'vote') return <>{Array.from({ length: 12 }, (_, j) => <At key={j} f={f(0.1 + j * 0.13)} src={fx('pop')} vol={0.35} />)}<At f={f(0.2)} src={fx('whoosh')} vol={0.6} /></>
  if (id === 'bank') return <><At f={f(2.1)} src={fx('whoosh')} vol={0.4} /><At f={f(2.3)} src={fx('hit')} vol={0.9} /></>
  if (id === 'plane') return <><At f={0} src={fx('whoosh')} vol={0.7} /><At f={f(0.8)} src={fx('whoosh')} vol={0.8} /><At f={f(1.6)} src={fx('whoosh')} vol={0.9} /></>
  if (id === 'rain') return <><At f={f(2.6)} src={fx('hit')} vol={0.6} /><At f={f(2.75)} src={fx('pop')} vol={0.5} /></>
  if (id === 'class') return <><At f={f(2.2)} src={fx('hit')} vol={0.8} />{[2.45, 2.9, 3.35].map((a) => <At key={a} f={f(a)} src={fx('pop')} vol={0.5} />)}</>
  if (id === 'kitchen') return <>{[0, 0.8, 1.6, 2.4].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.6} />)}<At f={f(4.27)} src={fx('hit')} vol={1} />{[4.3, 4.36, 4.45, 4.5, 4.62].map((a) => <At key={a} f={f(a)} src={fx('pop')} vol={0.4} />)}</>
  if (id === 'boss') return <><At f={f(0.15)} src={fx('hit')} vol={0.5} /><At f={f(2.6)} src={fx('hit')} vol={0.7} /></>
  if (id === 'msg') return <At f={f(0.35)} src={fx('click')} vol={0.8} />
  if (id === 'year') return <>{[0.8, 1.6, 2.4, 3.2].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.5} />)}</>
  if (id === 'choice') return <><At f={6 / k} src={fx('whoosh')} vol={0.5} /><At f={28 / k} src={fx('whoosh')} vol={0.5} /></>
  if (id === 'split') return <At f={0} src={fx('whoosh')} vol={0.5} />
  if (id === 'end') return <At f={0} src={fx('pop')} vol={0.5} />
  return null
}
// warm music from the recap to the kitchen, the sad theme from dad's message on; the recap opens silent apart from the hit
const Music2: React.FC<{ durs: number[] }> = ({ durs }) => {
  const a = durs[0], b = a + durs.slice(1, 8).reduce((x, y) => x + y, 0), end = durs.reduce((x, y) => x + y, 0)
  const fade = (len: number, inn = 10, out = 20) => (f: number) => 0.16 * Math.min(1, f / inn, (len - f) / out)
  return (
    <>
      <Sequence from={a} durationInFrames={b - a} name="music 1"><Audio loop src={fx('music1_synth')} volume={fade(b - a, 8, 12)} /></Sequence>
      <Sequence from={b} durationInFrames={end - b} name="music 2"><Audio loop src={fx('music2_synth')} volume={fade(end - b, 20, 45)} /></Sequence>
    </>
  )
}
