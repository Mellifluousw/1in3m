# 1in3M — Architecture

Phase 1 found an empty workspace: no existing code, stack or components to reuse. Everything here is new.

## Stack
React 19 + TypeScript + Vite 8, Tailwind CSS 4 (tokens in `src/index.css` `@theme`), Framer Motion, Recharts (installed for later dashboards), Vitest. Supabase only if accounts / cloud saves are introduced; the simulator must work without an account.

## Principles
- **Engine independent of React.** `src/engine/**` is plain TypeScript with no DOM or React imports, so it can be unit tested and run in a Web Worker.
- **Reproducible lives.** A life = `{ engineVersion, configVersion, seed, setup, decisions[] }`. Replaying the seed with the recorded decisions must yield the identical life. All randomness goes through `engine/rng` (seeded PRNG); `Math.random` is banned in the engine.
- **Versioned configs.** Country data, event tables and formulas live in versioned config objects; saved lives keep their version so updates never break them.
- **Data provenance.** Every statistic is a `Statistic` (`src/types/provenance.ts`): source name, URL, data year, publisher's last-updated date (or explicit null), retrieval date, unit, coverage. Derived numbers say so and list their inputs. Missing data is omitted or labelled as an estimate, never invented. A test enforces this.
- **No chosen circumstances.** The player picks only mode, optional gender, birth decade and realism. Birthplace, household and parents are drawn from weighted distributions; rural ≠ poor, urban ≠ rich.
- **Minors first.** No accounts required, no personal data, no public UGC or DMs, no gambling-like mechanics, local-only storage.

## Folder map (current + planned)
```
src/
  app/          App shell, hash router wiring, i18n (copy.ts = all UI text, MN primary + EN)
  components/   ui/ (Button, Logo, Reveal, SectionHeader, SourceNote), layout/ (Nav, Footer)
  pages/        Landing, Sources, Privacy
  features/
    landing/    Hero (+ canvas HeroScene), Intro, TwoWorlds, HowItWorks, Statistics, LifeComparison, FinalCta
    birth/      Start page + versioned BirthSetup store            ← Phase 3 adds the generator UI
    simulation/ decisions/ events/ finance/ timeline/ comparison/ memorial/ statistics/   ← Phases 4–7
  engine/       character/ probability/ simulation/ events/ decisions/ finance/ mortality/ rng/   ← Phases 3–6
  data/
    sources/    statistics.ts (provenance-tagged numbers) + tests
    countries/ demographics/ education/ occupations/ events/ currencies/   ← Phase 6
  hooks/ services/ utils/ types/
```
Empty planned folders are created when their phase starts.

## Model assumptions (shown in the UI)
Job pay ratios, spending shares, investment returns, settlement split inside aimags, housing and parent-job weights, world-mode wage = 60% of GDP per capita (PPP), infant mortality curve. All are labelled as assumptions; sourced inputs live in `data/` with provenance.

## Routing
Plain hash routes so the build runs on any static host: `#start`, `#sources`, `#privacy` are views; any other hash (`#intro`, `#stats`…) is a landing-page anchor.

## Phase plan
1–2 ✅ Architecture, design system, landing page, mode selection, sources & privacy pages.
3 ✅ Birth generator (`engine/character`): seeded RNG, census-weighted Mongolian birthplaces, population×fertility-weighted countries, parents, household income independent of settlement, name pools, character profile UI.
4 ✅ Engine (`engine/simulation`): yearly tick, stages, education/work/money/health/relationships, pause/resume/+1/+5/+10, autoplay 1×–16× stopping on decisions, Gompertz–Makeham mortality calibrated to each country's life expectancy, exact replay from seed + decisions, biography.
5 ✅ Decisions (`engine/decisions`, 9 decision points incl. random offers/emergencies) and events (`engine/events`, 28 events) with uncertainty and "why" explanations.
5b ✅ Richer stories (engine v2): `engine/family/kin.ts` gives named parents, grandparents, siblings, partner, children and pets who age every year and face the same calibrated mortality as the character (parents' and grandparents' deaths, illness, younger siblings, parents separating, inheritance), told gently. ~40 events with 2–4 written variants each; `simulation/narrative.ts` for birth/school/job/graduation/retirement/death texts. 8 new decisions: hobby8, phone12, crush16, grief, parentCare, siblingLoan, proposal, midlife45. Timeline shows every event's full text; Family panel on the life screen.
6 ✅ Local currencies: World mode counts in each country's own currency at 2025 prices (GDP pc PPP 2021 × US GDPDEF 2021→2025 × PPP factor for private consumption 2025); per-country inflation centre (mean of 2015 & 2024 CPI); country facts (internet, under-5 mortality, schooling, life satisfaction) with sources, CountryFacts card, Sources page section. Country data v2.
7 ✅ Achievements (`engine/achievements`: 20 per-life + 5 collection badges, stored on history entries), daily challenge (`features/challenge/daily.ts`: date seed, balanced realism, first seed that survives childhood; no server leaderboard), share cards (`features/share`: canvas 4:5 and 9:16 PNG, made on device), compare two finished lives (wealth in months of local average wage). Start-page extras are lazy-loaded. Not done: “what if you were born elsewhere?” for your own life.
8 ✅ Performance & mobile: Framer Motion via `LazyMotion` + `m` (features in `app/motionFeatures.ts`, loaded after first paint), Recharts split into a lazy `LifeCharts` chunk, charts and money panel fed through `useDeferredValue`, memoised timeline rows. Measured on a 4× CPU throttle: main JS 148→111 kB gzip, landing LCP ~1.6→1.3 s, long tasks during 5 s of 16× autoplay 1.46→0.3–0.5 s. A Web Worker engine was not needed (a +5-year step costs ~0.23 s on a throttled phone).
9 ✅ Full test pass: 81 Vitest tests incl. `simulation/invariants.test.ts` (420 fuzzed lives, both modes × first/last/random choices: contiguous years, bounded stats, finite money, one death, relatives age and stay dead, every decision reachable, no template leaks). Browser QA scripts (Playwright + Chrome) cover a full life, reload, memorial, daily challenge, compare and mobile overflow.

## After the roadmap
10 ✅ Keepsake pack (`features/keepsake`, lazy-loaded on the memorial): printable A5 life book (canvas pages bound by a tiny PDF writer, `pdf.ts`), 2480×3508 poster PNG, ~30 s 9:16 film recorded with MediaRecorder (mp4 where supported, else webm). Previews are free; downloads need an unlock code bought by bank transfer (`unlock.ts` checks salted SHA-256 prefixes in `codes.ts`; the 300 plain codes are kept outside the app). Price and payment details live in `app/shop.ts` (`keepsakePaid: false` makes it free).
11 ✅ Pixel art (`features/pixel`, on the Codixel core vendored in `src/vendor/codixel`, MIT): code-drawn home scenes (ger on the steppe, ger district, apartment, wooden house, rural house, city) with sky, season and night fixed per year; chibi family sprites for every age with skin/hair mixes by country; 24×24 portraits. Shown on the birth card, the life screen (updates each year as people grow, move, are born or die) and in the keepsake film. Lint ignores `src/vendor`.

## 12. Money realism (engine v3)

- **Tax and social insurance** (`src/data/sources/tax.ts`, `src/engine/finance/tax.ts`): wages are taxed by the
  country where the character works. Ten OECD countries use OECD *Taxing Wages 2026* average rates at 67/100/167%
  of the average wage (interpolated, held flat outside). Mongolia and the nine others use the law's brackets and
  employee contributions (PwC, KPMG, official texts), each with its source and listed simplifications.
  Mongolia applies the 0% band on the first ₮792,000 a month from 2027. Rules are held at 2025–2026 levels.
- **Job finding** (`src/engine/finance/labour.ts`): base chance = loss × (1 − u) / u, where u is the ILO 2025
  unemployment rate and loss is the engine's own average job-loss rate, so the steady state matches the country.
- **Homes**: Ulaanbaatar uses the sourced price per m² (Mongol Bank/NSO via Global Property Guide) × an assumed
  50 m²; elsewhere the labelled fallback of 40–60 months of the average wage. Rent stays a labelled share.
- `ENGINE_VERSION` 3: unfinished v2 lives show the "start again as the same person" screen; finished ones stay in My Lives.

## 13. Education pathways (engine v4)

- **ЭЕШ** (`src/data/mongolia/education.ts`, `examScore` in `engine/decisions/decisions.ts`): scaled score
  500 + 100 × (0.8 · readiness z + 0.6 · luck), held to 200–800. Readiness = 0.6 × education + 0.4 × study skill,
  standardised with its mean and spread at 18 measured from simulated lives, so all takers average 500 (SD 100)
  and ~84% reach the 400 threshold, matching 2025 (84.5%). Below 400: no university; a retake decision at 19
  (+0.3 SD for a year of preparation, assumption), vocational school, or work.
- **Teacher grant**: above 480 studies free; graduation places the character in a rural school for 3–5 years
  (`serviceUntil`), then they stay or return to the city.
- **TVET**: 2.5-year programmes (3 school years) with the TVET Promotion Fund stipend.
- **No repeated texts** (`engine/simulation/texts.ts`): `vary` skips variants the life already used
  (`LifeState.usedTexts`); the life book merges repeated routine moments per chapter.

## 14. Personal storytelling and replay (audit phase 5)

- **Memorial benchmarks** (`engine/simulation/benchmarks.ts`): years lived, years in education (approximation by
  level, labelled), children (lives that reached 45) and median wage before tax set beside the birth country's
  sourced averages, each with its source link and a gentle note.
- **Replay**: `BirthSetup.country` and `birthYear` pin the birthplace and year (world mode); the usual draws still
  happen so the rest of the seed lines up. The memorial offers: same person again, same seed/year/sex in another
  country, or a new life.
- **History** is keyed by `runKey` (seed + setup overrides + choices), so different runs of one person are kept.
  My Lives is a pixel-portrait gallery; Compare shows lives chapter by chapter and where two runs split.
- **Keepsakes** follow the life chapters (`timeline/chapters.ts`); each book chapter opens on a pixel scene.

## 15. Personality, migration, explorer (audit phase 6, engine v5)

- **Personality** (`engine/character/personality.ts`): five traits, mean 50, SD 15, on their own random stream.
  Small, labelled effects: conscientiousness on schooling and pay, stability and extraversion on happiness,
  extraversion and agreeableness on relationships, openness on travel. Directions from Poropat (2009), Steel et
  al. (2008), Soto (2019). Shown on the birth card and in the biography.
- **Moment scenes** (`pixel/art.js` `moment`): wedding, newborn, graduation, abroad, shop, own home, retirement and
  study props drawn behind the family in the year's scene, chapter scenes and the life book.
- **Migration** (`engine/decisions/migration.ts`): choosing to work abroad asks where (three destinations fixed by
  seed; Korea and Japan first for Mongolians, EPS-TOPIK noted), with pay ratio and unemployment in the hints.
  After 5 years abroad: settle for good or go home.
- **Country Explorer** (`#explore`, `pages/ExplorePage.tsx`): any two countries side by side from the engine's own
  sourced data (incl. take-home share of the average wage) and a "be born here" button.

## 16. Dating as a choice (engine v13)

- **Looking for someone** (`engine/decisions/dating.ts`, decision `dating`): single adults (19–45, not at school)
  are asked "Look for a girlfriend/boyfriend?" at most 4 times in a life, at least 4 years apart. Options: not now
  (no chance meetings for 2 years, small career/study boost), a friend's introduction, a dating app, getting out
  more (club, volunteering). A crush who said yes at 16 is remembered (`LifeState.firstLove`) and can be written
  to once, up to age 30. Chances are model assumptions (social life and extraversion raise them).
- **A year in** (decision `together`, once per partner): no rush, move in together (closer; some friction), or part
  as friends. Ending a relationship is marked `rare`, so the character seldom picks it on autopilot.
- **Consequences**: happiness, bond (`Kin.mate.bond`), gentle break-ups of unmarried couples (event `breakup`,
  likelier when the bond is weak), and no wedding or proposal in the first two years together. Chance meetings
  still happen, at 0.8× the old rate. Partner words and names follow the partner's sex.
- Lives started under v12 or earlier replay unchanged (`__fixtures__/v12-lives.json`).
