import { medicalBill } from '../finance/budget'
import { OCCUPATIONS } from '../../data/occupations/occupations'
import { TRAITS, tz, type Personality } from '../character/personality'
import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import { b, isMongolia, rulesV11, type Ctx } from '../simulation/context'
import { vary } from '../simulation/texts'
import type { Bilingual, EventRecord, LifeState } from '../types'
import { nameFor, type ChildLife, type ChildStage, type Kin, type PartnerLife } from './kin'

/**
 * Engine v8: the character's children and partner as people with their own state.
 *
 * Children have health, five traits (half from the parent, half their own), school results, a bond with
 * the parent, and a path after school. Health events are the common ones of childhood, mostly minor and
 * always recovered from: at most one serious one in the family per year, with a cool-down per child.
 * Rates and costs are MODEL ASSUMPTIONS, listed in the assumptions. Texts stay calm (teen audience).
 */

/** Child money in Mongolia: ₮100,000 per child under 18 per month (paid monthly in 2026; murch.mn, 1 Jul 2026). */
export const MN_CHILD_MONEY = 100_000

/** Monthly cost of a child by stage, as a share of the local average wage W (assumptions). */
export const CHILD_COST: Record<ChildStage, number> = { baby: 0.1, kindergarten: 0.08, school: 0.07, student: 0.06, working: 0, looking: 0.04, home: 0.03 }
/** University tuition per month while the parent pays (share of W; assumption, about 1.5 W a year). */
export const UNI_FEE = 0.12
export const TUTOR_FEE = 0.06

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1)

export function newChild(parent: Personality, r: Rng, accessToCare: number): ChildLife {
  const traits = Object.fromEntries(TRAITS.map((t) => [t, Math.round(clamp(parent[t] * 0.45 + r.normal(50, 13) * 0.55, 5, 95))])) as unknown as Personality
  return { health: Math.round(clamp(82 + accessToCare / 10 + r.normal(0, 5), 55, 100)), traits, stage: 'baby', school: Math.round(clamp(r.normal(55, 12), 15, 95)), bond: 70, eduLevel: 0 }
}

export function stageOfChild(k: Kin): ChildStage {
  const c = k.child!
  if (k.age <= 1) return 'baby'
  if (k.age <= 5) return 'kindergarten'
  if (k.age <= 17) return 'school'
  if (c.studyLeft && c.studyLeft > 0) return 'student'
  if (c.occupationId) return 'working'
  return c.movedOut ? 'looking' : 'home'
}

/** Children who live in the household and cost money this year. */
export const dependants = (s: LifeState) => s.kin.kids.filter((k) => k.alive && k.child && !k.child.movedOut)

/** Monthly family costs (share of W) and child money received (engine money unit) for v8 budgets. */
export function childBudget(s: LifeState, ctx: Ctx): { cost: number; fees: number; childMoney: number } {
  let cost = 0
  let fees = 0
  let n = 0
  for (const k of s.kin.kids) {
    const c = k.child
    if (!k.alive || !c) continue
    if (!c.movedOut) cost += CHILD_COST[c.stage]
    if (c.stage === 'student' && c.uniPaid) fees += (c.uniPaid === 'full' ? UNI_FEE : c.uniPaid === 'half' ? UNI_FEE / 2 : 0) + (c.movedOut && c.uniPaid === 'full' ? 0.1 : 0)
    if (c.tutor) fees += TUTOR_FEE
    if (k.age < 18) n++
  }
  const childMoney = isMongolia(ctx) && s.location.countryIso === 'MNG' ? n * MN_CHILD_MONEY : 0
  return { cost: cost * ctx.W, fees: fees * ctx.W, childMoney }
}

const pron = (k: Kin) => (k.role === 'daughter' ? { s: 'she', o: 'her', p: 'her' } : { s: 'he', o: 'him', p: 'his' })
const ev = (id: string, title: Bilingual, text: Bilingual, why: Bilingual[] = [], important = false): EventRecord => ({ id, category: 'family', title, text, why, important })
const assumption = b('Давтамж, зардал нь загварын таамаг.', 'Frequency and costs are model assumptions.')

/** One year of each child's life. Runs after the character's own events, before everyone ages. */
export function childrenYear(s: LifeState, ctx: Ctx, out: EventRecord[]) {
  const mn = isMongolia(ctx)
  const ub = s.location.settlement === 'capital'
  const focus = s.yearFocus ?? 'balance'
  const abroadApart = s.abroadSince !== undefined
  let hardThisYear = false
  // v11: a calmer childhood: at most one child's cold a year, and each child's at most every other year.
  const v11 = rulesV11(ctx)
  let coldThisYear = false
  for (const [i, k] of s.kin.kids.entries()) {
    const c = k.child
    if (!k.alive || !c) continue
    const r = Rng.from(ctx.seed, 'child', i, s.age)
    const p = pron(k)
    c.stage = stageOfChild(k)

    // Bond: time together, the parent's focus and stress; it drifts, it does not jump.
    const bondTarget = 64 + (focus === 'family' ? 14 : focus === 'work' ? -8 : 0) + (abroadApart ? -14 : 0) + tz(c.traits, 'agreeableness') * 4 + (s.happiness - 60) / 8 + (c.movedOut ? -6 : 0)
    c.bond = Math.round(clamp(c.bond + (bondTarget - c.bond) * 0.18 + r.normal(0, 2)))
    // Health recovers toward a level set by the family's access to care.
    c.health = Math.round(clamp(c.health + (88 + ctx.ch.environment.healthcareAccess / 12 - c.health) * 0.35))

    // ——— health (gentle, mostly minor) ———
    const coolOk = c.lastHard === undefined || k.age - c.lastHard >= 3
    if (k.age <= 12) {
      if (!c.hadPox && k.age >= 1 && k.age <= 9 && (!v11 || !coldThisYear) && r.chance(0.09)) {
        c.hadPox = true
        if (v11) coldThisYear = true
        c.health = Math.round(clamp(c.health - 6))
        out.push(ev('child-pox', b(`${k.name} салхин цэцэг туслаа`, `${k.name} had chickenpox`), vary(r, [
          [`${k.name} улаан цэгтэй болж, долоо хоног гэртээ байв. Чи түүнд үлгэр уншиж, маажихгүй байхыг гуйсаар өнгөрөөв.`, `${k.name} came out in red spots and stayed home for a week. You read stories and kept asking ${p.o} not to scratch.`],
          [`Цэцэрлэгт салхин цэцэг гарч, ${k.name} ч бас хүрэв. Долоо хоногийн дараа дахиад л тоглоод гүйж байлаа.`, `Chickenpox went round the kindergarten and ${k.name} caught it too. A week later ${p.s} was running about again.`],
        ]), [b('Ихэнх хүүхэд нэг удаа өвчилж, бүрэн эдгэрдэг.', 'Most children catch it once and recover fully.')]))
      } else if ((!v11 || (!coldThisYear && (c.lastCold === undefined || k.age - c.lastCold >= 2))) && r.chance(ub && mn ? 0.14 : 0.1)) {
        if (v11) { coldThisYear = true; c.lastCold = k.age }
        c.health = Math.round(clamp(c.health - 3))
        out.push(ev('child-cold', k.age <= 5 && r.chance(0.35) ? b(`${k.name}: чих өвдөв`, `${k.name}’s ear infection`) : b(`${k.name} ханиад хүрэв`, `${k.name} caught a cold`), vary(r, [
          [`${k.name} шөнө халуурч, чи өглөө болтол хажууд нь суув. Гурав хоногийн дараа дахиад инээгээд эхэлэв.`, `${k.name} ran a fever in the night and you sat beside ${p.o} until morning. Three days later ${p.s} was laughing again.`],
          [`Өвлийн ханиад гэрийнхнийг ээлжлэн тойрч, ${k.name} хамгийн сүүлд эдгэрэв.`, `A winter cold went round the whole family, and ${k.name} was the last to shake it off.`],
          [`Эмч бага зэргийн эм бичиж өгөөд "Дулаан байлгаад, их ус уулгаарай" гэв.`, `The doctor gave ${k.name} a mild medicine and said: "Keep ${p.o} warm and give ${p.o} plenty to drink."`],
        ]), ub && mn ? [b('Улаанбаатарын өвлийн агаарын бохирдол хүүхдийн амьсгалын замын өвчинтэй холбоотой.', 'Ulaanbaatar’s winter air pollution is linked to children’s respiratory illness.')] : []))
      }
    }
    if (!hardThisYear && coolOk && k.age <= 17) {
      const hospital = (k.age <= 5 ? 0.025 : 0.012) * (ub && mn ? 1.6 : 1)
      if (k.age >= 5 && r.chance(0.022)) {
        hardThisYear = true
        c.lastHard = k.age
        s.cash -= medicalBill(s, ctx, ctx.W * 0.2)
        out.push(ev('child-arm', b(`${k.name} гараа хугалав`, `${k.name} broke an arm`), vary(r, [
          [`${k.name} ${mn ? 'морь унаж байгаад' : 'дугуйгаар'} унаж, гараа хугалав. Шохойн боолт дээр нь анги нийтээрээ гарын үсгээ зурлаа.`, `${k.name} fell off ${mn ? 'a horse' : 'a bike'} and broke an arm. The whole class signed the cast.`],
          [`Сургуулийн талбайд тоглож байгаад ${k.name} гараа хугалав. Зургаан долоо хоногийн дараа боолтоо авахад бахархан харуулав.`, `${k.name} broke an arm playing in the schoolyard. Six weeks later ${p.s} proudly showed off the healed arm.`],
        ]), [assumption]))
      } else if (r.chance(hospital)) {
        hardThisYear = true
        c.lastHard = k.age
        c.health = Math.round(clamp(c.health - 10))
        s.cash -= medicalBill(s, ctx, ctx.W * 0.4)
        s.happiness = clamp(s.happiness - 3)
        out.push(ev('child-hospital', b(`${k.name} эмнэлэгт хэвтэв`, `${k.name} spent days in hospital`), vary(r, [
          [`${k.name} уушгины хатгалгаа туссан тул хэдэн хоног эмнэлэгт хэвтэв. Чи ажлаасаа чөлөө авч хажууд нь хонов. Эм, эмчилгээний зардал гарсан ч ${k.name} бүрэн эдгэрэв.`, `${k.name} had pneumonia and spent a few days in hospital. You took time off to stay by ${p.p} bed. There were bills for medicine and care, and ${k.name} recovered fully.`],
          [`Нэг шөнө ${k.name} хүчтэй халуурч, түргэн тусламж дуудав. Эмч нар сайн асарч, долоо хоногийн дараа гэртээ ирлээ.`, `One night ${k.name} had a high fever and you called an ambulance. The doctors took good care of ${p.o}, and a week later ${p.s} came home.`],
        ]), [b('Эмнэлгийн зардал гарсан. Бага насны хүүхэд илүү олон удаа эмнэлэгт хэвтдэг (загварын таамаг).', 'There were medical bills. Young children are admitted to hospital more often (model assumption).')], true))
      } else if (r.chance(0.002)) {
        hardThisYear = true
        c.lastHard = k.age
        c.health = Math.round(clamp(c.health - 18))
        s.cash -= medicalBill(s, ctx, ctx.W * 2)
        s.happiness = clamp(s.happiness - 8)
        out.push(ev('child-serious', b(`${k.name} удаан эмчлүүлэв`, `${k.name}’s long treatment`), vary(r, [
          [`Эмч нар ${k.name} удаан эмчлүүлэх хэрэгтэй гэв. Гэр бүлээрээ ээлжилж, хэдэн сар эмнэлэгт явсны эцэст ${k.name} эдгэрч, дахин сургуульдаа явж эхлэв.`, `The doctors said ${k.name} needed a long treatment. The family took turns at the hospital for months, and in the end ${k.name} got better and went back to school.`],
        ]), [b('Ховор тохиолдол. Эмчилгээний зардлыг гэр бүл даасан (загварын таамаг).', 'This is rare. The family paid for the treatment (model assumption).')], true))
      }
    }

    // ——— growing up ———
    if (mn && ((k.role === 'son' && k.age === 3) || (k.role === 'daughter' && k.age === 2))) {
      s.happiness = clamp(s.happiness + 3)
      out.push(ev('child-hair', b('Үс үргээх ёслол', 'The first haircut ceremony'), vary(r, [
        [`Бяцхан ${k.name} анх удаа сэвлэгээ үргээлгэв. Ураг төрөл цугларч, хүн бүр нэг сэвлэг хайчлан ерөөл хэлж, бэлэг өгөв.`, `It was ${k.name}’s first haircut ceremony. The relatives gathered, each cut a lock of hair, gave a blessing and a small gift.`],
      ]), [b('Монголд хүү 3, охин 2 эсвэл 4 настайд сэвлэг үргээдэг заншилтай.', 'In Mongolia boys usually have this ceremony at 3, girls at 2 or 4.')]))
    }
    if (k.age === 6) {
      s.happiness = clamp(s.happiness + 3)
      out.push(ev('child-school', b(`${k.name} сургуульд орлоо`, `${k.name} started school`), vary(r, [
        [`${mn ? 'Нэгдүгээр сарын нэгэнд' : 'Эхний өдөр'} ${k.name} өөрөөсөө том цүнх үүрээд, эргэж ч харалгүй анги руугаа орлоо. Чи хаалганы гадаа удаан зогсов.`, `On the first day ${k.name} marched into class with a backpack bigger than ${p.o}, and didn’t look back. You stood at the gate for a long time.`],
        [`${k.name} шинэ дүрэмт хувцсаа өмсөөд толины өмнө удаан эргэлдэв. Анхны хичээлийн дараа "Багш маань их сайхан" гэж хэлэв.`, `${k.name} turned this way and that in front of the mirror in a new uniform. After the first lesson ${p.s} said: "My teacher is really nice."`],
      ])))
    }
    if (c.stage === 'school') {
      const target = 50 + tz(c.traits, 'conscientiousness') * 9 + tz(c.traits, 'openness') * 5 + (focus === 'family' || focus === 'growth' ? 4 : 0) + (c.tutor ? 10 : 0) + (s.eduLevel - 2) * 3 + (c.health - 85) / 5
      c.school = Math.round(clamp(c.school + (target - c.school) * 0.25 + r.normal(0, 5)))
      if (k.age >= 9 && c.school >= 78 && r.chance(0.09)) {
        s.happiness = clamp(s.happiness + 3)
        out.push(ev('child-olympiad', b(`${k.name} олимпиадад шалгарав`, `${k.name} did well at an olympiad`), vary(r, [
          [`${k.name} ${mn ? 'аймгийн' : 'бүсийн'} олимпиадаас медаль авчирлаа. Чи гэрчилгээг нь хананд өлгөв.`, `${k.name} brought home a medal from the ${mn ? 'aimag' : 'regional'} olympiad. You hung the certificate on the wall.`],
          [`Багш нь утасдаж "${k.name} ангидаа хамгийн сайн сурч байна" гэв.`, `${cap(p.p)} teacher called to say ${k.name} was the best in the class.`],
        ])))
      } else if (k.age >= 9 && c.school <= 35 && r.chance(0.12)) {
        s.happiness = clamp(s.happiness - 2)
        out.push(ev('child-struggle', b(`${k.name} хичээлдээ хоцорч байна`, `${k.name} is struggling at school`), vary(r, [
          [`Эцэг эхийн хурал дээр багш ${k.name} математикаас хоцорч байгааг хэлэв. Орой бүр хамт гэрийн даалгавар хийж эхлэв.`, `At the parents’ meeting the teacher said ${k.name} was falling behind in maths. You started doing homework together every evening.`],
          [`${k.name} дүн нь буурч, "Сургуульд явмааргүй байна" гэв. Та хоёр удаан ярилцлаа.`, `${k.name}’s grades slipped and ${p.s} said: "I don’t want to go to school." The two of you had a long talk.`],
        ]), [b('Нэмэлт хичээл (Таны сонголтууд) дүнг сайжруулж болно.', 'Extra lessons (Your choices) can help grades.')]))
      }
      c.tutor = undefined
      if (k.age === 17) {
        // End of school: the path follows grades and the family's means.
        const uniP = clamp(0.15 + (c.school - 40) / 60 + (s.eduLevel >= 3 ? 0.12 : 0), 0.05, 0.92)
        c.eduLevel = 1
        if (r.chance(uniP)) c.studyLeft = 4
        else if (r.chance(0.45)) { c.studyLeft = 2; c.uniPaid = 'self' }
        s.happiness = clamp(s.happiness + 3)
        out.push(ev('child-graduate', b(`${k.name} сургуулиа төгсөв`, `${k.name} finished school`), vary(r, [
          [`Төгсөлтийн баяр дээр ${k.name} ${mn ? 'дээл' : 'шинэ хувцас'} өмсөж, найзуудтайгаа үүр цайтал бүжиглэв. ${c.studyLeft === 4 ? 'Намар их сургуульд элсэнэ.' : c.studyLeft ? 'Мэргэжлийн сургуульд суралцахаар шийдэв.' : 'Ажил хийж эхлэхээр шийдэв.'}`, `At the graduation party ${k.name} wore ${mn ? 'a deel' : 'new clothes'} and danced with friends until dawn. ${c.studyLeft === 4 ? 'University starts in the autumn.' : c.studyLeft ? `${cap(p.s)} chose a vocational college.` : `${cap(p.s)} decided to start working.`}`],
        ]), [b(`Их сургуульд орох магадлал ~${Math.round(uniP * 100)}%: дүн болон гэр бүлийн боловсролоос хамаарна (загварын таамаг).`, `University chance ~${Math.round(uniP * 100)}%, from grades and the family’s education (model assumption).`)], true))
      }
    } else if (c.stage === 'student' && c.studyLeft) {
      c.studyLeft--
      // Studying on their own money is harder to finish.
      if (c.uniPaid === 'self' && c.studyLeft > 0 && r.chance(0.06)) c.studyLeft = 0
      else if (c.studyLeft === 0) {
        c.eduLevel = c.uniPaid !== undefined && c.eduLevel < 3 && k.age >= 21 ? 3 : 2
        out.push(ev('child-degree', b(`${k.name} төгсөв`, `${k.name} graduated`), vary(r, [
          [`${k.name} дипломоо гардаж авахад чи танхимын хамгийн арын эгнээнээс хамгийн чанга алга ташив.`, `When ${k.name} received the diploma, you clapped loudest from the back row.`],
        ]), [], true))
      }
      if (c.studyLeft === 0) c.uniPaid = undefined
    }
    if (k.age >= 18 && !c.occupationId && !(c.studyLeft && c.studyLeft > 0) && r.chance(c.eduLevel >= 3 ? 0.7 : 0.5)) {
      const jobs = OCCUPATIONS.filter((o) => o.minEdu <= Math.max(1, c.eduLevel) && (!o.only || mn) && o.id !== 'casual')
      const o = r.pick(jobs.length ? jobs : OCCUPATIONS)
      c.occupationId = o.id
      out.push(ev('child-job', b(`${k.name} ажилд орлоо`, `${k.name} got a job`), vary(r, [
        [`${k.name} «${o.name.mn}» мэргэжлээр ажилд орж, анхны цалингаараа чамд бэлэг авчрав.`, `${k.name} started work as a ${lower(o.name.en)} and bought you a present with the first pay.`],
      ])))
    }
    if (k.age >= 19 && !c.movedOut && (c.occupationId || (c.studyLeft && r.chance(0.3))) && r.chance(0.35)) c.movedOut = true
    if (k.age >= 23 && k.age <= 38 && !c.married && r.chance(0.07)) {
      c.married = true
      s.happiness = clamp(s.happiness + 4)
      const spouse = nameFor(ctx.ch, r, k.role === 'daughter' ? 'male' : 'female')
      out.push(ev('child-wedding', b('Хүүхдийн чинь хурим', `${k.name}’s wedding`), vary(r, [
        [`${k.name}, ${spouse} хоёр гэрлэв. Хуримын ширээн дээр чи үг хэлэхдээ хоолой чинь зангирав.`, `${k.name} married ${spouse}. When you gave your speech at the wedding table, your voice caught.`],
      ]), [], true))
    }
    if (c.married && k.age <= 42 && (c.grandkids ?? 0) < 3 && r.chance(0.13)) {
      c.grandkids = (c.grandkids ?? 0) + 1
      s.happiness = clamp(s.happiness + 5)
      const gname = nameFor(ctx.ch, r, r.chance(0.5) ? 'female' : 'male')
      out.push(ev('grandchild', b('Ач/зээтэй боллоо', 'A grandchild'), vary(r, [
        [`${k.name} хүүхэдтэй болж, бяцхан ${gname} чиний хуруунаас чанга атгав.`, `${k.name} had a baby, and little ${gname} gripped your finger tight.`],
        [`${gname} мэндэлсэн өдөр чи өөрийн бага насаа санав. ${k.name} одоо эцэг эх болжээ.`, `The day ${gname} was born you thought of your own childhood. ${k.name} was a parent now.`],
      ]), [], true))
    }
  }
}

/** A new partner gets a working life of their own (v8). */
export function newPartner(s: LifeState, ctx: Ctx, r: Rng): PartnerLife {
  const mn = isMongolia(ctx)
  const edu = clamp(Math.round(s.eduLevel + r.normal(0, 1)), 1, 4)
  const jobs = OCCUPATIONS.filter((o) => o.minEdu <= edu && (!o.only || mn) && o.id !== 'casual')
  const working = r.chance(0.82)
  const o = working ? r.pick(jobs) : null
  return { occupationId: o?.id ?? null, pay: o ? ctx.W * o.wage * Math.exp(r.normal(0, 0.25)) : 0, bond: Math.round(clamp(r.normal(68, 8))) }
}

/** The partner's year: work, pay and how the relationship is going (v8). */
export function partnerYear(s: LifeState, ctx: Ctx, out: EventRecord[]) {
  const P = s.kin.partner
  const m = P?.mate
  if (!P || !P.alive || !m) return
  const r = Rng.from(ctx.seed, 'partner', s.age)
  const focus = s.yearFocus ?? 'balance'
  const babies = s.kin.kids.filter((k) => k.alive && k.age <= 2).length
  const stress = (s.cash < 0 ? 8 : 0) + (s.debt > ctx.W * 30 && s.income < ctx.W ? 5 : 0) + babies * 2
  const target = 66 + (focus === 'family' ? 10 : focus === 'work' ? -7 : 0) + tz(ctx.ch.personality, 'agreeableness') * 4 + tz(ctx.ch.personality, 'stability') * 3 - stress - (s.abroadSince !== undefined ? 8 : 0)
  m.bond = Math.round(clamp(m.bond + (target - m.bond) * 0.2 + r.normal(0, 3)))
  if (m.occupationId) {
    if (r.chance(0.035 * (ctx.econ.cycle < 0.97 ? 2 : 1))) {
      m.occupationId = null
      m.pay = 0
      out.push(ev('partner-laidoff', b(`${P.name} ажилгүй болов`, `${P.name} lost their job`), vary(r, [
        [`${P.name} ажилладаг газар нь цомхотгол хийв. Хэдэн сар өрхийн төсөв чангарав.`, `${P.name}’s workplace cut staff. The household budget was tight for a few months.`],
      ]), [b('Хамтрагчийн ажлын байр алдах магадлал ~3.5%, эдийн засгийн уналтын үед хоёр дахин (загварын таамаг).', 'Partner job loss ~3.5% a year, double in a downturn (model assumption).')]))
    } else m.pay *= 1 + clamp(r.normal(0.012, 0.02), -0.03, 0.06)
  } else if (P.age < 63 && r.chance(0.45)) {
    const jobs = OCCUPATIONS.filter((o) => o.minEdu <= 3 && (!o.only || isMongolia(ctx)) && o.id !== 'casual')
    const o = r.pick(jobs)
    m.occupationId = o.id
    m.pay = ctx.W * o.wage * Math.exp(r.normal(-0.1, 0.2))
  }
  if (P.age >= 63 && m.occupationId) {
    m.occupationId = null
    m.pay = 0
  }
}

/** Divorce chance from the bond (v8): calm couples rarely part, a strained one may. */
export const divorceChance = (s: LifeState) => {
  const bond = s.kin.partner?.mate?.bond ?? 65
  return clamp(0.0045 + Math.max(0, 62 - bond) * 0.002, 0.0045, 0.06)
}
