import { FinalCta } from '../features/landing/FinalCta'
import { Hero } from '../features/landing/Hero'
import { HowItWorks } from '../features/landing/HowItWorks'
import { Intro } from '../features/landing/Intro'
import { LifeComparison } from '../features/landing/LifeComparison'
import { Statistics } from '../features/landing/Statistics'
import { TwoWorlds } from '../features/landing/TwoWorlds'

export function LandingPage() {
  return (
    <main className="margin-rule">
      <Hero />
      <Intro />
      <TwoWorlds />
      <HowItWorks />
      <Statistics />
      <LifeComparison />
      <FinalCta />
    </main>
  )
}
