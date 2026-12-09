import { useEffect, useRef } from 'react'
import { alpha, usePalette } from '../../app/theme'

/** Draws `count` small dots in a grid with exactly one lit: a literal "one in N". */
export function DotField({ count, label }: { count: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const P = usePalette()
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const draw = () => {
      const { width: W, height: H } = c.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      // Choose the cell size so `count` cells fill the box.
      const cell = Math.sqrt((W * H) / count)
      const cols = Math.max(1, Math.floor(W / cell))
      const rows = Math.ceil(count / cols)
      const step = Math.min(W / cols, H / rows)
      const r = Math.max(0.6, step * 0.22)
      const lit = Math.floor(count * 0.618)
      ctx.fillStyle = alpha(P.paper, 0.28)
      for (let i = 0; i < count; i++) {
        if (i === lit) continue
        ctx.beginPath()
        ctx.arc((i % cols) * step + step / 2, Math.floor(i / cols) * step + step / 2, r, 0, Math.PI * 2)
        ctx.fill()
      }
      const lx = (lit % cols) * step + step / 2, ly = Math.floor(lit / cols) * step + step / 2
      ctx.fillStyle = alpha(P.ember, 0.25)
      ctx.beginPath(); ctx.arc(lx, ly, r * 5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = P.ember
      ctx.beginPath(); ctx.arc(lx, ly, r * 2, 0, Math.PI * 2); ctx.fill()
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(c)
    return () => ro.disconnect()
  }, [count, P])
  return <canvas ref={ref} role="img" aria-label={label} className="h-full w-full" />
}
