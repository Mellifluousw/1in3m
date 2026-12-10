import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import { b, rulesV13, type Ctx } from '../simulation/context'
import { tz } from '../character/personality'
import { familyNames, freshName, type Kin } from '../family/kin'
import { newPartner } from '../family/children'
import { vary } from '../simulation/texts'
import { com } from '../events/events'
import type { Bilingual, DecisionOption, EventRecord, LifeState } from '../types'
import type { DecisionDef } from './decisions'

/**
 * Dating as a choice (engine v13). Before v13 a partner simply turned up by chance; now an adult who is single
 * is sometimes asked whether they want to look for someone, and how. A year into a relationship comes one
 * "where is this going" question; the marriage question (decisions.ts `proposal`) comes after that.
 *
 * Guard rails (the user's rules): nothing romantic before 16 (the gentle `crush16` stays the only teen moment
 * and this starts at 19), no loops (the dating question at most 4 times in a life, at least 4 years apart; the
 * one-year question once per partner), and the partner's words follow the partner's sex (girlfriend/boyfriend).
 * Chances are MODEL ASSUMPTIONS for storytelling, not measured rates.
 */

/** How often and how far apart the dating question may come. */
export const DATING_MAX_ASKS = 4
export const DATING_GAP = 4
export const DATING_AGES = [19, 45] as const

const opt = (id: string, mn: string, en: string, hmn: string, hen: string): DecisionOption => ({ id, label: b(mn, en), hint: b(hmn, hen) })
const ev = (id: string, title: Bilingual, text: Bilingual, why: Bilingual[] = []): EventRecord => ({ id, category: 'decision', title, text, why, important: true })

/** The partner's sex is the opposite of the character's (as elsewhere in the engine). */
const partnerSex = (ctx: Ctx) => (ctx.ch.identity.gender === 'female' ? 'male' : 'female')
/** "girlfriend" or "boyfriend", by the partner's sex. */
export const sweetheart = (ctx: Ctx): Bilingual => (partnerSex(ctx) === 'female' ? b('найз охин', 'girlfriend') : b('найз залуу', 'boyfriend'))

const asks = (ctx: Ctx) => ctx.decisions.filter((d) => d.decisionId === 'dating')
const firstLoveOpen = (s: LifeState) => !!s.firstLove && !s.firstLoveTried && s.age <= 30 && !familyNames(s.kin).includes(s.firstLove)

/** Start a relationship (v13): the partner as a person, with how they met. */
export function startPartner(s: LifeState, ctx: Ctx, r: Rng, met: NonNullable<Kin['met']>, name?: string): Kin {
  const who = name ?? freshName(ctx.ch, r, partnerSex(ctx), familyNames(s.kin))
  const age = met === 'firstLove' ? s.age : Math.max(18, Math.round(s.age + r.normal(1, 3)))
  const mate = newPartner(s, ctx, Rng.from(ctx.seed, 'partner-new', s.age))
  mate.bond = Math.round(clamp(mate.bond + (met === 'firstLove' ? 6 : met === 'friend' ? 3 : met === 'app' ? -2 : 0)))
  const P: Kin = { name: who, role: 'partner', age, alive: true, mate, since: s.age, met }
  s.kin.partner = P
  s.partner = true
  s.partnersMet = (s.partnersMet ?? 0) + 1
  return P
}

/** A relationship ends without a marriage: gently, no blame. */
export function endDating(s: LifeState, hurt: number) {
  s.partner = false
  s.kin.partner = null
  s.happiness = clamp(s.happiness - hurt)
}

export const DATING: DecisionDef[] = [
  {
    id: 'dating',
    due: (s, ctx) => {
      if (!rulesV13(ctx) || s.partner || s.married || s.kin.partner?.alive) return false
      if (s.age < DATING_AGES[0] || s.age > DATING_AGES[1] || s.studying === 'school') return false
      if (s.kin.griefAge !== undefined && s.age - s.kin.griefAge < 1) return false
      const past = asks(ctx)
      return past.length < DATING_MAX_ASKS && past.every((d) => s.age - d.age >= DATING_GAP)
    },
    title: (_s, ctx) => {
      const w = sweetheart(ctx)
      return b(`${w.mn === 'найз охин' ? 'Найз охинтой' : 'Найз залуутай'} болох уу?`, `Look for a ${w.en}?`)
    },
    text: (s, ctx) => {
      const r = Rng.from(ctx.seed, 'dating-text', s.age)
      const f = s.kin.friend
      const w = sweetheart(ctx)
      return vary(r, s.age < 25 ? [
        [`${f} шинэ хайртай хүнтэйгээ танилцсанаа хэлээд, "Чи хэзээ хүнтэй болох юм бэ?" гэж шоглов. Чиний ч гэсэн сэтгэл ганцаардаж эхэлжээ.`, `${f} has just met someone and teases you: "So when is it your turn?" Lately you have been feeling a bit lonely too.`],
        [`Найзууд чинь нэг нэгээрээ хос болж, амралтын өдрүүд нь завгүй болов. Ганцаараа кино үзэх орой олширчээ.`, `One by one your friends are pairing up and their weekends fill up. You have been watching films alone more often.`],
      ] : [
        [`Ээж чинь утсаар ярих бүрдээ "Сайн хүн олдсон уу?" гэж зөөлөн асуудаг болжээ. Чи өөрөө ч заримдаа ${w.mn === 'найз охин' ? 'найз охинтой' : 'найз залуутай'} байхыг хүсдэг болсон.`, `Every time your mother calls she gently asks, "Met anyone nice?" Sometimes you wish you had a ${w.en} too.`],
        [`Ажлаас гэртээ ирэхэд байр чимээгүй. Хэн нэгэнтэй өдрөө хуваалцах сайхан байх юм гэж бодогдов.`, `You come home from work to a quiet flat. It would be nice to tell someone about your day.`],
      ])
    },
    options: (s) => [
      opt('notNow', 'Одоохондоо өөртөө анхаарах', 'Focus on yourself for now', 'Ажил, хичээлдээ илүү цаг гарна. Хэдэн жил хэн нэгэнтэй санамсаргүй учрахгүй.', 'More time for work and study. No chance meetings for a couple of years.'),
      opt('friend', 'Найзынхаа танилцуулсан хүнтэй уулзах', 'Meet someone a friend introduces', 'Найзууд чинь чамайг сайн мэднэ. Хариу нь тодорхойгүй.', 'Your friends know you well. You can’t know how it will go.'),
      ...(firstLoveOpen(s)
        ? [opt('firstLove', `Анхны хайр ${com(s.firstLove!)} дахин холбогдох`, `Write to ${s.firstLove} again`, '16 насны анхны хайр чинь. Тэр одоо хэн нэгэнтэй байж магадгүй.', 'Your first love from 16. They may have someone by now.')]
        : [opt('app', 'Танилцах апп ашиглах', 'Try a dating app', 'Олон хүнтэй танилцана. Урам хугарах ч магадгүй.', 'You meet many people. It can be disappointing.')]),
      opt('out', 'Шинэ орчинд гарах (сайн дурын ажил, дугуйлан)', 'Get out more (volunteering, a club)', 'Бага зэрэг зардал гарна. Найз нөхөд нэмэгдэнэ.', 'Costs a little. You make friends either way.'),
    ],
    apply: (s, ctx, o, r) => {
      const w = sweetheart(ctx)
      const gotTitle = b(w.mn === 'найз охин' ? 'Найз охинтой боллоо' : 'Найз залуутай боллоо', `You have a ${w.en}`)
      const social = s.relationships / 250 + tz(ctx.ch.personality, 'extraversion') * 0.05
      if (o === 'notNow') {
        s.notLookingUntil = s.age + 2
        if (s.job || s.business) s.career = clamp(s.career + 3)
        else s.education = clamp(s.education + 2)
        return ev('dating', b('Өөртөө цаг гаргав', 'Time for yourself'), vary(r, [
          ['Хайр дурлалыг хэсэг хойш тавьж, өөрийнхөө ажил, мөрөөдөлд анхаарлаа хандуулав. Ганцаараа байх нь ганцаардал биш гэдгийг ойлгов.', 'You set romance aside for a while and put your energy into your own work and plans. Being alone, you found, is not the same as being lonely.'],
          ['Амралтын өдрүүдээ ном, спорт, найзуудтайгаа өнгөрүүлэв. "Цаг нь болохоор ирнэ" гэж өөртөө хэлэв.', 'You spent your weekends on books, sport and friends. "It will happen when it happens," you told yourself.'],
        ]))
      }
      if (o === 'firstLove') {
        s.firstLoveTried = true
        const n = s.firstLove!
        if (r.chance(0.5 + social / 2)) {
          startPartner(s, ctx, r, 'firstLove', n)
          s.happiness = clamp(s.happiness + 9)
          return { ...ev('partner', gotTitle, b(`${com(n)} олон жилийн дараа кофе уухаар уулзав. 16 насандаа үзсэн киногоо дурсаад хоёулаа инээлдэв. Тэр орой та хоёр дахин хамт алхаж харьсан.`, `Years later you met ${n} for coffee. You laughed about the film you saw together at 16, and that evening you walked home together again.`)), category: 'family' }
        }
        s.happiness = clamp(s.happiness - 2)
        return ev('dating', b('Хожимдсон захидал', 'A late letter'), b(`${n} дулаахан хариу бичсэн ч тэр аль хэдийн хайртай хүнтэй болсон байв. Хуучин дурсамж чинь дурсамж хэвээрээ үлдэв.`, `${n} wrote back warmly, but already had someone. The old memory stayed a memory.`), [b('Хүн бүрийн амьдрал урагшилдаг; хариу нь нөгөө хүнээс хамаарна.', 'Everyone’s life moves on; the answer was theirs to give.')])
      }
      if (o === 'out') {
        s.cash -= ctx.W * 0.3
        s.relationships = clamp(s.relationships + 4)
      }
      const p = o === 'friend' ? 0.45 + social : o === 'out' ? 0.38 + social : 0.4 + social / 2
      if (r.chance(clamp(p, 0.1, 0.85))) {
        const P = startPartner(s, ctx, r, o as 'friend' | 'out' | 'app')
        const n = P.name
        s.happiness = clamp(s.happiness + 7); s.relationships = clamp(s.relationships + 3)
        const t: Record<string, [string, string][]> = {
          friend: [
            [`${s.kin.friend} чамайг ${com(n)} нэг ширээнд суулгачихаад "санамсаргүй" эрт явчихав. Та хоёр кафе хаатал ярилцлаа.`, `${s.kin.friend} sat you at a table with ${n} and then "happened" to leave early. The two of you talked until the café closed.`],
            [`Найзынхаа төрсөн өдөр дээр ${com(n)} танилцуулав. Маргааш нь ${n} өөрөө түрүүлж бичжээ.`, `At a friend’s birthday you were introduced to ${n}. The next morning ${n} messaged you first.`],
          ],
          out: [
            [`Сайн дурын аян дээр ${n} мод суулгахад чинь тусалсан. Ажил дуусахад та хоёр хамт цай уухаар явав.`, `At a volunteer day ${n} helped you plant a tree. When the work was done you went for tea together.`],
            [`Дугуйланд ${n} үргэлж чиний хажууд суудаг болов. Нэг өдөр гэр лүүгээ хамт алхахыг санал болгов.`, `At the club ${n} started sitting next to you every week. One day they asked to walk home with you.`],
          ],
          app: [
            [`Апп дээр олон хүнтэй бичсэн ч ${com(n)} л жинхэнэ яриа өрнөв. Анхны уулзалт чинь гурван цаг үргэлжилсэн.`, `You chatted with many people on the app, but only with ${n} did it turn into a real conversation. Your first date lasted three hours.`],
          ],
        }
        return { ...ev('partner', gotTitle, vary(r, t[o])), category: 'family' }
      }
      s.happiness = clamp(s.happiness - (o === 'app' ? 3 : 1))
      const miss: Record<string, [string, string][]> = {
        friend: [['Найзынхаа танилцуулсан хүнтэй уулзсан ч яриа нь огт уялдсангүй. Харин дараа нь найзтайгаа энэ тухай ярьж элгээ хөштөл инээв.', 'The person your friend introduced was nice, but the conversation never took off. Afterwards you and your friend laughed about it until your sides hurt.']],
        out: [['Олон шинэ хүнтэй танилцсан ч зүрх чинь хэнд ч хаагдсангүй. Ядаж хэдэн сайн найзтай боллоо.', 'You met lots of new people, but no one made your heart skip. At least you came away with good friends.']],
        app: [['Апп дээр хэд хэдэн уулзалт хийсэн ч хэн нь ч зураг дээрхтэйгээ адилгүй байв. Апп-аа устгаад, "дараа үзье" гэв.', 'You went on a few dates from the app, but no one was quite like their profile. You deleted it and said, "Maybe later."']],
      }
      return ev('dating', b('Энэ удаад болсонгүй', 'Not this time'), vary(r, miss[o]), [b('Хэн нэгэнтэй учрах нь азаас ч хамаарна; дахиад боломж гарна.', 'Meeting someone takes some luck too; there will be other chances.')])
    },
  },
  {
    id: 'together',
    due: (s, ctx) => {
      const P = s.kin.partner
      return rulesV13(ctx) && s.partner && !s.married && !!P && P.alive && P.since !== undefined && !P.checked && s.age - P.since >= 1 && s.age - P.since <= 3
    },
    title: (s) => b(`${com(s.kin.partner!.name)} нэг жил`, `A year with ${s.kin.partner!.name}`),
    text: (s, ctx) => {
      const n = s.kin.partner!.name
      return vary(Rng.from(ctx.seed, 'together-text', s.age), [
        [`${com(n)} үерхээд жил гаруй болжээ. Шүдний сойз чинь аль хэдийн түүний гэрт байдаг болжээ. Цаашид яах вэ?`, `You and ${n} have been together for over a year. Your toothbrush already lives at ${n}’s place. What next?`],
        [`${n} чиний гэр бүлийнхэнтэй танилцаж, ээж чинь түүнд их таалагджээ. Харилцаагаа хэрхэн цаашлуулах вэ?`, `${n} has met your family, and your mother adores them. Where do you take this?`],
      ])
    },
    options: () => [
      opt('slow', 'Яаралгүй, ингээд явах', 'No rush, keep things as they are', 'Тайван. Харилцаа аажмаар гүнзгийрнэ.', 'Calm. The bond grows slowly.'),
      opt('moveIn', 'Хамт амьдарч эхлэх', 'Move in together', 'Илүү ойр болно. Зуршил зөрвөл маргаан гарч магадгүй.', 'You grow closer. Clashing habits can cause friction.'),
      { ...opt('part', 'Тус тусын замаар явах', 'Go separate ways', 'Хэцүү ч, заримдаа зөв шийдвэр.', 'Hard, but sometimes right.'), rare: true as const },
    ],
    apply: (s, _ctx, o, r) => {
      const P = s.kin.partner!
      const n = P.name
      P.checked = true
      const m = P.mate
      const bond = (x: number) => { if (m) m.bond = Math.round(clamp(m.bond + x)) }
      if (o === 'moveIn') {
        if (r.chance(0.8)) {
          bond(10); s.happiness = clamp(s.happiness + 5)
          return ev('together', b('Хамт амьдарч эхлэв', 'Moved in together'), vary(r, [
            [`${n} бид хоёр жижигхэн байр түрээслэв. Анхны орой шалан дээр суугаад захиалгын хоол идэв: тавилга хараахан ирээгүй байлаа.`, `You and ${n} rented a small flat. On the first night you ate takeaway sitting on the floor: the furniture hadn’t arrived yet.`],
            [`Хоёулаа нэг дээвэр дор амьдарч эхлэв. Өглөө бүр ${n} чамд цай хийж өгдөг болов.`, `You started living under one roof. Every morning ${n} made you tea.`],
          ]))
        }
        bond(-8); s.happiness = clamp(s.happiness - 2)
        return ev('together', b('Нэг дээвэр, өөр зуршил', 'One roof, different habits'), b(`${com(n)} хамт амьдарч эхэлсэн ч аяга таваг хэн угаах, хэдэн цагт унтах гээд л байнга маргалдах болов. Та хоёр бие биеэ дахин танихад цаг хэрэгтэй байлаа.`, `You moved in with ${n}, but you kept arguing about the dishes and bedtimes. You both needed time to get to know each other again.`))
      }
      if (o === 'part') {
        endDating(s, 5)
        return ev('together', b('Тус тусын замаар', 'Separate ways'), b(`${n} бид хоёр удаан ярилцаад, найзууд хэвээр үлдэхээр тохиров. Хэдэн долоо хоног хоосон санагдсан ч чи зөв шийдвэр гаргасан гэдгээ мэдэж байв.`, `You and ${n} had a long talk and agreed to part as friends. It felt empty for a few weeks, but you knew it was the right call.`), [b('Хүнтэй хамт байх эсэх нь хоёулангийн сонголт.', 'Staying together is a choice two people make.')])
      }
      bond(3)
      return ev('together', b('Яарах хэрэггүй', 'No rush'), b(`${n} бид хоёр одоо байгаагаараа аз жаргалтай гэдгээ ярилцав. Ням гараг бүр хамтдаа уулын зам дээр алхдаг болов.`, `You and ${n} agreed you were happy as you were. You started walking a mountain trail together every Sunday.`))
    },
  },
]
