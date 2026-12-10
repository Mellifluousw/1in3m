import { describe, expect, it } from 'vitest'
import { advance, autoChoose, createLife, decideForCharacter, safeOptions, settle } from './simulation'
import type { BirthSetup, DecisionPrompt, Life } from '../types'

/**
 * Safety and quality (engine v11), checked over many whole lives played by the character on autopilot,
 * the way "Nothing, just watch" plays them.
 */
const setup = (i: number): BirthSetup => ({ version: 1, mode: i % 2 ? 'world' : 'mongolia', gender: 'random', decade: 'random', realism: i % 3 ? 'realistic' : 'balanced' })
const HARSH = /\b(hit|slap|beat|spank|smack|punish|whip|belt|yell|scream)\w*|цохи|алгад|зод|шийтг|загн|хашгир|ташуурд/i
const KID_HEALTH = new Set(['child-illness', 'smog-winter', 'broken-arm'])

function play(seed: string, i: number, pick: (l: Life) => Life = decideForCharacter) {
  let l = createLife(seed, setup(i))
  const prompts: DecisionPrompt[] = []
  for (let g = 0; g < 700 && l.state.alive; g++) {
    if (l.pending) { prompts.push(l.pending); l = settle(pick(l)) } else l = advance(l)
  }
  return { life: l, prompts }
}

describe('safety and quality (engine v11)', () => {
  const runs = Array.from({ length: 250 }, (_, i) => play(`safe-${i}`, i))

  it('no option the character could pick, in any decision or conversation, is violent or harsh', () => {
    let n = 0
    for (const { prompts } of runs) for (const p of prompts) for (const o of p.options) {
      n++
      expect(`${o.label.en} ${o.hint.en} ${o.reply?.en ?? ''}`, `${p.id}:${o.id}`).not.toMatch(HARSH)
      expect(`${o.label.mn} ${o.hint.mn} ${o.reply?.mn ?? ''}`, `${p.id}:${o.id}`).not.toMatch(HARSH)
    }
    expect(n).toBeGreaterThan(5000)
  })

  it('the autopilot never picks an option marked harsh, even if one is ever added', () => {
    const opts = [{ id: 'a', harsh: true as const }, { id: 'b' }, { id: 'c', harsh: true as const }]
    expect(safeOptions(opts).map((o) => o.id)).toEqual(['b'])
  })

  it('the same partner is asked the marriage question at most twice', () => {
    for (const { life } of runs) {
      // Group proposal answers by the partner at the time. Decisions come before the year's events, so a partner
      // met at age m can first be asked at m + 1.
      const met = life.records.flatMap((r) => r.events.filter((e) => e.id === 'partner').map(() => r.age))
      const asks = life.decisions.filter((d) => d.decisionId === 'proposal').map((d) => d.age)
      for (let i = 0; i < met.length; i++) {
        const from = met[i], to = met[i + 1] ?? Infinity
        expect(asks.filter((a) => a > from && a <= to).length, life.character.seed).toBeLessThanOrEqual(2)
      }
    }
  })

  it('no two siblings or children share a name', () => {
    for (const { life } of runs) {
      const K = life.state.kin
      const names = [...K.siblings, ...K.kids].map((k) => k.name)
      expect(new Set(names).size, `${life.character.seed}: ${names.join(', ')}`).toBe(names.length)
      expect(names, life.character.seed).not.toContain(life.character.identity.givenName)
    }
  })

  it('no story text is repeated word for word in one life, and a sibling marries or moves abroad only once', () => {
    for (const { life } of runs) {
      const seen = new Set<string>()
      for (const r of life.records) for (const e of r.events) {
        expect(seen.has(e.text.en), `${life.character.seed} age ${r.age}: ${e.text.en}`).toBe(false)
        seen.add(e.text.en)
      }
      for (const sib of life.state.kin.siblings) {
        const texts = life.records.flatMap((r) => r.events.filter((e) => e.id === 'sibling-life' && e.text.en.includes(sib.name)).map((e) => e.title.en))
        expect(texts.filter((t) => t.includes('wedding')).length, sib.name).toBeLessThanOrEqual(1)
        expect(texts.filter((t) => t.includes('far away')).length, sib.name).toBeLessThanOrEqual(1)
      }
    }
  })

  it('childhood is not one illness after another: at most one health event every three years', () => {
    for (const { life } of runs) {
      const ages = life.records.filter((r) => r.events.some((e) => KID_HEALTH.has(e.id))).map((r) => r.age)
      for (let i = 1; i < ages.length; i++) expect(ages[i] - ages[i - 1], life.character.seed).toBeGreaterThanOrEqual(3)
    }
  })

  it('your children: at most one cold or pox a year in the family, and each child at most every other year', () => {
    let kids = 0, colds = 0
    for (const { life } of runs) {
      for (const r of life.records) {
        expect(r.events.filter((e) => e.id === 'child-cold' || e.id === 'child-pox').length, `${life.character.seed} ${r.age}`).toBeLessThanOrEqual(1)
      }
      for (const k of life.state.kin.kids) {
        kids++
        const ages = life.records.filter((r) => r.events.some((e) => e.id === 'child-cold' && e.title.en.includes(k.name))).map((r) => r.age)
        colds += ages.length
        for (let i = 1; i < ages.length; i++) expect(ages[i] - ages[i - 1], k.name).toBeGreaterThanOrEqual(2)
      }
    }
    // A cold now and then is part of childhood; constant illness is not.
    expect(colds / Math.max(1, kids)).toBeLessThan(2)
  })

  it('health events are age-appropriate: no adult conditions in childhood, gentle wording for children', () => {
    for (const { life } of runs) for (const r of life.records) for (const e of r.events) {
      if (e.id === 'health-challenge') expect(r.age).toBeGreaterThanOrEqual(30)
      if (r.age < 18) expect(e.text.en, `${e.id} at ${r.age}`).not.toMatch(/\b(cancer|tumou?r|diabetes|stroke|heart attack|blood pressure|smok|alcohol|overdose|suicid)/i)
    }
  })

  it('v10 and older lives keep their own rules (checked by the compatibility fixtures)', () => {
    const l = play('safe-old', 1, (x) => autoChoose(x, 'random'))
    expect(l.life.character.engineVersion).toBeGreaterThanOrEqual(11)
  })
})
