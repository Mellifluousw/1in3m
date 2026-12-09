import { Suspense, lazy, useDeferredValue, useEffect, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button, LinkButton } from '../../components/ui/Button'
import { countryByIso } from '../../data/countries/countries'
import { occupationById } from '../../data/occupations/occupations'
import { createLife } from '../../engine/simulation/simulation'
import { newSeed } from '../../engine/rng/rng'
import { BirthProfile } from '../birth/BirthProfile'
import { loadSetup } from '../birth/setup'
import { DecisionModal } from '../decisions/DecisionModal'
import { FamilyPanel } from '../family/FamilyPanel'
import { MoneyPanel } from '../finance/MoneyPanel'
import { Memorial } from '../memorial/Memorial'
import { Dashboard } from '../statistics/Dashboard'
import { CountryFacts } from '../statistics/CountryFacts'
import { Timeline } from '../timeline/Timeline'
import { Controls, PhoneControls } from './Controls'
import { LifeScene } from '../pixel/PixelArt'
import { useLife } from './useLife'

// Charts (Recharts) are the heaviest code: load them after the life screen is up.
const LifeCharts = lazy(() => import('../statistics/LifeCharts'))

export default function LifePage() {
  const { t, pick } = useI18n()
  const l = t.life
  const { life, error, stale, playing, setPlaying, speed, setSpeed, step, choose, start } = useLife()
  const [begun, setBegun] = useState(() => !!life && life.records.length > 0)
  // Heavy panels follow the life a beat behind so autoplay stays smooth.
  const deferredLife = useDeferredValue(life)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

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
    window.scrollTo(0, 0)
  }

  if (!life) {
    return (
      <main className="wrap min-h-screen pt-36 pb-24">
        <p className="max-w-2xl text-lead text-paper/75">{error === 'version' ? l.versionError : l.notFound}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {stale && (
            <Button onClick={() => { start(createLife(stale.seed, stale.setup)); setBegun(false); window.scrollTo(0, 0) }} arrow>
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
    return (
      <main className="min-h-screen bg-ink">
        <Memorial life={life} onNew={fresh} onReplay={(setup) => { start(createLife(life.character.seed, setup)); setBegun(false); window.scrollTo(0, 0) }} />
      </main>
    )
  }

  const s = life.state
  const last = life.records[life.records.length - 1]
  const id = life.character.identity
  return (
    <main className="min-h-screen bg-ink pt-24 pb-24">
      <div className="sticky top-16 z-40 border-b border-line bg-ink/92 backdrop-blur-md">
        <div className="wrap flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h1 className="text-lg font-semibold">{id.displayName}</h1>
            <span className="text-label"><span className="text-mist">{l.age} </span><span className="tabular-nums text-ember">{s.age}</span></span>
            <span className="text-label"><span className="text-mist">{l.year} </span><span className="tabular-nums">{s.year}</span></span>
            <span className="text-label"><span className="text-mist">{l.place} </span>{pick(s.location.name)}</span>
          </div>
          <div className="hidden md:block">
            <Controls playing={playing} setPlaying={setPlaying} speed={speed} setSpeed={setSpeed} step={step} disabled={!!life.pending} />
          </div>
        </div>
      </div>
      <PhoneControls playing={playing} setPlaying={setPlaying} speed={speed} setSpeed={setSpeed} step={step} disabled={!!life.pending} />

      <div className="wrap mt-8">
        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-1 text-label text-paper/70" aria-live="polite">
          <span>{last ? pick(last.activity) : ''}</span>
          {s.job && <span>{l.occupation}: {pick(occupationById(s.job.occupationId).name)}</span>}
          <span>{l.education}: {l.eduLevels[s.eduLevel]}</span>
          {s.location.countryIso !== id.birthplace.countryIso && <span>{pick(countryByIso(s.location.countryIso).name)}</span>}
          {life.pending && <span className="text-ember">{l.pausedForDecision}</span>}
        </div>
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <div className="space-y-5">
            <Dashboard life={life} />
            <FamilyPanel life={life} />
            <CountryFacts iso3={life.state.location.countryIso} />
          </div>
          <div className="space-y-5">
            <LifeScene life={life} />
            <Timeline life={life} />
            <MoneyPanel life={deferredLife ?? life} />
            <Suspense fallback={<div className="h-[22rem] rounded-3xl border border-line bg-coal" />}>
              <LifeCharts life={deferredLife ?? life} />
            </Suspense>
          </div>
        </div>
        <details className="mt-5 rounded-3xl border border-line p-6 text-label text-paper/70">
          <summary className="cursor-pointer font-medium text-paper">{l.assumptions}</summary>
          <ul className="mt-3 space-y-2">
            {l.assumptionList.map((a) => <li key={a}>· {a}</li>)}
          </ul>
        </details>
      </div>

      {life.pending && <DecisionModal prompt={life.pending} onChoose={choose} />}
    </main>
  )
}
