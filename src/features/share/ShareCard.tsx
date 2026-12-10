import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { Button } from '../../components/ui/Button'
import type { LifeSummary } from '../../engine/simulation/biography'
import type { Life } from '../../engine/types'
import { cardBlob, drawShareCard, type CardFormat } from './shareCard'

/** Preview and download the share card. Files are made in the browser; nothing is uploaded. */
export function ShareCard({ life, summary, achievements }: { life: Life; summary: LifeSummary; achievements: string[] }) {
  const { pick, lang } = useI18n()
  const ref = useRef<HTMLCanvasElement>(null)
  const [format, setFormat] = useState<CardFormat>('feed')
  const [status, setStatus] = useState('')

  useEffect(() => {
    let live = true
    const draw = () => live && ref.current && drawShareCard(ref.current, life, summary, achievements, lang, format)
    draw()
    // Redraw once the web font is ready so the card uses it.
    document.fonts?.ready.then(draw)
    return () => {
      live = false
    }
  }, [life, summary, achievements, lang, format])

  const fileName = `1in3m-${life.character.seed.slice(0, 12)}-${format === 'feed' ? '4x5' : '9x16'}.png`
  const download = async () => {
    if (!ref.current) return
    const blob = await cardBlob(ref.current)
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus(pick({ mn: 'Зураг татагдлаа.', en: 'Image downloaded.' }))
  }
  const share = async () => {
    if (!ref.current) return
    const blob = await cardBlob(ref.current)
    if (!blob) return
    const file = new File([blob], fileName, { type: 'image/png' })
    try {
      await navigator.share({ files: [file], title: '1in3M' })
    } catch {
      /* cancelled */
    }
  }
  const canShare = typeof navigator !== 'undefined' && !!navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })

  return (
    <section className="mx-auto mt-14 max-w-3xl rounded-3xl border border-line bg-coal p-6 sm:p-8" aria-labelledby="share-h">
      <h2 id="share-h" className="kicker">{pick({ mn: 'Хуваалцах карт', en: 'Share card' })}</h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-[280px_1fr] sm:items-start">
        <canvas ref={ref} className="w-full max-w-[280px] rounded-xl border border-line" aria-label={pick({ mn: 'Хуваалцах картын урьдчилсан харагдац', en: 'Share card preview' })} />
        <div>
          <div role="radiogroup" className="flex flex-wrap gap-2">
            {(['feed', 'story'] as CardFormat[]).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={format === f} onClick={() => setFormat(f)}
                className={`min-h-11 rounded-full border px-4 text-label ${format === f ? 'border-ember bg-ember/10 text-paper' : 'border-line text-paper/70 hover:border-paper/40'}`}>
                {f === 'feed' ? pick({ mn: 'Пост 4:5', en: 'Post 4:5' }) : pick({ mn: 'Стори 9:16', en: 'Story 9:16' })}
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={download}>{pick({ mn: 'Зураг татах', en: 'Download image' })}</Button>
            {canShare && <Button variant="ghost" onClick={share}>{pick({ mn: 'Хуваалцах', en: 'Share' })}</Button>}
          </div>
          <p className="mt-4 text-label text-mist">{pick({ mn: 'Карт дээр зөвхөн зохиомол дүр харагдана. Зураг таны төхөөрөмж дээр үүсэх бөгөөд хаашаа ч илгээгдэхгүй.', en: 'Only the fictional character appears on the card. The image is made on your device and is not uploaded anywhere.' })}</p>
          <p className="mt-2 h-5 text-label text-ember" role="status">{status}</p>
        </div>
      </div>
    </section>
  )
}
