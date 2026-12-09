import { clamp } from '../probability/math'
import { b, rulesV10, type Ctx } from '../simulation/context'
import type { EventRecord, LifeState } from '../types'
import { eldestChild, remember, said, talks, trustOf, type CastId } from './cast'

/**
 * What trust and memory change later (engine v10). All MODEL ASSUMPTIONS, kept small:
 *  - a friend you lent money to pays it back the next year (if that was settled when you lent it);
 *  - a parent who trusts you (≥ 70) steps in once a decade when money runs out;
 *  - a friend who trusts you (≥ 70) passes on job leads (+10 points to finding work; simulation.ts);
 *  - a manager who trusts you (≥ 70) backs you for promotion (+3 points; career.ts), one who doesn't (< 50) less so;
 *  - on average, the trust of the people around you nudges your relationships (relationshipNudge).
 */
export const TRUST_HIGH = 70
export const FRIEND_LEAD = 0.1
export const BOSS_BACKING = { high: 0.03, low: -0.02 }

export function castYear(s: LifeState, ctx: Ctx, out: EventRecord[]) {
  if (!rulesV10(ctx) || !s.talks) return
  const t = talks(s)

  // A new employer means a new manager: their trust starts from scratch.
  if (s.employment && t.bossOf !== undefined && t.bossOf !== s.employment.employer.en) {
    delete t.trust.boss
    t.bossOf = undefined
  }

  // The friend pays back.
  const lent = ctx.decisions.find((d) => d.decisionId === 'talk:friend23' && d.optionId === 'lend')
  if (lent && s.age === lent.age + 1 && said(s, 'loan:back') && !said(s, 'loan:paid')) {
    remember(s, 'loan', 'paid')
    s.cash += ctx.W * 2
    out.push({ id: 'friend-repaid', category: 'lifestyle', title: b('Найз өрөө төлөв', 'Your friend paid you back'), text: b(`${s.kin.friend} мөнгийг чинь бүтнээр нь буцааж өгөөд, дээр нь нэг хайрцаг чихэр авчрав. "Би чамд хэлсэн шүү дээ" гэж инээв.`, `${s.kin.friend} paid back every tögrög and brought a box of sweets too. “Told you I would,” they laughed.`), why: [] })
  }

  // A parent helps when money runs out.
  const parent = [s.kin.mother, s.kin.father].find((k) => k?.alive && k.age < 85 && trustOf(s, k.role as CastId) >= TRUST_HIGH)
  const last = t.helped?.[t.helped.length - 1]
  if (parent && s.age >= 20 && s.cash < -ctx.W * 2 && (last === undefined || s.age - last >= 10)) {
    t.helped = [...(t.helped ?? []), s.age]
    s.cash += ctx.W * 2
    s.relationships = clamp(s.relationships + 3)
    const mn = parent.role === 'mother' ? 'Ээж' : 'Аав'
    out.push({ id: 'parent-help', category: 'family', title: b(`${mn} чинь тусалсан`, `Your ${parent.role} helped out`), text: b(`Мөнгөний хүндрэлийг чинь сонссон ${mn.toLowerCase()} чинь хадгаламжаасаа мөнгө шилжүүлээд "Буцааж өгөх хэрэггүй. Чи миний хүүхэд" гэж бичжээ.`, `Hearing about your money troubles, your ${parent.role} sent money from their savings with a note: “No need to pay it back. You’re my child.”`), why: [b('Итгэлцэл өндөр байгаа үед гэр бүл хүнд үед тусалдаг (загварын таамаг).', 'When trust is high, family helps in hard times (model assumption).')] })
  }
}

/** Average trust of the people still around, as a small nudge (±3) to the relationships target. */
export function relationshipNudge(s: LifeState): number {
  if (!s.talks) return 0
  const who: CastId[] = ['friend']
  if (s.kin.mother?.alive) who.push('mother')
  if (s.kin.father?.alive) who.push('father')
  if (s.kin.partner?.alive) who.push('partner')
  if (eldestChild(s)) who.push('child')
  const known = who.filter((c) => s.talks!.trust[c] !== undefined)
  if (!known.length) return 0
  const avg = known.reduce((a, c) => a + trustOf(s, c), 0) / known.length
  return clamp((avg - 60) / 5, -3, 3)
}

/** Job leads from a friend who trusts you (v10). */
export const friendLead = (s: LifeState, ctx: Ctx) => (rulesV10(ctx) && s.talks?.trust.friend !== undefined && trustOf(s, 'friend') >= TRUST_HIGH ? FRIEND_LEAD : 0)

/** A manager's backing for promotion (v10). */
export function bossBacking(s: LifeState, ctx: Ctx): number {
  if (!rulesV10(ctx) || s.talks?.trust.boss === undefined || s.talks.bossOf !== s.employment?.employer.en) return 0
  const t = trustOf(s, 'boss')
  return t >= TRUST_HIGH ? BOSS_BACKING.high : t < 50 ? BOSS_BACKING.low : 0
}
