// ЭЕШ Reel, Episode 3: Ep2's Б path ("Энд үлдэх"), he stays abroad for the diploma. Recap, best-comment shout-out, university,
// the second loan, night shifts, Tsagaan Sar alone, top of the class, dad in hospital, flying home, the new A/Б, like and follow.
// Voice: public/voice3/<key>.mp3 + timings.json (keys "1", "3".."16", "shout", "cta"; numbers follow voice2.py LINES_3).
import React from 'react'
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, CalculateMetadataFunction } from 'remotion'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
import { FPS, FONT, SAFE_CX, OUTLINE, World, Flash, EndCard, useFonts, fx, At } from './Eesh'
import { Caption2, Impact, Place, T, popAt, Stories, Choice2, Split2, Call } from './EeshEp2'
import { Shout, Result, Cta } from './EeshEp2B'
// @ts-expect-error plain JS scenes
import { WORDS, E7, E8, E9, E10, E11, E12A, E12B, EBANK } from './scenes3.js'
// @ts-expect-error plain JS scenes
import { GUNI, GWORK, GSHIFT, GNEWS, GHOSP, GHEAL, GNOODLE, GGRAD, GJOBA, GJOBB } from './scenes4.js'

type W = { stage: object; make: (st: unknown, dur: number, k?: number) => (t: number) => void }
// words: which WORDS slot the world reads its lip-sync / timing from (E8 and Call read 11)
type Scene = { id: string; key: string; design: number; secs: number; cap: string; world?: W; tag?: string; hits?: number[]; words?: number }
export const SCENES3: Scene[] = [
  { id: 'recap', key: '1', secs: 5, design: 5, tag: 'Өмнөх анги', cap: 'Өмнөх ангид / чи Солонгост / ганцаараа / хэл сурсан. / Та нар / Б гэж сонголоо. / Чи үлдэнэ.' },
  { id: 'shout', key: 'shout', secs: 3.8, design: 5, world: E10, tag: 'Шилдэг коммент', cap: 'Өмнөх рийлийн / хамгийн гоё / коммент. / Баярлалаа, / найз минь!' },
  { id: 'uni', key: '3', secs: 4, design: 4, world: GUNI, words: 3, tag: 'Солонгос · Их сургууль', cap: 'Их сургуулийн / шалгалт. / Хариу ирлээ. / Чи тэнцлээ!' },
  { id: 'fee', key: '4', secs: 4, design: 4, world: E7, tag: 'Солонгос · Дотуур байр', hits: [1.6], cap: 'Гэхдээ / төлбөр нь / хэлний сургуулиас / хэд дахин / үнэтэй.' },
  { id: 'loan', key: '5', secs: 3.6, design: 4, world: EBANK, tag: 'Улаанбаатар · Банк', hits: [2.3], cap: 'Аав чинь / зээлээ / дахиад сунгалаа.' },
  { id: 'work', key: '6', secs: 4.2, design: 4, world: GWORK, tag: 'Солонгос · Агуулах · Шөнө', hits: [2.6], cap: 'Өдөр нь / лекц. / Шөнө нь / агуулахад / ачаа зөөнө.' },
  { id: 'tsagaan', key: '7', secs: 4.4, design: 4, world: GNOODLE, tag: 'Цагаан сар · Дотуур байр', cap: 'Цагаан сар / ирлээ. / Найзууд чинь / гэртээ / бууз идэж байна. / Чи ганцаараа.' },
  { id: 'call', key: '8', secs: 4.5, design: 5, world: E8, words: 11, tag: 'Дотуур байр · Видео дуудлага', cap: 'Хүү минь, / энэ жил ч / ирэхгүй юу? / Дараа жил / ирнэ ээ, / ээж ээ.' },
  { id: 'top', key: '9', secs: 4.4, design: 4, world: E9, tag: 'Их сургууль · Жилүүд', hits: [2.0], cap: 'Жил жилээр / өнгөрлөө. / Өдөр сурч, / шөнө ажилласаар / чи ангидаа / хамгийн сайн нь / боллоо.' },
  { id: 'grad', key: '17', secs: 4, design: 4.6, world: GGRAD, words: 17, tag: 'Солонгос · Төгсөлтийн баяр', cap: 'Дөрвөн жилийн / дараа... / Чи бакалаврын / дипломоо / гартаа авлаа!' },
  { id: 'news', key: '10', secs: 4.4, design: 4, world: GNEWS, words: 10, tag: 'Төгсөлтийн дараа · Шөнө', cap: 'Хүү минь... / Аав чинь / эмнэлэгт / хэвтлээ.' },
  { id: 'ticket', key: '11', secs: 4.4, design: 3.6, world: GSHIFT, tag: 'Солонгос · Агуулах · 7 хоног', cap: 'Тийзний мөнгө / чамд алга. / Чи долоо хоног / шөнөжин / ажиллалаа.' },
  { id: 'hosp', key: '12', secs: 4, design: 5, world: GHOSP, tag: 'Улаанбаатар · Эмнэлэг', cap: 'Аав чинь / юу ч хэлсэнгүй. / Зүгээр л / гарыг чинь / атгалаа.' },
  { id: 'heal', key: '13', secs: 4.2, design: 4, world: GHEAL, tag: 'Улаанбаатар · Гэр', cap: 'Аав чинь / эдгэрлээ. / Одоо чи / хаана / ажиллах вэ?' },
  { id: 'choice', key: '14', secs: 4.2, design: 5, world: E11, tag: 'Сонголт', cap: 'Солонгост / үлдэж ажиллах уу? / Монголдоо / буцаж ажиллах уу?' },
  { id: 'split', key: '15', secs: 6, design: 6, cap: 'А бол / Солонгост / ажилд орно. / Цалин сайн, / гэхдээ гэрээсээ хол. / Б бол / Монголдоо / ажилд орно. / Гэр бүлийнхэндээ ойр, / гэхдээ бүгдийг / шинээр эхэлнэ.' },
  { id: 'end', key: '16', secs: 5, design: 5, cap: 'Ван ин три эм. / Чи бол Тэмүүлэн. / А юу, Б юу? / Коммент бич.' },
  { id: 'cta', key: 'cta', secs: 4.4, design: 4.4, cap: 'Лайк дараад, / follow / хийгээрэй. / Дараагийн анги / удахгүй!' },
]

type Timing = Record<string, { mom?: number[][]; tem?: number[][]; caps?: number[] }>
type Props = { durs: number[]; hasVoice: boolean[]; timing: Timing }
const planned = SCENES3.map((s) => Math.round(s.secs * FPS))
export const EP3_LEN = planned.reduce((a, b) => a + b, 0)
export const ep3Defaults: Props = { durs: planned, hasVoice: SCENES3.map(() => false), timing: {} }
const vfile = (s: Scene) => staticFile(`voice3/${/^\d+$/.test(s.key) ? s.key.padStart(2, '0') : s.key}.mp3`)

export const calcEp3: CalculateMetadataFunction<Props> = async () => {
  const got = await Promise.all(SCENES3.map(async (s) => {
    try { const sec = await getAudioDurationInSeconds(vfile(s)); return [Math.round(Math.max(sec + 0.35, s.secs) * FPS), true] as const } catch (_e) { return [Math.round(s.secs * FPS), false] as const }
  }))
  let timing: Timing = {}
  try { const r = await fetch(staticFile('voice3/timings.json')); if (r.ok) timing = await r.json() } catch (_e) { /* planned spans */ }
  const durs = got.map((g) => g[0])
  return { durationInFrames: durs.reduce((a, b) => a + b, 0), props: { durs, hasVoice: got.map((g) => g[1]), timing } }
}

// ------------------------------------------------------------ overlays
export const Card: React.FC<{ t: number; at: number; top?: number; rot?: number; children: React.ReactNode }> = ({ t, at, top = 280, rot = -3, children }) =>
  t < at ? null : <div style={{ position: 'absolute', left: SAFE_CX - 330, width: 660, top, padding: '24px 28px', borderRadius: 30, background: '#fffdf6', border: '6px solid #111', boxShadow: '0 12px 0 #111', fontFamily: FONT, fontWeight: 900, color: '#111', transform: `rotate(${rot}deg) scale(${popAt(t, at)})` }}>{children}</div>

// recap: Ep2's split in grey, then the Б side lights up
const RecapPick: React.FC<{ k: number; at: number }> = ({ k, at }) => {
  const t = T(k), on = t > at
  return (
    <>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 540, height: 1920, background: `rgba(0,0,0,${on ? 0.55 : 0})` }} />
      {on && <div style={{ position: 'absolute', left: 560, width: 500, top: 560, textAlign: 'center', ...OUTLINE, color: '#ff4b4b', fontSize: 200, transform: `scale(${popAt(t, at, 0.3)})` }}>Б ✔</div>}
    </>
  )
}
// 4: language school vs university fees as bars, no amounts
const Fees: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), w = interpolate(t, [0.9, 1.6], [0.25, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const row = (label: string, v: number, c: string, money: string) => (
    <div style={{ marginTop: 14 }}>
      <div style={{ fontSize: 38 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div style={{ width: `${v * 72}%`, height: 46, borderRadius: 23, background: c }} /><span style={{ fontSize: 40 }}>{money}</span></div>
    </div>
  )
  return <Card t={t} at={0.2}><div style={{ fontSize: 46 }}>Төлбөр 💸</div>{row('Хэлний сургууль', 0.25, '#22c08b', '💵')}{t > 0.8 && row('Их сургууль', w, '#e8392f', t > 1.6 ? '💵💵💵💵' : '💵')}</Card>
}
// 5: the loan gets extended, the stamp lands with the bank's
const Extend: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), st = 2.3
  return (
    <Card t={t} at={0.3}>
      <div style={{ fontSize: 44 }}>ЗЭЭЛИЙН ГЭРЭЭ</div>
      <div style={{ fontSize: 32, color: '#555', marginTop: 8 }}>Сунгалт №2</div>
      <div style={{ fontSize: 32, color: '#555' }}>Барьцаа: <span style={{ color: '#c8323c' }}>Байр 🏠</span></div>
      {t > st && <div style={{ position: 'absolute', right: 24, bottom: 16, padding: '6px 18px', border: '7px solid #c8323c', borderRadius: 14, color: '#c8323c', fontSize: 50, transform: `rotate(-14deg) scale(${popAt(t, st, 0.18)})` }}>СУНГАВ</div>}
    </Card>
  )
}
// 9: best in class
const Medal: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  return t < 2.0 ? null : <div style={{ position: 'absolute', left: SAFE_CX - 330, width: 660, top: 300, textAlign: 'center', ...OUTLINE, color: '#ffc928', fontSize: 92, lineHeight: 1.05, transform: `rotate(-5deg) scale(${popAt(t, 2.0, 0.25)})` }}>🥇 АНГИЙН<br />ШИЛДЭГ</div>
}
// 10: mom calling at night
const Incoming: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  if (t > 1.4) return null
  const ring = 1 + 0.04 * Math.sin(t * 40)
  return (
    <div style={{ position: 'absolute', left: 40, width: 770, top: 260, borderRadius: 40, background: 'rgba(245,246,250,.96)', boxShadow: '0 20px 60px rgba(0,0,0,.5)', padding: '26px 30px', display: 'flex', gap: 24, alignItems: 'center', transform: `scale(${popAt(t, 0) * ring})` }}>
      <div style={{ width: 96, height: 96, borderRadius: 48, background: '#22c08b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54 }}>📞</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, color: '#111' }}><div style={{ fontSize: 44 }}>Ээж</div><div style={{ fontSize: 36, color: '#555' }}>Дуудлага · 03:12</div></div>
    </div>
  )
}
// 11: no money for the ticket, then the ticket
const Ticket: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  if (t < 1.4) return <Card t={t} at={0.15}><div style={{ fontSize: 40 }}>Миний данс 💳</div><div style={{ fontSize: 110, color: '#e8392f', lineHeight: 1.1 }}>0 ₮</div></Card>
  if (t < 2.9) return null
  return <Card t={t} at={2.9} rot={4}><div style={{ fontSize: 40 }}>✈ ОНГОЦНЫ ТИЙЗ</div><div style={{ fontSize: 64, color: '#2f7be0' }}>→ Улаанбаатар</div></Card>
}
// graduation: БАКАЛАВР stamp and confetti
const Grad: React.FC<{ k: number; give: number }> = ({ k, give }) => {
  const t = T(k), R = (i: number) => ((Math.sin(i * 91.7) + 1) * 43758.5) % 1
  if (t < give) return null
  return (
    <>
      <div style={{ position: 'absolute', left: SAFE_CX - 340, width: 680, top: 300, textAlign: 'center', ...OUTLINE, color: '#ffc928', fontSize: 104, lineHeight: 1.05, transform: `rotate(-5deg) scale(${popAt(t, give, 0.25)})` }}>🎓 БАКАЛАВР</div>
      {Array.from({ length: 40 }, (_, i) => { const u = t - give - R(i) * 0.4; if (u < 0) return null
        const y = 180 + u * (520 + R(i + 9) * 500), c = ['#ffc928', '#ff4b4b', '#4b93ff', '#4be08f', '#ff7eb3'][i % 5]
        return <div key={i} style={{ position: 'absolute', left: R(i + 50) * 1000 + Math.sin(u * 5 + i) * 30, top: y, width: 22, height: 12, background: c, transform: `rotate(${u * 400 + i * 40}deg)`, opacity: y > 1100 ? 0 : 1 }} /> })}
    </>
  )
}
const CNY = [['Болд', 'Цагаан сар 🥟', '#ff9a5a', '#c2410c'], ['Сараа', 'Гэр бүлээрээ ❤️', '#ff7eb3', '#7c4dff'], ['Тэмүүжин', 'Ээжийн бууз', '#ffc928', '#e8392f']]

export const EeshEp3: React.FC<Props> = ({ durs, hasVoice, timing }) => {
  const ready = useFonts()
  if (!ready) return null
  let at = 0
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SCENES3.map((s, i) => {
        const from = at; at += durs[i]
        const k = (s.design * FPS) / durs[i]
        const tm = timing?.[s.key]
        const sc = (v?: number[][]) => v?.map(([a, b]) => [a * k, b * k])
        if (s.words) WORDS[s.words] = tm ? { mom: sc(tm.mom), tem: sc(tm.tem) } : undefined
        const dur = durs[i] / FPS
        const tw = sc(tm?.tem), mw = sc(tm?.mom)
        const yes = s.id === 'uni' && tw ? tw[tw.length - 1][0] : 2.2
        const bad = s.id === 'news' && mw && mw[2] ? mw[2][0] : 1.6
        const pick = s.id === 'recap' && tm?.caps ? tm.caps[5] * k : 3.2
        const hits = s.id === 'uni' ? [yes] : s.id === 'news' ? [bad] : s.hits ?? []
        const gw = s.id === 'grad' ? tw : undefined, give = gw && gw[5] ? gw[5][0] : 1.6
        const thanks = s.id === 'shout' && tm?.caps ? tm.caps[3] * k : 2.0
        return (
          <Sequence key={i} from={from} durationInFrames={durs[i]} name={`${i + 1}. ${s.id}`}>
            <Impact k={k} hits={s.id === 'grad' ? [give, give + 1] : hits}>
              {s.id === 'recap' ? <AbsoluteFill style={{ filter: 'saturate(0) contrast(1.1)' }}><Split2 dur={dur} k={k} wa={E12A} wb={E12B} /></AbsoluteFill>
                : s.id === 'split' ? <Split2 dur={dur} k={k} wa={GJOBA} wb={GJOBB} />
                : s.id === 'end' ? <EndCard k={k} /> : s.id === 'cta' ? <Cta k={k} next={4} />
                : s.world ? <World world={s.world} dur={dur} k={k} style={{ filter: s.id === 'shout' ? 'blur(10px) brightness(.7)' : 'saturate(1.08)' }} /> : null}
            </Impact>
            {s.id === 'recap' && <RecapPick k={k} at={pick} />}
            {s.id === 'shout' && <Shout k={k} thanks={thanks} />}
            {s.id === 'uni' && <><Result k={k} yes={yes} label="Элсэлтийн хариу" /><Flash at={yes * FPS} k={k} len={6} /></>}
            {s.id === 'fee' && <Fees k={k} />}
            {s.id === 'loan' && <Extend k={k} />}
            {s.id === 'tsagaan' && <Stories k={k} items={CNY} />}
            {s.id === 'call' && <Call k={k} dur={dur} />}
            {s.id === 'top' && <Medal k={k} />}
            {s.id === 'grad' && <Grad k={k} give={give} />}
            {s.id === 'news' && <><Incoming k={k} /><Flash at={bad * FPS} k={k} len={5} /></>}
            {s.id === 'ticket' && <Ticket k={k} />}
            {s.id === 'split' && ['🇰🇷 Солонгос', '🇲🇳 Монгол'].map((c, j) => <div key={c} style={{ position: 'absolute', top: 960, left: j ? 560 : 60, width: 420, textAlign: j ? 'left' : 'right', ...OUTLINE, fontSize: 54, color: '#fff' }}>{c}</div>)}
            {s.id === 'choice' && <Choice2 k={k} a="Солонгост үлдэж, ажиллах 🇰🇷" b="Монголдоо буцаж, ажиллах 🇲🇳" />}
            {s.tag && <Place text={s.tag} />}
            <Caption2 text={s.cap} frames={durs[i]} starts={tm?.caps} />
            {hasVoice?.[i] && <Audio src={vfile(s)} />}
            <Sfx3 id={s.id} k={k} yes={yes} bad={bad} pick={pick} give={give} />
          </Sequence>
        )
      })}
      <Music3 durs={durs} />
    </AbsoluteFill>
  )
}

const Sfx3: React.FC<{ id: string; k: number; yes: number; bad: number; pick: number; give: number }> = ({ id, k, yes, bad, pick, give }) => {
  if (id === 'grad') { const f = (p: number) => p * FPS / k; return <><At f={f(give)} src={fx('hit')} vol={0.9} /><At f={f(give + 1)} src={fx('whoosh')} vol={0.7} />{[0.1, 0.2, 0.3, 1.1, 1.2].map((a) => <At key={a} f={f(give + a)} src={fx('pop')} vol={0.5} />)}</> }
  const f = (p: number) => p * FPS / k
  if (id === 'recap') return <><At f={0} src={fx('whoosh')} vol={0.5} /><At f={f(pick)} src={fx('hit')} vol={0.8} /></>
  if (id === 'shout') return <><At f={f(0.1)} src={fx('whoosh')} vol={0.6} /><At f={f(0.6)} src={fx('pop')} vol={0.6} /><At f={f(1.6)} src={fx('pop')} vol={0.7} /></>
  if (id === 'uni') return <>{[0.4, 0.8, 1.2, 1.6].filter((a) => a < yes).map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.5} />)}<At f={f(yes)} src={fx('hit')} vol={1} />{[0.1, 0.2, 0.3].map((a) => <At key={a} f={f(yes + a)} src={fx('pop')} vol={0.5} />)}</>
  if (id === 'fee') return <><At f={f(0.2)} src={fx('pop')} vol={0.6} />{[0.9, 1.1, 1.3, 1.5].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.6} />)}<At f={f(1.6)} src={fx('hit')} vol={0.8} /></>
  if (id === 'loan') return <><At f={f(2.1)} src={fx('whoosh')} vol={0.4} /><At f={f(2.3)} src={fx('hit')} vol={0.9} /></>
  if (id === 'work') return <><At f={f(2.35)} src={fx('whoosh')} vol={0.6} /><At f={f(2.6)} src={fx('hit')} vol={1} />{[2.7, 2.8, 2.9, 3.0].map((a) => <At key={a} f={f(a)} src={fx('pop')} vol={0.5} />)}</>
  if (id === 'tsagaan') return <At f={f(0.2)} src={fx('click')} vol={0.6} />
  if (id === 'top') return <><At f={f(1.6)} src={fx('whoosh')} vol={0.5} /><At f={f(2.0)} src={fx('hit')} vol={0.7} /></>
  if (id === 'news') return <>{[0, 0.35, 0.7, 1.05].map((a) => <At key={a} f={f(a)} src={fx('tick')} vol={0.7} />)}<At f={f(bad)} src={fx('hit')} vol={1} /><At f={f(bad + 0.6)} src={fx('pop')} vol={0.6} /></>
  if (id === 'ticket') return <>{[0, 1.2, 2.4].map((a) => <At key={a} f={f(a)} src={fx('whoosh')} vol={0.45} />)}<At f={f(2.9)} src={fx('pop')} vol={0.7} /></>
  if (id === 'hosp') return <><At f={0} src={fx('whoosh')} vol={0.5} /><At f={f(1.3)} src={fx('click')} vol={0.5} /></>
  if (id === 'heal') return <At f={f(1.7)} src={fx('whoosh')} vol={0.4} />
  if (id === 'choice') return <><At f={6 / k} src={fx('whoosh')} vol={0.5} /><At f={28 / k} src={fx('whoosh')} vol={0.5} /></>
  if (id === 'split') return <At f={0} src={fx('whoosh')} vol={0.5} />
  if (id === 'end') return <At f={0} src={fx('pop')} vol={0.5} />
  if (id === 'cta') return <><At f={f(0.75)} src={fx('pop')} vol={0.8} /><At f={f(1.75)} src={fx('click')} vol={0.8} /><At f={f(2.6)} src={fx('pop')} vol={0.6} /></>
  return null
}
// warm music until the best-in-class scene, the sad theme from mom's night call on
const Music3: React.FC<{ durs: number[] }> = ({ durs }) => {
  const iN = SCENES3.findIndex((s) => s.id === 'news')
  const a = durs[0], b = durs.slice(0, iN).reduce((x, y) => x + y, 0), end = durs.reduce((x, y) => x + y, 0)
  const fade = (len: number, inn = 10, out = 20) => (f: number) => 0.16 * Math.min(1, f / inn, (len - f) / out)
  return (
    <>
      <Sequence from={a} durationInFrames={b - a} name="music 1"><Audio loop src={fx('music1_synth')} volume={fade(b - a, 8, 12)} /></Sequence>
      <Sequence from={b} durationInFrames={end - b} name="music 2"><Audio loop src={fx('music2_synth')} volume={fade(end - b, 20, 45)} /></Sequence>
    </>
  )
}
