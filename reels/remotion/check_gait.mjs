// node check_gait.mjs : a planted foot must stay still on the ground while the body moves (no skating), walking and running.
import { build } from 'esbuild'
import { rmSync } from 'node:fs'
import assert from 'node:assert'
const out = new URL('./out/check_gait.bundle.mjs', import.meta.url)
await build({ entryPoints: ['src/eesh/scenes.js'], bundle: true, format: 'esm', outfile: out.pathname.replace(/^\/(\w:)/, '$1'), logLevel: 'error' })
const { gait } = await import(out.href); rmSync(out)
const D = Math.PI / 180, L = 2
for (const run of [false, true]) {
  const S = run ? 0.6 : 0.46, duty = run ? 0.34 : 0.5, spots = []
  for (let p = 0.005; p < duty; p += 0.01) { // left foot planted
    const s = p / duty * 2 * L * S, [swing, , bend] = gait(s, L, { run }).legL
    spots.push(s + L / 2 * (Math.sin(swing * D) + Math.sin((swing - bend) * D)))
  }
  const slip = Math.max(...spots) - Math.min(...spots); console.log(run ? 'run' : 'walk', 'foot slip', slip.toFixed(4))
  assert(slip < 0.02, 'planted foot slides')
}
