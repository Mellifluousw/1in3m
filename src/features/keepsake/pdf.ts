/**
 * A minimal PDF writer: one full-bleed JPEG per page. Enough for a printable book made from canvas pages,
 * with no library and nothing sent off the device.
 */
export interface PdfPage {
  jpeg: Uint8Array
  /** Pixel size of the JPEG. */
  w: number
  h: number
}

/** Page size in points (A5 by default: 148 × 210 mm). */
export function makePdf(pages: PdfPage[], size: [number, number] = [419.53, 595.28]): Blob {
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let pos = 0
  const push = (b: Uint8Array | string) => {
    const u = typeof b === 'string' ? enc.encode(b) : b
    chunks.push(u)
    pos += u.length
  }
  const obj = (n: number, body: () => void) => {
    offsets[n] = pos
    push(`${n} 0 obj\n`)
    body()
    push('\nendobj\n')
  }

  const [pw, ph] = size
  const n = pages.length
  // Object numbers: 1 catalog, 2 pages, then 3 per page: page, image, contents.
  const pageNum = (i: number) => 3 + i * 3
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'))
  obj(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${pages.map((_, i) => `${pageNum(i)} 0 R`).join(' ')}] >>`))
  pages.forEach((p, i) => {
    const pn = pageNum(i), im = pn + 1, ct = pn + 2
    obj(pn, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im${i} ${im} 0 R >> >> /Contents ${ct} 0 R >>`))
    obj(im, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`)
      push(p.jpeg)
      push('\nendstream')
    })
    const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im${i} Do Q`
    obj(ct, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`))
  })
  const total = 3 + n * 3
  const xref = pos
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`
  for (let i = 1; i < total; i++) x += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  push(x)
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' })
}
