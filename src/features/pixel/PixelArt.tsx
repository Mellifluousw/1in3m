import { useEffect, useMemo, useRef } from 'react'
import { useI18n } from '../../app/i18n'
import { who } from '../../engine/family/kin'
import type { Character, Life } from '../../engine/types'
import { initialKin } from '../../engine/family/kin'
import { drawPlace, drawScene, familyAt, homeKind, kidCtxOf, lifeSceneAt, paint, placePeople, portraitOf, sceneForYear, skyFor, ART, PLACE_LABEL, type FamilyAt } from './pixel'
import type { Buf } from './art.js'

const crisp = { imageRendering: 'pixelated' as const }

export function PixelCanvas({ buf, label, className = '' }: { buf: Buf; label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) paint(ref.current, buf)
  }, [buf])
  return <canvas ref={ref} role="img" aria-label={label} className={`block h-auto w-full ${className}`} style={crisp} />
}

function Caption({ ch, members, home }: { ch: Character; members: FamilyAt['members']; home: string }) {
  const { pick, lang } = useI18n()
  const people = members.filter((m) => m.kind !== 'pet')
  const parents = people.filter((m) => m.role === 'mother' || m.role === 'father').length
  const sibs = people.filter((m) => m.role === 'brother' || m.role === 'sister').length
  const with_ = lang === 'mn'
    ? [parents === 2 ? 'аав ээжтэйгээ' : people.some((m) => m.role === 'mother') ? 'ээжтэйгээ' : parents ? 'аавтайгаа' : '', sibs ? `${sibs} ах дүүтэйгээ` : ''].filter(Boolean).join(', ')
    : [parents === 2 ? 'your parents' : people.some((m) => m.role === 'mother') ? 'your mother' : parents ? 'your father' : '', sibs ? `${sibs} ${sibs === 1 ? 'sibling' : 'brothers and sisters'}` : ''].filter(Boolean).join(' and ')
  const list = people.map((m) => {
    if (m.role === 'me') return `${lang === 'mn' ? 'Би' : 'Me'}, ${m.age}`
    const r = m.kin ? pick(who(m.kin, ch)).replace(/^your /, '') : m.name ?? ''
    return `${r[0].toUpperCase()}${r.slice(1)}, ${m.age}`
  })
  return (
    <div className="p-4 sm:p-5">
      <p className="font-medium">{home}{with_ ? ` · ${with_}` : ''}</p>
      <p className="mt-2 text-label text-mist">{list.join(' · ')}</p>
    </div>
  )
}

/** The birth card: pixel portrait on the left, home and family scene on the right. */
export function BirthScene({ ch }: { ch: Character }) {
  const { pick } = useI18n()
  const iso = ch.identity.birthplace.countryIso
  const data = useMemo(() => {
    const kin = initialKin(ch)
    const kind = homeKind(iso, ch.identity.birthplace.settlement, ch.environment.housing.en)
    const fam = familyAt(ch, kin, 0, 0, { countryside: kind === 'ger-steppe' || kind === 'ger-district' })
    const { night, winter } = skyFor(ch.seed, ch.identity.birthYear)
    return { fam, buf: drawScene(kind, ART.hash(`${ch.seed}|${kind}`), night, winter, fam.members), portrait: portraitOf(ch, 0) }
  }, [ch, iso])
  return (
    <div className="grid overflow-hidden rounded-3xl border border-line bg-coal sm:grid-cols-[1fr_3fr]">
      <div className="flex items-center gap-4 border-b border-line p-4 sm:flex-col sm:items-start sm:border-r sm:border-b-0 sm:p-5">
        <div className="w-20 overflow-hidden rounded-lg border border-line sm:w-full sm:max-w-40">
          <PixelCanvas buf={data.portrait} label={pick({ mn: `${ch.identity.displayName}-ийн хөрөг`, en: `Portrait of ${ch.identity.displayName}` })} />
        </div>
        <div className="text-label">
          <p className="font-mono text-ember">{ch.identity.birthYear} · {iso}</p>
          <p className="mt-1 font-semibold text-paper">{ch.identity.displayName}</p>
        </div>
      </div>
      <div>
        <PixelCanvas buf={data.buf} label={pick({ mn: 'Гэр орон ба гэр бүл', en: 'Home and family' })} />
        <Caption ch={ch} members={data.fam.members} home={`${pick(ch.identity.birthplace.name)} · ${pick(ch.environment.housing)}`} />
      </div>
    </div>
  )
}

/** The life screen's scene: most years the place where the day is spent, big years and some others at home. */
export function LifeScene({ life }: { life: Life }) {
  const { pick } = useI18n()
  const age = life.state.age
  const ch = life.character
  const last = life.records[life.records.length - 1]
  const kinKey = [life.state.kin.mother, life.state.kin.father, ...life.state.kin.siblings, life.state.kin.partner, ...life.state.kin.kids].map((k) => (k ? `${k.name}${k.alive ? 1 : 0}` : '')).join()
  const kid = useMemo(() => kidCtxOf(life, last?.age ?? 0, last?.activity.en ?? ''), [life, last])
  const kidKey = `${kid.home}|${kid.mn}|${kid.atSchool}`
  const where = useMemo(
    () => sceneForYear(ch.seed, last?.events, last?.age ?? 0, last?.activity.en ?? '', last?.occupation?.en, life.state.businessKind, kid),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ch.seed, last, life.state.businessKind, kidKey],
  )
  const moment = where.at === 'home' ? where.moment : null
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const home = useMemo(() => (where.at === 'home' ? lifeSceneAt(life, age, moment) : null), [ch.seed, age, kinKey, life.state.location.name.en, moment, where.at])
  const place = useMemo(() => {
    if (where.at !== 'place') return null
    const { night, winter } = skyFor(ch.seed, ch.identity.birthYear + age)
    const members = placePeople(ch, where.place, age, last?.occupation?.en, life.state.kin, life.state.age)
    return drawPlace(where.place, ART.hash(`${ch.seed}|${where.place}`), night, winter, members, undefined, undefined, where.opts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch, where, age, kinKey])
  const top = last ? [...last.events].sort((a, b) => Number(!!b.important) - Number(!!a.important))[0] : undefined
  if (where.at === 'place' && place) {
    const sub = where.why === 'work' ? (life.state.employment ? pick(life.state.employment.employer) : last?.occupation ? pick(last.occupation) : '') : pick(life.state.location.name)
    return (
      <div className="overflow-hidden rounded-3xl border border-line bg-coal">
        <PixelCanvas buf={place} label={pick(PLACE_LABEL[where.place])} />
        <div className="p-4 sm:p-5">
          <p className="font-medium">{pick(PLACE_LABEL[where.place])}{sub ? ` · ${sub}` : ''}</p>
          {top && <p className="mt-2 text-label text-mist">{pick(top.title)}</p>}
        </div>
      </div>
    )
  }
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-coal">
      <PixelCanvas buf={home!.buf} label={pick({ mn: 'Гэр орон ба ойр дотны хүмүүс', en: 'Home and the people around you' })} />
      <Caption ch={ch} members={home!.members} home={pick(life.state.location.name)} />
    </div>
  )
}
