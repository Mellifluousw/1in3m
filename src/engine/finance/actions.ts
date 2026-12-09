import { occupationById } from '../../data/occupations/occupations'
import { homePrice } from '../decisions/decisions'
import { clamp } from '../probability/math'
import type { Rng } from '../rng/rng'
import { b, rulesV8, type Ctx } from '../simulation/context'
import { TUTOR_FEE } from '../family/children'
import { budgetOf, coverOf, COVER, FOOD, FUN, HOUSING, INSURANCE, MIXES, RECURRING, SAVE, type Budget, type Cover, type Mix, type RecurringId } from './budget'
import { vary } from '../simulation/texts'
import type { Bilingual, EventRecord, Lifestyle, LifeState, SkillId, YearFocus } from '../types'

/**
 * Things the player can do at any time (engine v7): set the year's focus and lifestyle, buy things,
 * borrow, invest, move out, buy a home. Each is recorded with the life like a decision (`act:<id>`),
 * so a reload replays it exactly. Prices are shares of the local average monthly wage W:
 * MODEL ASSUMPTIONS, listed in the life screen's assumptions.
 */

export const PRICE = { phone: 0.6, computer: 1.3, clothes: 0.35, car: 8, tripHome: 1, tripAbroad: 3, course: 1.5, loan: 6 }
/** Real interest on consumer loans and the share repaid each year (assumptions). */
export const CONSUMER_RATE = { MNG: 0.09, world: 0.06, repay: 0.25 }
/** Mortgage: down payment share (assumption; Mongolia's state programme asks for at least 30%). */
export const DOWN_PAYMENT = 0.3

export interface ActionOption {
  id: string
  label: Bilingual
  hint?: Bilingual
  /** Price in the engine's money unit, for display. */
  cost?: number
  /** Why this option can't be chosen now. */
  blocked?: Bilingual
  /** The option currently in force (focus, lifestyle, support). */
  current?: boolean
}

export interface ActionDef {
  id: string
  /** First engine version that has this action (default 7). */
  since?: number
  /** Last engine version that has this action (replaced later). */
  until?: number
  group: 'focus' | 'lifestyle' | 'spend' | 'home' | 'money' | 'growth'
  title: Bilingual
  /** Null when the action is open; otherwise the reason it isn't. */
  closed(s: LifeState, ctx: Ctx): Bilingual | null
  options(s: LifeState, ctx: Ctx): ActionOption[]
  apply(s: LifeState, ctx: Ctx, option: string, r: Rng): EventRecord | null
}

const ev = (id: string, title: Bilingual, text: Bilingual, why: Bilingual[] = []): EventRecord => ({ id, category: 'finance', title, text, why })
const notEnough = b('Мөнгө хүрэлцэхгүй', 'Not enough money')
const tooYoung = b('16 наснаас', 'From age 16')
const adultMoney = (s: LifeState) => (s.age < 16 ? tooYoung : null)

export const FOCUS: Record<YearFocus, { label: Bilingual; hint: Bilingual }> = {
  work: { label: b('Ажилдаа зүтгэх', 'Throw yourself into work'), hint: b('Дэвших, цалин ↑ · эрүүл мэнд, харилцаа ↓', 'Promotion, pay ↑ · health, relationships ↓') },
  balance: { label: b('Тэнцвэртэй', 'Balance'), hint: b('Бүгдийг бага багаар', 'A little of everything') },
  family: { label: b('Гэр бүл, найз нөхөд', 'Family and friends'), hint: b('Харилцаа, аз жаргал ↑ · карьер бага зэрэг ↓', 'Relationships, happiness ↑ · career a little ↓') },
  health: { label: b('Эрүүл мэнд', 'Health'), hint: b('Эрүүл мэнд ↑ · жаахан зардал', 'Health ↑ · costs a little') },
  growth: { label: b('Өөрийгөө хөгжүүлэх', 'Self-development'), hint: b('Ур чадвар ↑ · ажлын санал ↑', 'Skills ↑ · job offers ↑') },
  hobby: { label: b('Хобби', 'Hobby'), hint: b('Аз жаргал, урлаг, спорт ↑ · карьер бага зэрэг ↓', 'Happiness, art, sport ↑ · career a little ↓') },
}

export const LIFESTYLE: Record<Lifestyle, { label: Bilingual; hint: Bilingual; save: number; happy: number }> = {
  thrifty: { label: b('Хэмнэлттэй', 'Thrifty'), hint: b('Илүү хуримтлуулна · таашаал бага', 'Save more · fewer treats'), save: 0.15, happy: -1.5 },
  normal: { label: b('Ердийн', 'Normal'), hint: b('Дундаж', 'Middle of the road'), save: 0, happy: 0 },
  comfortable: { label: b('Тав тухтай', 'Comfortable'), hint: b('Аз жаргал ↑ · хуримтлал ↓', 'Happiness ↑ · savings ↓'), save: -0.08, happy: 2 },
}

const cashCheck = (s: LifeState, cost: number) => (s.cash >= cost ? undefined : notEnough)
const jobSkill = (s: LifeState): SkillId => (s.job ? occupationById(s.job.occupationId).skill : undefined) ?? 'study'

function budgetAction<K extends string>(id: 'food' | 'fun' | 'housing' | 'save', title: Bilingual, table: Record<K, { label: Bilingual; hint: Bilingual }>): ActionDef[] {
  return [{
    id, since: 9, group: 'lifestyle', title,
    closed: (s) => (s.livingWithParents && !s.job ? b('Өөрийн орлоготой болохоор', 'Once you earn your own money') : id === 'housing' && s.property > 0 ? b('Өөрийн байртай', 'You own your home') : id === 'housing' && s.livingWithParents ? b('Аав ээжтэйгээ амьдарч байна', 'Living with your parents') : null),
    options: (s) => (Object.keys(table) as K[]).map((k) => ({ id: k, label: table[k].label, hint: table[k].hint, current: (budgetOf(s) as unknown as Record<string, string>)[id] === k })),
    apply: (s, _ctx, o) => {
      s.budget = { ...budgetOf(s), [id]: o } as Budget
      return null
    },
  }]
}

export const ACTIONS: ActionDef[] = [
  {
    id: 'focus', group: 'focus', title: b('Энэ жилийн анхаарал', 'This year’s focus'),
    closed: (s) => (s.age < 16 ? tooYoung : null),
    options: (s) => (Object.keys(FOCUS) as YearFocus[]).map((k) => ({ id: k, label: FOCUS[k].label, hint: FOCUS[k].hint, current: (s.yearFocus ?? 'balance') === k })),
    apply: (s, _ctx, o) => {
      s.yearFocus = o as YearFocus
      return null
    },
  },
  {
    id: 'lifestyle', until: 8, group: 'lifestyle', title: b('Амьдралын хэв маяг', 'Lifestyle'),
    closed: (s) => (s.livingWithParents && !s.job ? b('Өөрийн орлоготой болохоор', 'Once you earn your own money') : null),
    options: (s) => (Object.keys(LIFESTYLE) as Lifestyle[]).map((k) => ({ id: k, label: LIFESTYLE[k].label, hint: LIFESTYLE[k].hint, current: (s.lifestyle ?? 'normal') === k })),
    apply: (s, _ctx, o) => {
      s.lifestyle = o as Lifestyle
      return null
    },
  },
  {
    id: 'phone', group: 'spend', title: b('Шинэ утас', 'New phone'),
    closed: (s) => adultMoney(s),
    options: (s, ctx) => [{ id: 'buy', label: b('Худалдаж авах', 'Buy'), cost: ctx.W * PRICE.phone, blocked: cashCheck(s, ctx.W * PRICE.phone) ?? (s.owned?.phone !== undefined && s.age - s.owned.phone < 2 ? b('Саяхан авсан', 'Bought recently') : undefined) }],
    apply: (s, ctx, _o, r) => {
      s.cash -= ctx.W * PRICE.phone
      s.owned = { ...s.owned, phone: s.age }
      s.happiness = clamp(s.happiness + 2)
      return ev('buy-phone', b('Шинэ утас авлаа', 'Bought a new phone'), vary(r, [['Хайрцгийг нь онгойлгоход шинэ утасны үнэр ханхалав. Эхний орой зургуудаа шилжүүлж дуусгав.', 'The box opened with that new-phone smell. The first evening went on moving photos across.'], ['Хуучин утасныхаа хагарсан дэлгэцтэй эцэст нь салав.', 'At last you said goodbye to the cracked screen of the old one.']]))
    },
  },
  {
    id: 'computer', group: 'spend', title: b('Компьютер', 'Computer'),
    closed: (s) => adultMoney(s),
    options: (s, ctx) => [{ id: 'buy', label: b('Худалдаж авах', 'Buy'), hint: b('Технологийн ур чадвар жил бүр ↑', 'Tech skills ↑ every year'), cost: ctx.W * PRICE.computer, blocked: cashCheck(s, ctx.W * PRICE.computer) ?? (s.owned?.computer !== undefined && s.age - s.owned.computer < 4 ? b('Одоогийнх нь сайн байна', 'The current one is fine') : undefined) }],
    apply: (s, ctx) => {
      s.cash -= ctx.W * PRICE.computer
      s.owned = { ...s.owned, computer: s.age }
      s.skills.tech = clamp(s.skills.tech + 2)
      return ev('buy-computer', b('Компьютер авлаа', 'Bought a computer'), b('Ширээн дээрээ шинэ компьютераа тавиад, анх удаа өөрийн гэсэн ажлын булантай болов.', 'With the new computer on your desk, you finally had a corner of your own to work in.'))
    },
  },
  {
    id: 'clothes', group: 'spend', title: b('Хувцас', 'Clothes'),
    closed: (s) => adultMoney(s),
    options: (s, ctx) => [{ id: 'buy', label: b('Шинэ хувцас авах', 'Buy new clothes'), cost: ctx.W * PRICE.clothes, blocked: cashCheck(s, ctx.W * PRICE.clothes) }],
    apply: (s, ctx) => {
      s.cash -= ctx.W * PRICE.clothes
      s.happiness = clamp(s.happiness + 2)
      return ev('buy-clothes', b('Шинэ хувцас', 'New clothes'), b('Шинэ хүрэм өмсөөд толинд удаан харав. Ажил дээр хүмүүс анзаарав.', 'You stood in front of the mirror in the new jacket a little too long. People at work noticed.'))
    },
  },
  {
    id: 'car', group: 'spend', title: b('Машин', 'Car'),
    closed: (s) => (s.age < 18 ? b('18 наснаас', 'From age 18') : s.car > 0 ? b('Машинтай', 'You have one') : null),
    options: (s, ctx) => {
      const price = ctx.W * PRICE.car
      return [
        { id: 'cash', label: b('Бэлнээр', 'Pay cash'), cost: price, blocked: cashCheck(s, price) },
        { id: 'loan', label: b('Зээлээр (30% урьдчилгаа)', 'On a loan (30% down)'), hint: b('Зээлийн хүү өндөр', 'High interest'), cost: price, blocked: cashCheck(s, price * 0.3) ?? (s.income < ctx.W * 0.8 ? b('Орлого хүрэлцэхгүй', 'Income too low') : undefined) },
      ]
    },
    apply: (s, ctx, o) => {
      const price = ctx.W * PRICE.car
      const down = o === 'cash' ? price : price * 0.3
      s.cash -= down
      if (o === 'loan') {
        s.debt += price - down
        s.consumerDebt = (s.consumerDebt ?? 0) + price - down
      }
      s.car = price
      s.happiness = clamp(s.happiness + 3)
      return ev('buy-car', b('Машин авлаа', 'Bought a car'), b('Хуучин ч гэсэн, өөрийн гэсэн машин. Анхны аялалд ээжийгээ дагуулаад хот тойрч явав.', 'Not new, but yours. On the first drive you took your mother round the city.'), o === 'loan' ? [b('Хэрэглээний зээлийн бодит хүү ~9% (Монгол), жилд ~25%-ийг нь төлнө (таамаг).', 'Consumer loan at ~9% real interest (Mongolia), ~25% repaid each year (assumption).')] : [])
    },
  },
  {
    id: 'moveOut', group: 'home', title: b('Тусдаа байр түрээслэх', 'Rent a place of your own'),
    closed: (s) => (s.age < 18 ? b('18 наснаас', 'From age 18') : !s.livingWithParents ? b('Тусдаа амьдарч байна', 'Already living on your own') : null),
    options: (s, ctx) => [{ id: 'rent', label: b('Нүүх', 'Move out'), hint: b('Түрээсийн зардал сар бүр', 'Rent every month'), blocked: s.income < ctx.W * 0.5 && s.cash < ctx.W * 3 ? b('Орлого хүрэлцэхгүй', 'Income too low') : undefined }],
    apply: (s) => {
      s.livingWithParents = false
      s.happiness = clamp(s.happiness + 3)
      return ev('move-out', b('Тусдаа гарлаа', 'Moved out'), b('Анхны өөрийн гэсэн өрөө. Ээж чинь гурван савтай бууз чихээд, "Хоолоо сайн идээрэй" гэв.', 'The first room of your own. Your mother packed three tubs of buuz and said: "Make sure you eat."'))
    },
  },
  {
    id: 'buyHome', group: 'home', title: b('Орон сууц худалдаж авах', 'Buy a home'),
    closed: (s) => (s.age < 21 ? b('21 наснаас', 'From age 21') : s.property > 0 ? b('Орон сууцтай', 'You own one') : null),
    options: (s, ctx) => {
      const price = homePrice(s, ctx)
      return [{ id: 'mortgage', label: b('Ипотекийн зээлээр', 'With a mortgage'), hint: b(`${Math.round(DOWN_PAYMENT * 100)}% урьдчилгаа, үлдсэнийг нь зээлээр`, `${Math.round(DOWN_PAYMENT * 100)}% down, the rest borrowed`), cost: price, blocked: cashCheck(s, price * DOWN_PAYMENT) ?? (s.income < ctx.W * 0.9 ? b('Орлого хүрэлцэхгүй', 'Income too low') : undefined) }]
    },
    apply: (s, ctx) => {
      const price = homePrice(s, ctx)
      s.cash -= price * DOWN_PAYMENT
      s.debt += price * (1 - DOWN_PAYMENT)
      s.property += price
      s.livingWithParents = false
      s.happiness = clamp(s.happiness + 5)
      return { ...ev('property', b('Орон сууцтай боллоо', 'Bought a home'), b('Түлхүүрээ гартаа авахад гар чинь чичрэв. Анхны шөнө хоосон шалан дээр хоол идэв.', 'Your hands shook as you took the keys. The first night you ate dinner on the empty floor.')), important: true }
    },
  },
  {
    id: 'travel', group: 'spend', title: b('Аялал', 'Travel'),
    closed: (s) => adultMoney(s),
    options: (s, ctx) => [
      { id: 'home', label: b('Дотоодод', 'In the country'), cost: ctx.W * PRICE.tripHome, blocked: cashCheck(s, ctx.W * PRICE.tripHome) },
      { id: 'abroad', label: b('Гадаадад', 'Abroad'), cost: ctx.W * PRICE.tripAbroad, blocked: cashCheck(s, ctx.W * PRICE.tripAbroad) },
    ],
    apply: (s, ctx, o, r) => {
      const abroad = o === 'abroad'
      s.cash -= ctx.W * (abroad ? PRICE.tripAbroad : PRICE.tripHome)
      s.happiness = clamp(s.happiness + (abroad ? 7 : 5))
      s.relationships = clamp(s.relationships + 2)
      if (abroad) s.skills.english = clamp(s.skills.english + 1)
      return ev(abroad ? 'trip-abroad' : 'trip-home', abroad ? b('Гадаадад аялав', 'A trip abroad') : b('Аялалд гарав', 'A trip'), abroad
        ? vary(r, [['Онгоцны цонхоор үүлс харагдахад сэтгэл догдлов. Долоо хоногийн дотор мянга гаруй зураг авчээ.', 'Your heart jumped when the clouds appeared under the plane window. In a week you took over a thousand photos.']])
        : vary(r, [['Хөвсгөлийн эрэг дээр майхан барьж, шөнө од тоолов.', 'You pitched a tent on the shore of a lake and counted stars at night.'], ['Говийн элсэн манхан дээр нар жаргахыг харав.', 'You watched the sun set from the top of a sand dune.']]))
    },
  },
  {
    id: 'course', group: 'growth', title: b('Сургалтад хамрагдах', 'Take a course'),
    closed: (s) => adultMoney(s),
    options: (s, ctx) => (['tech', 'english', 'trade'] as SkillId[]).map((k) => ({
      id: k,
      label: k === 'tech' ? b('Технологи', 'Tech') : k === 'english' ? b('Англи хэл', 'English') : b('Бизнес, гар урлал', 'Business and trade'),
      hint: k === jobSkill(s) ? b('Ажилд чинь хамгийн их хэрэгтэй', 'Most useful for your job') : undefined,
      cost: ctx.W * PRICE.course,
      blocked: cashCheck(s, ctx.W * PRICE.course),
    })),
    apply: (s, ctx, o) => {
      const k = o as SkillId
      s.cash -= ctx.W * PRICE.course
      s.skills[k] = clamp(s.skills[k] + 8)
      s.career = clamp(s.career + (k === jobSkill(s) ? 4 : 1))
      return ev('course', b('Сургалт дүүргэв', 'Finished a course'), b('Орой бүр ажлын дараа хичээлдээ явж, гэрчилгээгээ авлаа.', 'Evenings after work in a classroom, and at the end a certificate.'))
    },
  },
  {
    id: 'invest', group: 'money', title: b('Хөрөнгө оруулах', 'Invest'),
    closed: (s, ctx) => (s.age < 18 ? b('18 наснаас', 'From age 18') : s.cash < ctx.W ? notEnough : null),
    options: (s) => [{ id: 'half', label: b('Хадгаламжийн талыг', 'Half of your savings'), hint: b('Өгөөж баталгаагүй, унах ч жил бий', 'Returns not guaranteed; some years fall'), cost: s.cash / 2 }],
    apply: (s) => {
      const move = s.cash / 2
      s.cash -= move
      s.investments += move
      s.riskShare = Math.min(0.8, s.riskShare + 0.1)
      return ev('invest', b('Хөрөнгө оруулалт хийлээ', 'Invested'), b('Хадгаламжийнхаа талыг хувьцаа, сангуудад хуваан хийв. Өгөөж баталгаагүй.', 'You put half your savings into shares and funds. Returns are not guaranteed.'))
    },
  },
  {
    id: 'payDebt', group: 'money', title: b('Өрөө төлөх', 'Pay off debt'),
    closed: (s) => (s.debt <= 0 ? b('Өргүй', 'No debt') : s.cash <= 0 ? notEnough : null),
    options: (s) => [{ id: 'pay', label: b('Боломжоороо төлөх', 'Pay what you can'), cost: Math.min(s.cash, s.debt) }],
    apply: (s) => {
      const pay = Math.min(s.cash, s.debt)
      s.cash -= pay
      s.debt -= pay
      s.consumerDebt = Math.max(0, (s.consumerDebt ?? 0) - pay)
      if (s.debt < 1) s.debt = 0
      return ev(s.debt === 0 ? 'debt-free' : 'pay-debt', s.debt === 0 ? b('Өрөө бүрэн төллөө!', 'Debt fully paid!') : b('Өрийн нэг хэсгийг төлөв', 'Paid down debt'), b('Банкны апп дээрх үлдэгдэл буурахыг харахад сэтгэл амрав.', 'Watching the balance drop in the banking app was a relief.'))
    },
  },
  {
    id: 'loan', group: 'money', title: b('Хэрэглээний зээл авах', 'Take a consumer loan'),
    closed: (s, ctx) => (s.age < 18 ? b('18 наснаас', 'From age 18') : (s.consumerDebt ?? 0) > ctx.W * 12 ? b('Зээл хэт их байна', 'Too much borrowed already') : null),
    options: (s, ctx) => [{ id: 'take', label: b('Зээл авах', 'Borrow'), hint: b('Хүү өндөр; жил бүр төлнө', 'High interest; repaid every year'), cost: ctx.W * PRICE.loan, blocked: s.income < ctx.W * 0.6 ? b('Орлого хүрэлцэхгүй', 'Income too low') : undefined }],
    apply: (s, ctx) => {
      const amt = ctx.W * PRICE.loan
      s.cash += amt
      s.debt += amt
      s.consumerDebt = (s.consumerDebt ?? 0) + amt
      return ev('loan', b('Зээл авлаа', 'Took a loan'), b('Мөнгө данс руу орох нь амархан байлаа. Буцааж төлөх нь удаан.', 'The money arrived in seconds. Paying it back will take years.'), [b('Хэрэглээний зээлийн бодит хүү ~9% (Монгол) / ~6% (бусад), жилд ~25%-ийг нь төлнө (таамаг).', 'Consumer loans at ~9% (Mongolia) / ~6% (elsewhere) real interest, ~25% repaid a year (assumption).')])
    },
  },
  {
    id: 'support', group: 'money', title: b('Аав ээждээ туслах', 'Support your parents'),
    closed: (s) => (s.age < 18 ? b('18 наснаас', 'From age 18') : !s.kin.mother.alive && !s.kin.father?.alive ? b('Аав ээж нь бурхан болсон', 'Your parents have passed away') : null),
    options: (s, ctx) => [
      { id: 'on', label: b('Сар бүр мөнгө өгөх', 'Send money every month'), hint: b('Харилцаа ↑', 'Relationships ↑'), cost: ctx.W * 0.08, current: s.supportingParents },
      { id: 'off', label: b('Одоохондоо үгүй', 'Not for now'), current: !s.supportingParents },
    ],
    apply: (s, _ctx, o) => {
      const on = o === 'on'
      if (on === s.supportingParents) return null
      s.supportingParents = on
      if (on) s.relationships = clamp(s.relationships + 3)
      return on ? ev('support-parents', b('Аав ээждээ тусалж эхлэв', 'Began supporting your parents'), b('Сар бүрийн эхээр ээж рүүгээ мөнгө шилжүүлдэг болов. Ээж чинь "Хэрэггүй ээ" гэсэн ч их баярлав.', 'At the start of each month you send money home. Your mother says "There’s no need", but she is glad.')) : null
    },
  },
  {
    id: 'tutor', since: 8, group: 'growth', title: b('Хүүхдэд нэмэлт хичээл', 'Extra lessons for a child'),
    closed: (s, ctx) => (!rulesV8(ctx) ? b('Шинэ амьдралд', 'In new lives') : !s.kin.kids.some((k) => k.alive && k.child?.stage === 'school') ? b('Сургуульд сурдаг хүүхэд алга', 'No child at school') : null),
    options: (s, ctx) => s.kin.kids.map((k, i) => ({ k, i })).filter(({ k }) => k.alive && k.child?.stage === 'school').slice(0, 4).map(({ k, i }) => ({
      id: String(i), label: b(k.name, k.name), hint: b('Энэ жил дүн ↑', 'Grades ↑ this year'), cost: ctx.W * TUTOR_FEE * 12,
      blocked: k.child!.tutor ? b('Энэ жил аль хэдийн', 'Already this year') : s.cash + s.income * 6 < ctx.W * TUTOR_FEE * 12 ? notEnough : undefined,
    })),
    apply: (s, _ctx, o) => {
      const k = s.kin.kids[Number(o)]
      if (!k?.alive || k.child?.stage !== 'school') throw new Error('No such child at school')
      k.child!.tutor = true
      return ev('tutor', b(`${k.name} нэмэлт хичээлд явж эхлэв`, `${k.name} started extra lessons`), b('Долоо хоногт хоёр удаа хичээлийн дараа багштай давтлага хийдэг болов.', 'Twice a week after school, lessons with a tutor.'))
    },
  },
  // ——— engine v9: the player's own budget, savings mix, insurance and yearly spending ———
  ...budgetAction('food', b('Хоол хүнс', 'Food'), FOOD),
  ...budgetAction('fun', b('Зугаа цэнгэл', 'Going out and fun'), FUN),
  ...budgetAction('housing', b('Байрны хэмжээ', 'Size of home'), HOUSING),
  ...budgetAction('save', b('Хуримтлал', 'Saving'), SAVE),
  {
    id: 'mix', since: 9, group: 'money', title: b('Хуримтлалаа хаана байлгах', 'Where your savings are kept'),
    closed: (s) => adultMoney(s) ?? (s.cash + s.investments <= 0 ? b('Хуримтлал алга', 'No savings yet') : null),
    options: (s) => (Object.keys(MIXES) as Mix[]).map((k) => ({ id: k, label: MIXES[k].label, hint: MIXES[k].hint, current: (s.mix ?? null) === k })),
    apply: (s, _ctx, o) => {
      const mix = o as Mix
      const total = s.cash + s.investments
      s.mix = mix
      s.riskShare = MIXES[mix].risk
      s.investments = total * MIXES[mix].risk
      s.cash = total - s.investments
      return ev('mix', b('Хөрөнгөө дахин хуваарилав', 'Moved your savings'), b(`Хуримтлалаа "${MIXES[mix].label.mn}" хувилбараар байршуулав. Өгөөж баталгаагүй: зарим жил өсч, зарим жил буурна.`, `You put your savings in the "${MIXES[mix].label.en}" mix. Returns are not guaranteed: some years go up, some go down.`), [b('Өгөөжийн дундаж, хэлбэлзэл нь загварын таамаг.', 'Average returns and swings are model assumptions.')])
    },
  },
  {
    id: 'insurance', since: 9, group: 'money', title: b('Даатгал', 'Insurance'),
    closed: (s) => (s.age < 18 ? b('18 наснаас', 'From age 18') : null),
    options: (s, ctx) => (Object.keys(COVER) as Cover[]).map((k) => ({ id: k, label: COVER[k].label, hint: COVER[k].hint, current: coverOf(s) === k, cost: k === 'none' ? undefined : ctx.W * (INSURANCE.health.premium + (k === 'full' ? INSURANCE.life.premium : 0)) * 12 })),
    apply: (s, _ctx, o) => {
      s.insurance = o as Cover
      return null
    },
  },
  {
    id: 'recurring', since: 9, group: 'money', title: b('Жил бүр давтагдах зардал', 'Spending every year'),
    closed: (s) => (s.age < 18 ? b('18 наснаас', 'From age 18') : null),
    options: (s, ctx) => (Object.keys(RECURRING) as RecurringId[]).map((k) => {
      const on = (s.recurring ?? []).includes(k)
      // A toggle: pressing it again turns it off, so it is never shown as the locked "current" choice.
      return { id: k, label: on ? b(`✓ ${RECURRING[k].label.mn} · зогсоох`, `✓ ${RECURRING[k].label.en} · stop`) : RECURRING[k].label, hint: RECURRING[k].hint, cost: on ? undefined : ctx.W * RECURRING[k].cost }
    }),
    apply: (s, _ctx, o) => {
      const id = o as RecurringId
      const cur = s.recurring ?? []
      s.recurring = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
      return null
    },
  },
]

export const actionById = (id: string) => {
  const a = ACTIONS.find((x) => x.id === id)
  if (!a) throw new Error(`Unknown action ${id}`)
  return a
}
export const ACT_PREFIX = 'act:'
export const isAct = (decisionId: string) => decisionId.startsWith(ACT_PREFIX)
