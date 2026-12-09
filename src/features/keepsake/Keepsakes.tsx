import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../app/i18n'
import { SHOP } from '../../app/shop'
import { Button } from '../../components/ui/Button'
import type { Life } from '../../engine/types'
import { bookPdf, drawBook } from './book'
import { download, toBlob } from './draw'
import { FILM, drawFrame, planFilm, recordFilm, recorderType } from './film'
import { drawPoster } from './poster'
import { isUnlocked, redeem, verifySaved } from './unlock'

/**
 * The keepsake pack shown at the end of a life: a printable life book (PDF), a print-size poster (PNG)
 * and a short film (video). Free while SHOP.keepsakePaid is false; when paid, a saved code is re-verified on load.
 * Everything is made on the device.
 */
export default function Keepsakes({ life }: { life: Life }) {
  const { pick, lang } = useI18n()
  const [unlocked, setUnlocked] = useState(isUnlocked)
  const [busy, setBusy] = useState<'' | 'book' | 'poster' | 'film'>('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const filmRef = useRef<HTMLCanvasElement>(null)
  const posterRef = useRef<HTMLCanvasElement>(null)
  const bookRef = useRef<HTMLImageElement>(null)
  const seed = life.character.seed.slice(0, 12)
  const canFilm = recorderType() !== null

  // Never trust a saved unlock without checking it again.
  useEffect(() => {
    if (unlocked) return
    let live = true
    verifySaved().then((ok) => live && ok && setUnlocked(true))
    return () => {
      live = false
    }
  }, [unlocked])

  // Live previews: the film loops quietly, the poster and the book's first page are drawn once.
  useEffect(() => {
    const c = filmRef.current
    if (!c || busy === 'film') return
    c.width = FILM.w
    c.height = FILM.h
    const ctx = c.getContext('2d')!
    const plan = planFilm(life, lang)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const t0 = performance.now()
    const tick = () => {
      drawFrame(ctx, plan, reduce ? FILM.intro + FILM.title + 1 : ((performance.now() - t0) / 1000) % plan.duration)
      if (!reduce) raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [life, lang, busy])

  useEffect(() => {
    let live = true
    const draw = () => {
      if (!live) return
      if (posterRef.current) drawPoster(posterRef.current, life, lang)
      const pages = drawBook(life, lang)
      if (bookRef.current && pages[1]) bookRef.current.src = pages[1].toDataURL('image/jpeg', 0.7)
    }
    const id = window.setTimeout(draw, 50)
    document.fonts?.ready.then(() => window.setTimeout(draw, 0))
    return () => {
      live = false
      window.clearTimeout(id)
    }
  }, [life, lang])

  const getBook = async () => {
    setBusy('book')
    try {
      download(await bookPdf(life, lang), `1in3m-${seed}-book.pdf`)
      setStatus(pick({ mn: 'Амьдралын ном татагдлаа. Хэвлэхдээ A5 цаас сонгоорой.', en: 'Life book downloaded. Print it on A5 paper.' }))
    } finally {
      setBusy('')
    }
  }
  const getPoster = async () => {
    setBusy('poster')
    try {
      const c = document.createElement('canvas')
      drawPoster(c, life, lang)
      const b = await toBlob(c)
      if (b) download(b, `1in3m-${seed}-poster.png`)
      setStatus(pick({ mn: 'Постер татагдлаа.', en: 'Poster downloaded.' }))
    } finally {
      setBusy('')
    }
  }
  const getFilm = async () => {
    const c = filmRef.current
    if (!c) return
    setBusy('film')
    setProgress(0)
    setStatus(pick({ mn: 'Кино бичигдэж байна. Энэ цонхыг нээлттэй байлгаарай.', en: 'Recording the film. Keep this tab open.' }))
    try {
      const { blob, ext } = await recordFilm(c, planFilm(life, lang), setProgress)
      download(blob, `1in3m-${seed}-film.${ext}`)
      setStatus(pick({ mn: 'Кино татагдлаа.', en: 'Film downloaded.' }))
    } catch {
      setStatus(pick({ mn: 'Энэ хөтөч кино бичиж чадсангүй. Chrome эсвэл Safari-г туршаарай.', en: 'This browser could not record the film. Try Chrome or Safari.' }))
    } finally {
      setBusy('')
    }
  }

  const items = [
    { id: 'book' as const, title: pick({ mn: 'Амьдралын ном', en: 'Life book' }), desc: pick({ mn: 'Бүх түүх, бүлэг бүлгээр. Хэвлэж болох PDF.', en: 'The whole story, chapter by chapter. A printable PDF.' }), label: pick({ mn: 'PDF татах', en: 'Download PDF' }) },
    { id: 'poster' as const, title: pick({ mn: 'Постер', en: 'Poster' }), desc: pick({ mn: 'Хананд өлгөх том зураг. Хэвлэх чанартай PNG.', en: 'A big picture for the wall. Print-quality PNG.' }), label: pick({ mn: 'Постер татах', en: 'Download poster' }) },
    { id: 'film' as const, title: pick({ mn: 'Богино кино', en: 'Short film' }), desc: pick({ mn: 'Амьдралын 30 секундын бичлэг. Стори-д тохирно.', en: 'A 30-second recap of the life. Made for stories.' }), label: pick({ mn: 'Кино бичих', en: 'Record film' }) },
  ]

  return (
    <section className="mx-auto mt-14 max-w-4xl rounded-3xl border border-ember/40 bg-coal p-6 sm:p-8" aria-labelledby="keep-h">
      <p className="kicker">{pick({ mn: 'Дурсамжийн багц', en: 'Keepsake pack' })}</p>
      <h2 id="keep-h" className="mt-3 text-title font-semibold">{pick({ mn: 'Энэ амьдралыг хадгалж үлдээх', en: 'Keep this life' })}</h2>
      <p className="mt-3 max-w-2xl text-paper/75">
        {pick({ mn: 'Дуусгасан амьдралаа ном, постер, богино кино болгож аваарай. Бүгд таны төхөөрөмж дээр бүтээгдэнэ.', en: 'Turn the life you just finished into a book, a poster and a short film. Everything is made on your device.' })}
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {items.map((it) => (
          <div key={it.id} className="flex flex-col rounded-2xl border border-line bg-ink/60 p-4">
            <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-ink">
              {it.id === 'book' && <img ref={bookRef} alt={pick({ mn: 'Номын нэг хуудас', en: 'A page of the book' })} className="h-full w-full object-contain" />}
              {it.id === 'poster' && <canvas ref={posterRef} className="h-full w-auto" aria-label={pick({ mn: 'Постерын урьдчилсан харагдац', en: 'Poster preview' })} />}
              {it.id === 'film' && <canvas ref={filmRef} className="h-full w-auto" aria-label={pick({ mn: 'Киноны урьдчилсан харагдац', en: 'Film preview' })} />}
            </div>
            <h3 className="mt-4 font-semibold">{it.title}</h3>
            <p className="mt-1 flex-1 text-label text-mist">{it.desc}</p>
            {unlocked && (
              <Button className="mt-4" variant={it.id === 'book' ? 'primary' : 'ghost'} disabled={!!busy || (it.id === 'film' && !canFilm)} onClick={() => (it.id === 'book' ? getBook() : it.id === 'poster' ? getPoster() : getFilm())}>
                {busy === it.id ? (it.id === 'film' ? `${Math.round(progress * 100)}%` : '…') : it.label}
              </Button>
            )}
          </div>
        ))}
      </div>

      {unlocked ? (
        <p className="mt-5 h-5 text-label text-ember" role="status">{status}</p>
      ) : (
        <Unlock onDone={() => setUnlocked(true)} />
      )}
    </section>
  )
}

function Unlock({ onDone }: { onDone: () => void }) {
  const { pick } = useI18n()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [checking, setChecking] = useState(false)
  const price = `₮${SHOP.priceMnt.toLocaleString('en-US')}`
  const pay = SHOP.pay
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setChecking(true)
    const ok = await redeem(code)
    setChecking(false)
    if (ok) onDone()
    else setMsg(pick({ mn: 'Код таарсангүй. Үсэг, тоогоо дахин шалгаарай.', en: 'That code didn’t match. Check the letters and numbers.' }))
  }
  return (
    <div className="mt-8 grid gap-6 rounded-2xl border border-line p-5 sm:grid-cols-2 sm:p-6">
      <div>
        <p className="text-title font-semibold">
          {price} <span className="text-label font-normal text-mist">{pick({ mn: '· нэг удаа төлнө', en: '· one-time' })}</span>
        </p>
        <p className="mt-2 text-label text-paper/80">{pick({ mn: 'Энэ төхөөрөмж дээрх таны бүх амьдралд ном, постер, кино нээгдэнэ. Сар бүр төлбөр байхгүй.', en: 'Unlocks the book, poster and film for every life you play on this device. No monthly fee.' })}</p>
        <p className="mt-4 rounded-xl bg-ember/10 p-3 text-label text-paper/90">{pick({ mn: '18 хүрээгүй бол худалдаж авахаасаа өмнө аав, ээжээсээ асуугаарай.', en: 'If you’re under 18, ask a parent before you buy.' })}</p>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-label text-paper/80">
          <li>
            {pick({ mn: `${price}-г шилжүүлнэ`, en: `Transfer ${price}` })}
            {pay.bank && `: ${pay.bank}`}
            {pay.account && ` ${pay.account}`}
            {pay.holder && ` (${pay.holder})`}
          </li>
          <li>
            {pick({ mn: 'Гүйлгээний зургаа бидэнд илгээнэ', en: 'Send us the transfer screenshot' })}
            {pay.contact && `: ${pay.contact}`}
          </li>
          <li>{pick({ mn: 'Бид танд код илгээнэ. Түүнийг энд оруулна.', en: 'We send you a code. Enter it here.' })}</li>
        </ol>
      </div>
      <form onSubmit={submit} className="flex flex-col justify-center gap-3">
        <label htmlFor="keep-code" className="text-label text-mist">{pick({ mn: 'Нээх код', en: 'Unlock code' })}</label>
        <input id="keep-code" value={code} onChange={(e) => { setCode(e.target.value); setMsg('') }} placeholder="1IN3M-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false}
          className="min-h-12 rounded-full border border-line bg-ink px-5 font-mono tracking-widest text-paper placeholder:text-mist/60 focus:border-ember focus:outline-none" />
        <Button type="submit" disabled={checking || code.trim().length < 8}>{pick({ mn: 'Нээх', en: 'Unlock' })}</Button>
        <p className="min-h-5 text-label text-ember" role="status">{msg}</p>
      </form>
    </div>
  )
}
