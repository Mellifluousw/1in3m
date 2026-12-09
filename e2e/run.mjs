// Browser tests: builds nothing, serves dist/ with `vite preview`, drives Chrome with playwright-core.
// Usage: npm run build && npm run e2e   (CHROME_PATH overrides the browser; E2E_SHOTS=dir saves screenshots)
import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
import { specs } from './specs.mjs'

const PORT = 4179
const BASE = `http://localhost:${PORT}/`
// Vite's own binary, not npx: killing npx would leave the preview server running and block the next run.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' })
const ready = async () => {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE)).ok) return } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('preview server did not start')
}
let failed = 0
try {
  await ready()
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
  const only = process.env.E2E_ONLY // run only specs whose name contains this text
  for (const [name, spec] of Object.entries(specs).filter(([n]) => !only || n.includes(only))) {
    const t0 = Date.now()
    try {
      await spec(browser, BASE)
      console.log(`✓ ${name} (${((Date.now() - t0) / 1000).toFixed(1)}s)`)
    } catch (e) {
      failed++
      console.log(`✗ ${name}: ${e.message}`)
    }
  }
  await browser.close()
} finally {
  server.kill()
}
console.log(failed ? `${failed} browser test(s) failed` : 'All browser tests passed')
process.exit(failed ? 1 : 0)
