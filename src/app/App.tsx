import { LazyMotion } from 'framer-motion'
import { lazy, Suspense, useEffect } from 'react'
import { Footer } from '../components/layout/Footer'
import { Nav } from '../components/layout/Nav'
import { StartPage } from '../features/birth/StartPage'
import { useRoute } from '../hooks/useRoute'
import { LandingPage } from '../pages/LandingPage'
import { PrivacyPage } from '../pages/PrivacyPage'
import { SourcesPage } from '../pages/SourcesPage'
import { I18nProvider } from './i18n'

// The simulator (engine + charts) loads only when needed, keeping the landing page light.
const LifePage = lazy(() => import('../features/simulation/LifePage'))
const ExplorePage = lazy(() => import('../pages/ExplorePage'))

function Routes() {
  const { view, anchor } = useRoute()
  useEffect(() => {
    if (view !== 'landing' || !anchor) return
    // Wait one frame so the landing page is mounted when coming from another view.
    const id = requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView())
    return () => cancelAnimationFrame(id)
  }, [view, anchor])

  return (
    <>
      <div role="navigation" aria-label="Skip link">
        <a href="#content" onClick={(e) => { e.preventDefault(); document.getElementById('content')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-paper focus:px-4 focus:py-2 focus:text-ink">
        Skip
      </a>
      </div>
      <Nav />
      <div id="content" tabIndex={-1} className="outline-none">
        {view === 'start' ? <StartPage /> : view === 'life' ? <Suspense fallback={<main className="min-h-screen bg-ink" />}><LifePage /></Suspense> : view === 'sources' ? <SourcesPage /> : view === 'privacy' ? <PrivacyPage /> : view === 'explore' ? <Suspense fallback={<main className="min-h-screen bg-ink" />}><ExplorePage /></Suspense> : <LandingPage />}
      </div>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <I18nProvider>
      {/* Motion features load asynchronously so they stay out of the first bundle. */}
      <LazyMotion features={() => import('./motionFeatures').then((r) => r.default)} strict>
        <Routes />
      </LazyMotion>
    </I18nProvider>
  )
}
