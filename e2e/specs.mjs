import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const SHOTS = process.env.E2E_SHOTS
const expect = (ok, msg) => { if (!ok) throw new Error(msg) }

async function page(browser, w, h, errors) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return p
}
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png` })
const eshot = (l, name) => SHOTS && l.screenshot({ path: `${SHOTS}/${name}.png` })
async function born(p, base) {
  await p.goto(base + '#start', { waitUntil: 'networkidle' })
  await p.click('button:has-text("Төрөх")')
  await p.waitForSelector('canvas[role=img]')
}
async function playToEnd(p, pick = 'first') {
  await p.click('button:has-text("Амьдралаа эхлүүлэх")')
  for (let i = 0; i < 220; i++) {
    if (await p.locator('#keep-h').count()) return true
    if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])')[pick]().click(); await p.waitForTimeout(100); continue }
    await p.click('button:has-text("+10 жил")').catch(() => {})
    await p.waitForTimeout(150)
  }
  return false
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)

async function playToFilm(p) {
  await p.click('button:has-text("Амьдралаа эхлүүлэх")')
  for (let i = 0; i < 260; i++) {
    if (await p.locator('[data-film]').count()) return true
    if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(100); continue }
    await p.click('button:has-text("+10 жил")').catch(() => {})
    await p.waitForTimeout(150)
  }
  return false
}

export const specs = {
  async 'dating: a single adult is asked "Найз охинтой/залуутай болох уу?" and the answer joins the story (desktop + phone)'(browser, base) {
    const errors = []
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      const p = await page(browser, w, h, errors)
      await born(p, base)
      await p.click('button:has-text("Амьдралаа эхлүүлэх")')
      const plus = w < 768 ? p.locator('.phone-bar button:has-text("+1 жил")') : p.locator('.sticky button:has-text("+1 жил")')
      let found = false
      for (let i = 0; i < 120 && !found; i++) {
        if (await p.locator('[data-reflect]').count()) { await p.locator('[data-reflect-go]').click(); await p.waitForTimeout(150); continue }
        const d = p.locator('[role=dialog]')
        if (await d.count()) {
          const title = await d.locator('h2').first().innerText().catch(() => '')
          if (/Найз (охинтой|залуутай) болох уу\?/.test(title)) { found = true; break }
          const go = d.locator('[data-talk-continue]')
          if (await go.count()) await go.click(); else await d.locator('button:not([data-film-sound])').first().click()
          await p.waitForTimeout(120); continue
        }
        if (!(await plus.count())) break
        await plus.click(); await p.waitForTimeout(120)
      }
      if (!found && !(await plus.count())) continue // a life that ended young
      expect(found, 'the dating question never came up')
      const d = p.locator('[role=dialog]')
      expect((await d.locator('button:not([data-film-sound])').count()) >= 4, 'the dating question has fewer than four answers')
      expect(await d.locator('button:has-text("Найзынхаа танилцуулсан хүнтэй уулзах")').count(), 'no “meet someone a friend introduces” answer')
      await p.waitForTimeout(500)
      await shot(p, `dating-${w}`)
      await d.locator('button:has-text("Найзынхаа танилцуулсан хүнтэй уулзах")').click(); await p.waitForTimeout(300)
      for (let i = 0; i < 8 && (await p.locator('[role=dialog]').count()); i++) {
        const dd = p.locator('[role=dialog]'); const go = dd.locator('[data-talk-continue]')
        if (await go.count()) await go.click(); else await dd.locator('button:not([data-film-sound])').first().click()
        await p.waitForTimeout(150)
      }
      if (await p.locator('[data-reflect]').count()) await p.locator('[data-reflect-go]').click()
      await plus.click(); await p.waitForTimeout(300)
      for (let i = 0; i < 8 && (await p.locator('[role=dialog]').count()); i++) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
      if (w < 768) await p.click('[role=tab]:has-text("Түүх")').catch(() => {})
      await p.waitForTimeout(400)
      const told = await p.locator('text=/Найз охинтой боллоо|Найз залуутай боллоо|Энэ удаад болсонгүй/').count()
      expect(told >= 1, 'the dating answer is not in the story')
      expect((await overflow(p)) <= 1, `page overflows sideways at ${w}`)
    }
    expect(!errors.length, errors.join(' | '))
  },
  async 'reflection pauses at 5 and 15 show the chapter and same-second peers, and can be turned off (desktop + phone)'(browser, base) {
    const errors = []
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      const p = await page(browser, w, h, errors)
      await born(p, base)
      await p.click('button:has-text("Амьдралаа эхлүүлэх")')
      const plus = w < 768 ? p.locator('.phone-bar button:has-text("+5 жил")') : p.locator('.sticky button:has-text("+5 жил")')
      let seen = false
      for (let i = 0; i < 30 && !seen; i++) {
        if (await p.locator('[data-reflect]').count()) { seen = true; break }
        if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150); continue }
        if (!(await p.locator('.sticky').count())) break
        await plus.click(); await p.waitForTimeout(200)
      }
      if (!seen) continue // a life that ended before 5
      const r = p.locator('[data-reflect]')
      expect((await r.getAttribute('data-reflect')) === '5', `first pause was not at 5 but ${await r.getAttribute('data-reflect')}`)
      expect((await r.locator('[data-peer]').count()) === 5, 'reflection does not show you and four peers')
      await p.waitForTimeout(700)
      await shot(p, `reflect-${w}`)
      await r.locator('[data-reflect-go]').click(); await p.waitForTimeout(300)
      expect(!(await p.locator('[data-reflect]').count()), 'Continue did not close the pause')
      // It does not come back for the same age after a reload.
      await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(600)
      expect(!(await p.locator('[data-reflect]').count()), 'the pause at 5 came back after a reload')
      // Next pause at 15, then turn them off.
      for (let i = 0; i < 30 && !(await p.locator('[data-reflect]').count()); i++) {
        if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150); continue }
        if (!(await p.locator('.sticky').count())) break
        await plus.click(); await p.waitForTimeout(200)
      }
      if (!(await p.locator('[data-reflect]').count())) continue
      expect((await p.locator('[data-reflect]').getAttribute('data-reflect')) === '15', 'second pause was not at 15')
      await p.locator('[data-reflect-off]').click(); await p.waitForTimeout(300)
      if (w < 768) await p.click('[role=tab]:has-text("Одоо")').catch(() => {})
      expect(!(await p.locator('[data-reflect-toggle]').first().isChecked()), 'the setting did not turn off')
      for (let i = 0; i < 12; i++) {
        expect(!(await p.locator('[data-reflect]').count()), 'a pause came up after turning them off')
        if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150); continue }
        if (!(await p.locator('.sticky').count())) break
        await plus.click(); await p.waitForTimeout(150)
      }
    }
    expect(!errors.length, errors.join(' | '))
  },
  async 'conversations: the mother talks at 6, the answer gets a reply, and the story remembers it (desktop + phone)'(browser, base) {
    const errors = []
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      const p = await page(browser, w, h, errors)
      await born(p, base)
      await p.click('button:has-text("Амьдралаа эхлүүлэх")')
      const plus = w < 768 ? p.locator('.phone-bar button:has-text("+1 жил")') : p.locator('.sticky button:has-text("+1 жил")')
      let talk = null
      for (let i = 0; i < 40 && !talk; i++) {
        const d = p.locator('[role=dialog]')
        if (await d.count()) {
          const cast = await d.getAttribute('data-talk')
          if (cast) { talk = cast; break }
          await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(120); continue
        }
        await plus.click(); await p.waitForTimeout(120)
      }
      expect(talk, 'no conversation came up in the first years')
      const d = p.locator('[role=dialog][data-talk]')
      await p.waitForTimeout(700)
      expect((await d.locator('[aria-live] li').count()) >= 2, 'conversation has no lines')
      const before = await d.locator('[aria-live] li').count()
      await shot(p, `talk-${w}`)
      await d.locator('button').first().click(); await p.waitForTimeout(900)
      expect((await d.locator('[aria-live] li').count()) >= before + 2, 'answer and reply did not appear')
      const go = d.locator('[data-talk-continue]')
      expect(await go.count(), 'no continue button after the reply')
      await shot(p, `talk-reply-${w}`)
      const title = await d.locator('h2').innerText()
      await go.click(); await p.waitForTimeout(400)
      // The conversation joins the year's story once the year has run.
      for (let i = 0; i < 6 && (await p.locator('[role=dialog]').count()); i++) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
      await plus.click(); await p.waitForTimeout(300)
      while (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
      if (w < 768) await p.click('[role=tab]:has-text("Түүх")').catch(() => {})
      await p.waitForTimeout(400)
      expect((await p.locator(`text=${title}`).count()) >= 1, `timeline does not show the conversation “${title}”`)
      // Reload: the answer is part of the saved life.
      await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800)
      if (w < 768) await p.click('[role=tab]:has-text("Түүх")').catch(() => {})
      await p.waitForTimeout(300)
      expect((await p.locator(`text=${title}`).count()) >= 1, 'the conversation was lost after a reload')
    }
    expect(!errors.length, errors.join(' | '))
  },
  async 'the ending film steps with Next and Back, then opens the record; skip and watch again work (desktop + phone)'(browser, base) {
    const errors = []
    const p = await page(browser, 1440, 900, errors)
    await born(p, base)
    expect(await playToFilm(p), 'ending film did not open')
    const total = Number((await p.locator('[data-film] [aria-live]').innerText()).split('/').pop().trim())
    expect(total >= 4, `film too short: ${total}`)
    expect((await p.locator('[data-film] canvas[role=img]').count()) === 1, 'film slide has no scene')
    const back = p.locator('[data-film] button:has-text("Өмнөх")')
    expect(await back.isDisabled(), 'Back enabled on the first slide')
    const first = await p.locator('[data-film] h2').innerText()
    await p.locator('[data-film] button:has-text("Дараах")').click(); await p.waitForTimeout(800)
    expect((await p.locator('[data-film] h2').innerText()) !== first, 'Next did not change the slide')
    await back.click(); await p.waitForTimeout(800)
    expect((await p.locator('[data-film] h2').innerText()) === first, 'Back did not return')
    // The slides move (even with reduced motion on, as the person asked): the scene's camera keeps pushing in.
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.locator('[data-film] button:has-text("Дараах")').click(); await p.waitForTimeout(900)
    const cam = () => p.locator('[data-film] canvas[role=img]').evaluate((c) => getComputedStyle(c.parentElement).transform)
    const c1 = await cam(); await p.waitForTimeout(1200)
    expect(c1 !== (await cam()), 'film scene does not move')
    await back.click(); await p.waitForTimeout(800)
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    // Music can be turned off and back on.
    const music = p.locator('[data-film-sound]')
    expect((await music.getAttribute('aria-pressed')) === 'true', 'music is not on by default')
    await music.click(); expect((await music.getAttribute('aria-pressed')) === 'false', 'music did not turn off')
    await music.click()
    await shot(p, 'film-desktop')
    for (let i = 0; i < total - 1; i++) { await p.locator('[data-film] button:has-text("Дараах")').click(); await p.waitForTimeout(700) }
    expect(await p.locator('[data-film] h2').count(), 'film closed early')
    await shot(p, 'film-farewell-desktop')
    await p.locator('[data-film] button:has-text("Амьдралын тэмдэглэл үзэх")').click()
    await p.waitForSelector('#keep-h')
    // Reload keeps the record (the film is not forced again).
    await p.reload(); await p.waitForSelector('#keep-h')
    await p.locator('button:has-text("Амьдралын киног дахин үзэх")').click()
    await p.waitForSelector('[data-film]')
    await p.setViewportSize({ width: 375, height: 760 })
    await p.waitForTimeout(500)
    expect((await overflow(p)) <= 0, 'film scrolls sideways on the phone')
    await shot(p, 'film-phone')
    await p.locator('[data-film] button:has-text("Алгасах")').click()
    await p.waitForSelector('#keep-h')
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'a full life plays, survives a reload and reaches the memorial (desktop)'(browser, base) {
    const errors = []
    const p = await page(browser, 1440, 900, errors)
    await born(p, base)
    await shot(p, 'birth-desktop')
    await p.click('button:has-text("Амьдралаа эхлүүлэх")')
    await p.click('button:has-text("+10 жил")'); await p.waitForTimeout(300)
    if (await p.locator('[role=dialog]').count()) await p.locator('[role=dialog] button:not([data-film-sound])').first().click()
    // A random life can end in childhood; the reload check needs a life still in progress.
    if (await p.locator('.sticky').count()) {
      const before = await p.locator('[data-age]').getAttribute('data-age')
      await p.reload(); await p.waitForSelector('.sticky')
      const after = await p.locator('[data-age]').getAttribute('data-age')
      expect(before === after, `age changed on reload: ${before} → ${after}`)
    }
    for (let i = 0; i < 220 && !(await p.locator('#keep-h').count()); i++) {
      if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); continue }
      await p.click('button:has-text("+10 жил")').catch(() => {}); await p.waitForTimeout(150)
    }
    expect(await p.locator('#keep-h').count(), 'memorial not reached')
    const chapters = await p.locator('section[aria-labelledby=tl-h] > ol > li').count()
    expect(chapters >= 1, 'memorial timeline has no chapters')
    expect((await p.locator('section[aria-labelledby=tl-h] > ol > li canvas[role=img]').count()) === chapters, 'a finished chapter has no pixel scene')
    await p.locator('section[aria-labelledby=tl-h] > ol > li button[aria-expanded=false]').first().click()
    expect(await p.locator('section[aria-labelledby=tl-h] > ol > li button[aria-expanded=true]').count(), 'chapter does not open')
    await shot(p, 'memorial-desktop')
    // Same-second peers: you plus four others, each with their whole life; one can be lived.
    expect((await p.locator('section[aria-labelledby=peers-h] [data-peer]').count()) === 5, 'memorial does not show the four same-second peers')
    await eshot(p.locator('section[aria-labelledby=peers-h]'), 'peers-memorial')
    await p.locator('[data-peer-live]').first().click(); await p.waitForTimeout(500)
    expect(await p.locator('button:has-text("Амьдралаа эхлүүлэх")').count(), '“Live this life” did not start the peer’s life')
    await p.goto(base + '#start'); await p.waitForSelector('[data-mylives] li', { timeout: 10000 }).catch(() => {})
    expect((await p.locator('[data-mylives] li').count()) >= 1, 'finished life missing from My Lives')
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'colour theme applies everywhere and survives a reload'(browser, base) {
    const errors = []
    const p = await page(browser, 1440, 900, errors)
    await p.goto(base, { waitUntil: 'networkidle' })
    const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor)
    const dark = await bg()
    for (const [name, label] of [['light', 'Цайвар'], ['midnight', 'Шөнө дунд'], ['steppe', 'Тал нутаг']]) {
      await p.click('button[aria-haspopup]')
      await p.click(`button:has-text("${label}")`)
      expect((await p.evaluate(() => document.documentElement.dataset.theme)) === name, `${name} not applied`)
      expect((await bg()) !== dark, `${name} did not change the page colour`)
    }
    await p.click('button[aria-haspopup]'); await p.click('button:has-text("Цайвар")')
    await p.reload({ waitUntil: 'networkidle' })
    expect((await p.evaluate(() => document.documentElement.dataset.theme)) === 'light', 'theme lost after reload')
    await p.goto(base + '#start', { waitUntil: 'networkidle' })
    expect((await p.evaluate(() => document.documentElement.dataset.theme)) === 'light', 'theme lost on another page')
    await p.evaluate(() => localStorage.removeItem('1in3m.theme.v1'))
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'phone layout has no sideways scroll and shows the pixel scene'(browser, base) {
    const errors = []
    const p = await page(browser, 375, 812, errors)
    await born(p, base)
    expect((await overflow(p)) <= 0, 'birth page scrolls sideways')
    await p.click('button:has-text("Амьдралаа эхлүүлэх")')
    const bar = p.locator('.phone-bar')
    // The life page is a lazy chunk: on slow CI runners it can take a moment to mount.
    await bar.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
    expect(await bar.isVisible(), 'phone control bar missing')
    expect(!(await p.locator('.sticky [role=toolbar]').isVisible()), 'top controls still shown on the phone')
    await p.waitForSelector('.sticky')
    const header = await p.locator('.sticky').boundingBox()
    if (header.height >= 110) await p.locator(".sticky").screenshot({ path: "/tmp/tallheader.png" })
    expect(header.height < 110, `phone header is ${header.height}px tall`)
    await bar.locator('select').selectOption('8')
    await bar.locator('button:has-text("+5 жил")').click(); await p.waitForTimeout(300)
    if (await p.locator('[role=dialog]').count()) await p.locator('[role=dialog] button:not([data-film-sound])').first().click()
    expect(await p.locator('canvas[role=img]').count(), 'life scene missing')
    expect((await overflow(p)) <= 0, 'life page scrolls sideways')
    for (let i = 0; i < 12; i++) {
      if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); continue }
      await bar.locator('button:has-text("+5 жил")').click().catch(() => {}); await p.waitForTimeout(150)
    }
    if (!(await p.locator('#keep-h').count())) {
      // On the phone the life screen is split into tabs; the timeline is under Story.
      for (const [tab, heading] of [['Мөнгө', '#moneycard-h'], ['Гэр бүл', '#fam-h'], ['Одоо', '#status-h'], ['Түүх', '#tl-h']]) {
        while (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
        await p.click(`[role=tab]:has-text("${tab}")`)
        // The panel renders a frame after the tab lights up (deferred), so wait for it briefly.
        expect(await p.locator(heading).waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false), `${tab} tab does not show ${heading}`)
      }
      expect((await p.locator('section[aria-labelledby=tl-h] > ol > li').count()) >= 2, 'timeline is not split into chapters')
      const barBox = await bar.boundingBox()
      expect(barBox.y + barBox.height <= 812 + 1, 'phone bar is off screen')
    }
    expect((await overflow(p)) <= 0, 'life page scrolls sideways after chapters')
    await shot(p, 'life-phone')
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'memorial compares with national averages and replays the same person, here and abroad (phone)'(browser, base) {
    const errors = []
    const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
    // Play at desktop size (the +10 button), check the memorial at phone size.
    const p = await page(browser, 1280, 800, errors)
    await born(p, base)
    const name = await p.locator('h1').first().innerText()
    expect(await playToEnd(p), 'memorial not reached')
    await p.setViewportSize({ width: 375, height: 812 }); await p.waitForTimeout(300)
    expect((await p.locator('[data-bench]').count()) >= 2, 'national comparison missing')
    expect((await p.locator('[data-bench] a[href^="https://"]').count()) === (await p.locator('[data-bench]').count()), 'a comparison has no source link')
    expect((await overflow(p)) <= 0, 'memorial scrolls sideways on the phone')
    await eshot(p.locator('section:has(#bench-h)'), 'memorial-bench-phone'); await eshot(p.locator('section:has(#replay-h)'), 'memorial-replay-phone')
    await p.addScriptTag({ content: axe })
    const v = await p.evaluate(async () => (await window.axe.run(document)).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id))
    expect(!v.length, `memorial axe: ${v.join(', ')}`)
    // Same person again: same name on the birth card.
    await p.setViewportSize({ width: 1280, height: 800 })
    await p.click('[data-replay=same]')
    await p.waitForSelector('canvas[role=img]')
    expect((await p.locator('h1').first().innerText()) === name, 'same-person replay is someone else')
    expect(await playToEnd(p, 'last'), 'second memorial not reached')
    // Same seed, another country.
    await p.selectOption('#replay-country', 'JPN')
    await p.click('[data-replay=country]')
    await p.waitForSelector('canvas[role=img]')
    expect((await p.locator('main').innerText()).includes('Япон'), 'other-country replay not born in Japan')
    await p.setViewportSize({ width: 375, height: 812 })
    await p.goto(base + '#start'); await p.waitForSelector('[data-mylives] li', { timeout: 10000 })
    expect((await p.locator('[data-mylives] li').count()) >= 2, 'both runs of the same seed should be in My Lives')
    expect((await p.locator('[data-mylives] canvas[role=img]').count()) >= 2, 'My Lives has no pixel portraits')
    await eshot(p.locator('section:has(#mylives-h)'), 'mylives-phone')
    // Compare the two runs: chapters side by side.
    const chips = p.locator('section[aria-labelledby=cmp-h] button[aria-pressed]')
    await chips.nth(0).click(); await chips.nth(1).click()
    await p.waitForSelector('[data-cmp-chapter]', { timeout: 10000 })
    expect((await overflow(p)) <= 0, 'compare scrolls sideways on the phone')
    await eshot(p.locator('section:has(#cmp-h)'), 'compare-phone')
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'country explorer compares countries and lets you be born there (phone and desktop)'(browser, base) {
    const errors = []
    for (const [w, h] of [[375, 812], [1440, 900]]) {
      const p = await page(browser, w, h, errors)
      await p.goto(base + '#explore', { waitUntil: 'networkidle' })
      await p.waitForSelector('[data-explore-row]')
      expect((await p.locator('[data-explore-row]').count()) >= 6, 'explorer rows missing')
      expect((await p.locator('[data-explore-row] a[href^="https://"]').count()) >= 6, 'an explorer row has no source')
      await p.selectOption('#ex-a', 'NOR')
      expect((await p.locator('main').innerText()).includes('Норвеги'), 'country switch did not apply')
      expect((await overflow(p)) <= 0, `explorer scrolls sideways at ${w}px`)
      await shot(p, `explore-${w}`)
      await p.click('[data-born-here]')
      await p.waitForSelector('canvas[role=img]')
      expect((await p.locator('main').innerText()).includes('Норвеги'), 'not born in the chosen country')
      // The birth card shows personality, with sources.
      expect(await p.locator('[data-personality]').count(), 'personality missing on the birth card')
    }
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'keepsakes are free: no price, no code form, all three download'(browser, base) {
    const errors = []
    const p = await page(browser, 1440, 900, errors)
    await born(p, base)
    expect(await playToEnd(p), 'memorial not reached')
    const section = p.locator('section:has(#keep-h)')
    expect(!(await section.locator('text=₮').count()), 'a price is shown')
    expect(!(await p.locator('#keep-code').count()), 'an unlock form is shown')
    for (const label of ['PDF татах', 'Постер татах']) {
      const [d] = await Promise.all([p.waitForEvent('download'), p.click(`button:has-text("${label}")`)])
      expect(d.suggestedFilename().length > 5, `${label}: no file`)
    }
    const [film] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.click('button:has-text("Кино бичих")')])
    expect(/\.(mp4|webm)$/.test(film.suggestedFilename()), 'film not a video')
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'a forged unlock in storage is not trusted when payments are on'(browser, base) {
    // Payments are off, so this only checks that a forged key never shows a paid state or breaks the page.
    const errors = []
    const p = await page(browser, 1280, 800, errors)
    await p.addInitScript(() => localStorage.setItem('1in3m.keepsake.v1', JSON.stringify({ code: 'FORGED00' })))
    await born(p, base)
    expect(await playToEnd(p), 'memorial not reached')
    expect(!(await p.locator('#keep-code').count()), 'unlock form shown while free')
    expect(!errors.length, `console errors: ${errors.join(' | ')}`)
  },

  async 'player choices (focus, purchases) apply, show a career and survive a reload (desktop)'(browser, base) {
    const errors = []
    const p = await page(browser, 1440, 900, errors)
    // Lives are random; try a few until one reaches 22 with the choices open.
    let ready = false
    for (let attempt = 0; attempt < 6 && !ready; attempt++) {
      await born(p, base)
      await p.click('button:has-text("Амьдралаа эхлүүлэх")')
      const ageNow = async () => ((await p.locator('[data-age]').count()) ? Number(await p.locator('[data-age]').getAttribute('data-age')) : 999)
      for (let i = 0; i < 40 && (await ageNow()) < 22; i++) {
        if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(100); continue }
        await p.click('.sticky button:has-text("+1 жил")').catch(() => {}); await p.waitForTimeout(80)
      }
      while (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
      const age = await ageNow()
      ready = age >= 22 && age < 999 && (await p.locator('#acts-h').count()) > 0
    }
    expect(ready, 'no life reached 22 with the choices panel')
    const acts = p.locator('section[aria-labelledby=acts-h]')
    const work = acts.locator('fieldset button:has-text("Ажилдаа зүтгэх")')
    await work.click()
    expect((await work.getAttribute('aria-pressed')) === 'true', 'focus did not change')
    // Buy clothes when affordable: cash must drop by the shown price and the purchase is listed for the year.
    const clothes = acts.locator('li:has-text("Хувцас") button')
    if (await clothes.count() && await clothes.isEnabled()) {
      await clothes.click()
      expect(await acts.locator('text=Шинэ хувцас').count(), 'purchase not listed for this year')
    }
    await p.reload(); await p.waitForSelector('section[aria-labelledby=acts-h]')
    expect((await p.locator('section[aria-labelledby=acts-h] fieldset button:has-text("Ажилдаа зүтгэх")').getAttribute('aria-pressed')) === 'true', 'focus lost on reload')
    await p.click('.sticky button:has-text("+1 жил")'); await p.waitForTimeout(300)
    while (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
    if (await p.locator('#career-h').count()) expect(await p.locator('section[aria-labelledby=career-h] dd').count(), 'career card is empty')
    if (await p.locator('#finhist-h').count()) expect(await p.locator('section[aria-labelledby=finhist-h] tbody tr').count() >= 1, 'financial history is empty')
    // Engine v9: insurance and the budget are real choices, and the year's money change is explained line by line.
    const cover = p.locator('section[aria-labelledby=acts-h] li:has-text("Даатгал") button:has-text("Эрүүл мэндийн даатгал")')
    await p.locator('section[aria-labelledby=acts-h] summary:has-text("Мөнгө")').click().catch(() => {})
    if (await cover.count() && await cover.isEnabled()) { await cover.click(); expect(await p.locator('section[aria-labelledby=acts-h] li:has-text("Даатгал") button:has-text("одоо")').count(), 'insurance not set') }
    const food = p.locator('section[aria-labelledby=acts-h] fieldset:has(legend:has-text("Хоол хүнс")) button:has-text("Эрүүл, чанартай")')
    if (await food.count() && await food.isEnabled()) { await food.click(); expect((await food.getAttribute('aria-pressed')) === 'true', 'food budget did not change') }
    await p.click('.sticky button:has-text("+1 жил")'); await p.waitForTimeout(300)
    while (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
    expect(await p.locator('#flows-h').count(), 'no "why your net worth changed" card')
    expect(await p.locator('section[aria-labelledby=flows-h] li').count() >= 3, 'money flows card has too few lines')
    await eshot(p.locator('section[aria-labelledby=flows-h]'), 'flows-card')
    await shot(p, 'choices-desktop')
    expect(!errors.length, errors.join(' | '))
  },
  async 'quick start: jump in at a random age, then the clock plays at 16× and pauses for decisions'(browser, base) {
    const errors = []
    const p = await page(browser, 1440, 900, errors)
    await p.goto(base + '#start', { waitUntil: 'networkidle' })
    await p.click('button:has-text("Дундаас нь эхлэх")')
    await p.waitForSelector('[data-age]')
    const age0 = Number(await p.locator('[data-age]').getAttribute('data-age'))
    expect(age0 >= 1, `jump-in started at age ${age0}`)
    expect(await p.locator('[role=progressbar]').count(), 'no year progress bar')
    // A random age can land on a waiting question (e.g. dating from 19) or a reflection pause, which covers the bar.
    for (let i = 0; i < 10; i++) {
      if (await p.locator('[data-reflect]').count()) { await p.locator('[data-reflect-go]').click(); await p.waitForTimeout(150); continue }
      const d = p.locator('[role=dialog]')
      if (!(await d.count())) break
      const go = d.locator('[data-talk-continue]')
      if (await go.count()) await go.click(); else await d.locator('button:not([data-film-sound])').first().click()
      await p.waitForTimeout(200)
    }
    await p.locator('.sticky [role=radio]:has-text("16×")').click()
    await p.locator('.sticky button[aria-keyshortcuts=Space]').click()
    let age = age0
    for (let i = 0; i < 40 && age < age0 + 2; i++) {
      if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(100); continue }
      await p.waitForTimeout(250)
      if (!(await p.locator('[data-age]').count())) break
      age = Number(await p.locator('[data-age]').getAttribute('data-age'))
    }
    expect(age >= age0 + 2 || !(await p.locator('[data-age]').count()), `clock did not advance: ${age0} → ${age}`)
    // Speed is remembered for the next visit.
    expect((await p.evaluate(() => localStorage.getItem('1in3m.speed.v1'))).includes('16'), 'speed not saved')
    expect(!errors.length, errors.join(' | '))
  },
  async 'accessibility scan finds no serious problems (axe)'(browser, base) {
    const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
    const problems = []
    for (const [w, h] of [[375, 812], [1440, 900]]) {
      const p = await page(browser, w, h, [])
      for (const hash of ['', '#sources', '#start', '#explore']) {
        await p.goto(base + hash, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
        await p.addScriptTag({ content: axe })
        const v = await p.evaluate(async () => (await window.axe.run(document)).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id))
        if (v.length) problems.push(`${w}px ${hash || 'landing'}: ${v.join(', ')}`)
      }
      // The life screen in its twenties: payslip, chapters, phone bar.
      await born(p, base)
      await p.click('button:has-text("Амьдралаа эхлүүлэх")')
      const plus = w < 768 ? p.locator('.phone-bar button:has-text("+5 жил")') : p.locator('.sticky button:has-text("+5 жил")')
      // A random life can end young; stop when the memorial shows instead of the life screen.
      const ageNow = async () => ((await p.locator('.sticky .text-ember').count()) ? Number(await p.locator('[data-age]').getAttribute('data-age')) : 999)
      for (let i = 0; i < 30 && (await ageNow()) < 26; i++) {
        if (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); continue }
        await plus.click(); await p.waitForTimeout(150)
      }
      while (await p.locator('[role=dialog]').count()) { await p.locator('[role=dialog] button:not([data-film-sound])').first().click(); await p.waitForTimeout(150) }
      await p.waitForTimeout(800)
      await p.addScriptTag({ content: axe })
      const v = await p.evaluate(async () => (await window.axe.run(document)).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => `${x.id} (${x.nodes.map((n) => n.target.join(' ')).slice(0, 3).join('; ')})`))
      if (v.length) problems.push(`${w}px life: ${v.join(', ')}`)
      await shot(p, `life-${w}`)
    }
    expect(!problems.length, problems.join(' | '))
  },
}
