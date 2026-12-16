// ЭЕШ Reel, Episode 2 (path A: abroad). 13 scenes, 1080x1920, 30 fps, about 57 s. Same look, captions and sound as Ep1 (Eesh.tsx).
// Voice: public/voice2/NN.mp3 (+ public/voice2/timings.json with ElevenLabs word timings). Without them the planned times are used.
import React from 'react'
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, CalculateMetadataFunction } from 'remotion'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
import { FPS, FONT, SAFE_CX, OUTLINE, World, Flash, Fail, EndCard, useFonts, fx, At, clamp01 } from './Eesh'
// @ts-expect-error plain JS scenes
import { S6 } from './scenes.js'
// @ts-expect-error plain JS scenes
import { E2, E3, E4, E5, E6, E7, E8, E8M, E9, E10, E11, E12A, E12B, WORDS } from './scenes3.js'

type W = { stage: object; make: (st: unknown, dur: number, k?: number) => (t: number) => void }
// cap: on-screen caption, " / " marks a caption break. tts: what ElevenLabs reads ("эеш" so it is said as one word). pace < 1 = slow motion
type Scene = { secs: number; cap: string; tts: string; voice: 'tem' | 'mom' | 'both'; world?: W; pace?: number; tag?: string }
export const SCENES2: Scene[] = [
  { secs: 4, cap: "Өмнөх ангид / чи ЭЕШ-дээ унасан. / Найзууд чинь / бүгд тэнцсэн.", tts: "Өмнөх ангид чи эешдээ унасан. Найзууд чинь бүгд тэнцсэн.", voice: 'tem', world: S6, pace: 0.625, tag: "Өмнөх анги" },
  { secs: 4, cap: "Та нар / А гэж сонголоо. / Тэгэхээр чи / хэлний бэлтгэлд / гадаад явна.", tts: "Та нар А гэж сонголоо. Тэгэхээр чи хэлний бэлтгэлд гадаад явна.", voice: 'tem', world: E2, tag: "2-р анги" },
  { secs: 6, cap: "Аав чинь / зээл авч, / онгоцны тийз, / сургалтын төлбөрийг / чинь төллөө. / Хүү минь, / хоолоо цагт нь / идээрэй.", tts: "Аав чинь зээл авч, онгоцны тийз, сургалтын төлбөрийг чинь төллөө. | Хүү минь, хоолоо цагт нь идээрэй.", voice: 'both', world: E3, tag: "Улаанбаатар · Нисэх буудал" },
  { secs: 5, cap: "Арван найман / настай. / Танихгүй хот, / танихгүй хэл. / Нэг ч найзгүй.", tts: "Арван найман настай. Танихгүй хот, танихгүй хэл. Нэг ч найзгүй.", voice: 'tem', world: E4, tag: "Гадаад · 1-р өдөр" },
  { secs: 5, cap: "Өдөр нь / хэлний сургууль. / Багш юу / яриад байгааг / чи огт / ойлгосонгүй.", tts: "Өдөр нь хэлний сургууль. Багш юу яриад байгааг чи огт ойлгосонгүй.", voice: 'tem', world: E5, tag: "Хэлний сургууль" },
  { secs: 5, cap: "Шөнө нь / ресторанд / аяга угаана. / Цалин чинь / байрны мөнгөнд / л хүрнэ.", tts: "Шөнө нь ресторанд аяга угаана. Цалин чинь байрны мөнгөнд л хүрнэ.", voice: 'tem', world: E6, tag: "Ресторан · Шөнө" },
  { secs: 5, cap: "Сар бүр / аавын чинь / мессеж ирнэ. / Зээлийн төлбөрөө / дахиад төллөө гэж.", tts: "Сар бүр аавын чинь мессеж ирнэ. Зээлийн төлбөрөө дахиад төллөө гэж.", voice: 'tem', world: E7, tag: "Дотуур байр" },
  { secs: 6, cap: "Хүү минь, / гайгүй байна уу? / Хоолоо идэж / байна уу? / Гайгүй ээ, / ээж ээ. / Бүх юм сайхан.", tts: "Хүү минь, гайгүй байна уу? Хоолоо идэж байна уу? | Гайгүй ээ, ээж ээ. Бүх юм сайхан.", voice: 'both', world: E8, tag: "Ээжтэйгээ видео дуудлага" },
  { secs: 5, cap: "Нэг жил / өнгөрлөө. / Хэл чинь орж, / багш чинь / чамайг магтдаг / боллоо.", tts: "Нэг жил өнгөрлөө. Хэл чинь орж, багш чинь чамайг магтдаг боллоо.", voice: 'tem', world: E9, tag: "1 жилийн дараа" },
  { secs: 6, cap: "Гэвч орой бүр / найзуудынхаа / стори харна. / Тэд гэртээ, / ээжийнхээ хоолыг / идэж байна.", tts: "Гэвч орой бүр найзуудынхаа стори харна. Тэд гэртээ, ээжийнхээ хоолыг идэж байна.", voice: 'tem', world: E10, tag: "Дотуур байр · Орой" },
  { secs: 5, cap: "Одоо / сонголт чинь. / Гэртээ / буцах уу? / Энд үлдэж / сурах уу?", tts: "Одоо сонголт чинь. Гэртээ буцах уу? Энд үлдэж сурах уу?", voice: 'tem', world: E11, tag: "Сонголт" },
  { secs: 7, cap: "А бол / ээжийнхээ хажууд. / Гэхдээ зээл / дуусаагүй. / Б бол / диплом авна. / Гэхдээ / ганцаараа.", tts: "А бол ээжийнхээ хажууд. Гэхдээ зээл дуусаагүй. Б бол диплом авна. Гэхдээ ганцаараа.", voice: 'tem' },
  { secs: 5, cap: "Ван ин три эм. / Чи бол Тэмүүлэн. / А юу, Б юу? / Коммент бич.", tts: "Ван ин три эм. Чи бол Тэмүүлэн. А юу, Б юу? Коммент бич.", voice: 'tem' },
]

// timings.json (real seconds, made by voice2.py): { "3": { "mom": [[s, e]...], "caps": [start of each caption chunk] }, ... }
type Timing = Record<string, { mom?: number[][]; tem?: number[][]; caps?: number[] }>
type Props = { durs: number[]; hasVoice: boolean[]; timing: Timing }
// how long each scene's animation was designed for (v1 timing); it stretches over the real (voice-fitted) length
const DESIGN = [3.5, 3, 4.5, 4, 4, 5, 4, 5, 4, 4, 5, 6, 5]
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
const Caption2: React.FC<{ text: string; frames: number; starts?: number[] }> = ({ text, frames, starts }) => {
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
const T = (k: number) => useCurrentFrame() * k / FPS // planned seconds inside a scene
const popAt = (t: number, at: number, len = 0.22) => interpolate(t - at, [0, len * 0.6, len], [0.4, 1.1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
const Tag: React.FC<{ k: number; text: string; at?: number; color?: string }> = ({ k, text, at = 0.15, color = '#ffc928' }) => {
  const t = T(k)
  return <div style={{ position: 'absolute', left: 60, top: 260, padding: '10px 30px', borderRadius: 26, background: color, border: '6px solid #111', fontFamily: FONT, fontWeight: 900, fontSize: 64, color: '#111', transform: `scale(${popAt(t, at)}) rotate(-4deg)`, opacity: t > at ? 1 : 0 }}>{text}</div>
}

// where and when: a small dark label just above the captions
const Place: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(), o = interpolate(f, [4, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), x = interpolate(f, [4, 10], [-40, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <div style={{ position: 'absolute', left: 60 + x, top: 1040, opacity: o, padding: '10px 26px', borderRadius: 22, background: 'rgba(17,17,17,.72)', borderLeft: '10px solid #ffc928', fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#fff' }}>📍 {text}</div>
}

// 2: comment bubbles pile up, almost all "А"
const Bubbles: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  const B = [[90, 300, 'А'], [520, 380, 'А'], [260, 520, 'А'], [600, 640, 'Б'], [80, 760, 'А'], [430, 820, 'А'], [210, 980, 'А'], [620, 1000, 'А'], [380, 300, 'А'], [120, 1080, 'Б'], [540, 520, 'А'], [330, 680, 'А']] as const
  return (
    <>
      {B.map(([x, y, l], i) => { const at = 0.1 + i * 0.13, s = popAt(t, at)
        return <div key={i} style={{ position: 'absolute', left: x, top: y, padding: '12px 26px', borderRadius: 30, background: '#fff', border: '5px solid #111', boxShadow: '0 8px 0 rgba(0,0,0,.35)', fontFamily: FONT, fontWeight: 900, fontSize: 58, color: l === 'А' ? '#2f7be0' : '#e8392f', transform: `scale(${s})`, opacity: t > at ? 1 : 0 }}>{l}</div> })}
      {t > 2 && <div style={{ position: 'absolute', left: SAFE_CX - 300, width: 600, top: 520, textAlign: 'center', ...OUTLINE, fontSize: 120, color: '#ffc928', transform: `scale(${popAt(t, 2)})` }}>Гадаад ✈</div>}
    </>
  )
}

// 7: dad's message drops in from the top
const Notice: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), y = interpolate(t, [0.3, 0.55, 0.65], [-220, 20, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <div style={{ position: 'absolute', left: 40, width: 770, top: 250 + y, opacity: t > 0.3 ? 1 : 0, borderRadius: 40, background: 'rgba(245,246,250,.96)', boxShadow: '0 20px 60px rgba(0,0,0,.5)', padding: '26px 30px', display: 'flex', gap: 24, alignItems: 'center' }}>
      <div style={{ width: 96, height: 96, borderRadius: 24, background: '#22c08b', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54 }}>💬</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, color: '#111' }}>
        <div style={{ fontSize: 44 }}>Аав</div>
        <div style={{ fontSize: 40, color: '#333', lineHeight: 1.15 }}>Энэ сарын зээлийн төлбөрийг төллөө 👍</div>
      </div>
    </div>
  )
}

// 8: mom on the video call, picture in picture; the last second cuts to her face full screen
const Call: React.FC<{ k: number; dur: number }> = ({ k, dur }) => {
  const t = T(k), tw = WORDS[8]?.tem, full = t >= (tw ? tw[tw.length - 1][1] + 0.15 : 4.05)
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
const Level: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), v = interpolate(t, [0.3, 3.2], [4, 6.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), w = (v - 3) / 4
  return (
    <div style={{ position: 'absolute', left: 60, width: 730, top: 260, padding: 24, borderRadius: 30, background: 'rgba(255,255,255,.95)', border: '6px solid #111' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: '#111' }}><span>Хэлний түвшин</span><span style={{ color: '#22a06b' }}>{v.toFixed(1)}</span></div>
      <div style={{ marginTop: 16, height: 44, borderRadius: 22, background: '#e3e6ec', overflow: 'hidden' }}><div style={{ width: `${w * 100}%`, height: '100%', background: 'linear-gradient(90deg,#ffc928,#22c08b)' }} /></div>
    </div>
  )
}

// 10: friends' stories at home with their families (only on the phone)
const Stories: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), u = clamp01((t - 0.2) / 3.6), i = Math.min(2, Math.floor(u * 3)), rise = interpolate(t, [0.2, 0.5], [80, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const S = [['Болд', 'Ээжийн бууз', '#ff9a5a', '#c2410c'], ['Сараа', 'Гэртээ ирлээ', '#ff7eb3', '#7c4dff'], ['Тэмүүжин', 'Ээжийн хоол', '#ffc928', '#e8392f']][i]
  if (t < 0.2) return null
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - 170, top: 250 + rise, width: 340, height: 620, borderRadius: 54, background: '#111', padding: 14, boxShadow: '0 30px 80px rgba(0,0,0,.6)' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 42, overflow: 'hidden', background: `linear-gradient(170deg, ${S[2]} 0%, ${S[3]} 100%)` }}>
        <div style={{ position: 'absolute', top: 18, left: 16, right: 16, display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((j) => <div key={j} style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,.35)' }}><div style={{ width: `${clamp01(u * 3 - j) * 100}%`, height: 6, borderRadius: 3, background: '#fff' }} /></div>)}
        </div>
        <div style={{ position: 'absolute', top: 40, left: 18, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT, fontWeight: 900, fontSize: 30, color: '#fff' }}><div style={{ width: 54, height: 54, borderRadius: 27, background: '#2f7be0', border: '4px solid #fff' }} />{S[0]}</div>
        <div style={{ position: 'absolute', top: 170, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: '#fff', lineHeight: 1.1 }}>{S[1]}</div>
        {/* a table seen from above: a steaming plate of buuz */}
        <div style={{ position: 'absolute', bottom: 60, left: 40, width: 232, height: 232, borderRadius: 116, background: '#fff', boxShadow: '0 10px 0 rgba(0,0,0,.2)' }}>
          {Array.from({ length: 7 }, (_, j) => { const a = j / 7 * Math.PI * 2, r = j === 6 ? 0 : 66; return <div key={j} style={{ position: 'absolute', left: 116 - 30 + (j === 6 ? 0 : Math.cos(a) * r), top: 116 - 26 + (j === 6 ? 0 : Math.sin(a) * r), width: 60, height: 52, borderRadius: '50% 50% 44% 44%', background: '#f6ead2', border: '3px solid #d9c49c' }} /> })}
        </div>
      </div>
    </div>
  )
}

const Choice2: React.FC<{ k: number }> = ({ k }) => {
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
  return <>{card(0, 'А', 'Гэртээ буцах 🏠', '#2f7be0')}{card(1, 'Б', 'Энд үлдэх ✈', '#e8392f')}</>
}

const Split2: React.FC<{ dur: number; k: number }> = ({ dur, k }) => (
  <>
    <World world={E12A} dur={dur} k={k} style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 50% 0 0)', filter: 'saturate(1.08)' }} />
    <World world={E12B} dur={dur} k={k} style={{ position: 'absolute', inset: 0, clipPath: 'inset(0 0 0 50%)', filter: 'saturate(1.08)' }} />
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
        const k = (s.pace ?? 1) * (DESIGN[i] * FPS) / durs[i] // animation clock: planned seconds stretched over the real scene length
        const tm = timing?.[String(i + 1)]
        if (tm) WORDS[i + 1] = { mom: tm.mom?.map(([a, b]) => [a * k, b * k]), tem: tm.tem?.map(([a, b]) => [a * k, b * k]) }
        const dur = durs[i] / FPS
        return (
          <Sequence key={i} from={from} durationInFrames={durs[i]} name={`${i + 1}. ${s.cap}`}>
            {i === 11 ? <Split2 dur={dur} k={k} /> : i === 12 ? <EndCard k={k} /> : s.world ? <World world={s.world} dur={dur} k={k} style={{ filter: i === 0 ? 'saturate(0) contrast(1.15)' : i >= 6 && i !== 8 ? 'saturate(.9)' : 'saturate(1.08)' }} /> : null}
            {i === 0 && <Fail k={k} />}
            {i === 1 && <Bubbles k={k} />}
            {i === 3 && <Tag k={k} text="18" />}
            {i === 5 && <Flash at={(3.6 + 0.69) * FPS} k={k} len={5} />}
            {i === 6 && <Notice k={k} />}
            {i === 7 && <Call k={k} dur={dur} />}
            {i === 8 && <Level k={k} />}
            {i === 9 && <Stories k={k} />}
            {i === 10 && <Choice2 k={k} />}
            {s.tag && <Place text={s.tag} />}
            <Caption2 text={s.cap} frames={durs[i]} starts={tm?.caps} />
            {hasVoice?.[i] && <Audio src={vfile(i)} />}
            <Sfx2 i={i} k={k} dur={durs[i]} />
          </Sequence>
        )
      })}
      <Music2 durs={durs} />
    </AbsoluteFill>
  )
}

const Sfx2: React.FC<{ i: number; k: number; dur: number }> = ({ i, k }) => {
  const f = (planned: number) => planned * FPS / k
  if (i === 0) return <><At f={0} src={fx('whoosh')} vol={0.5} /><At f={7 / k} src={fx('hit')} vol={0.8} /></>
  if (i === 1) return <>{Array.from({ length: 12 }, (_, j) => <At key={j} f={f(0.1 + j * 0.13)} src={fx('pop')} vol={0.35} />)}<At f={f(0.2)} src={fx('whoosh')} vol={0.6} /></>
  if (i === 3) return <At f={f(2.6)} src={fx('hit')} vol={0.35} />
  if (i === 4) return <>{[1.0, 1.8, 2.6].map((a) => <At key={a} f={f(a)} src={fx('pop')} vol={0.5} />)}</>
  if (i === 5) return <>{[0, 0.8, 1.6, 2.4].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.6} />)}<At f={f(4.29)} src={fx('hit')} vol={0.9} /></>
  if (i === 6) return <At f={f(0.35)} src={fx('click')} vol={0.8} />
  if (i === 8) return <>{[0.8, 1.6, 2.4, 3.2].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.5} />)}</>
  if (i === 10) return <><At f={6 / k} src={fx('whoosh')} vol={0.5} /><At f={28 / k} src={fx('whoosh')} vol={0.5} /></>
  if (i === 11) return <At f={0} src={fx('whoosh')} vol={0.5} />
  if (i === 12) return <At f={0} src={fx('pop')} vol={0.5} />
  return null
}
// warm music from the recap to the kitchen, the sad theme from dad's message on; the recap opens silent apart from the hit
const Music2: React.FC<{ durs: number[] }> = ({ durs }) => {
  const a = durs[0], b = a + durs.slice(1, 6).reduce((x, y) => x + y, 0), end = durs.reduce((x, y) => x + y, 0)
  const fade = (len: number, inn = 10, out = 20) => (f: number) => 0.16 * Math.min(1, f / inn, (len - f) / out)
  return (
    <>
      <Sequence from={a} durationInFrames={b - a} name="music 1"><Audio loop src={fx('music1_synth')} volume={fade(b - a, 8, 12)} /></Sequence>
      <Sequence from={b} durationInFrames={end - b} name="music 2"><Audio loop src={fx('music2_synth')} volume={fade(end - b, 20, 45)} /></Sequence>
    </>
  )
}
