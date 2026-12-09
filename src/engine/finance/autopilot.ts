import { occupationById } from '../../data/occupations/occupations'
import { tz } from '../character/personality'
import { clamp } from '../probability/math'
import type { Rng } from '../rng/rng'
import { b, isMongolia, type Ctx } from '../simulation/context'
import { vary } from '../simulation/texts'
import type { EventRecord, LifeState } from '../types'
import { PRICE } from './actions'

/**
 * Ordinary purchases the character makes on their own when the player doesn't (engine v7): moving out,
 * replacing a phone, a computer for study or office work, a first car. Only with money in hand, never on
 * credit, and less often when thrifty. Chances are MODEL ASSUMPTIONS. `skip` lists the action ids the
 * player already took this year, so the character never doubles a purchase.
 */
export function autopilot(s: LifeState, ctx: Ctx, r: Rng, out: EventRecord[], skip: Set<string>) {
  if (s.age < 18) return
  const k = s.lifestyle === 'thrifty' ? 0.5 : s.lifestyle === 'comfortable' ? 1.35 : 1
  const W = ctx.W

  if (!skip.has('moveOut') && s.livingWithParents && s.age >= 19 && s.job && !s.studying && s.income > W * 0.8) {
    const p = clamp((isMongolia(ctx) ? 0.13 : 0.2) * k + tz(ctx.ch.personality, 'openness') * 0.02, 0.02, 0.4)
    if (r.chance(p)) {
      s.livingWithParents = false
      out.push({ id: 'move-out', category: 'lifestyle', title: b('Тусдаа гарлаа', 'Moved out'), text: vary(r, [['Анхны өөрийн гэсэн түрээсийн өрөө. Ээж чинь гурван савтай бууз чихээд, "Хоолоо сайн идээрэй" гэв.', 'The first rented room of your own. Your mother packed three tubs of buuz and said: "Make sure you eat."']]), why: [b('Ажилтай, орлого хүрэлцэхүйц үед хүмүүс ихэвчлэн тусдаа гардаг.', 'With a job and enough income, people usually move out.')] })
    }
  }
  const own = !s.livingWithParents || !!s.job
  if (!own) return

  const phoneAge = s.owned?.phone === undefined ? 99 : s.age - s.owned.phone
  if (!skip.has('phone') && phoneAge >= (s.lifestyle === 'comfortable' ? 3 : s.lifestyle === 'thrifty' ? 5 : 4) && s.cash >= W * PRICE.phone * 2 && r.chance(0.55 * k)) {
    s.cash -= W * PRICE.phone
    s.owned = { ...s.owned, phone: s.age }
    out.push({ id: 'auto-phone', category: 'lifestyle', title: b('Утсаа шинэчлэв', 'Replaced the phone'), text: b('Хуучин утасны батерей өдөрт хоёр удаа цэнэглэгддэг болсон тул шинийг авав.', 'The old phone needed charging twice a day, so you bought a new one.'), why: [] })
  }

  const desk = s.studying === 'university' || s.studying === 'masters' || (s.job && ['tech', 'business', 'creative', 'public', 'education'].includes(occupationById(s.job.occupationId).sector))
  const compAge = s.owned?.computer === undefined ? 99 : s.age - s.owned.computer
  if (!skip.has('computer') && desk && compAge >= 6 && s.cash >= W * PRICE.computer * 2 && r.chance(0.5 * k)) {
    s.cash -= W * PRICE.computer
    s.owned = { ...s.owned, computer: s.age }
    out.push({ id: 'auto-computer', category: 'lifestyle', title: b('Компьютер авав', 'Bought a computer'), text: b('Ажил, хичээлдээ зориулж өөрийн компьютертэй болов.', 'You got a computer of your own for work and study.'), why: [] })
  }

  if (!skip.has('car') && s.car === 0 && s.age >= 22 && s.cash >= W * 12 && s.income >= W && r.chance(0.2 * k)) {
    const price = W * PRICE.car
    s.cash -= price
    s.car = price
    s.happiness = clamp(s.happiness + 3)
    out.push({ id: 'buy-car', category: 'finance', title: b('Машин авлаа', 'Bought a car'), text: vary(r, [['Хуучин ч гэсэн, өөрийн гэсэн машин. Анхны аялалд ээжийгээ дагуулаад хот тойрч явав.', 'Not new, but yours. On the first drive you took your mother round the city.'], ['Машинаа бэлнээр авснаараа бахархав. Гэхдээ шатахууны үнийг хараад санаа алдав.', 'You were proud to pay cash for the car, then sighed at the price of fuel.']]), why: [b('Хуримтлал хангалттай, орлого тогтвортой үед.', 'With enough savings and a steady income.')] })
  }
}
