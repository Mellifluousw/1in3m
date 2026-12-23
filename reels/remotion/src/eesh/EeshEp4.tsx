// ЭЕШ Reel, Episode 4: Ep3's А path, he stays and works in Korea. Recap, best comment, job hunt, interview, hired, dad's loan paid off, overtime,
// scolded, mom's call, promotion, friends' lives on the phone, an offer from Ulaanbaatar, the new А/Б, like and follow.
// Voice: public/voice4/<key>.mp3 + timings.json (voice2.py LINES_4, made by voice_omni.py with EP=4).
import React from 'react'
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, CalculateMetadataFunction } from 'remotion'
import { getAudioDurationInSeconds } from '@remotion/media-utils'
import { FPS, FONT, SAFE_CX, OUTLINE, World, Flash, EndCard, useFonts, fx, At } from './Eesh'
import { Caption2, Impact, Place, T, popAt, Stories, Choice2, Split2, Call } from './EeshEp2'
import { Result, Cta, Shout } from './EeshEp2B'
import { Card } from './EeshEp3'
// @ts-expect-error plain JS scenes
import { WORDS, E7, E8, E11 } from './scenes3.js'
// @ts-expect-error plain JS scenes
import { GJOBA, GJOBB } from './scenes4.js'
// @ts-expect-error plain JS scenes
import { GINTERVIEW, GHIRED, GDADSMS, GNIGHT, GSCOLD, GPROMO, G13A, G13B } from './scenes5.js'

type W = { stage: object; make: (st: unknown, dur: number, k?: number) => (t: number) => void }
// cue: caption chunk number + the design second of the scene's big action, so the hit lands on the spoken words
type Scene = { id: string; key: string; design: number; secs: number; cap: string; world?: W; tag?: string; hits?: number[]; words?: number; cue?: [number, number] }
export const SCENES4: Scene[] = [
  { id: 'recap', key: '1', secs: 5, design: 5, tag: 'Өмнөх анги', cap: 'Өмнөх ангид / чи бакалаврын / дипломоо авлаа. / Та нар / А гэж сонголоо. / Чи Солонгост / үлдэж ажиллана.' },
  { id: 'shout', key: 'shout', secs: 3.8, design: 5, world: E11, tag: 'Шилдэг коммент', cap: 'Өмнөх рийлийн / хамгийн гоё / коммент. / Баярлалаа, / найз минь!' },
  { id: 'hunt', key: '2', secs: 5.6, design: 4, world: E7, cue: [6, 3], hits: [1.2, 1.9, 3], tag: 'Солонгос · Түрээсийн өрөө', cap: 'Гэхдээ / ажил олох / амаргүй. / Өдөр бүр / өргөдөл явууллаа. / Хариу нь... / татгалзлаа.' },
  { id: 'interview', key: '3', secs: 4.5, design: 4.5, world: GINTERVIEW, cue: [4, 2.9], hits: [1.8, 2.9], tag: 'Сеул · Ярилцлага', cap: 'Эцэст нь / нэг компани / чамайг / ярилцлагад дуудлаа. / Чиний гар / чичирч байна.' },
  { id: 'hired', key: '4', secs: 4, design: 4, world: GHIRED, cue: [3, 1.0], tag: 'Сеул · Эхний өдөр', cap: 'Маргааш нь / утас дуугарлаа. / Чи / ажилд орлоо!' },
  { id: 'loan', key: '5', secs: 6, design: 6, world: GDADSMS, cue: [3, 2.0], tag: 'Улаанбаатар · Гэр', cap: 'Анхны цалингаараа / чи аавынхаа / зээлийг төллөө. / Аав чинь / мессежийг уншаад / нулимсаа нуулаа.' },
  { id: 'night', key: '6', secs: 4.5, design: 4.5, world: GNIGHT, cue: [2, 1.9], hits: [1.9], tag: 'Сеул · Оффис · Шөнө', cap: 'Гэхдээ / ажил хүнд. / Орой бүр / илүү цагаар. / Шөнө дунд / хүртэл.' },
  { id: 'scold', key: '7', secs: 4.5, design: 4.5, world: GSCOLD, cue: [2, 1.4], hits: [1.4, 2.0], tag: 'Сеул · Оффис', cap: 'Нэг өдөр / чи алдаа гаргалаа. / Дарга чинь / бүгдийн өмнө / чамайг загналаа.' },
  { id: 'call', key: '8', secs: 4.5, design: 5, world: E8, words: 11, tag: 'Видео дуудлага · Шөнө', cap: 'Хүү минь, / ядарч байна уу? / Гэртээ / ирэх үү? / Үгүй ээ, / ээж ээ. / Би чадна.' },
  { id: 'promo', key: '9', secs: 4.5, design: 4, world: GPROMO, cue: [4, 1.6], tag: 'Сеул · 2 жилийн дараа', cap: 'Чи / бууж өгсөнгүй. / Хоёр жилийн дараа / чи багийн / ахлагч боллоо!' },
  { id: 'friends', key: '10', secs: 5, design: 4, world: E7, cue: [4, 1.4], tag: 'Түрээсийн өрөө · Орой', cap: 'Гэхдээ / утсан дээр / найзууд чинь / хурим хийж, / хүүхэдтэй болж, / гэрээ авч байна.' },
  { id: 'offer', key: '11', secs: 5, design: 5, world: E11, cue: [2, 1.2], hits: [1.2], tag: 'Түрээсийн өрөө · Шөнө', cap: 'Тэгтэл / Улаанбаатараас / ажлын санал ирлээ. / Цалин нь бага. / Гэхдээ гэрээсээ / арван минут.' },
  { id: 'choice', key: '12', secs: 4.2, design: 5, world: E11, tag: 'Сонголт', cap: 'Солонгост үлдэж, / цаашаа дэвших үү? / Монголдоо очиж, / шинээр эхлэх үү?' },
  { id: 'split', key: '13', secs: 6, design: 6, cap: 'А бол / том компани, / өндөр цалин. / Гэхдээ / гэр бүл чинь хол. / Б бол / аав ээжийнхээ / дэргэд. / Гэхдээ / бүгдийг эхнээс нь.' },
  { id: 'end', key: '16', secs: 5, design: 5, cap: 'Ван ин три эм. / Чи бол Тэмүүлэн. / А юу, Б юу? / Коммент бич.' },
  { id: 'cta', key: 'cta', secs: 4.4, design: 4.4, cap: 'Лайк дараад, / follow / хийгээрэй. / Дараагийн анги / удахгүй!' },
]

type Timing = Record<string, { mom?: number[][]; tem?: number[][]; caps?: number[] }>
type Props = { durs: number[]; hasVoice: boolean[]; timing: Timing }
const planned = SCENES4.map((s) => Math.round(s.secs * FPS))
export const EP4_LEN = planned.reduce((a, b) => a + b, 0)
export const ep4Defaults: Props = { durs: planned, hasVoice: SCENES4.map(() => false), timing: {} }
const vfile = (s: Scene) => staticFile(`voice4/${/^\d+$/.test(s.key) ? s.key.padStart(2, '0') : s.key}.mp3`)

export const calcEp4: CalculateMetadataFunction<Props> = async () => {
  const got = await Promise.all(SCENES4.map(async (s) => {
    try { const sec = await getAudioDurationInSeconds(vfile(s)); return [Math.round(Math.max(sec + 0.35, s.secs) * FPS), true] as const } catch (_e) { return [Math.round(s.secs * FPS), false] as const }
  }))
  let timing: Timing = {}
  try { const r = await fetch(staticFile('voice4/timings.json')); if (r.ok) timing = await r.json() } catch (_e) { /* planned spans */ }
  const durs = got.map((g) => g[0])
  return { durationInFrames: durs.reduce((a, b) => a + b, 0), props: { durs, hasVoice: got.map((g) => g[1]), timing } }
}

// ------------------------------------------------------------ overlays
const Stamp: React.FC<{ t: number; at: number; text: string; color?: string; size?: number; top?: number }> = ({ t, at, text, color = '#ff4b4b', size = 84, top = 330 }) =>
  t < at ? null : <div style={{ position: 'absolute', left: SAFE_CX - 360, width: 720, top, textAlign: 'center', ...OUTLINE, color, fontSize: size, lineHeight: 1.05, transform: `rotate(-6deg) scale(${popAt(t, at, 0.2)})` }}>{text}</div>

// recap: Ep3's two offices in grey, then the А side lights up
const PickA: React.FC<{ k: number; at: number }> = ({ k, at }) => {
  const t = T(k), on = t > at
  return <>
    <div style={{ position: 'absolute', left: 540, top: 0, width: 540, height: 1920, background: `rgba(0,0,0,${on ? 0.6 : 0})` }} />
    {on && <div style={{ position: 'absolute', left: 30, width: 480, top: 520, textAlign: 'center', ...OUTLINE, color: '#4b93ff', fontSize: 190, transform: `scale(${popAt(t, at, 0.3)})` }}>А ✔</div>}
  </>
}
// hunt: applications go out, every answer is a red stamp
const Rejections: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  return <>{[1.2, 1.9, 3].map((at, i) => {
    const a = 0.15 + i * 0.25
    return t < a ? null : (
      <div key={i} style={{ position: 'absolute', left: 50 + i * 40, width: 700, top: 250 + i * 190, padding: '20px 28px', borderRadius: 26, background: '#fffdf6', border: '6px solid #111', boxShadow: '0 10px 0 #111', fontFamily: FONT, fontWeight: 900, color: '#111', transform: `rotate(${[-3, 2, -2][i]}deg) scale(${popAt(t, a)})` }}>
        <div style={{ fontSize: 42 }}>📄 Өргөдөл №{i + 1}</div>
        <div style={{ fontSize: 34, color: '#666' }}>{t < at ? 'Илгээсэн...' : 'Хариу ирсэн'}</div>
        {t > at && <div style={{ position: 'absolute', right: 18, top: 34, padding: '4px 16px', border: '7px solid #c8323c', borderRadius: 14, color: '#c8323c', background: 'rgba(255,253,246,.9)', fontSize: 46, transform: `rotate(-9deg) scale(${popAt(t, at, 0.18)})` }}>ТАТГАЛЗАВ</div>}
      </div>
    )
  })}</>
}
// loan: his first salary goes straight to dad's loan
const Paid: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k), w = interpolate(t, [0.4, 1.5], [100, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  if (t > 4.2) return null
  return (
    <Card t={t} at={0.1} top={260}>
      <div style={{ fontSize: 42 }}>🏦 Аавын зээл</div>
      <div style={{ marginTop: 14, height: 44, borderRadius: 22, background: '#d8f3e4', overflow: 'hidden' }}><div style={{ width: `${w}%`, height: '100%', background: '#e8392f' }} /></div>
      {t > 1.5 && <div style={{ marginTop: 14, fontSize: 60, color: '#22a06b', transform: `scale(${popAt(t, 1.5, 0.2)})` }}>✔ ТӨЛӨГДСӨН</div>}
    </Card>
  )
}
const Offer: React.FC<{ k: number }> = ({ k }) => {
  const t = T(k)
  return (
    <Card t={t} at={1.2} top={250} rot={-2}>
      <div style={{ fontSize: 36, color: '#666' }}>✉️ Шинэ мэйл</div>
      <div style={{ fontSize: 56, lineHeight: 1.05 }}>АЖЛЫН САНАЛ</div>
      <div style={{ fontSize: 42, color: '#2f7be0', marginTop: 6 }}>📍 Улаанбаатар 🇲🇳</div>
    </Card>
  )
}
const BEST = { user: 'dolgoon.naranbaatar', text: 'A songoson deer shuu sain ajilj bgd aav eejiigee bayrluul' }
const LIVES = [['Болд', 'Хурим 💍', '#ff9a5a', '#c2410c'], ['Сараа', 'Манай бяцхан 👶', '#ff7eb3', '#7c4dff'], ['Тэмүүжин', 'Шинэ гэр 🔑', '#ffc928', '#e8392f']]

export const EeshEp4: React.FC<Props> = ({ durs, hasVoice, timing }) => {
  const ready = useFonts()
  if (!ready) return null
  let at = 0
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {SCENES4.map((s, i) => {
        const from = at; at += durs[i]
        const tm = timing?.[s.key]
        const cueSec = s.cue && tm?.caps?.[s.cue[0]]
        const k = cueSec ? s.cue![1] / cueSec : (s.design * FPS) / durs[i]
        const sc = (v?: number[][]) => v?.map(([a, b]) => [a * k, b * k])
        if (s.words) WORDS[s.words] = tm ? { mom: sc(tm.mom), tem: sc(tm.tem) } : undefined
        const dur = durs[i] / FPS, friends = s.id === 'friends'
        const pick = tm?.caps ? tm.caps[friends ? 5 : 4] * k : friends ? 2.6 : 3.2 // recap: the А stamp; friends: the third story opens on its words
        const hits = s.id === 'recap' ? [pick] : s.id === 'hired' ? [1.0] : s.id === 'promo' ? [1.6] : s.hits ?? []
        return (
          <Sequence key={i} from={from} durationInFrames={durs[i]} name={`${i + 1}. ${s.id}`}>
            <Impact k={k} hits={hits}>
              {s.id === 'recap' ? <AbsoluteFill style={{ filter: 'saturate(0) contrast(1.1)' }}><Split2 dur={dur} k={k} wa={GJOBA} wb={GJOBB} /></AbsoluteFill>
                : s.id === 'split' ? <Split2 dur={dur} k={k} wa={G13A} wb={G13B} />
                : s.id === 'end' ? <EndCard k={k} /> : s.id === 'cta' ? <Cta k={k} next={5} />
                : s.world ? <World world={s.world} dur={dur} k={k} style={{ filter: s.id === 'shout' ? 'blur(10px) brightness(.7)' : 'saturate(1.08)' }} /> : null}
            </Impact>
            {s.id === 'recap' && <PickA k={k} at={pick} />}
            {s.id === 'shout' && <Shout k={k} thanks={tm?.caps ? tm.caps[3] * k : 2} comment={BEST} avatar="eesh/shout_avatar4.png" />}
            {s.id === 'hunt' && <Rejections k={k} />}
            {s.id === 'hired' && <><Result k={k} yes={1.0} label="Компанийн хариу" okText="АЖИЛД ОРЛОО" /><Flash at={1.0 * FPS} k={k} len={6} /></>}
            {s.id === 'loan' && <Paid k={k} />}
            {s.id === 'scold' && <ScoldMark k={k} />}
            {s.id === 'call' && <Call k={k} dur={dur} />}
            {s.id === 'promo' && <><PromoStamp k={k} /><Flash at={1.6 * FPS} k={k} len={6} /></>}
            {s.id === 'friends' && <Stories k={k} items={LIVES} plate={false} at={[0.2, 1.4, pick]} />}
            {s.id === 'offer' && <Offer k={k} />}
            {s.id === 'choice' && <Choice2 k={k} a="Солонгост үлдэж, дэвших 🇰🇷" b="Монголдоо очиж, шинээр эхлэх 🇲🇳" />}
            {s.tag && <Place text={s.tag} />}
            <Caption2 text={s.cap} frames={durs[i]} starts={tm?.caps} />
            {hasVoice?.[i] && <Audio src={vfile(s)} />}
            <Sfx4 id={s.id} k={k} pick={pick} />
          </Sequence>
        )
      })}
      <Music4 durs={durs} />
    </AbsoluteFill>
  )
}
const ScoldMark: React.FC<{ k: number }> = ({ k }) => { const t = T(k); return t > 2.8 ? null : <Stamp t={t} at={0.5} text="✖ АЛДАА" size={110} /> }
const PromoStamp: React.FC<{ k: number }> = ({ k }) => <Stamp t={T(k)} at={1.6} text="⭐ БАГИЙН АХЛАГЧ" color="#ffc928" size={74} top={300} />

const Sfx4: React.FC<{ id: string; k: number; pick: number }> = ({ id, k, pick }) => {
  const S = (list: [number, string, number][]) => <>{list.map(([p, n, v], i) => <At key={i} f={p * FPS / k} src={fx(n as never)} vol={v} />)}</>
  if (id === 'recap') return S([[0, 'whoosh', 0.23], [pick, 'hit', 0.64]])
  if (id === 'shout') return S([[0.1, 'whoosh', 0.27], [0.6, 'pop', 0.18], [1.6, 'pop', 0.21]])
  if (id === 'hunt') return S([[0.15, 'pop', 0.15], [0.4, 'pop', 0.15], [0.65, 'pop', 0.15], [1.2, 'hit', 0.56], [1.9, 'hit', 0.64], [3, 'hit', 0.8]])
  if (id === 'interview') return S([[0, 'whoosh', 0.23], [1.8, 'hit', 0.32], [2.9, 'hit', 0.32], [3.1, 'tick', 0.3], [3.3, 'tick', 0.3], [3.5, 'tick', 0.3]])
  if (id === 'hired') return S([[0.2, 'tick', 0.3], [0.5, 'tick', 0.3], [1.0, 'hit', 0.8], [1.1, 'pop', 0.1], [1.25, 'pop', 0.1]])
  if (id === 'loan') return S([[0.1, 'pop', 0.18], [0.6, 'tick', 0.25], [0.9, 'tick', 0.25], [1.2, 'tick', 0.25], [1.5, 'hit', 0.48]])
  if (id === 'night') return S([[1.6, 'whoosh', 0.27], [1.9, 'hit', 0.8], [2.0, 'pop', 0.15], [3.0, 'tick', 0.35]])
  if (id === 'scold') return S([[0.5, 'pop', 0.18], [1.1, 'whoosh', 0.27], [1.4, 'hit', 0.72], [2.0, 'hit', 0.56]])
  if (id === 'promo') return S([[0, 'whoosh', 0.18], [1.6, 'hit', 0.8], [1.7, 'pop', 0.1], [1.85, 'pop', 0.1]])
  if (id === 'friends') return S([[0.2, 'click', 0.27], [1.4, 'click', 0.27], [pick, 'click', 0.27]])
  if (id === 'offer') return S([[1.2, 'hit', 0.48]])
  if (id === 'choice') return S([[0.2, 'whoosh', 0.23], [0.93, 'whoosh', 0.23]])
  if (id === 'split') return S([[0, 'whoosh', 0.23]])
  if (id === 'end') return S([[0, 'pop', 0.15]])
  if (id === 'cta') return S([[0.75, 'pop', 0.24], [1.75, 'click', 0.36], [2.6, 'pop', 0.18]])
  return null
}
// warm music until the first-salary scene, the sad theme for overtime, scolding and mom's call, warm again from the promotion on
const Music4: React.FC<{ durs: number[] }> = ({ durs }) => {
  const at = (id: string) => durs.slice(0, SCENES4.findIndex((s) => s.id === id)).reduce((x, y) => x + y, 0), end = durs.reduce((x, y) => x + y, 0)
  const part = (a: number, b: number, src: 'music1_synth' | 'music2_synth', out: number) => (
    <Sequence key={a} from={a} durationInFrames={b - a} name={src}><Audio loop src={fx(src)} volume={(f) => 0.08 * Math.max(0, Math.min(1, f / 12, (b - a - f) / out))} /></Sequence>
  )
  return <>{part(durs[0], at('night'), 'music1_synth', 15)}{part(at('night'), at('promo'), 'music2_synth', 15)}{part(at('promo'), at('friends'), 'music1_synth', 15)}{part(at('friends'), end, 'music2_synth', 45)}</>
}
