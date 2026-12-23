// ЭЕШ Reel, Episode 2, path Б (retake year). Same look as EeshEp2 (A): recap, a shout-out to the best comment on the last reel,
// the year of study, the result, dad's wish vs his own, the A/Б question, then a like and follow call.
// Voice: public/voice2b/<key>.mp3 + public/voice2b/timings.json (keys "1".."16", "shout", "cta").
import React from 'react'
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, CalculateMetadataFunction } from 'remotion'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
import { FPS, FONT, SAFE_CX, OUTLINE, World, Flash, Fail, EndCard, useFonts, fx, At, clamp01 } from './Eesh'
import { Caption2, Impact, Place, T, popAt, Bubbles, Notice, Level, Stories, Choice2, Split2 } from './EeshEp2'
// @ts-expect-error plain JS scenes
import { S5, S6 } from './scenes.js'
// @ts-expect-error plain JS scenes
import { WORDS } from './scenes3.js'
// @ts-expect-error plain JS scenes
import { B2, B3, B4, B5, B6, B7, B8, B9, B10, B12, B13, B14, B15A, B15B } from './scenesB.js'

type W = { stage: object; make: (st: unknown, dur: number, k?: number) => (t: number) => void }
type Scene = { id: string; key: string; design: number; secs: number; cap: string; world?: W; pace?: number; tag?: string; hits?: number[] }
// key = the voice clip and its timings; numbers follow voice2.py LINES_B (scenesB reads lip-sync by those numbers)
export const SCENESB: Scene[] = [
  { id: 'recap', key: '1', secs: 4, design: 3.5, pace: 0.625, world: S6, tag: 'Өмнөх анги', cap: 'Өмнөх ангид / чи ЭЕШ-дээ унасан. / Найзууд чинь / бүгд тэнцсэн.' },
  { id: 'shout', key: 'shout', secs: 5, design: 5, world: B14, cap: 'Өмнөх рийлийн / хамгийн гоё / коммент. / Баярлалаа, / найз минь!' },
  { id: 'vote', key: '2', secs: 4.4, design: 3, world: B2, tag: '2-р анги · Б зам', hits: [1.6], cap: 'Та нар / Б гэж сонголоо. / Тэгэхээр чи үлдэж, / дахин ЭЕШ өгнө.' },
  { id: 'friends', key: '3', secs: 3.8, design: 4, world: B3, tag: 'Гэр · Намар', hits: [2.6], cap: 'Найзууд чинь / их сургуульд / орлоо. / Чи гэртээ / үлдлээ.' },
  { id: 'taxi', key: '4', secs: 3.6, design: 4, world: B4, tag: 'Шөнө · Такси', cap: 'Давтлагын / мөнгөний төлөө / аав чинь / шөнө / такси барина.' },
  { id: 'tea', key: '5', secs: 3.6, design: 4, world: B5, tag: 'Гэр · Орой', cap: 'Хүү минь, / цайгаа уучих. / Ээж нь / чамд итгэж байна.' },
  { id: 'alarm', key: '6', secs: 3.6, design: 3.2, world: B6, tag: 'Өглөө 06:00', hits: [0.7], cap: 'Өглөө / зургаад босно. / Тест, / тест, / тест.' },
  { id: 'test', key: '7', secs: 3.2, design: 3, world: B7, tag: 'Давтлага · Сорил', hits: [1.0], cap: 'Эхний сорил... / Дахиад муу.' },
  { id: 'phone', key: '8', secs: 3.2, design: 3, world: B8, tag: 'Гэр · Баасан орой', hits: [2.0], cap: 'Найзууд чинь / дуудна. / Чи утсаа / хөмөрнө.' },
  { id: 'sleep', key: '9', secs: 3.6, design: 4, world: B9, tag: 'Шөнө 02:00', cap: 'Шөнө / хоёр цаг. / Чи номон дээрээ / унтчихна.' },
  { id: 'scores', key: '10', secs: 3.2, design: 3.2, world: B10, tag: 'Сар сараар', cap: 'Гэхдээ / сар бүр / оноо чинь / өснө.' },
  { id: 'exam', key: '11', secs: 4, design: 3, world: S5, tag: 'ЭЕШ · 2-р оролдлого', cap: 'Дахиад / ЭЕШ-ийн өдөр. / Яг тэр анги, / яг тэр суудал.' },
  { id: 'result', key: '12', secs: 5.6, design: 5.5, world: B12, tag: 'Хариу гарах өдөр', cap: 'Хариу гарлаа. / Чи... / тэнцлээ! / Хүү минь! / Тэнцсэн юм уу!' },
  { id: 'letters', key: '13', secs: 4, design: 4, world: B13, tag: 'Элсэлт', cap: 'Гэхдээ / аав чинь / эмч бол гэнэ. / Чи харин / тоглоом хийхийг / хүснэ.' },
  { id: 'choice', key: '14', secs: 4, design: 5, world: B14, tag: 'Сонголт', cap: 'Өөрийн / хүсэл үү? / Аавын / хүсэл үү?' },
  { id: 'split', key: '15', secs: 6.3, design: 6, cap: 'А бол / хүссэнээ сурна. / Гэхдээ / аав чинь дуугүй. / Б бол / аав чинь / бахархана. / Гэхдээ / чи өөрөө?' },
  { id: 'end', key: '16', secs: 5, design: 5, cap: 'Ван ин три эм. / Чи бол Тэмүүлэн. / А юу, Б юу? / Коммент бич.' },
  { id: 'cta', key: 'cta', secs: 4.4, design: 4.4, cap: 'Лайк дараад, / follow / хийгээрэй. / Дараагийн анги / удахгүй!' },
]

type Timing = Record<string, { mom?: number[][]; tem?: number[][]; caps?: number[] }>
type Props = { durs: number[]; hasVoice: boolean[]; timing: Timing }
const planned = SCENESB.map((s) => Math.round(s.secs * FPS))
export const EP2B_LEN = planned.reduce((a, b) => a + b, 0)
export const ep2bDefaults: Props = { durs: planned, hasVoice: SCENESB.map(() => false), timing: {} }
const vfile = (s: Scene) => staticFile(`voice2b/${/^\d+$/.test(s.key) ? s.key.padStart(2, '0') : s.key}.mp3`)

export const calcEp2B: CalculateMetadataFunction<Props> = async () => {
  const got = await Promise.all(SCENESB.map(async (s) => {
    try { const sec = await getAudioDurationInSeconds(vfile(s)); return [Math.round(Math.max(sec + 0.35, s.secs) * FPS), true] as const } catch (_e) { return [Math.round(s.secs * FPS), false] as const }
  }))
  let timing: Timing = {}
  try { const r = await fetch(staticFile('voice2b/timings.json')); if (r.ok) timing = await r.json() } catch (_e) { /* planned spans */ }
  const durs = got.map((g) => g[0])
  return { durationInFrames: durs.reduce((a, b) => a + b, 0), props: { durs, hasVoice: got.map((g) => g[1]), timing } }
}

// ------------------------------------------------------------ shout-out: the best comment on the last reel
const COMMENT = { user: 'i_dont_have_enemiesv', text: 'Butel buten bairaa zeelend taivaad chadna geed yavuulj bhad yuuun butsahve' }
export const Shout: React.FC<{ k: number; thanks: number; comment?: { user: string; text: string }; avatar?: string }> = ({ k, thanks, comment = COMMENT, avatar = 'eesh/shout_avatar.png' }) => {
  const t = T(k), rise = interpolate(t, [0.5, 0.85], [140, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const liked = t > 1.6, heart = popAt(t, 1.6, 0.3)
  const R = (i: number) => ((Math.sin(i * 91.7) + 1) * 43758.5) % 1
  return (
    <>
      <AbsoluteFill style={{ background: 'rgba(10,10,20,.55)' }} />
      <div style={{ position: 'absolute', left: SAFE_CX - 380, width: 760, top: 250, textAlign: 'center', ...OUTLINE, color: '#ffc928', fontSize: 70, lineHeight: 1.05, transform: `scale(${popAt(t, 0.1, 0.3)})`, opacity: t > 0.1 ? 1 : 0 }}>🏆 ШИЛДЭГ<br />КОММЕНТ</div>
      <div style={{ position: 'absolute', left: 40, width: 770, top: 520 + rise, opacity: t > 0.5 ? 1 : 0, borderRadius: 40, background: '#fff', border: '7px solid #111', boxShadow: '0 14px 0 #111, 0 30px 80px rgba(0,0,0,.5)', padding: '30px 32px', display: 'flex', gap: 24 }}>
        <Img src={staticFile(avatar)} style={{ width: 120, height: 120, borderRadius: 60, border: '5px solid #111', flexShrink: 0 }} />
        <div style={{ fontFamily: FONT, fontWeight: 900, color: '#111', flex: 1 }}>
          <div style={{ fontSize: 38 }}>@{comment.user}</div>
          <div style={{ fontSize: 40, fontWeight: 700, color: '#222', lineHeight: 1.2, marginTop: 8 }}>{comment.text}</div>
        </div>
        <div style={{ fontSize: 56, alignSelf: 'center', transform: `scale(${liked ? heart : 1})`, filter: liked ? 'none' : 'grayscale(1) brightness(1.6)' }}>{liked ? '❤️' : '🤍'}</div>
      </div>
      {t > thanks && <div style={{ position: 'absolute', left: SAFE_CX - 400, width: 800, top: 900, textAlign: 'center', whiteSpace: 'nowrap', ...OUTLINE, color: '#4be08f', fontSize: 84, transform: `rotate(-5deg) scale(${popAt(t, thanks, 0.25)})` }}>БАЯРЛАЛАА 🙏</div>}
      {/* confetti from the top once the card lands */}
      {Array.from({ length: 36 }, (_, i) => {
        const t0 = 0.8 + R(i) * 0.5, u = t - t0
        if (u < 0) return null
        const x = R(i + 50) * 1000, y = 200 + u * (500 + R(i + 9) * 500), c = ['#ffc928', '#ff4b4b', '#4b93ff', '#4be08f', '#ff7eb3'][i % 5]
        return <div key={i} style={{ position: 'absolute', left: x + Math.sin(u * 5 + i) * 30, top: y, width: 22, height: 12, background: c, transform: `rotate(${u * 400 + i * 40}deg)`, opacity: y > 1100 ? 0 : 1 }} />
      })}
    </>
  )
}

// ------------------------------------------------------------ like and follow at the very end
export const Cta: React.FC<{ k: number; next?: number }> = ({ k, next = 3 }) => {
  const t = T(k), liked = t > 0.75, followed = t > 1.75
  const hand = t < 0.75 ? [interpolate(t, [0.1, 0.65], [900, 470]), interpolate(t, [0.1, 0.65], [1100, 700])] : t < 1.75 ? [interpolate(t, [0.85, 1.6], [470, 600]), interpolate(t, [0.85, 1.6], [700, 930])] : [interpolate(t, [1.85, 2.3], [600, 1000], { extrapolateRight: 'clamp' }), 930]
  const tap = (at: number) => interpolate(t - at, [-0.12, 0, 0.12], [1, 0.82, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 40% 35%, #2a2f4a 0%, #0c0d12 75%)' }}>
      <div style={{ position: 'absolute', left: SAFE_CX - 200, width: 400, top: 330, height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 300, transform: `scale(${liked ? popAt(t, 0.75, 0.3) : tap(0.75)})` }}>{liked ? '❤️' : '🤍'}</div>
      {liked && Array.from({ length: 8 }, (_, i) => { const u = clamp01((t - 0.75) / 0.5), a = i / 8 * Math.PI * 2
        return <div key={i} style={{ position: 'absolute', left: SAFE_CX - 14 + Math.cos(a) * (120 + 160 * u), top: 516 + Math.sin(a) * (120 + 160 * u), width: 28, height: 28, borderRadius: 14, background: '#ff4b4b', opacity: 1 - u }} /> })}
      <div style={{ position: 'absolute', left: SAFE_CX - 260, width: 520, top: 840, height: 140, borderRadius: 34, background: followed ? '#2b2f3d' : '#2f7be0', border: '6px solid #111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 66, color: '#fff', transform: `scale(${followed ? popAt(t, 1.75, 0.25) : tap(1.75)})`, opacity: t > 0.9 ? 1 : 0 }}>{followed ? 'Following ✓' : 'Follow ➕'}</div>
      <div style={{ position: 'absolute', left: hand[0], top: hand[1], fontSize: 120, opacity: t > 0.1 && t < 2.3 ? 1 : 0 }}>👆</div>
      {t > 2.6 && <div style={{ position: 'absolute', left: 60, top: 260, padding: '10px 30px', borderRadius: 26, background: '#ffc928', border: '6px solid #111', fontFamily: FONT, fontWeight: 900, fontSize: 54, color: '#111', transform: `scale(${popAt(t, 2.6)}) rotate(-4deg)` }}>{next}-р анги удахгүй</div>}
    </AbsoluteFill>
  )
}

// 7: the first practice test comes back bad
const Score: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  if (t < 0.15 || t > 1.0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - 250, width: 500, top: 300, padding: '26px 20px', borderRadius: 24, background: '#fffdf6', border: '6px solid #111', textAlign: 'center', fontFamily: FONT, fontWeight: 900, color: '#111', transform: `rotate(-4deg) scale(${popAt(t, 0.15)})` }}>
      <div style={{ fontSize: 46 }}>СОРИЛ №1</div>
      <div style={{ fontSize: 150, color: '#e8392f', lineHeight: 1 }}>45%</div>
    </div>
  )
}
// 12: the result loads on his phone, then turns green
export const Result: React.FC<{ k: number; yes: number; label?: string; okText?: string }> = ({ k, yes, label = "ЭЕШ-ийн хариу", okText = "ТЭНЦЛЭЭ" }) => {
  const t = T(k)
  if (t > yes + 1.6) return null
  const ok = t >= yes
  return (
    <div style={{ position: 'absolute', left: SAFE_CX - 300, width: 600, top: 290, padding: '30px 20px', borderRadius: 34, background: ok ? '#22c08b' : '#f5f6fa', border: '7px solid #111', boxShadow: '0 12px 0 #111', textAlign: 'center', fontFamily: FONT, fontWeight: 900, color: ok ? '#fff' : '#111', transform: `scale(${ok ? popAt(t, yes, 0.25) : 1})` }}>
      <div style={{ fontSize: 44 }}>{label}</div>
      <div style={{ fontSize: ok ? 104 : 64, lineHeight: 1.1, marginTop: 8 }}>{ok ? `✔ ${okText}` : ['⏳ .', '⏳ . .', '⏳ . . .'][Math.floor(t * 4) % 3]}</div>
    </div>
  )
}
const UNI = [['Болд', 'Их сургууль 🎓', '#4b93ff', '#1d2b6b'], ['Сараа', 'Анхны лекц 📚', '#ff7eb3', '#7c4dff'], ['Тэмүүжин', 'Оюутны карт 🪪', '#ffc928', '#e8392f']]

export const EeshEp2B: React.FC<Props> = ({ durs, hasVoice, timing }) => {
  const ready = useFonts()
  if (!ready) return null
  let at = 0
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SCENESB.map((s, i) => {
        const from = at; at += durs[i]
        const k = (s.pace ?? 1) * (s.design * FPS) / durs[i]
        const tm = timing?.[s.key]
        const sc = (v?: number[][]) => v?.map(([a, b]) => [a * k, b * k])
        if (tm && /^\d+$/.test(s.key)) WORDS[Number(s.key)] = { mom: sc(tm.mom), tem: sc(tm.tem) }
        const dur = durs[i] / FPS
        const tw = sc(tm?.tem), yes = s.id === 'result' && tw ? tw[tw.length - 1][0] : 1.5
        const hits = s.id === 'result' ? [yes] : s.hits ?? []
        const thanks = s.id === 'shout' && tm?.caps ? tm.caps[3] * k : 2.0
        return (
          <Sequence key={i} from={from} durationInFrames={durs[i]} name={`${i + 1}. ${s.id}`}>
            <Impact k={k} hits={hits}>
              {s.id === 'split' ? <Split2 dur={dur} k={k} wa={B15A} wb={B15B} /> : s.id === 'end' ? <EndCard k={k} /> : s.id === 'cta' ? <Cta k={k} /> : s.world ? <World world={s.world} dur={dur} k={k} style={{ filter: s.id === 'recap' ? 'saturate(0) contrast(1.15)' : s.id === 'shout' ? 'blur(10px) brightness(.7)' : 'saturate(1.08)' }} /> : null}
            </Impact>
            {s.id === 'recap' && <Fail k={k} />}
            {s.id === 'shout' && <Shout k={k} thanks={thanks} />}
            {s.id === 'vote' && <Bubbles k={k} major="Б" big="Дахин ЭЕШ 📚" />}
            {s.id === 'friends' && <Stories k={k} items={UNI} plate={false} />}
            {s.id === 'test' && <Score k={k} />}
            {s.id === 'phone' && <Notice k={k} who="Болд" text="Өнөө орой гарах уу? 🎉" icon="💬" />}
            {s.id === 'scores' && <Level k={k} label="Сорилын оноо" from={45} to={78} lo={0} hi={100} fmt={(v) => `${Math.round(v)}%`} />}
            {s.id === 'result' && <><Result k={k} yes={yes} /><Flash at={yes * FPS} k={k} len={6} /></>}
            {s.id === 'choice' && <Choice2 k={k} a="Өөрийн хүсэл 🎮" b="Аавын хүсэл 🩺" />}
            {s.tag && <Place text={s.tag} />}
            <Caption2 text={s.cap} frames={durs[i]} starts={tm?.caps} />
            {hasVoice?.[i] && <Audio src={vfile(s)} />}
            <SfxB id={s.id} k={k} yes={yes} />
          </Sequence>
        )
      })}
      <MusicB durs={durs} />
    </AbsoluteFill>
  )
}

const SfxB: React.FC<{ id: string; k: number; yes: number }> = ({ id, k, yes }) => {
  const f = (p: number) => p * FPS / k
  if (id === 'recap') return <><At f={0} src={fx('whoosh')} vol={0.5} /><At f={7 / k} src={fx('hit')} vol={0.8} /></>
  if (id === 'shout') return <><At f={f(0.1)} src={fx('whoosh')} vol={0.6} /><At f={f(0.6)} src={fx('pop')} vol={0.6} /><At f={f(1.6)} src={fx('pop')} vol={0.7} /></>
  if (id === 'vote') return <>{Array.from({ length: 12 }, (_, j) => <At key={j} f={f(0.1 + j * 0.13)} src={fx('pop')} vol={0.35} />)}<At f={f(1.6)} src={fx('hit')} vol={0.8} /></>
  if (id === 'friends') return <><At f={f(0.2)} src={fx('click')} vol={0.6} /><At f={f(2.6)} src={fx('hit')} vol={0.8} /></>
  if (id === 'taxi') return <><At f={0} src={fx('whoosh')} vol={0.6} /><At f={f(1.4)} src={fx('whoosh')} vol={0.5} /></>
  if (id === 'alarm') return <>{[0, 0.15, 0.3, 0.45, 0.6].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.8} />)}<At f={f(0.7)} src={fx('hit')} vol={0.7} />{[1.6, 2.1, 2.6].map((a) => <At key={a} f={f(a)} src={fx('whoosh')} vol={0.45} />)}</>
  if (id === 'test') return <><At f={f(0.15)} src={fx('pop')} vol={0.6} /><At f={f(1.0)} src={fx('hit')} vol={0.5} /><At f={f(1.8)} src={fx('whoosh')} vol={0.6} /></>
  if (id === 'phone') return <><At f={f(0.35)} src={fx('click')} vol={0.8} /><At f={f(2.0)} src={fx('hit')} vol={0.9} /></>
  if (id === 'sleep') return <At f={f(3.0)} src={fx('click')} vol={0.6} />
  if (id === 'scores') return <>{[0.8, 1.6, 2.4, 3.2].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.5} />)}</>
  if (id === 'exam') return <At f={0} src={fx('whoosh')} vol={0.5} />
  if (id === 'result') return <>{[0.3, 0.6, 0.9, 1.2].filter((a) => a < yes).map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.5} />)}<At f={f(yes)} src={fx('hit')} vol={1} />{[0.1, 0.2, 0.3].map((a) => <At key={a} f={f(yes + a)} src={fx('pop')} vol={0.5} />)}</>
  if (id === 'letters') return <><At f={f(0.3)} src={fx('pop')} vol={0.5} /><At f={f(0.6)} src={fx('pop')} vol={0.5} /><At f={f(1.45)} src={fx('click')} vol={0.7} /></>
  if (id === 'choice') return <><At f={6 / k} src={fx('whoosh')} vol={0.5} /><At f={28 / k} src={fx('whoosh')} vol={0.5} /></>
  if (id === 'split') return <At f={0} src={fx('whoosh')} vol={0.5} />
  if (id === 'end') return <At f={0} src={fx('pop')} vol={0.5} />
  if (id === 'cta') return <><At f={f(0.75)} src={fx('pop')} vol={0.8} /><At f={f(1.75)} src={fx('click')} vol={0.8} /><At f={f(2.6)} src={fx('pop')} vol={0.6} /></>
  return null
}
// warm music from the shout-out to the result, the thoughtful theme from dad's wish on
const MusicB: React.FC<{ durs: number[] }> = ({ durs }) => {
  const iL = SCENESB.findIndex((s) => s.id === 'letters')
  const a = durs[0], b = durs.slice(0, iL).reduce((x, y) => x + y, 0), end = durs.reduce((x, y) => x + y, 0)
  const fade = (len: number, inn = 10, out = 20) => (f: number) => 0.16 * Math.min(1, f / inn, (len - f) / out)
  return (
    <>
      <Sequence from={a} durationInFrames={b - a} name="music 1"><Audio loop src={fx('music1_synth')} volume={fade(b - a, 8, 12)} /></Sequence>
      <Sequence from={b} durationInFrames={end - b} name="music 2"><Audio loop src={fx('music2_synth')} volume={fade(end - b, 20, 45)} /></Sequence>
    </>
  )
}
