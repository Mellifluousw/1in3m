import { Suspense, lazy, useEffect, useState } from 'react'
import { toTop } from '../../app/scroll'
import { useI18n } from '../../app/i18n'
import { Button, LinkButton } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { CITY_CARD, PixelPostcard, STEPPE_CARD } from '../landing/HeroAlbum'
import { loadSetup, saveSetup, type BirthSetup, type GenderPref, type Realism, type SimMode } from './setup'
import { Rng, newSeed } from '../../engine/rng/rng'
import { go } from '../../hooks/useRoute'
import { loadCurrent, loadHistory, newSaved, runKey, saveCurrent } from '../simulation/lifeStore'

const StartExtras = lazy(() => import('../challenge/StartExtras'))
const MyLives = lazy(() => import('./MyLives'))

/**
 * Pre-birth setup. Real, persisted state; the birth generator itself lands in Phase 3,
 * so "Be born" stays disabled with a visible reason instead of faking a life.
 */
export function StartPage() {
  const { t } = useI18n()
  const s = t.start
  const [current] = useState(loadCurrent)
  const [history] = useState(loadHistory)
  const resumable = current && !history.some((h) => runKey(h) === runKey(current)) ? current : null
  const born = () => {
    saveSetup(setup)
    saveCurrent(newSaved(newSeed(), setup))
    go('life')
  }
  /** Start at a random age (1–30): the years before are lived by the character on their own. */
  const jump = async () => {
    saveSetup(setup)
    // The engine loads only when needed, so the start page stays light.
    const [{ createLife }, { stepLife }] = await Promise.all([import('../../engine/simulation/simulation'), import('../simulation/useLife')])
    for (let tries = 0; tries < 6; tries++) {
      const seed = newSeed()
      const target = Rng.from(seed, 'jump-in').int(1, 30)
      let l = createLife(seed, setup)
      l = stepLife(l, target, 'none')
      if (!l.state.alive) continue
      saveCurrent({ seed, setup, decisions: l.decisions, engineVersion: l.character.engineVersion, years: l.records.length })
      go('life')
      return
    }
    born()
  }
  const [setup, setSetup] = useState<BirthSetup>(loadSetup)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    toTop()
  }, [])
  const update = (patch: Partial<BirthSetup>) => {
    const next = { ...setup, ...patch }
    setSetup(next)
    setSaved(saveSetup(next))
  }

  const modes: { id: SimMode; name: string; tag: string; draw: typeof STEPPE_CARD }[] = [
    { id: 'mongolia', name: t.worlds.mongolia.name, tag: t.worlds.mongolia.tag, draw: STEPPE_CARD },
    { id: 'world', name: t.worlds.world.name, tag: t.worlds.world.tag, draw: CITY_CARD },
  ]

  const group = <K extends string>(name: string, legend: string, opts: Record<K, string>, value: K, on: (v: K) => void, help?: string) => (
    <fieldset>
      <legend className="text-label text-paper/60">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(opts) as K[]).map((k) => (
          <label key={k} className="cursor-pointer">
            <input type="radio" name={name} value={k} checked={value === k} onChange={() => on(k)} className="peer sr-only" />
            <span className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-label text-paper/75 transition-colors peer-checked:border-ember peer-checked:bg-ember/10 peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-ember hover:border-paper/40">
              {opts[k]}
            </span>
          </label>
        ))}
      </div>
      {help && <p className="mt-2 text-label text-mist">{help}</p>}
    </fieldset>
  )

  return (
    <main className="min-h-screen bg-ink pt-28 pb-24 sm:pt-36">
      <div className="wrap">
        <Reveal className="max-w-3xl">
          <p className="kicker mb-5">{s.kicker}</p>
          <h1 className="text-title font-semibold">{s.title}</h1>
          <p className="text-lead mt-6 text-paper/70">{s.lead}</p>
        </Reveal>

        <fieldset className="mt-14">
          <legend className="sr-only">{s.mode}</legend>
          <div className="grid gap-5 md:grid-cols-2">
            {modes.map(({ id, name, tag, draw }) => (
              <label key={id} className="group cursor-pointer">
                <input type="radio" name="mode" value={id} checked={setup.mode === id} onChange={() => update({ mode: id })} className="peer sr-only" />
                <div className="overflow-hidden rounded-3xl border-2 border-line transition-colors peer-checked:border-ember group-hover:border-paper/30 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ember">
                  <div className="aspect-[21/9] overflow-hidden"><PixelPostcard draw={draw} w={192} h={108} /></div>
                  <div className="flex items-center justify-between p-6">
                    <div>
                      <p className="text-label text-mist">{tag}</p>
                      <p className="text-2xl font-semibold">{name}</p>
                    </div>
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${setup.mode === id ? 'border-ember bg-ember' : 'border-paper/40'}`} aria-hidden="true">
                      {setup.mode === id && <span className="h-2 w-2 rounded-full bg-ink" />}
                    </span>
                  </div>
                </div>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Button onClick={born} arrow className="min-h-14 px-8 text-lg">{s.begin}</Button>
          <Button onClick={jump} variant="ghost">{s.jump}</Button>
          {resumable && (
            <LinkButton href="#life" variant="ghost">{t.life.resume}: {t.life.current}</LinkButton>
          )}
        </div>
        <p className="mt-3 max-w-xl text-label text-mist">{s.jumpHelp}</p>
        <details className="mt-8 rounded-3xl border border-line bg-coal">
          <summary className="flex min-h-14 cursor-pointer items-center px-7 font-medium text-paper sm:px-10">{s.options}</summary>
        <div className="grid gap-10 border-t border-line p-7 sm:p-10 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-8">
            {group<GenderPref>('gender', s.gender, s.genderOpts, setup.gender, (gender) => update({ gender }))}
            {group<Realism>('realism', s.realism, s.realismOpts, setup.realism, (realism) => update({ realism }), s.realismHelp[setup.realism])}
          </div>
          <div className="lg:border-l lg:border-line lg:pl-10">
            <p className="text-label text-paper/60">{s.locked}</p>
            <ul className="mt-3 space-y-2">
              {s.lockedItems.map((x) => (
                <li key={x} className="flex items-center gap-3 text-paper/60">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 flex-none" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" /><path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" /></svg>
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-label text-mist">{s.lockedHelp}</p>
          </div>
        </div>

        </details>
        <p className="mt-4 max-w-xl text-label text-mist">{s.pending}</p>
        <p className="mt-4 h-5 text-label text-ember" role="status">{saved ? s.saved : ''}</p>
        <Suspense fallback={null}>
          <StartExtras history={history} />
        </Suspense>
        <section className="mt-10 rounded-3xl border border-line p-7 sm:p-10" aria-labelledby="mylives-h">
          <h2 id="mylives-h" className="text-xl font-semibold">{t.life.myLives}</h2>
          <Suspense fallback={<p className="mt-3 text-label text-mist">{history.length ? '…' : t.life.noLives}</p>}>
            <MyLives history={history} />
          </Suspense>
        </section>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <LinkButton href="#top" variant="quiet">← {s.back}</LinkButton>
          <LinkButton href="#explore" variant="quiet">{t.footer.explore} →</LinkButton>
        </div>
      </div>
    </main>
  )
}
