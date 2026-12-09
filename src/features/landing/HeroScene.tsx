import { useEffect, useRef } from 'react'
import { alpha, usePalette } from '../../app/theme'

/**
 * The hero picture: Earth rising over the horizon, drawn as thousands of points — people.
 * One fixed warm point is "you". Rendered on canvas; static under prefers-reduced-motion,
 * paused when off-screen or when the tab is hidden.
 */
export function HeroScene() {
  const ref = useRef<HTMLCanvasElement>(null)
  const P = usePalette()

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let W = 0, H = 0, dpr = 1, pts: Float32Array = new Float32Array(0), stars: Float32Array = new Float32Array(0)
    let raf = 0, visible = true, t0 = performance.now()

    // Deterministic pseudo-random so the scene is identical on every load.
    const rand = (i: number) => {
      const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453
      return x - Math.floor(x)
    }

    const build = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = r.width; H = r.height
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      const n = W < 640 ? 1600 : 3200
      pts = new Float32Array(n * 3)
      const golden = Math.PI * (3 - Math.sqrt(5))
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 2
        const rad = Math.sqrt(1 - y * y)
        const th = golden * i
        pts[i * 3] = Math.cos(th) * rad
        pts[i * 3 + 1] = y
        pts[i * 3 + 2] = Math.sin(th) * rad
      }
      const sn = Math.round((W * H) / 9000)
      stars = new Float32Array(sn * 3)
      for (let i = 0; i < sn; i++) {
        stars[i * 3] = rand(i) * W
        stars[i * 3 + 1] = rand(i + 999) * H * 0.7
        stars[i * 3 + 2] = rand(i + 4242)
      }
    }

    const draw = (now: number) => {
      const t = (now - t0) / 1000
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      // Stars, very faint.
      for (let i = 0; i < stars.length; i += 3) {
        const tw = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.6 + stars[i + 2] * 20)
        ctx.fillStyle = alpha(P.paper, 0.05 + 0.18 * stars[i + 2] * tw)
        ctx.fillRect(stars[i], stars[i + 1], 1, 1)
      }

      // Globe geometry: a large sphere whose top rises above the bottom edge.
      const narrow = W < 640
      const R = narrow ? W * 1.1 : Math.max(W * 0.62, H * 0.75)
      const cx = W * (narrow ? 0.5 : 0.62)
      const top = H * (narrow ? 0.74 : 0.58) // where the limb crests
      const cy = top + R
      // Atmosphere glow along the limb.
      const g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.18)
      g.addColorStop(0, alpha(P.ember, 0.16))
      g.addColorStop(0.35, alpha(P.ember, 0.07))
      g.addColorStop(1, alpha(P.ember, 0))
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fill()

      // Night side body.
      const body = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.9, R * 0.1, cx, cy, R)
      body.addColorStop(0, P.coal); body.addColorStop(1, P.ink)
      ctx.fillStyle = body
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill()

      // People: rotating points on the sphere, tilted toward the viewer.
      const rot = reduce ? 0.6 : t * 0.035
      const cr = Math.cos(rot), sr = Math.sin(rot)
      const tilt = 0.55, ct = Math.cos(tilt), st = Math.sin(tilt)
      for (let i = 0; i < pts.length; i += 3) {
        const x0 = pts[i], y0 = pts[i + 1], z0 = pts[i + 2]
        const x1 = x0 * cr + z0 * sr
        const z1 = -x0 * sr + z0 * cr
        const y2 = y0 * ct - z1 * st
        const z2 = y0 * st + z1 * ct
        if (z2 < 0.02) continue
        const px = cx + x1 * R, py = cy + y2 * R
        if (py > H + 2 || py < -2) continue
        const lit = Math.max(0, (x1 * -0.3 + -y2 * 0.9 + z2 * 0.3))
        const a = 0.1 + 0.62 * z2 * (0.4 + 0.6 * lit)
        const s = 0.6 + 1.1 * z2
        ctx.fillStyle = alpha(P.paper, +a.toFixed(3))
        ctx.fillRect(px, py, s, s)
      }

      // "You": one warm point near the limb, always facing the viewer.
      const k = narrow ? 0.16 : 0.2 // right of the crest, clear of the text column
      const yx = cx + R * k
      const yy = cy - R * Math.sqrt(1 - k * k) + (narrow ? 22 : 34)
      const pulse = reduce ? 0.5 : (t % 2.8) / 2.8
      ctx.strokeStyle = alpha(P.ember, +(0.55 * (1 - pulse)).toFixed(3))
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.arc(yx, yy, 4 + pulse * 22, 0, Math.PI * 2); ctx.stroke()
      const halo = ctx.createRadialGradient(yx, yy, 0, yx, yy, 14)
      halo.addColorStop(0, alpha(P.ember, 0.55)); halo.addColorStop(1, alpha(P.ember, 0))
      ctx.fillStyle = halo
      ctx.beginPath(); ctx.arc(yx, yy, 14, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = P.ember
      ctx.beginPath(); ctx.arc(yx, yy, 3.2, 0, Math.PI * 2); ctx.fill()
      canvas.dataset.youX = String(Math.round(yx)); canvas.dataset.youY = String(Math.round(yy))
    }

    const loop = (now: number) => {
      draw(now)
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(loop)
    }
    const start = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(loop)
    }

    build(); start()
    const ro = new ResizeObserver(() => { build(); start() })
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start() })
    io.observe(canvas)
    const onVis = () => { if (!document.hidden) start() }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [P])

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}
