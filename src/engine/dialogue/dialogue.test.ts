import { describe, expect, it } from 'vitest'
import { advance, autoChoose, choose, createLife, decideForCharacter, replay, settle } from '../simulation/simulation'
import { fingerprint } from '../simulation/fingerprint'
import { makeCtx } from '../simulation/context'
import type { BirthSetup, DecisionPrompt, Life } from '../types'
import { TALKS } from './scenes'
import { bossBacking, friendLead, relationshipNudge, castYear } from './consequences'
import { addTrust, remember } from './cast'

const setup = (i: number): BirthSetup => ({ version: 1, mode: i % 2 ? 'world' : 'mongolia', gender: 'random', decade: 'random', realism: i % 3 ? 'realistic' : 'balanced' })

/** Play a whole life, collecting every dialogue prompt shown. */
function play(seed: string, i: number, pick: (l: Life) => Life = decideForCharacter, version?: number) {
  let l = createLife(seed, setup(i), version)
  const talks: DecisionPrompt[] = []
  for (let g = 0; g < 700 && l.state.alive; g++) {
    if (l.pending) {
      if (l.pending.talk) talks.push(l.pending)
      l = settle(pick(l))
    } else l = advance(l)
  }
  return { life: l, talks }
}

const HARSH = /\b(hit|slap|beat|spank|smack|punish|belt|yell|scream)\w*|цохи|алгад|зод|шийтг|загн|бүс(ээр)?\b|хашгир/i

describe('dialogue with recurring characters (engine v10)', () => {
  const runs = Array.from({ length: 160 }, (_, i) => play(`talk-${i}`, i))

  it('every life has several conversations, each with a speaker, lines and 2–4 answers that have replies', () => {
    const counts = runs.map((r) => r.talks.length)
    const avg = counts.reduce((a, x) => a + x, 0) / counts.length
    expect(avg).toBeGreaterThan(4)
    for (const { talks } of runs) {
      for (const p of talks) {
        expect(p.talk!.name.length, p.id).toBeGreaterThan(0)
        expect(p.talk!.lines.some((x) => x.who === 'them'), p.id).toBe(true)
        expect(p.options.length, p.id).toBeGreaterThanOrEqual(2)
        expect(p.options.length, p.id).toBeLessThanOrEqual(4)
        for (const o of p.options) {
          expect(o.reply?.mn.length, `${p.id}:${o.id}`).toBeGreaterThan(0)
          expect(o.reply?.en.length, `${p.id}:${o.id}`).toBeGreaterThan(0)
        }
        const all = JSON.stringify([p.title, p.talk, p.options])
        expect(all, p.id).not.toMatch(/undefined|NaN|\$\{/)
      }
    }
  })

  it('all 13 scenes are reachable, and none is shown twice in one life', () => {
    const seen = new Set<string>()
    for (const { life } of runs) {
      const ids = life.decisions.filter((d) => d.decisionId.startsWith('talk:')).map((d) => d.decisionId)
      expect(new Set(ids).size, life.character.seed).toBe(ids.length)
      ids.forEach((x) => seen.add(x))
    }
    expect([...seen].sort()).toEqual(TALKS.map((t) => t.id).sort())
  })

  it('no answer anywhere is harsh or violent, so the character can never pick one on autopilot', () => {
    for (const { talks } of runs) for (const p of talks) for (const o of p.options) {
      expect(`${o.label.en} ${o.hint.en} ${o.reply?.en}`, `${p.id}:${o.id}`).not.toMatch(HARSH)
      expect(`${o.label.mn} ${o.hint.mn} ${o.reply?.mn}`, `${p.id}:${o.id}`).not.toMatch(HARSH)
    }
  })

  it('people remember: the second half of the 17 talk follows only “my own way”, and later lines recall earlier answers', () => {
    let branch = 0, recalled = 0
    for (const { life, talks } of runs) {
      const own = life.decisions.some((d) => d.decisionId === 'talk:parent17' && d.optionId === 'own')
      const b = talks.some((p) => p.id === 'talk:parent17b')
      expect(b, life.character.seed).toBe(own)
      if (b) branch++
      const explained = life.decisions.some((d) => d.decisionId === 'talk:friend11' && d.optionId === 'explain')
      const loan = talks.find((p) => p.id === 'talk:friend23')
      if (loan) {
        const mentions = loan.talk!.lines.some((x) => x.text.en.includes('explain maths'))
        expect(mentions, life.character.seed).toBe(explained)
        if (mentions) recalled++
      }
    }
    expect(branch).toBeGreaterThan(3)
    expect(recalled).toBeGreaterThan(3)
  })

  it('conversations replay exactly from the recorded answers', () => {
    for (const { life } of runs.slice(0, 30)) {
      expect(fingerprint(replay(life.character.seed, life.character.setup, life.decisions)), life.character.seed).toBe(fingerprint(life))
    }
  })

  it('answers change trust, and trust has lasting effects: job leads, promotion backing, family help', () => {
    let l = createLife('talk-effects', setup(0))
    while (l.state.age < 30) l = l.pending ? autoChoose(l, 'first') : advance(l)
    const s = structuredClone(l.state)
    const ctx = makeCtx(l.character, s, l.decisions)
    s.talks = { trust: { friend: 80, boss: 85, mother: 90 }, said: [], bossOf: s.employment?.employer.en }
    expect(friendLead(s, ctx)).toBeGreaterThan(0)
    if (s.employment) expect(bossBacking(s, ctx)).toBeGreaterThan(0)
    expect(relationshipNudge(s)).toBeGreaterThan(0)
    s.kin.mother.alive = true
    s.kin.mother.age = 60
    s.cash = -ctx.W * 5
    const out: Parameters<typeof castYear>[2] = []
    castYear(s, ctx, out)
    expect(out.some((e) => e.id === 'parent-help')).toBe(true)
    // Low trust takes it away.
    s.talks.trust.friend = 40
    expect(friendLead(s, ctx)).toBe(0)
    addTrust(s, 'friend', -100)
    expect(s.talks.trust.friend).toBe(0)
    remember(s, 'x', 'y')
    expect(s.talks.said).toContain('x:y')
  })

  it('a friend’s loan comes back the next year when that was settled', () => {
    let found = 0
    for (let i = 0; i < 400 && found < 2; i++) {
      let l = createLife(`loan-${i}`, setup(i))
      for (let g = 0; g < 200 && l.state.alive && l.state.age < 32; g++) {
        if (l.pending?.id === 'talk:friend23') l = choose(l, 'lend')
        else l = l.pending ? autoChoose(l, 'first') : advance(l)
      }
      const lent = l.decisions.find((d) => d.decisionId === 'talk:friend23')
      if (!lent) continue
      const back = l.state.talks?.said.includes('loan:back')
      const repaid = l.records.some((r) => r.events.some((e) => e.id === 'friend-repaid'))
      expect(repaid, l.character.seed).toBe(!!back && l.state.age > lent.age + 1)
      if (back) found++
    }
    expect(found).toBeGreaterThan(0)
  })

  it('v9 lives have no conversations', () => {
    const { talks } = play('talk-v9', 1, (l) => autoChoose(l, 'random'), 9)
    expect(talks.length).toBe(0)
  })
})
