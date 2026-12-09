import { occupationById } from '../../data/occupations/occupations'
import type { Rng } from '../rng/rng'
import { vary } from './texts'
import type { Bilingual, Character, LifeState } from '../types'

/** Longer, vivid texts for the core milestones. Chosen by the seeded stream, so replays stay exact. */

const b = (mn: string, en: string): Bilingual => ({ mn, en })
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function birthStory(ch: Character, s: LifeState): Bilingual {
  const id = ch.identity, f = ch.family, K = s.kin
  const [y, m, d] = id.birthDate.split('-').map(Number)
  const mo = occupationById(f.mother.occupationId).name
  const fo = f.father ? occupationById(f.father.occupationId).name : null
  const girl = id.gender === 'female'
  const mn: string[] = [`${y} оны ${m}-р сарын ${d}. Төрсөн газар: ${id.birthplace.name.mn}. ${girl ? 'Охин' : 'Хүү'} мэндэллээ.`]
  const en: string[] = [`${MONTHS[m - 1]} ${d}, ${y}. You were born a ${girl ? 'girl' : 'boy'} in ${id.birthplace.name.en}.`]
  mn.push(`Ээж ${K.mother.name} ${K.mother.age} настай, ${mo.mn.toLowerCase()}.`)
  en.push(`Your mother ${K.mother.name} is ${K.mother.age} and works as: ${mo.en.toLowerCase()}.`)
  if (K.father && fo) {
    mn.push(`Аав ${K.father.name} ${K.father.age} настай, ${fo.mn.toLowerCase()}.`)
    en.push(`Your father ${K.father.name} is ${K.father.age} and works as: ${fo.en.toLowerCase()}.`)
  } else {
    mn.push('Ээж чинь чамайг ганцаараа өсгөнө.')
    en.push('Your mother will raise you on her own.')
  }
  if (K.siblings.length) {
    const names = K.siblings.map((x) => `${x.name} (${x.age})`).join(', ')
    mn.push(`Гэрт чинь ${names} гэсэн ${K.siblings.length === 1 ? 'ах/эгч' : 'ах эгч нар'} чамайг хүлээж байлаа.`)
    en.push(`Waiting at home: ${K.siblings.length === 1 ? 'your older sibling' : 'your older siblings'} ${names}.`)
  } else {
    mn.push('Чи гэр бүлийн ууган хүүхэд.')
    en.push('You are the first child.')
  }
  if (f.structure === 'extended') {
    mn.push('Эмээ өвөө тань хамт амьдардаг.')
    en.push('Your grandparents live with you too.')
  }
  const econ = {
    struggling: b('Гэр бүлийн чинь амьжиргаа хүнд: сар бүрийн цалин хүрэлцэх эсэх нь тодорхойгүй.', 'Money is tight: the family is never quite sure the month’s pay will last.'),
    modest: b('Гэр бүл чинь даруухан, гэхдээ хоосон биш амьдралтай.', 'The family lives modestly, but has what it needs.'),
    comfortable: b('Гэр бүл чинь тогтвортой орлоготой, ирээдүйгээ төлөвлөж чаддаг.', 'The family has a steady income and can plan ahead.'),
    affluent: b('Гэр бүл чинь чинээлэг: чамд олон хаалга нээлттэй.', 'The family is well off: many doors are open to you.'),
  }[f.economic]
  mn.push(econ.mn)
  en.push(econ.en)
  return b(mn.join(' '), en.join(' '))
}

export const schoolStart = (r: Rng, mn: boolean): Bilingual =>
  mn
    ? vary(r, [
        ['Анхны хонхны баяр. Шинэ дүрэмт хувцас чинь жаахан томдсон ч, цээжээрээ цэцэг тэвэрсэн чамаас бахархах ээж чинь зураг дарсаар байлаа.', 'The first-bell ceremony. Your new uniform was a little too big, and your mother couldn’t stop taking photos of you holding flowers.'],
        ['Нэгдүгээр ангийн анхны өдөр. Багш чинь нэрээр чинь дуудахад чи "Энд байна!" гэж хэтэрхий чанга хашгирав.', 'First day of first grade. When the teacher called your name, you shouted "Here!" far too loudly.'],
      ])
    : vary(r, [
        ['First day of school. You clutched your new backpack and didn’t let go of it all morning.', 'First day of school. You clutched your new backpack and didn’t let go of it all morning.'],
        ['Анхны хичээлийн өдөр чи хажуугийн хүүхэдтэйгээ харандаагаа хуваалцав.', 'On the first day of school you shared your pencils with the kid at the next desk.'],
      ])

export function firstJob(occ: Bilingual, r: Rng, first: boolean): Bilingual {
  if (!first) return vary(r, [
    [`Шинэ ажил: ${occ.mn}. Шинэ хамт олон, шинэ дүрэм.`, `New job: ${occ.en}. New colleagues, new rules.`],
    [`${occ.mn} болж ажилд орлоо. Эхний өдөр хаана юу байдгийг олох гэж л өнгөрөв.`, `Started as: ${occ.en}. The first day went on just finding where everything was.`],
    [`Шинэ газар, шинэ эхлэл: ${occ.mn}. Хуучин хамт олон чинь үдэлтийн оройн хоол зохион байгуулж, "Биднийг мартаарай гэж бодоогүй шүү" гэв.`, `A new place, a new start: ${occ.en}. Your old colleagues threw a farewell dinner: "Don't you dare forget us."`],
    [`Ярилцлагын дараа гурав хоног утсаа гараас салгасангүй. Дөрөв дэх өдөр нь дуудлага ирэв: ${occ.mn}.`, `For three days after the interview you never let go of your phone. On the fourth day it rang: ${occ.en}.`],
    [`${occ.mn} болж шилжив. Анхны долоо хоногт нэрсийг цээжлэх гэж цаасан дээр бичиж, ширээндээ наав.`, `You moved on to work as: ${occ.en}. The first week you wrote everyone's names on a note stuck to your desk.`],
    [`Шинэ ажлын үнэмлэх дээрх зураг чинь муухай гарсан ч чи инээмсэглэв: ${occ.mn}. Дахиад л эхнээс нь.`, `The photo on your new badge was awful, but you smiled anyway: ${occ.en}. Starting over, again.`],
  ])
  return vary(r, [
    [`Анхны ажил: ${occ.mn}. Анхны өглөө сэрүүлгээсээ өмнө сэрж, хувцсаа гурав сольсон.`, `First job: ${occ.en}. On the first morning you woke before the alarm and changed outfits three times.`],
    [`${occ.mn} болж ажиллаж эхлэв. Анхны цалингийн мессеж ирэхэд та утсаа удаан ширтэв.`, `You started work as: ${occ.en}. When the first pay message arrived, you stared at your phone for a long time.`],
  ])
}

export const graduate = (what: Bilingual, r: Rng): Bilingual =>
  vary(r, [
    [`Төгслөө: ${what.mn}. Малгайгаа агаарт шидээд, гэр бүлийнхээ хамт зураг авахуулав.`, `Graduated: ${what.en}. You threw your cap in the air and took a photo with the whole family.`],
    [`${what.mn} төгсөв. Дипломоо ээждээ өгөхөд тэр түүнийг хоёр гараараа тэвэрч авав.`, `You finished ${what.en}. When you handed the diploma to your mother, she held it with both hands.`],
  ])

export const retireText = (r: Rng): Bilingual =>
  vary(r, [
    ['Сүүлийн ажлын өдөр хамт олон чинь бялуу барьж, гарын үсэгтэй карт бэлэглэв. Маргааш өглөө нь сэрүүлэг дуугарсангүй.', 'On your last working day, colleagues brought a cake and a card signed by everyone. The next morning, no alarm rang.'],
    ['Ажлын амьдралаа өндөрлөв. Одоо өглөөний цайгаа яаралгүй ууж, цонхоор хүмүүсийн ажилдаа яарахыг харна.', 'Your working life came to a close. Now you drink your morning tea slowly and watch others rush to work.'],
  ])

export function deathText(s: LifeState, r: Rng): Bilingual {
  const kids = s.kin.kids.filter((k) => k.alive).map((k) => k.name)
  const around = kids.length ? b(`${kids.join(', ')} нар хажууд чинь байлаа.`, `${kids.join(', ')} were by your side.`) : s.kin.partner?.alive ? b(`${s.kin.partner.name} гарыг чинь атгаж байлаа.`, `${s.kin.partner.name} was holding your hand.`) : b('Ойр дотны хүмүүс чинь чамайг дурсан ярилцав.', 'The people close to you gathered to remember you.')
  const t = s.age < 40
    ? vary(r, [[`${s.age} насандаа, хэтэрхий эрт хорвоог орхив.`, `You died at ${s.age}, far too soon.`]])
    : vary(r, [
        [`${s.age} насандаа тайван таалал төгсөв.`, `You passed away peacefully at ${s.age}.`],
        [`${s.age} насны өвөл, нэгэн нам гүм шөнө мөнх нойрсов.`, `One quiet winter night, at ${s.age}, you fell asleep for the last time.`],
      ])
  return b(`${t.mn} ${around.mn}`, `${t.en} ${around.en}`)
}
