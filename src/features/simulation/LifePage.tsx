import { Suspense, lazy, useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button, LinkButton } from '../../components/ui/Button'
import { countryByIso } from '../../data/countries/countries'
import { createLife } from '../../engine/simulation/simulation'
import { newSeed } from '../../engine/rng/rng'
import { BirthProfile } from '../birth/BirthProfile'
import { loadSetup } from '../birth/setup'
import { DecisionModal } from '../decisions/DecisionModal'
import { FamilyPanel } from '../family/FamilyPanel'
import { MoneyPanel } from '../finance/MoneyPanel'
import { Memorial } from '../memorial/Memorial'
import { EndingFilm } from '../ending/EndingFilm'
import { HomeCard, LifeMapCard, MoneyCard, ProfileCard, StatusCard, ThisYearCard } from '../dashboard/Cards'
import { hasCareer, roleOf } from '../dashboard/summary'
import { ActionsPanel } from '../dashboard/ActionsPanel'
import { CareerCard, FinanceHistoryCard, FlowsCard } from '../dashboard/CareerCards'
import { useMedia } from '../../hooks/useMedia'
import { toTop } from '../../app/scroll'
import { formatMoney } from '../../utils/money'
import { Timeline } from '../timeline/Timeline'
import { AskPicker, Controls, PhoneControls, ReflectToggle, YearProgress } from './Controls'
import { ReflectionModal } from '../reflection/Reflection'
import { LifeScene } from '../pixel/PixelArt'
import { useLife } from './useLife'

// Charts (Recharts) are the heaviest code: load them after the life screen is up.
const LifeCharts = lazy(() => import('../statistics/LifeCharts'))
const TABS = ['now', 'money', 'family', 'story'] as const

export default function LifePage() {
  const { t, pick, lang } = useI18n()
  const l = t.life
  const wide = useMedia('(min-width: 1024px)')
  const xl = useMedia('(min-width: 1280px)')
  const phone = !useMedia('(min-width: 768px)')
  const [filmFor, setFilmForRaw] = useState(() => { try { return sessionStorage.getItem('1in3m.film.v1') ?? '' } catch { return '' } })
  const setFilmFor = (v: string) => { setFilmForRaw(v); try { sessionStorage.setItem('1in3m.film.v1', v) } catch { /* private mode */ } }
  const [tab, setTab] = useState<(typeof TABS)[number]>('now')
  // The tab lights up on the tap; its heavier panel (charts, timeline) renders right after, without blocking it.
  const shownTab = useDeferredValue(tab)
  const panelRef = useRef<HTMLDivElement>(null)
  const { life, error, stale, playing, setPlaying, speed, setSpeed, step, choose, start, act, ask, setAsk, reflect, setReflect, reflectAt, dismissReflect } = useLife()
  const [begun, setBegun] = useState(() => !!life && life.records.length > 0)
  // Heavy panels follow the life a beat behind so autoplay stays smooth.
  const deferredLife = useDeferredValue(life)

  useEffect(() => {
    toTop()
  }, [])
  // A new life (or its first year) opens at the top, showing the newborn, wherever the birth page was scrolled to.
  const lifeKey = life ? `${life.character.seed}:${begun}` : ''
  useLayoutEffect(() => {
    if (lifeKey) toTop()
  }, [lifeKey])

  // Space toggles autoplay (not while typing or when a dialog is open).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !life || life.pending || !life.state.alive || !begun) return
      if ((e.target as HTMLElement)?.closest('input,textarea,select,button')) return
      e.preventDefault()
      setPlaying(!playing)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [life, playing, begun, setPlaying])

  const fresh = () => {
    start(createLife(newSeed(), loadSetup()))
    setBegun(false)
    toTop()
  }

  if (!life) {
    return (
      <main className="wrap min-h-screen pt-36 pb-24">
        <p className="max-w-2xl text-lead text-paper/75">{error === 'version' ? l.versionError : l.notFound}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {stale && (
            <Button onClick={() => { start(createLife(stale.seed, stale.setup)); setBegun(false); toTop() }} arrow>
              {l.sameSeed}
            </Button>
          )}
          <Button onClick={fresh} variant={stale ? 'ghost' : 'primary'} arrow={!stale}>{l.newLife}</Button>
          <LinkButton href="#start" variant="ghost">{t.nav.start}</LinkButton>
        </div>
      </main>
    )
  }

  if (!begun && life.records.length === 0) {
    return (
      <main className="min-h-screen bg-ink">
        <BirthProfile ch={life.character} onBegin={() => { setBegun(true); step(1) }} onAnother={fresh} />
      </main>
    )
  }

  if (!life.state.alive) {
    if (filmFor !== life.character.seed + life.records.length)
      return (
        <main className="min-h-screen bg-ink">
          <EndingFilm life={life} onDone={() => { setFilmFor(life.character.seed + life.records.length); toTop() }} />
        </main>
      )
    return (
      <main className="min-h-screen bg-ink">
        <Memorial life={life} onWatch={() => setFilmFor('')} onNew={fresh} onReplay={(setup) => { start(createLife(life.character.seed, setup)); setBegun(false); toTop() }} onLive={(seed, setup) => { start(createLife(seed, setup)); setBegun(false); toTop() }} />
      </main>
    )
  }

  const s = life.state
  const id = life.character.identity
  const role = roleOf(life)
  const money = (v: number) => formatMoney(v, life.character.money, lang)
  const ctl = { playing, setPlaying, speed, setSpeed, step, disabled: !!life.pending }

  const scene = <LifeScene life={life} />
  const actions = <ActionsPanel life={life} onAct={act} />
  const career = <>{hasCareer(life) ? <CareerCard life={life} /> : null}<FlowsCard life={deferredLife ?? life} /></>
  const details = (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <MoneyPanel life={deferredLife ?? life} />
        <Suspense fallback={<div className="h-[22rem] rounded-3xl border border-line bg-coal" />}>
          <LifeCharts life={deferredLife ?? life} />
        </Suspense>
      </div>
      <FinanceHistoryCard life={deferredLife ?? life} />
    </>
  )

  const pickTab = (k: (typeof TABS)[number]) => {
    setTab(k)
    // From the bottom bar, show the chosen section from its start.
    if (phone) requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' }))
  }
  // Phone: a row in the bottom bar that scrolls sideways when big text needs more room (labels never break mid-word).
  // Tablet: the same four tabs in the page, as before.
  const tabList = (
    <div
      className={phone ? 'flex gap-1 overflow-x-auto rounded-full border border-line bg-coal p-1 [scrollbar-width:none]' : 'grid grid-cols-4 gap-1 rounded-full border border-line bg-coal p-1'}
      role="tablist"
      aria-label={t.dash.sections}
    >
      {TABS.map((k) => (
        <button
          key={k}
          type="button"
          role="tab"
          id={`tab-${k}`}
          aria-controls={`panel-${k}`}
          aria-selected={tab === k}
          onClick={() => pickTab(k)}
          className={`${phone ? 'min-h-[44px] flex-[1_0_auto] whitespace-nowrap px-3' : 'min-h-11 px-2'} rounded-full text-label font-medium leading-tight ${tab === k ? 'bg-paper text-ink' : 'text-paper/70 hover:text-paper'}`}
        >
          {t.dash.tabs[k]}
        </button>
      ))}
    </div>
  )

  return (
    <main className="min-h-screen bg-ink pt-[64px] pb-24">
      <div className="sticky top-[64px] z-40 border-b border-line bg-ink/95 md:bg-ink/92 md:backdrop-blur-md">
        <div className="wrap-wide flex flex-wrap items-center gap-x-4 gap-y-1.5 py-2 sm:gap-x-6 sm:py-2.5">
          <div className="flex min-w-0 flex-[1_1_11rem] items-center gap-3 sm:flex-none">
            <p className="flex shrink-0 items-baseline gap-1.5" aria-label={`${l.age} ${s.age}`} data-age={s.age}>
              <span className="text-[min(2.25rem,10vw)] font-semibold leading-none tabular-nums text-paper sm:text-5xl">{s.age}</span>
              <span className="text-label text-mist">{lang === 'mn' ? 'нас' : 'yrs'}</span>
            </p>
            <div className="min-w-0 text-label leading-snug">
              <h1 className="font-semibold text-paper [overflow-wrap:anywhere]">{id.displayName}</h1>
              <p className="line-clamp-2 text-mist [overflow-wrap:anywhere]"><span className="tabular-nums">{s.year}</span> · {pick(s.location.name)}{s.location.countryIso !== id.birthplace.countryIso ? `, ${pick(countryByIso(s.location.countryIso).name)}` : ''}</p>
            </div>
          </div>
          <dl className="flex min-w-0 flex-wrap justify-end gap-x-5 gap-y-1 text-label max-sm:ml-auto max-sm:text-right" aria-live="polite">
            <div className="hidden min-w-0 sm:block"><dt className="text-mist">{t.dash.doing}</dt><dd className="max-w-48 truncate font-medium">{pick(role.title)}</dd></div>
            {!(s.age < 18 && s.livingWithParents) && <div className="min-w-0"><dt className="text-mist">{t.dash.monthly}</dt><dd className="font-medium tabular-nums [overflow-wrap:anywhere]">{money(s.income)}</dd></div>}
            <div className="min-w-0"><dt className="text-mist">{l.netWorth}</dt><dd className={`font-medium tabular-nums [overflow-wrap:anywhere] ${s.netWorth < 0 ? 'text-bad' : 'text-ember'}`}>{money(s.netWorth)}</dd></div>
            {life.pending && <div className="hidden self-end text-ember sm:block">{l.pausedForDecision}</div>}
          </dl>
          <div className="ml-auto hidden md:block">
            <Controls {...ctl} />
          </div>
        </div>
        <div className="wrap-wide flex items-center gap-4 pb-2">
          <div className="flex-1"><YearProgress year={s.year} /></div>
          <div className="hidden items-center gap-4 lg:flex"><AskPicker ask={ask} setAsk={setAsk} /><ReflectToggle on={reflect} set={setReflect} /></div>
        </div>
      </div>
      <PhoneControls {...ctl} tabs={phone && !wide ? tabList : undefined} />

      {wide ? (
        <div className="wrap-wide mt-5 space-y-4">
          <div className={`grid items-start gap-4 ${xl ? 'grid-cols-[290px_minmax(0,1fr)_340px]' : 'grid-cols-[300px_minmax(0,1fr)]'}`}>
            <div className="space-y-4">
              <ProfileCard life={life} />
              <StatusCard life={life} />
              {xl ? <LifeMapCard life={life} /> : <><MoneyCard life={life} />{career}<HomeCard life={life} /><FamilyPanel life={life} /><LifeMapCard life={life} /></>}
            </div>
            <div className="space-y-4">
              {scene}
              <ThisYearCard life={life} />
              {actions}
              <Timeline life={life} />
            </div>
            {xl && (
              <div className="space-y-4">
                <MoneyCard life={life} />
                {career}
                <HomeCard life={life} />
                <FamilyPanel life={life} />
              </div>
            )}
          </div>
          {details}
        </div>
      ) : (
        <div className="wrap-wide mt-4 space-y-4">
          {scene}
          {!phone && tabList}
          <div ref={panelRef} role="tabpanel" id={`panel-${shownTab}`} aria-labelledby={`tab-${shownTab}`} className="scroll-mt-40 space-y-4">
            {shownTab === 'now' && <><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><AskPicker ask={ask} setAsk={setAsk} /><ReflectToggle on={reflect} set={setReflect} /></div><ThisYearCard life={life} />{actions}<StatusCard life={life} /><ProfileCard life={life} /></>}
            {shownTab === 'money' && <><MoneyCard life={life} />{career}<HomeCard life={life} />{details}</>}
            {shownTab === 'family' && <FamilyPanel life={life} />}
            {shownTab === 'story' && <><Timeline life={life} /><LifeMapCard life={life} /></>}
          </div>
        </div>
      )}
      <div className="wrap-wide mt-4">
        <details className="rounded-2xl border border-line p-5 text-label text-paper/70">
          <summary className="cursor-pointer font-medium text-paper">{l.assumptions}</summary>
          <ul className="mt-3 space-y-2">
            {l.assumptionList.map((a) => <li key={a}>· {a}</li>)}
          </ul>
        </details>
      </div>

      {life.pending && <DecisionModal prompt={life.pending} onChoose={choose} />}
      {!life.pending && reflectAt !== null && begun && <ReflectionModal life={life} age={reflectAt} onClose={dismissReflect} onTurnOff={() => { setReflect(false); dismissReflect() }} />}
    </main>
  )
}
