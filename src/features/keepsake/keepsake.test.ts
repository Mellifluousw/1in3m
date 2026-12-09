import { describe, expect, it } from 'vitest'
import { makePdf } from './pdf'
import { checkCode, isUnlocked, normalizeCode, verifySaved } from './unlock'
import { SHOP } from '../../app/shop'
import { CODE_HASHES } from './codes'

describe('keepsake pack', () => {
  it('writes a well-formed PDF with one page per image', async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
    const blob = makePdf([{ jpeg, w: 10, h: 14 }, { jpeg, w: 10, h: 14 }])
    const text = new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()))
    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('/Count 2')
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true)
    const xref = Number(text.match(/startxref\n(\d+)/)![1])
    expect(text.slice(xref, xref + 4)).toBe('xref')
    // Every xref offset points at its object.
    const offs = [...text.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]))
    offs.forEach((o, i) => expect(text.slice(o).startsWith(`${i + 1} 0 obj`)).toBe(true))
  })

  it('normalises typed codes', () => {
    expect(normalizeCode('1in3m-abcd-efgh')).toBe('ABCDEFGH')
    expect(normalizeCode(' abcd efgh ')).toBe('ABCDEFGH')
  })

  it('rejects codes that were never issued', async () => {
    expect(CODE_HASHES.size).toBe(300)
    expect(await checkCode('1IN3M-AAAA-AAAA')).toBe(false)
    expect(await checkCode('short')).toBe(false)
  })

  it('is free while payments are off, with no price shown', () => {
    expect(SHOP.keepsakePaid).toBe(false)
    expect(isUnlocked()).toBe(true)
    expect(isUnlocked(true)).toBe(false)
  })

  it('never trusts a saved code without re-checking it', async () => {
    const store = new Map<string, string>()
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    ;(globalThis as unknown as { window: unknown }).window = { localStorage: ls }
    try {
      store.set('1in3m.keepsake.v1', JSON.stringify({ code: 'FAKECODE' }))
      expect(await verifySaved(true)).toBe(false)
      expect(JSON.parse(store.get('1in3m.keepsake.v1')!)).toEqual({})
      expect(await verifySaved(true)).toBe(false)
      expect(await verifySaved(false)).toBe(true)
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window
    }
  })
})

describe('life book merges repeats', () => {
  it('tells a repeated kind of moment once, with the other ages', async () => {
    const { mergeRepeats } = await import('./book')
    const g = mergeRepeats([{ id: 'promotion', age: 30 }, { id: 'child', age: 31 }, { id: 'promotion', age: 35 }, { id: 'child', age: 33 }, { id: 'promotion', age: 41 }])
    // Routine moments merge; each child is still told in full.
    expect(g.map((x) => [x.first.id, x.ages])).toEqual([['promotion', [30, 35, 41]], ['child', [31]], ['child', [33]]])
  })
})

describe('life book follows the life chapters', () => {
  it('opens each chapter with a scene at the chapter’s last age, in order', async () => {
    const { bookBlocks } = await import('./book')
    const { CHAPTERS } = await import('../timeline/chapters')
    const { createLife, runToEnd } = await import('../../engine/simulation/simulation')
    const life = runToEnd(createLife('book-ch', { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }))
    const chs = bookBlocks(life, 'en').blocks.filter((b) => b.k === 'chapter' && 'sceneAge' in b && b.sceneAge !== undefined) as { title: string; sceneAge: number }[]
    expect(chs.length).toBeGreaterThan(0)
    const ages = chs.map((c) => c.sceneAge)
    expect([...ages].sort((a, b) => a - b)).toEqual(ages)
    for (const c of chs) {
      expect(c.sceneAge).toBeLessThanOrEqual(life.state.age)
      expect(CHAPTERS.some((x) => c.title.endsWith(x.title.en))).toBe(true)
    }
  })
})
