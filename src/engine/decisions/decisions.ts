import { COUNTRIES, countryByIso } from '../../data/countries/countries'
import { OCCUPATIONS } from '../../data/occupations/occupations'
import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import { b, decided, isMongolia, rulesV7, rulesV8, rulesV11, rulesV13, wageAt, type Ctx } from '../simulation/context'
import { UNI_FEE } from '../family/children'
import { BUSINESSES, businessType } from '../career/business'
import { changeEmployer } from '../career/career'
import { tz } from '../character/personality'
import { nameFor } from '../family/kin'
import { MN_ECONOMY } from '../../data/mongolia/places'
import { EXAM, TEACHER_GRANT } from '../../data/mongolia/education'
import { vary } from '../simulation/texts'
import { SMALL_TALKS, TALKS } from '../dialogue/scenes'
import { DATING } from './dating'
import { applyDestination, applyReturn, destinationOptions, RETURN_QUESTION_AFTER, returnOptions } from './migration'

/** Working less for the rest of the year: wage, deductions and take-home pay all shrink together. */
function cutPay(s: LifeState, k: number) {
  s.income *= k
  s.grossWage *= k
  s.tax = { income: s.tax.income * k, social: s.tax.social * k }
}

/** Size of the home bought in Ulaanbaatar, m². MODEL ASSUMPTION (a two-room apartment). */
export const UB_HOME_M2 = 50
const ubHome = (s: LifeState) => s.location.countryIso === 'MNG' && s.location.settlement === 'capital'

/**
 * Price of a home, in the engine's money unit. Ulaanbaatar uses the sourced price per m²; elsewhere the
 * labelled fallback of 40 (cities: 60) months of the local average wage.
 */
export function homePrice(s: LifeState, ctx: Ctx): number {
  if (ubHome(s) && ctx.home === 'MNG') return MN_ECONOMY.ubApartmentPricePerM2.value * UB_HOME_M2
  return ctx.W * (s.location.settlement === 'capital' ? 60 : 40)
}
import type { Bilingual, BusinessKind, DecisionOption, EventRecord, LifeState, SkillId } from '../types'

/**
 * Decision database. Every option has short- and long-term effects and real uncertainty:
 * outcomes are rolled with a stream seeded by (seed, decision, age), so replays are exact.
 * No option is strictly best; each trades money, time, relationships, health or risk.
 */
export interface DecisionDef {
  id: string
  due(s: LifeState, ctx: Ctx): boolean
  title(s: LifeState, ctx: Ctx): Bilingual
  text(s: LifeState, ctx: Ctx): Bilingual
  options(s: LifeState, ctx: Ctx): DecisionOption[]
  apply(s: LifeState, ctx: Ctx, optionId: string, r: Rng): EventRecord
  /** Dialogue scenes (engine v10): speaker and lines. */
  talk?(s: LifeState, ctx: Ctx): import('../types').TalkMeta
}

const opt = (id: string, mn: string, en: string, hmn: string, hen: string): DecisionOption => ({ id, label: b(mn, en), hint: b(hmn, hen) })
const ev = (id: string, title: Bilingual, text: Bilingual, why: Bilingual[] = []): EventRecord => ({ id, category: 'decision', title, text, why, important: true })
const bump = (s: LifeState, k: SkillId, n: number) => (s.skills[k] = clamp(s.skills[k] + n))
const roll = (ctx: Ctx, id: string, age: number) => Rng.from(ctx.seed, 'offer', id, age)

/** National exam name. */
const examName = (ctx: Ctx) => (isMongolia(ctx) ? b('ЭЕШ', 'ЭЕШ (national entrance exam)') : b('элсэлтийн шалгалт', 'entrance exams'))

function moveTo(s: LifeState, ctx: Ctx, where: 'capital' | 'abroad' | 'city' | 'home', r: Rng) {
  if (where === 'abroad') {
    const rich = COUNTRIES.filter((c) => c.iso3 !== ctx.home && c.gdpPppPerCapita > countryByIso(ctx.home).gdpPppPerCapita)
    const dest = r.weighted((rich.length ? rich : COUNTRIES.filter((c) => c.iso3 !== ctx.home)).map((c) => ({ value: c, weight: isMongolia(ctx) && ['KOR', 'JPN', 'AUS', 'USA', 'DEU'].includes(c.iso3) ? 4 : 1 })))
    if (s.location.countryIso === ctx.home || s.abroadSince === undefined) s.abroadSince = s.age
    s.location = { countryIso: dest.iso3, name: b(`${dest.name.mn}, хот`, `a city in ${dest.name.en}`), region: dest.name, settlement: 'urban' }
  } else if (where === 'capital') {
    s.location = isMongolia(ctx)
      ? { countryIso: 'MNG', name: b('Улаанбаатар', 'Ulaanbaatar'), region: b('Улаанбаатар', 'Ulaanbaatar'), settlement: 'capital' }
      : { countryIso: ctx.home, name: b(`${countryByIso(ctx.home).name.mn}, том хот`, `a big city in ${countryByIso(ctx.home).name.en}`), region: countryByIso(ctx.home).name, settlement: 'urban' }
  } else if (where === 'city') {
    const city = r.pick([b('Дархан', 'Darkhan'), b('Эрдэнэт', 'Erdenet')])
    s.location = isMongolia(ctx)
      ? { countryIso: 'MNG', name: city, region: city, settlement: 'city' }
      : { countryIso: ctx.home, name: b(`${countryByIso(ctx.home).name.mn}, өөр хот`, `another city in ${countryByIso(ctx.home).name.en}`), region: countryByIso(ctx.home).name, settlement: 'urban' }
  } else {
    s.location = { ...ctx.ch.identity.birthplace }
  }
  s.livingWithParents = false
}

function startBusiness(s: LifeState, ctx: Ctx, r: Rng, capital: number, kind: BusinessKind = 'shop'): EventRecord {
  const skill = (s.skills.trade + s.skills.tech + s.skills.english) / 3
  const p = clamp(0.35 + (skill - 50) / 250 + (ctx.econ.boom ? 0.1 : 0) - (ctx.econ.recession ? 0.15 : 0) + (s.cash > ctx.W * 12 ? 0.08 : 0), 0.1, 0.7)
  const invested = Math.min(Math.max(s.cash, 0), capital)
  s.cash -= invested
  const borrowed = capital - invested
  s.debt += borrowed
  const why = [b(`Амжилтын магадлал ойролцоогоор ${Math.round(p * 100)}%: ур чадвар, эдийн засгийн нөхцөл, хөрөнгөөс хамаарна.`, `Success chance about ${Math.round(p * 100)}%: depends on skills, the economy and capital.`)]
  if (r.chance(p)) {
    s.business = { value: capital * (1.2 + r.next()), years: 0 }
    s.happiness = clamp(s.happiness + 6)
    // v7: the owner leaves the job to run it full time.
    if (rulesV7(ctx)) {
      s.businessKind = kind
      s.job = null
    }
    return ev('business-start', b('Бизнес эхлүүлсэн', 'Started a business'), b('Эхний жил шөнө дунд хүртэл ажиллаж, амралтын өдөр гэж мэдсэнгүй. Жилийн эцэст анхны ашгаа гэр бүлтэйгээ хуваалцав.', 'The first year meant working past midnight with no weekends. At year’s end you shared the first profit with your family.'), why)
  }
  s.happiness = clamp(s.happiness - 8)
  return ev('business-fail', b('Бизнес бүтсэнгүй', 'The business did not work out'), b('Хаалган дээрээ "Түр хаалттай" гэж бичсэн цаас наах өдөр хамгийн хэцүү байлаа. Мөнгөө алдсан ч, дахин эхлэх зориг үлдсэн.', 'The hardest day was taping a "Closed" sign to the door. The money was gone, but the courage to try again stayed.'), why)
}

/**
 * Readiness for the exam at 18: 60% the education attribute, 40% study skill. Its mean and spread among
 * 18-year-olds still at school were measured from 1,400+ simulated lives per mode (engine v4), so z ≈ N(0, 1).
 */
export const READINESS = { MNG: { mean: 56.44, sd: 9.72 }, world: { mean: 50.71, sd: 10.13 } }
/** Engine v10: dialogue scenes (a teacher's olympiad, explaining homework) lift readiness; re-measured from 2,300+ lives per mode. */
export const READINESS_V10 = { MNG: { mean: 58.86, sd: 10.78 }, world: { mean: 53.76, sd: 11.09 } }
/** How much the score follows readiness vs the day's luck (0.8² + 0.6² = 1). MODEL ASSUMPTION. */
const EXAM_SKILL = 0.8, EXAM_LUCK = 0.6
/** A year of preparation before a retake adds 0.3 SD. MODEL ASSUMPTION. */
export const RETAKE_GAIN = 0.3

export function readinessZ(s: LifeState, home: string, version = 9): number {
  const R = version >= 10 ? READINESS_V10 : READINESS
  const c = home === 'MNG' ? R.MNG : R.world
  return (0.6 * s.education + 0.4 * s.skills.study - c.mean) / c.sd
}

/** Scaled exam score, 200–800, mean 500 and SD 100 across all takers, like the real ЭЕШ (data/mongolia/education.ts). */
export function examScore(s: LifeState, ctx: Ctx, r: Rng, retake = false): number {
  const z = EXAM_SKILL * (readinessZ(s, ctx.home, ctx.ch.engineVersion) + (retake ? RETAKE_GAIN : 0)) + EXAM_LUCK * r.normal(0, 1)
  return Math.round(clamp(EXAM.mean + EXAM.sd * z, EXAM.min, EXAM.max))
}

/** Sit the exam and either start university or miss the threshold. Shared by the 18 and 19 decisions. */
function sitExam(s: LifeState, ctx: Ctx, r: Rng, why: Bilingual[], retake: boolean, teacher: boolean): EventRecord {
  const score = examScore(s, ctx, r, retake)
  s.examScore = score
  const name = examName(ctx)
  why.push(b(`${name.mn}: ${score} оноо (200–800, дундаж 500). Бэлтгэл, хичээл зүтгэл, тухайн өдрийн азаас хамаарав.`, `${name.en}: ${score} (200–800, average 500). Preparation, effort and the luck of the day.`))
  if (retake) why.push(b('Нэг жил бэлтгэсэн нь оноог бага зэрэг ахиулсан.', 'A year of preparation lifted the score a little.'))
  if (score < EXAM.threshold) {
    s.happiness = clamp(s.happiness - 6)
    why.push(b(`Их сургуульд элсэх босго ${EXAM.threshold} оноо. 2025 онд шалгуулагчдын 84.5% нь давсан.`, `The university threshold is ${EXAM.threshold}. In 2025, 84.5% of takers passed it.`))
    if (!retake) {
      s.retake = true
      return ev('university-miss', b('Босго оноонд хүрсэнгүй', 'Missed the university threshold'), b(`Онооны хуудсан дээр ${score} гэж бичээстэй. Хэдэн өдөр хэнтэй ч ярьсангүй. Дараа нь ${s.kin.friend} "Ирэх жил хамт бэлдье" гэж хэлэв.`, `The score sheet said ${score}. For a few days you didn't talk to anyone. Then ${s.kin.friend} said: "Let's prepare together for next year."`), why)
    }
    s.retake = false
    return ev('retake-miss', b('Дахин шалгалт ч бүтсэнгүй', 'The retake didn’t work out either'), b('Энэ удаад ч хүрсэнгүй. Гэхдээ их сургууль цорын ганц зам биш гэдгийг чи ойлгож эхлэв.', 'Not this time either. But you began to see that university isn’t the only road.'), why)
  }
  s.retake = false
  s.studying = 'university'
  s.studyYearsLeft = 4
  if (teacher && isMongolia(ctx) && score > TEACHER_GRANT.minScore) {
    s.teacherTrack = true
    s.scholarship = true
    why.push(b(`Багшийн хөтөлбөрт ${TEACHER_GRANT.minScore}-аас дээш оноотой элсэгчдийн сургалтын төлбөрийг төр 100% хариуцна. Төгсөөд 3–5 жил хөдөө ажиллана.`, `Teacher-training students scoring above ${TEACHER_GRANT.minScore} study free; graduates then work 3–5 years in a rural school.`))
  } else if (teacher) {
    why.push(b(`Багшийн тэтгэлэгт ${TEACHER_GRANT.minScore}-аас дээш оноо хэрэгтэй байсан тул төлбөртэй суралцана.`, `The teacher grant needs more than ${TEACHER_GRANT.minScore}, so tuition must be paid.`))
  }
  if (isMongolia(ctx) && s.location.settlement !== 'capital' && r.chance(0.75)) moveTo(s, ctx, 'capital', r)
  return ev(s.teacherTrack ? 'teacher-grant' : 'university', s.teacherTrack ? b('Багшийн ангид тэтгэлэгтэй элслээ', 'Entered teacher training on a state grant') : b('Их сургуульд элслээ', 'Started university'),
    s.teacherTrack
      ? b('Элсэлтийн бичигт "Сургалтын төлбөр: 0₮" гэж байв. Ээж чинь утсаар "Чи манай гэрийн анхны багш болно" гэж хэлээд уйлчихав.', 'The admission letter said "Tuition: ₮0". On the phone your mother cried: "You’ll be the first teacher in our family."')
      : b('Дотуур байрны жижигхэн өрөө, гурван танихгүй өрөөний хамтрагч, анхны лекц. Ээж чинь өдөр бүр "Хоолоо идсэн үү?" гэж мессеж бичдэг.', 'A tiny dorm room, three roommates you’d never met, the first lecture. Your mother texts every day: "Have you eaten?"'), why)
}

function startVocational(s: LifeState, ctx: Ctx): EventRecord {
  s.studying = 'vocational'
  // Mongolia: 2.5-year programme (UNESCO-UNEVOC), counted as 3 school years; elsewhere 2. Stipend: see TVET source.
  s.studyYearsLeft = isMongolia(ctx) ? 3 : 2
  bump(s, 'trade', 8)
  const why = isMongolia(ctx) ? [b('Монголд МСҮТ-ийн бүх суралцагч Мэргэжлийн боловсролыг дэмжих сангаас сар бүр тэтгэлэг авдаг.', 'In Mongolia every TVET student gets a monthly stipend from the TVET Promotion Fund.')] : []
  return ev('vocational', b('Мэргэжлийн сургуульд орлоо', 'Started vocational school'), b('Анхны өдөр багш чинь гагнуурын машиныг асаахад оч бүх тийш цацрав. Чи инээмсэглэв: энэ чиний зам юм шиг санагдлаа.', 'On the first day the instructor fired up a welding torch and sparks flew everywhere. You grinned: this felt like your path.'), why)
}

/**
 * Small decisions (upgrade Phase E): when the player only wants the big questions, the character makes these
 * on their own. Big ones (school leaving, study, work, marriage, moving abroad, money, business, family care,
 * retirement) are always asked.
 */
export const SMALL_DECISIONS = new Set(['hobby8', 'phone12', 'crush16', 'grief', 'siblingLoan', 'focus15', 'firstSalary', 'midlife45', ...SMALL_TALKS])

const uniKid = (s: LifeState) => s.kin.kids.find((k) => k.alive && k.child?.studyLeft === 4 && !k.child.uniPaid)

export const DECISIONS: DecisionDef[] = [
  // ——— Childhood and teen choices ———
  {
    id: 'hobby8',
    due: (s) => s.age === 8,
    title: () => b('8 нас: Хичээлийн дараа юу хийх вэ?', 'Age 8: What will you do after school?'),
    text: (s) => b(`Сургуулийн дугуйлангийн зар гарлаа. ${s.kin.friend} чамайг өөртэйгөө хамт явахыг ятгаж байна.`, `The after-school clubs have opened. ${s.kin.friend} is trying to get you to join one together.`),
    options: (s, ctx) => [
      opt('sport', isMongolia(ctx) ? 'Бөх / жүдо' : 'Football / judo', isMongolia(ctx) ? 'Wrestling / judo' : 'Football / judo', 'Бие бялдар, хатуужил.', 'Strength and grit.'),
      opt('study', 'Шатар, математикийн дугуйлан', 'Chess and maths club', 'Сэтгэх чадвар, олимпиад.', 'Sharper thinking, olympiads.'),
      opt('art', 'Зураг, морин хуур', isMongolia(ctx) ? 'Drawing and morin khuur' : 'Drawing and music', 'Бүтээлч сэтгэлгээ.', 'Creativity.'),
      ...(isMongolia(ctx) && (s.location.settlement === 'countryside' || s.location.settlement === 'soumCentre')
        ? [opt('trade', 'Гэртээ мал маллахад туслах', 'Help with the herd at home', 'Хариуцлага, гэр бүлд тус.', 'Responsibility; helps the family.')]
        : [opt('english', 'Англи хэлний дугуйлан', 'English club', 'Хэлний суурь.', 'A head start in English.')]),
    ],
    apply: (s, _ctx, o, r) => {
      bump(s, o as SkillId, 8)
      if (o === 'sport') s.health = clamp(s.health + 3)
      s.happiness = clamp(s.happiness + 2)
      const t: Record<string, [string, string][]> = {
        sport: [['Анхны бэлтгэлээс хөл гар чинь өвдөж ирсэн ч маргааш нь бүр эрт очив.', 'You came home aching from the first practice, and turned up even earlier the next day.']],
        study: [[`Анхны шатрын тоглолтод ${s.kin.friend} чамайг хожсон ч, сарын дараа чи хождог болов.`, `You lost your first chess game to ${s.kin.friend}. A month later you were the one winning.`]],
        art: [['Багш чинь чиний зурсан морийг "амьд мэт" гэж магтав. Тэр зураг одоо ч хананд өлгөөтэй.', 'Your teacher said your drawing of a horse looked alive. It still hangs on the wall.']],
        trade: [['Аав чинь чамд хонь тоолох, хурга ялгахыг заав. Орой бүр "чи манай гэрийн туслах" гэж магтдаг болов.', 'Your father taught you to count sheep and tell the lambs apart. Every evening he called you his right hand.']],
        english: [['Анхны англи дуугаа цээжилж, гэртээ өдөржин дуулав.', 'You learned your first English song by heart and sang it all day at home.']],
      }
      return ev('hobby8', b('Дугуйланд явж эхлэв', 'Joined a club'), vary(r, t[o]))
    },
  },
  {
    id: 'phone12',
    due: (s) => s.age === 12,
    title: () => b('12 нас: Анхны ухаалаг утас', 'Age 12: Your first smartphone'),
    text: () => b('Төрсөн өдрөөр чинь анхны ухаалаг утас бэлэглэлээ. Анги бүхэлдээ чатад байдаг. Утсаа юунд ашиглах вэ?', 'You got your first smartphone for your birthday. Your whole class lives in group chats. How will you use it?'),
    options: () => [
      opt('fun', 'Тоглоом, сошиал', 'Games and social media', 'Хөгжилтэй, найзуудтай ойр; хичээлд саад.', 'Fun and connected; distracts from study.'),
      opt('learn', 'Англи видео, онлайн хичээл', 'English videos and online courses', 'Хэл, мэдлэг нэмэгдэнэ.', 'Builds language and knowledge.'),
      opt('limit', 'Цагийг хязгаарлаж, гадаа тоглох', 'Set limits and play outside', 'Эрүүл, гэхдээ чатаас хоцорно.', 'Healthier, but you miss some chats.'),
    ],
    apply: (s, _ctx, o, r) => {
      if (o === 'fun') {
        s.happiness = clamp(s.happiness + 4); s.relationships = clamp(s.relationships + 3); bump(s, 'study', -4)
        return ev('phone12', b('Дэлгэцэнд шунав', 'Glued to the screen'), r.chance(0.5) ? b('Шөнө хөнжлийн дор видео үзсээр өглөө хичээлдээ нойрмог суудаг болов.', 'You watched videos under the blanket at night and dozed through morning classes.') : b('Чиний хийсэн мем ангийн чатад хамгийн их инээд авчирлаа.', 'Your meme got the biggest laugh in the class chat.'))
      }
      if (o === 'learn') {
        bump(s, 'english', 10); bump(s, 'tech', 3)
        return ev('phone12', b('Утсаараа суралцав', 'Learned on your phone'), b('Англи хэлтэй YouTube сувгуудаас эхэлж, удалгүй хадмалгүй ойлгодог болов.', 'You started with English YouTube channels, and soon you didn’t need subtitles.'))
      }
      s.health = clamp(s.health + 3); bump(s, 'sport', 5); s.relationships = clamp(s.relationships - 2)
      return ev('phone12', b('Дэлгэцээс хол', 'Time away from screens'), b('Орой бүр гадаа хөл бөмбөг тоглож, утсаа шургуулганд хийдэг болов.', 'Every evening you played outside and left the phone in a drawer.'))
    },
  },
  {
    id: 'crush16',
    due: (s) => s.age === 16 && s.studying === 'school',
    title: () => b('16 нас: Зүрх түгшинэ', 'Age 16: A flutter in your chest'),
    text: (_s, ctx) => {
      const n = nameFor(ctx.ch, Rng.from(ctx.seed, 'crush'), ctx.ch.identity.gender === 'female' ? 'male' : 'female')
      return b(`Ангийн ${n} чамайг хараад инээмсэглэх бүрт чи юу хэлэхээ мартдаг болжээ. Юу хийх вэ?`, `Every time ${n} from your class smiles at you, you forget what you were going to say. What do you do?`)
    },
    options: () => [
      opt('ask', 'Зориг гаргаад кинонд урих', 'Gather your courage and invite them to the cinema', 'Хариу нь тодорхойгүй.', 'You can’t know the answer.'),
      opt('friends', 'Найзууд хэвээр үлдэх', 'Stay friends', 'Аюулгүй, гэхдээ "хэрвээ" гэсэн бодол үлдэнэ.', 'Safe, but a "what if" stays.'),
      opt('exam', 'ЭЕШ-даа төвлөрөх', 'Focus on exams', 'Сурлага сайжирна.', 'Better grades.'),
    ],
    apply: (s, ctx, o, r) => {
      if (o === 'ask') {
        if (r.chance(0.55)) {
          s.happiness = clamp(s.happiness + 8); s.relationships = clamp(s.relationships + 4)
          // v13: remembered, so the character may get back in touch as an adult (dating.ts).
          if (rulesV13(ctx)) s.firstLove = nameFor(ctx.ch, Rng.from(ctx.seed, 'crush'), ctx.ch.identity.gender === 'female' ? 'male' : 'female')
          return ev('crush16', b('Тийм гэлээ!', 'They said yes!'), b('Кино юуны тухай байсныг чи огт санахгүй. Харин гэр лүүгээ алхсаар инээсээр байснаа санана.', 'You don’t remember what the film was about. You only remember smiling all the way home.'))
        }
        s.happiness = clamp(s.happiness - 3); bump(s, 'trade', 2)
        return ev('crush16', b('Эелдэг татгалзал', 'A kind no'), b('"Чи сайхан хүн, гэхдээ бид найзууд байя" гэв. Хэдэн өдөр гуньсан ч зоригтой байсандаа бахархав.', '"You’re lovely, but let’s stay friends." You were sad for a few days, then proud you had been brave.'), [b('Хариу нь нөгөө хүнээс хамаарна; хүний сонголтыг хүндэлдэг нь чухал.', 'The answer is theirs to give, and respecting it matters.')])
      }
      if (o === 'friends') {
        s.relationships = clamp(s.relationships + 2)
        return ev('crush16', b('Найзууд хэвээр', 'Still friends'), b('Та хоёр сайн найзууд хэвээр үлдэв. Олон жилийн дараа энэ тухай инээлдэн ярилаа.', 'You stayed good friends. Years later you laughed about it together.'))
      }
      s.education = clamp(s.education + 3); bump(s, 'study', 4)
      return ev('crush16', b('Номондоо шумбав', 'Head in the books'), b('Зүрхээ номын хуудсанд нуугаад, шалгалтын бэлтгэлдээ шамдав.', 'You hid your heart between textbook pages and threw yourself into exam prep.'))
    },
  },
  // ——— Family moments ———
  {
    id: 'grief',
    due: (s) => s.kin.griefAge === s.age && !!s.kin.griefFor,
    title: (s) => b(s.kin.griefFor === 'mother' ? 'Ээжгүй анхны жил' : 'Аавгүй анхны жил', s.kin.griefFor === 'mother' ? 'The first year without your mother' : 'The first year without your father'),
    text: () => b('Гашуудал давалгаа шиг ирдэг: заримдаа зүгээр, заримдаа амьсгал давчдана. Энэ жилийг хэрхэн туулах вэ?', 'Grief comes in waves: some days you’re fine, some days it takes your breath away. How do you get through this year?'),
    options: (s) => [
      opt('family', 'Гэр бүлтэйгээ ойр байх', 'Stay close to family', 'Хамтдаа гашуудах нь эдгэрэхэд тусална.', 'Grieving together helps healing.'),
      opt('busy', s.age < 18 ? 'Хичээлдээ шумбах' : 'Ажилдаа шумбах', s.age < 18 ? 'Bury yourself in schoolwork' : 'Bury yourself in work', 'Бодлоо сарниулна; ядаргаа хуримтлагдана.', 'Keeps your mind busy; exhaustion builds.'),
      opt('quiet', 'Хөдөө, нам гүмд хэсэг хугацаа өнгөрүүлэх', 'Spend some quiet time in the countryside', 'Сэтгэл тайвширна; бусад зүйл түр зогсоно.', 'Calms the mind; other things pause.'),
      opt('talk', 'Сэтгэл зүйчтэй ярилцах', 'Talk to a counsellor', 'Мэргэжлийн тусламж; зарим газар олдоход хэцүү.', 'Professional help; not available everywhere.'),
    ],
    apply: (s, ctx, o, r) => {
      const who = s.kin.griefFor === 'mother' ? s.kin.mother : s.kin.father
      s.kin.griefFor = undefined
      if (o === 'family') {
        s.relationships = clamp(s.relationships + 8); s.happiness = clamp(s.happiness + 5)
        return { ...ev('grief', b('Гэр бүлээрээ', 'Together'), b(`Гэрийнхэнтэйгээ орой бүр цай ууж, ${who?.role === 'mother' ? 'ээжийнхээ' : 'аавынхаа'} тухай дурсамжаа ярилцав. Инээд нулимс холилдсон шөнүүд байлаа.`, `You and your family drank tea every evening and told stories about ${who?.name ?? 'them'}. Nights of laughter mixed with tears.`)), category: 'family' }
      }
      if (o === 'busy') {
        if (s.age < 18) { s.education = clamp(s.education + 4); bump(s, 'study', 3) } else s.career = clamp(s.career + 5)
        s.health = clamp(s.health - 4)
        return { ...ev('grief', b('Ажилдаа шумбав', 'Kept busy'), b('Өдөр бүр оройтож гэртээ ирэв. Ажил чинь урагшилж байсан ч шөнө унтаж чаддаггүй байв.', 'You came home late every day. The work went well, but sleep came hard.')), category: 'family' }
      }
      if (o === 'quiet') {
        s.health = clamp(s.health + 3); s.happiness = clamp(s.happiness + 6); if (s.job) s.career = clamp(s.career - 3)
        return { ...ev('grief', b('Нам гүмд', 'Quiet time'), r.chance(0.5) ? b('Хэдэн долоо хоног хөдөө гарч, тэнгэр харан хэвтэв. Буцаж ирэхэд цээж арай хөнгөн болжээ.', 'You spent a few weeks in the countryside, lying under the open sky. When you came back, your chest felt lighter.') : b('Уулын оройд гарч хадаг уяад, түүнд хэлж амжаагүй үгсээ шивнэв.', 'You climbed to a mountain top, tied a khadag to the ovoo, and whispered everything you hadn’t had time to say.')), category: 'family' }
      }
      const access = ctx.ch.environment.healthcareAccess / 100
      s.happiness = clamp(s.happiness + 4 + access * 6)
      if (s.age >= 18) s.cash -= ctx.W * 0.3
      return { ...ev('grief', b('Тусламж хүсэв', 'Asked for help'), b('Сэтгэл зүйчтэй долоо хоног бүр уулзав. Гашуудал алга болоогүй ч, түүнийг тээж сурав.', 'You met a counsellor every week. The grief didn’t vanish, but you learned to carry it.'), [b('Тусламж хүсэх нь сул дорой байдал биш.', 'Asking for help is not weakness.')]), category: 'family' }
    },
  },
  {
    id: 'parentCare',
    due: (s, ctx) => s.age >= 20 && [s.kin.mother, s.kin.father].some((k) => k?.alive && k.ill) && !ctx.decisions.some((d) => d.decisionId === 'parentCare' && s.age - d.age < 6),
    title: (s) => {
      const k = [s.kin.mother, s.kin.father].find((x) => x?.alive && x.ill)!
      return b(k.role === 'mother' ? 'Ээж чинь чамайг хэрэгтэй байна' : 'Аав чинь чамайг хэрэгтэй байна', k.role === 'mother' ? 'Your mother needs you' : 'Your father needs you')
    },
    text: (s) => {
      const k = [s.kin.mother, s.kin.father].find((x) => x?.alive && x.ill)!
      return b(`${k.role === 'mother' ? 'Ээж' : 'Аав'} ${k.name} ${k.age} настай, өвчин нь хүндэрч байна. Утсаар ярихдаа "Би зүгээр" гэдэг ч хоолой нь ядарсан сонсогдоно.`, `Your ${k.role} ${k.name} is ${k.age} and the illness is getting worse. On the phone ${k.role === 'mother' ? 'she' : 'he'} says "I’m fine", but sounds tired.`)
    },
    options: (_s, ctx) => [
      opt('care', 'Ойр нүүж, өөрөө асрах', 'Move closer and care for them yourself', 'Хамгийн их цаг; карьер, орлого буурна.', 'The most time together; career and income suffer.'),
      opt('pay', 'Сайн эмчилгээний зардлыг даах', 'Pay for the best treatment', `≈${6} сарын цалин; эдгэрэх магадлал нэмэгдэнэ.`, `About 6 months’ wages; better odds of recovery.`),
      opt('visit', 'Боломжоороо очиж уулзах', 'Visit when you can', 'Амьдрал хэвээр; гэмшил үлдэж магадгүй.', 'Life goes on; regret may linger.'),
    ].filter(() => !!ctx),
    apply: (s, ctx, o, r) => {
      const k = [s.kin.mother, s.kin.father].find((x) => x?.alive && x.ill)!
      if (o === 'care') {
        s.career = clamp(s.career - 8); cutPay(s, 0.75); s.relationships = clamp(s.relationships + 10)
        if (r.chance(0.3)) k.ill = false
        return { ...ev('parentCare', b('Асарч сувилав', 'Cared for them'), b(`Өглөө бүр ${k.role === 'mother' ? 'ээждээ' : 'аавдаа'} эм уулгаж, орой нь хуучин зургуудыг хамт үзэв. Тэр жил та хоёр урьд хожид байгаагүйгээр ойртов.`, `Every morning you gave your ${k.role} the medicine, every evening you looked at old photos together. That year you grew closer than ever.`)), category: 'family' }
      }
      if (o === 'pay') {
        s.cash -= ctx.W * 6
        const healed = r.chance(0.5 * (0.5 + ctx.ch.environment.healthcareAccess / 100))
        if (healed) k.ill = false
        s.relationships = clamp(s.relationships + 5)
        return { ...ev('parentCare', b('Эмчилгээнд зарцуулав', 'Paid for treatment'), healed ? b('Эмчилгээ үр дүнгээ өгч, хэдэн сарын дараа тэр өөрөө цайгаа чанадаг болов.', 'The treatment worked. A few months later they were making their own tea again.') : b('Хамгийн сайн эмч нар оролдсон ч өвчин удаан үргэлжлэв. Ядаж тэр өвдөлтгүй байлаа.', 'The best doctors tried, but the illness lingered. At least the pain was eased.'), [b('Эдгэрэх магадлал эрүүл мэндийн үйлчилгээний хүртээмжээс хамаарна.', 'Recovery odds depend on access to healthcare.')]), category: 'family' }
      }
      s.happiness = clamp(s.happiness - 4)
      return { ...ev('parentCare', b('Холоос санаа тавив', 'Cared from afar'), b('Сард нэг очиж, долоо хоног бүр утсаар ярив. Утсаа тавих бүрт сэтгэл чинь хүнд байлаа.', 'You visited once a month and called every week. Each time you hung up, your heart felt heavy.')), category: 'family' }
    },
  },
  {
    id: 'siblingLoan',
    due: (s, ctx) => s.age >= 25 && s.age <= 60 && s.kin.siblings.some((x) => x.alive && x.age >= 20) && roll(ctx, 'siblingLoan', s.age).chance(0.035),
    title: () => b('Ах дүүгийн гуйлт', 'A sibling asks for help'),
    text: (s) => {
      const sib = s.kin.siblings.find((x) => x.alive && x.age >= 20)!
      return b(`${sib.name} утасдаж, жижиг бизнесээ аврахын тулд гурван сарын цалинтай тэнцэх мөнгө зээлэхийг гуйв. "Хагас жилийн дотор буцаагаад өгнө" гэж амлав.`, `${sib.name} calls asking to borrow about three months’ wages to save a small business. "I’ll pay you back within six months," they promise.`)
    },
    options: () => [
      opt('lend', 'Бүтэн мөнгийг зээлэх', 'Lend the full amount', 'Гэр бүлдээ итгэнэ; буцаж ирэх эсэх тодорхойгүй.', 'Trust family; repayment is uncertain.'),
      opt('half', 'Хагасыг нь өгөх', 'Give half, no strings', 'Буцааж нэхэхгүй; бага эрсдэл.', 'A gift, not a loan; less risk.'),
      opt('no', 'Эелдгээр татгалзах', 'Politely say no', 'Хуримтлал хэвээр; харилцаа хөрж магадгүй.', 'Savings safe; the relationship may cool.'),
    ],
    apply: (s, ctx, o, r) => {
      const sib = s.kin.siblings.find((x) => x.alive && x.age >= 20)!
      if (o === 'lend') {
        s.cash -= ctx.W * 3
        if (r.chance(0.5)) {
          s.cash += ctx.W * 3; s.relationships = clamp(s.relationships + 6)
          return { ...ev('siblingLoan', b('Итгэл хариугаа авав', 'Trust repaid'), b(`${sib.name} хэлсэн хугацаандаа мөнгөө буцаагаад, дээр нь гэрийн чинь бүх хүнд бэлэг авчирлаа.`, `${sib.name} paid it all back on time, and brought presents for your whole household.`)), category: 'family' }
        }
        s.happiness = clamp(s.happiness - 4)
        return { ...ev('siblingLoan', b('Мөнгө буцаж ирсэнгүй', 'The money never came back'), b(`${sib.name} бизнесээ аварч чадсангүй. Та хоёр мөнгөний тухай дахиж ярьдаггүй ч, Цагаан сараар уулзахад үл ялиг эвгүй байдаг болов.`, `${sib.name}’s business failed. You never talk about the money, but family holidays feel a little awkward now.`), [b('Гэр бүлд мөнгө зээлэхэд буцаж ирэхгүй байж болзошгүйг тооцох хэрэгтэй.', 'When lending to family, plan for it not coming back.')]), category: 'family' }
      }
      if (o === 'half') {
        s.cash -= ctx.W * 1.5; s.relationships = clamp(s.relationships + 5)
        return { ...ev('siblingLoan', b('Тусламж үзүүлэв', 'Helped out'), b(`"Буцааж өгөх хэрэггүй" гэж хэлэхэд ${sib.name} удаан чимээгүй байгаад "Баярлалаа" гэв.`, `When you said "No need to pay it back," ${sib.name} was quiet for a long moment, then said "Thank you."`)), category: 'family' }
      }
      s.relationships = clamp(s.relationships - 5)
      return { ...ev('siblingLoan', b('Татгалзав', 'Said no'), b(`${sib.name} "Ойлголоо" гэсэн ч хэдэн сар утасдсангүй.`, `${sib.name} said "I understand," but didn’t call for months.`)), category: 'family' }
    },
  },
  {
    id: 'proposal',
    // v11: the same partner is asked at most twice; after that you simply stay together (or marry later on your own).
    due: (s, ctx) => s.partner && !s.married && s.age >= 22 && !!s.kin.partner && !ctx.decisions.some((d) => d.decisionId === 'proposal' && s.age - d.age < 3) && (!rulesV11(ctx) || (s.kin.partner.asked ?? 0) < 2) && (!rulesV13(ctx) || s.age - (s.kin.partner.since ?? -99) >= 2),
    title: () => b('Гэрлэх үү?', 'Get married?'),
    text: (s) => b(`${s.kin.partner?.name} бид хоёр хэдэн жил хамт байна. Нэг орой тэр "Бид цаашид яах вэ?" гэж асуув.`, `You and ${s.kin.partner?.name} have been together a while. One evening they ask: "So where are we going?"`),
    options: () => [
      opt('marry', 'Гэрлэх санал тавих', 'Propose', 'Хурим, шинэ гэр бүл; зардал нэмэгдэнэ.', 'A wedding and a new family; costs rise.'),
      opt('wait', 'Хэсэг хүлээх', 'Wait a little longer', 'Яарах хэрэггүй; тэр хүлээхгүй ч байж магадгүй.', 'No rush; they might not wait.'),
      opt('part', 'Салах', 'Part ways', 'Шинэ эхлэл; одоохондоо зүрх өвдөнө.', 'A fresh start; heartbreak for now.'),
    ],
    apply: (s, ctx, o, r) => {
      const n = s.kin.partner?.name ?? ''
      if (rulesV11(ctx) && s.kin.partner) s.kin.partner.asked = (s.kin.partner.asked ?? 0) + 1
      if (o === 'marry') {
        s.married = true; s.happiness = clamp(s.happiness + 8); s.cash -= ctx.W * 2
        return { ...ev('wedding', b('Хурим хийв', 'Got married'), isMongolia(ctx) ? b('Хоёр талын ураг төрөл цугларч, хадаг барин ерөөл айлтгав. Хуримын дараа ч хоёр долоо хоног хуушуурын үнэр арилсангүй.', 'Both families gathered with khadags and blessings. The smell of khuushuur lingered for two weeks after the wedding.') : b(`${n} нулимс дуслуулан "Тийм" гэв. Жижигхэн, дулаахан хурим болов.`, `${n} said "Yes" through tears. The wedding was small and warm.`)), category: 'family' }
      }
      if (o === 'wait') {
        if (r.chance(0.3)) {
          s.partner = false; s.kin.partner = null; s.happiness = clamp(s.happiness - 8)
          return { ...ev('proposal', b('Тэр хүлээсэнгүй', 'They didn’t wait'), b(`${n} "Бид өөр өөр юм хүсч байна" гээд явав.`, `${n} said, "We want different things," and left.`)), category: 'family' }
        }
        return { ...ev('proposal', b('Хүлээхээр шийдэв', 'Decided to wait'), b('Та хоёр яарахгүй байхаар тохиров.', 'You agreed there was no rush.')), category: 'family' }
      }
      s.partner = false; s.kin.partner = null; s.happiness = clamp(s.happiness - 6)
      return { ...ev('proposal', b('Тус тусын замаар', 'Separate paths'), b(`${n} бид хоёр нэг их хэрүүлгүйгээр салав. Хэцүү ч, зөв шийдвэр байсан гэж хожим ойлгосон.`, `You and ${n} parted without a big fight. It was hard, but later you knew it was right.`)), category: 'family' }
    },
  },
  {
    id: 'midlife45',
    due: (s) => s.age === 45,
    title: () => b('45 нас: Хагас замд', 'Age 45: Halfway'),
    text: () => b('Толинд саарал үс харагдаж эхлэв. Үлдсэн амьдралдаа юуг өөрчлөх вэ?', 'Grey hairs in the mirror. What do you want to change for the rest of your life?'),
    options: () => [
      opt('learn', 'Шинэ зүйл сурах', 'Learn something new', 'Ур чадвар, сониуч зан.', 'New skills, renewed curiosity.'),
      opt('fit', 'Эрүүл мэнддээ анхаарах', 'Get healthy', 'Урт насалж магадгүй.', 'You may live longer.'),
      opt('family', 'Гэр бүл, найзуудтайгаа илүү цаг', 'More time with family and friends', 'Харилцаа гүнзгийрнэ; ажилд бага цаг.', 'Deeper ties; less time for work.'),
      opt('steady', 'Байгаагаараа үргэлжлүүлэх', 'Keep things as they are', 'Тогтвортой.', 'Stable.'),
    ],
    apply: (s, _ctx, o, r) => {
      if (o === 'learn') { bump(s, r.pick(['tech', 'english', 'art', 'trade'] as SkillId[]), 10); s.happiness = clamp(s.happiness + 4); return ev('midlife45', b('Дахин оюутан шиг', 'A student again'), b('Орой бүр онлайн хичээл үзэж, залуу хамт суралцагчдаасаа ч хурдан урагшлав.', 'Every evening you took online classes, and outpaced classmates half your age.')) }
      if (o === 'fit') { s.health = clamp(s.health + 10); bump(s, 'sport', 6); return ev('midlife45', b('Эрүүл амьдрал', 'A healthier life'), b('Анхны 10 км гүйлтээ барианд хүргэхэд гэр бүл чинь туг барин хүлээж байв.', 'When you finished your first 10 km run, your family was waiting at the line with a banner.')) }
      if (o === 'family') { s.relationships = clamp(s.relationships + 10); s.career = clamp(s.career - 3); return ev('midlife45', b('Хамгийн чухал зүйл', 'What matters most'), b('Ням гараг бүр гэр бүлээрээ хамт хоол хийдэг уламжлал эхлүүлэв.', 'You started a Sunday tradition: the whole family cooking together.')) }
      return ev('midlife45', b('Тогтвортой', 'Steady'), b('Амьдрал чинь тайван, тогтвортой үргэлжиллээ.', 'Life carried on, calm and steady.'))
    },
  },
  {
    id: 'focus15',
    due: (s) => s.age === 15,
    title: () => b('15 нас: Юунд анхаарах вэ?', 'Age 15: What will you focus on?'),
    text: () => b('Дараагийн гурван жилд цагаа хамгийн их зориулах зүйлээ сонго.', 'Choose where most of your time goes for the next three years.'),
    options: () => [
      opt('study', 'Хичээлдээ илүү анхаарах', 'Study harder', 'Шалгалтад тустай, гэхдээ найз нөхөдтэйгээ бага цаг.', 'Helps exams; less time with friends.'),
      opt('tech', 'Програмчлал сурах', 'Learn programming', 'Ирээдүйд эрэлттэй ур чадвар, урт хугацаанд үр дүнгээ өгнө.', 'In-demand later; pays off slowly.'),
      opt('english', 'Англи хэлээ сайжруулах', 'Improve English', 'Гадаадад сурах, ажиллах боломж нээнэ.', 'Opens doors abroad.'),
      opt('sport', 'Спортод анхаарах', 'Focus on sports', 'Эрүүл мэнд, сэтгэл санаа сайжирна; бэртлийн эрсдэлтэй.', 'Better health and mood; risk of injury.'),
      opt('art', 'Урлагийн ур чадвар хөгжүүлэх', 'Develop an artistic skill', 'Сэтгэл ханамж өндөр, орлого тогтворгүй.', 'Fulfilling; income is uncertain.'),
      opt('trade', 'Гар урлалын мэргэжил сурч эхлэх', 'Start learning a trade', 'Эрт ажилд ороход тустай.', 'Helps you start work early.'),
    ],
    apply: (s, _ctx, o, r) => {
      s.focus = o as SkillId
      bump(s, o as SkillId, 12)
      if (o === 'study') s.relationships = clamp(s.relationships - 4)
      if (o === 'sport') {
        s.health = clamp(s.health + 4)
        if (r.chance(0.12)) {
          s.health = clamp(s.health - 8)
          return ev('focus15', b('Спортод анхаарсан', 'Focused on sports'), b('Бэлтгэлийн үеэр бэртэл авч, хэсэг хугацаанд завсарласан.', 'An injury in training meant a break for a while.'), [b('Спортод бэртлийн эрсдэл ~12% гэж загварчилсан.', 'Sport carries a modelled ~12% injury risk.')])
        }
      }
      if (o === 'art') s.happiness = clamp(s.happiness + 4)
      return ev('focus15', b('Анхаарлаа сонгосон', 'Chose a focus'), b('Чөлөөт цаг бүрээ үүнд зориулж эхлэв. Найзууд чинь "Чи ер нь унтдаг юм уу?" гэж тоглоом хийдэг болов.', 'Every free hour now goes into it. Your friends joke: "Do you ever sleep?"'))
    },
  },
  {
    id: 'after18',
    due: (s) => s.age === 18 && s.studying === 'school',
    title: () => b('18 нас: Цаашид юу хийх вэ?', 'Age 18: What happens next?'),
    text: (_s, ctx) =>
      isMongolia(ctx)
        ? b('Сургуулиа төгслөө. ЭЕШ өгч их сургуульд орох уу, багш болох уу, эсвэл өөр зам сонгох уу?', 'School is over. Take the ЭЕШ for university, train as a teacher, or choose another path?')
        : b('Сургуулиа төгслөө. Дараагийн алхмаа сонго.', 'School is over. Choose your next step.'),
    options: (_s, ctx) => [
      opt('university', isMongolia(ctx) ? 'ЭЕШ өгч их сургуульд орох' : 'Их сургуульд орох', isMongolia(ctx) ? 'Take the ЭЕШ and attend university' : 'Attend university', isMongolia(ctx) ? `${EXAM.threshold}+ оноо хэрэгтэй. Төлбөр, 4 жил орлогогүй; дараа нь олон сонголт.` : 'Сургалтын төлбөр, 4 жил орлогогүй; дараа нь илүү олон ажлын сонголт.', isMongolia(ctx) ? `Needs ${EXAM.threshold}+. Tuition, four years without income; more options after.` : 'Tuition and four years without income; more job options after.'),
      ...(isMongolia(ctx) ? [opt('teacher', 'Багшийн мэргэжлээр сурах', 'Train as a teacher', `${TEACHER_GRANT.minScore}+ оноотой бол төлбөргүй; төгсөөд 3–5 жил хөдөө ажиллана.`, `Free with ${TEACHER_GRANT.minScore}+; then 3–5 years in a rural school.`)] : []),
      opt('scholarship', 'Тэтгэлэгт (гадаад/дотоод) өрсөлдөх', 'Apply for scholarships', 'Тэнцвэл төлбөргүй; тэнцэхгүй бол энгийн элсэлтээр.', 'Free if you win; otherwise regular admission.'),
      opt('vocational', 'Мэргэжлийн сургуульд сурах', 'Learn a profession (vocational)', isMongolia(ctx) ? '2.5 жил, сар бүр тэтгэлэгтэй, хурдан ажилд орно.' : '2 жил, хямд, хурдан ажилд орно.', isMongolia(ctx) ? '2.5 years with a monthly stipend; work sooner.' : 'Two years, cheaper, faster to work.'),
      opt('job', 'Ажил хайх', 'Find a job', 'Шууд орлоготой, гэхдээ сонголт хязгаарлагдмал.', 'Income now; fewer options later.'),
      opt('business', 'Бизнес эхлүүлэх', 'Start a business', 'Өндөр эрсдэл, өндөр боломж.', 'High risk, high upside.'),
    ],
    apply: (s, ctx, o, r) => {
      s.studying = null
      s.livingWithParents = !(s.location.settlement === 'countryside' || s.location.settlement === 'soumCentre')
      const why: Bilingual[] = []
      if (o === 'scholarship') {
        const score = examScore(s, ctx, r)
        s.examScore = score
        // Scholarship chance from the score and English: MODEL ASSUMPTION.
        const p = clamp(0.08 + (score - 500) / 350 + (s.skills.english - 50) / 250, 0.03, 0.6)
        why.push(b(`${examName(ctx).mn}: ${score} оноо. Тэтгэлэг авах магадлал ойролцоогоор ${Math.round(p * 100)}%.`, `${examName(ctx).en}: ${score}. Scholarship chance about ${Math.round(p * 100)}%.`))
        if (score >= EXAM.threshold && r.chance(p)) {
          const abroad = r.chance(0.5)
          s.studying = abroad ? 'abroad' : 'university'
          s.studyYearsLeft = 4
          s.scholarship = true
          if (abroad) moveTo(s, ctx, 'abroad', r)
          else if (isMongolia(ctx) && s.location.settlement !== 'capital') moveTo(s, ctx, 'capital', r)
          s.happiness = clamp(s.happiness + 10)
          return ev('scholarship-won', b('Тэтгэлэг авлаа!', 'Won a scholarship!'), abroad ? b('Гадаадын их сургуульд бүрэн тэтгэлэгтэй суралцахаар явлаа.', 'Off to study abroad on a full scholarship.') : b('Сургалтын төлбөрийг бүрэн хариуцах тэтгэлэг авлаа.', 'A scholarship covers all tuition.'), why)
        }
        why.push(b('Тэтгэлэг аваагүй тул энгийн элсэлтээр оролдлоо.', 'No scholarship, so applied the regular way.'))
        if (score < EXAM.threshold) {
          s.retake = true
          s.happiness = clamp(s.happiness - 6)
          return ev('university-miss', b('Босго оноонд хүрсэнгүй', 'Missed the university threshold'), b(`Онооны хуудсан дээр ${score} гэж бичээстэй. Ирэх жил дахин оролдохоор шийдэв.`, `The score sheet said ${score}. You decided to try again next year.`), why)
        }
        s.studying = 'university'
        s.studyYearsLeft = 4
        if (isMongolia(ctx) && s.location.settlement !== 'capital' && r.chance(0.75)) moveTo(s, ctx, 'capital', r)
        return ev('university', b('Их сургуульд элслээ', 'Started university'), b('Тэтгэлэг олдоогүй ч оноо чинь хүрэлцэв. Анхны семестрийн төлбөрөө гэр бүлээрээ нийлж төлөв.', 'No scholarship, but the score was enough. The family pooled money for the first semester.'), why)
      }
      if (o === 'university' || o === 'teacher') return sitExam(s, ctx, r, why, false, o === 'teacher')
      if (o === 'vocational') return startVocational(s, ctx)
      if (o === 'business') return startBusiness(s, ctx, r, ctx.W * 4)
      return ev('job-hunt', b('Ажил хайж эхэллээ', 'Started looking for work'), b('Төгсөлтийн дараах өглөө ажлын зарын сайт нээж, анхны CV-гээ бичив.', 'The morning after graduation you opened the job sites and wrote your first CV.'))
    },
  },
  {
    id: 'retake19',
    due: (s) => s.age === 19 && !!s.retake && !s.studying,
    title: (_s, ctx) => b(`19 нас: ${examName(ctx).mn}-ийг дахин өгөх үү?`, `Age 19: Retake the ${examName(ctx).en}?`),
    text: (s) => b(`Өнгөрсөн жил ${s.examScore ?? ''} оноо авсан. Нэг жил бэлдээд дахин оролдох уу, эсвэл өөр замаар явах уу?`, `Last year you scored ${s.examScore ?? ''}. Prepare and try again, or take another road?`),
    options: (_s, ctx) => [
      opt('retake', 'Дахин шалгалт өгөх', 'Retake the exam', 'Бэлтгэсэн жил оноог ахиулж болно; баталгаагүй.', 'A year of preparation may lift the score; no guarantee.'),
      ...(isMongolia(ctx) ? [opt('teacher', 'Дахин өгч багшийн ангид орох', 'Retake and aim for teacher training', `${TEACHER_GRANT.minScore}+ бол төлбөргүй, дараа нь хөдөө ажиллана.`, `Free with ${TEACHER_GRANT.minScore}+, then rural service.`)] : []),
      opt('vocational', 'Мэргэжлийн сургуульд орох', 'Go to vocational school', 'Шалгалтгүй, хурдан мэргэжилтэй болно.', 'No exam; a trade sooner.'),
      opt('work', 'Ажлаа үргэлжлүүлэх', 'Keep working', 'Туршлага, орлого шууд.', 'Experience and income now.'),
    ],
    apply: (s, ctx, o, r) => {
      if (o === 'retake' || o === 'teacher') {
        s.livingWithParents = false
        return sitExam(s, ctx, r, [], true, o === 'teacher')
      }
      s.retake = false
      if (o === 'vocational') return startVocational(s, ctx)
      s.career = clamp(s.career + 3)
      return ev('retake-skip', b('Ажлын замаа сонгов', 'Chose the working road'), b('Шалгалтын номоо шүүгээнд хийгээд, ажлын гутлаа өмсөв. Зарим өдөр харамсдаг ч, ихэнх өдөр бахархдаг.', 'You put the exam books away and laced up your work boots. Some days you wonder; most days you’re proud.'))
    },
  },
  {
    id: 'firstSalary',
    due: (s, ctx) => s.everEmployed && !!s.job && !decided(ctx, 'firstSalary'),
    title: () => b('Анхны цалин', 'Your first salary'),
    text: (s) => {
      const occ = OCCUPATIONS.find((o) => o.id === s.job?.occupationId)
      return b(`Анхны цалингаа авлаа${occ ? ` (${occ.name.mn})` : ''}. Мөнгөө хэрхэн хуваарилах вэ? Энэ зуршил олон жил үргэлжилнэ.`, `Your first paycheck arrived${occ ? ` (${occ.name.en})` : ''}. How will you split it? This habit will stick for years.`)
    },
    options: () => [
      opt('save', 'Орлогын 30%-ийг хуримтлуулах', 'Save 30% of income', 'Одоо бага зарлага, ирээдүйд илүү аюулгүй.', 'Tighter now, safer later.'),
      opt('balanced', 'Тэнцвэртэй (10–15%)', 'Balanced (10–15%)', 'Амьдралаа ч, ирээдүйгээ ч бодно.', 'Some for now, some for later.'),
      opt('enjoy', 'Одоогоо амьдрах', 'Enjoy it now', 'Аз жаргал одоо, нөөц бага.', 'Happier now, little buffer.'),
      opt('parents', 'Эцэг эхдээ туслах', 'Support your parents', 'Гэр бүлийн харилцаа бэхжинэ, хуримтлал удаан.', 'Stronger family ties, slower savings.'),
    ],
    apply: (s, _ctx, o) => {
      s.saveRate = o === 'save' ? 0.3 : o === 'balanced' ? 0.13 : o === 'enjoy' ? 0.03 : 0.1
      if (o === 'enjoy') s.happiness = clamp(s.happiness + 5)
      if (o === 'parents') {
        s.supportingParents = true
        s.relationships = clamp(s.relationships + 6)
      }
      return ev('firstSalary', b('Анхны цалингаа хуваарилсан', 'Planned the first salary'), b('Анхны цалингаа гурав хуваав: гэр бүлдээ, өөртөө, хадгаламждаа. Энэ зуршил олон жил дагалдав.', 'You split your first pay three ways: family, yourself, savings. The habit stayed for years.'))
    },
  },
  {
    id: 'age22',
    due: (s) => s.age === 22,
    title: () => b('22 нас: Дараагийн алхам', 'Age 22: The next step'),
    text: () => b('Залуу насны том сонголт. Аль нь ч баталгаатай биш.', 'A big early-adult choice. None is guaranteed.'),
    options: (s, ctx) => [
      opt('work', isMongolia(ctx) ? 'Монголдоо ажиллах' : 'Эх орондоо ажиллах', isMongolia(ctx) ? 'Work in Mongolia' : 'Work at home', 'Тогтвортой, танил орчин.', 'Stable and familiar.'),
      opt('abroad', 'Гадаадад сурах', 'Study abroad', 'Үнэтэй, зээл авна. Хэл, туршлага, танил тал нэмэгдэнэ.', 'Costly (loans); language, experience, network.'),
      opt('business', 'Бизнес эхлүүлэх', 'Start a business', 'Эрсдэлтэй, бие даасан.', 'Risky and independent.'),
      ...(s.eduLevel >= 3 ? [opt('masters', 'Магистрт үргэлжлүүлэн сурах', 'Continue studying (master’s)', '2 жил орлого бага, дараа нь илүү өндөр ур чадвар.', 'Two lean years, deeper expertise after.')] : []),
      opt('move', s.location.settlement === 'capital' ? 'Өөр хот руу нүүх' : 'Нийслэл рүү нүүх', s.location.settlement === 'capital' ? 'Move to another city' : 'Move to the capital', 'Шинэ боломж, шинэ зардал, найзуудаасаа хол.', 'New chances, new costs, far from friends.'),
    ],
    apply: (s, ctx, o, r) => {
      if (o === 'abroad') {
        const p = clamp(0.1 + (s.skills.english - 50) / 200 + (s.education - 50) / 300, 0.03, 0.45)
        const scholarship = r.chance(p)
        moveTo(s, ctx, 'abroad', r)
        s.job = null
        s.studying = 'abroad'
        s.studyYearsLeft = 2
        if (!scholarship) s.debt += ctx.W * 18
        bump(s, 'english', 10)
        s.relationships = clamp(s.relationships - 6)
        return ev('study-abroad', b('Гадаадад сурахаар явлаа', 'Went abroad to study'), scholarship ? b('Тэтгэлэгтэй тул зардал бага.', 'A scholarship keeps costs low.') : b('Сургалтын төлбөрт зээл авсан.', 'Took a loan for tuition.'), [b(`Тэтгэлэгийн магадлал ~${Math.round(p * 100)}% байсан.`, `Scholarship chance was ~${Math.round(p * 100)}%.`)])
      }
      if (o === 'business') return startBusiness(s, ctx, r, ctx.W * 6)
      if (o === 'masters') {
        s.studying = 'masters'
        s.studyYearsLeft = 2
        s.job = null
        return ev('masters', b('Магистрт элслээ', 'Started a master’s'), b('Номын сангийн хамгийн булангийн ширээ чиний байнгын суудал болов.', 'The corner desk in the library became your permanent seat.'))
      }
      if (o === 'move') {
        moveTo(s, ctx, s.location.settlement === 'capital' ? 'city' : 'capital', r)
        s.job = null
        s.relationships = clamp(s.relationships - 5)
        return ev('move', b('Шинэ хот руу нүүлээ', 'Moved to a new city'), b(`Шинэ байршил: ${s.location.name.mn}.`, `A new life began in ${s.location.name.en}.`))
      }
      return ev('work-home', b('Эх орондоо ажиллахаар шийдлээ', 'Decided to build a career at home'), b('Ням гараг бүр ээжийндээ хоол идэж чаддаг амьдралыг сонгов.', 'You chose a life where Sunday dinner at your mother’s was always possible.'))
    },
  },
  {
    id: 'age25',
    due: (s) => s.age === 25,
    title: () => b('25 нас: Ирээдүйгээ хэрхэн бүтээх вэ?', 'Age 25: How will you build your future?'),
    text: () => b('Ажил, мөнгө, ур чадварын тэнцвэрээ сонго.', 'Choose your balance of work, money and skills.'),
    options: (s) => [
      opt('savings', 'Хуримтлал бий болгох', 'Build savings', 'Хуримтлалын хувь нэмэгдэнэ, зугаа цэнгэл багасна.', 'Higher saving rate, fewer treats.'),
      opt('career', 'Мэргэжлээ солих', 'Change careers', 'Шинэ салбарт тэгээс эхэлнэ. Удаан хугацаанд илүү тохирч магадгүй.', 'Start fresh in a new field.'),
      opt('business', s.business ? 'Бизнесээ өргөжүүлэх' : 'Хажуугийн бизнес эхлүүлэх', s.business ? 'Grow the business' : 'Start a side business', 'Илүү их цаг, илүү их эрсдэл.', 'More hours, more risk.'),
      opt('education', 'Нэмэлт боловсрол эзэмших', 'Pursue further education', 'Орлого түр буурна, ур чадвар нэмэгдэнэ.', 'Income dips; skills grow.'),
      opt('abroad', 'Гадаадад ажиллахаар явах', 'Move abroad', 'Өндөр цалин боломжтой, гэр бүлээсээ хол.', 'Higher pay possible; far from family.'),
    ],
    apply: (s, ctx, o, r) => {
      if (o === 'savings') {
        s.saveRate = Math.min(0.4, s.saveRate + 0.12)
        s.happiness = clamp(s.happiness - 2)
        return ev('age25', b('Хуримтлалдаа анхаарлаа', 'Focused on savings'), b('Утсандаа зардлын апп суулгаж, кофег гэртээ чанадаг болов. Жилийн эцэст хуримтлал чинь өөрийг чинь гайхшруулав.', 'You installed a budgeting app and started making coffee at home. By year’s end your savings surprised you.'))
      }
      if (o === 'career') {
        s.job = null
        s.career = clamp(s.career - 15)
        bump(s, r.pick(['tech', 'study', 'english', 'trade'] as SkillId[]), 10)
        return ev('career-change', b('Мэргэжлээ сольсон', 'Changed careers'), b('Шинэ газартаа хамгийн ахмад шинэхэн ажилтан нь болов. Эхэндээ хэцүү ч, өглөө бүр сэтгэл догдлон босдог болов.', 'You became the oldest new hire in a new field. Hard at first, but you started waking up excited again.'))
      }
      if (o === 'business') {
        if (s.business) {
          const add = Math.min(Math.max(0, s.cash), ctx.W * 6)
          s.cash -= add
          s.business.value += add * (0.6 + r.next())
          return ev('business-grow', b('Бизнесээ өргөжүүлсэн', 'Grew the business'), b('Хоёр дахь салбараа нээж, анхны ажилтнуудаа ажилд авав. Тэдний цалинг өгөх өдөр чи бахархаж бас түгшиж байлаа.', 'You opened a second location and hired your first staff. On their first payday you felt proud and nervous at once.'))
        }
        return startBusiness(s, ctx, r, ctx.W * 5)
      }
      if (o === 'education') {
        s.studying = s.eduLevel >= 3 ? 'masters' : 'university'
        s.studyYearsLeft = 2
        s.job = null
        return ev('further-ed', b('Дахин сургуульд орлоо', 'Went back to study'), b('Хүүхдүүдтэйгээ зэрэгцэн гэрийн даалгавар хийдэг болов.', 'Now you did homework at the same table as the younger generation.'))
      }
      // Where to go is its own choice, asked next.
      s.planAbroad = 'work'
      return ev('plan-abroad', b('Гадаадад ажиллахаар шийдэв', 'Decided to work abroad'), b('Шөнө орой хүртэл гадаадын ажлын зарууд уншиж, гэр бүлдээ хэлэх үгээ бэлдэв.', 'You read job listings abroad late into the night and rehearsed how to tell your family.'), [b('Гадаадад ажил олох нь хэл, боловсролоос хамаарна.', 'Finding work abroad depends on language and education.')])
    },
  },
  {
    id: 'destination',
    due: (s) => s.planAbroad === 'work',
    title: () => b('Хаашаа явах вэ?', 'Where will you go?'),
    text: () => b('Улс бүр өөр цалин, өөр хэл, өөр амьдрал. Цалингийн харьцаа нь нэг хүнд ногдох ДНБ-ээс тооцсон ойролцоо утга.', 'Each country means different pay, a different language, a different life. Pay is a rough ratio from GDP per person.'),
    options: destinationOptions,
    apply: applyDestination,
  },
  {
    id: 'returnHome',
    due: (s, ctx) => s.abroadSince !== undefined && !s.studying && s.location.countryIso !== ctx.home && s.age - s.abroadSince >= RETURN_QUESTION_AFTER,
    title: (s) => b(`${s.location.region ? `${s.location.region.mn} улсад` : 'Гадаадад'} ${RETURN_QUESTION_AFTER} жил боллоо`, `${RETURN_QUESTION_AFTER} years in ${s.location.region?.en ?? 'another country'}`),
    text: () => b('Энд үлдэх үү, эсвэл эх орондоо буцах уу?', 'Stay for good, or go back home?'),
    options: returnOptions,
    apply: applyReturn,
  },
  {
    id: 'age35',
    due: (s) => s.age === 35,
    title: () => b('35 нас: Юунд хөрөнгө оруулах вэ?', 'Age 35: Where will you invest your life?'),
    text: () => b('Мөнгө, цаг, эрч хүч хязгаартай. Нэгийг нь сонго.', 'Money, time and energy are limited. Pick one.'),
    options: (s) => [
      opt('property', 'Орон сууц худалдаж авах', 'Buy property', 'Ипотекийн зээл, түрээсгүй амьдрал.', 'A mortgage; no more rent.'),
      opt('family', s.children ? 'Дахин хүүхэдтэй болох' : 'Гэр бүл болох', s.children ? 'Have another child' : 'Start a family', 'Аз жаргал, зардал, цаг.', 'Joy, costs and time.'),
      opt('invest', 'Хөрөнгө оруулах', 'Invest', 'Өгөөж баталгаагүй, урт хугацаанд өсөх боломжтой.', 'Returns uncertain; may grow long-term.'),
      opt('business', s.business ? 'Бизнесээ хөгжүүлэх' : 'Бизнес байгуулах', s.business ? 'Build the business' : 'Build a business', 'Бие даасан байдал, эрсдэл.', 'Independence and risk.'),
      opt('lifestyle', 'Амьдралын хэв маягаа өөрчлөх', 'Change lifestyle', 'Эрүүл мэнд, амралт; орлого бага зэрэг буурна.', 'Health and rest; slightly less income.'),
    ],
    apply: (s, ctx, o, r) => {
      if (o === 'property') {
        const price = homePrice(s, ctx)
        const down = Math.min(Math.max(0, s.cash), price * 0.3)
        s.cash -= down
        s.debt += price - down
        s.property += price
        s.happiness = clamp(s.happiness + 5)
        return ev('property', b('Орон сууцтай боллоо', 'Bought a home'), b('Шинэ байрныхаа түлхүүрийг гартаа авахад гар чинь чичрэв. Анхны шөнө хоосон шалан дээр гэр бүлээрээ хоол идэв.', 'Your hands shook as you took the keys. The first night, the family ate dinner on the empty floor.'), [ubHome(s) ? b(`Улаанбаатарын шинэ орон сууцны 1 м² ${(MN_ECONOMY.ubApartmentPricePerM2.value / 1e6).toFixed(2)} сая ₮ (Монголбанк, ҮСХ, 2026 оны 2-р сар); ${UB_HOME_M2} м² байр гэж тооцсон.`, `A new Ulaanbaatar apartment costs ₮${(MN_ECONOMY.ubApartmentPricePerM2.value / 1e6).toFixed(2)}M per m² (Mongol Bank and NSO, Feb 2026); a ${UB_HOME_M2} m² home is assumed.`) : b('Үнэ нь орон нутгийн дундаж цалингийн 40–60 сартай тэнцүү гэж загварчилсан.', 'Price modelled at 40–60 months of the local average wage.')])
      }
      if (o === 'family') {
        if (!s.partner) s.partner = r.chance(0.6)
        if (s.partner && r.chance(0.7)) {
          s.married = true
          s.children++
          s.happiness = clamp(s.happiness + 8)
          return ev('child', b('Хүүхэдтэй боллоо', 'Had a child'), b('Гэрт бяцхан дуу хоолой нэмэгдэж, шөнийн нойр түүхэнд үлдэв.', 'A tiny new voice joined the home, and full nights of sleep became history.'))
        }
        return ev('family-wait', b('Гэр бүл болохыг хүсэв', 'Hoped to start a family'), b('Амьдрал үргэлж төлөвлөгөөгөөр явдаггүй. Хүлээлт үргэлжилж байна.', 'Life doesn’t always follow plans. The wait continues.'))
      }
      if (o === 'invest') {
        s.riskShare = Math.min(0.8, s.riskShare + 0.35)
        const move = Math.max(0, s.cash) * 0.6
        s.cash -= move
        s.investments += move
        return ev('invest', b('Хөрөнгө оруулалт хийлээ', 'Started investing'), b('Хуримтлалынхаа нэг хэсгийг эрсдэлтэй хөрөнгөд оруулсан. Өгөөж баталгаагүй.', 'Put part of savings into risky assets. Returns are not guaranteed.'))
      }
      if (o === 'business') {
        if (s.business) {
          s.business.value *= 1 + r.normal(0.2, 0.3)
          s.health = clamp(s.health - 3)
          return ev('business-grow', b('Бизнесдээ бүх хүчээ зориулав', 'Went all-in on the business'), b('Оффис дээр хонох нь энгийн зүйл болов. Бизнес өсч байсан ч ядаргаа ч бас өсөв.', 'Sleeping at the office became normal. The business grew, and so did the exhaustion.'))
        }
        return startBusiness(s, ctx, r, ctx.W * 8)
      }
      s.health = clamp(s.health + 8)
      s.happiness = clamp(s.happiness + 6)
      s.career = clamp(s.career - 5)
      return ev('lifestyle', b('Амьдралын хэв маягаа өөрчиллөө', 'Changed lifestyle'), b('Утсаа оройн 9 цагаас хойш унтраадаг болов. Хүүхдүүд чинь чамтай илүү их ярьдаг болжээ.', 'You started switching off your phone after 9 pm. Your family began talking to you more.'))
    },
  },
  {
    // v8: a child got into university; who pays the tuition is the parent's call.
    id: 'childUni',
    due: (s, ctx) => rulesV8(ctx) && s.kin.kids.some((k) => k.alive && k.child?.studyLeft === 4 && !k.child.uniPaid),
    title: (s) => b(`${uniKid(s)?.name} их сургуульд тэнцлээ`, `${uniKid(s)?.name} got into university`),
    text: (s, ctx) => b(`Сургалтын төлбөр жилд ойролцоогоор ${Math.round(UNI_FEE * 12 * 10) / 10} сарын дундаж цалинтай тэнцэнэ. Хуримтлал чинь ${Math.max(0, Math.round((s.cash + s.investments) / ctx.W))} сарын цалинтай тэнцэнэ.`, `Tuition is about ${Math.round(UNI_FEE * 12 * 10) / 10} months of the average wage a year. Your savings equal ${Math.max(0, Math.round((s.cash + s.investments) / ctx.W))} months of it.`),
    options: () => [
      opt('full', 'Бүрэн төлнө', 'Pay it all', 'Хүүхэд чинь хичээлдээ төвлөрнө; 4 жил зардал нэмэгдэнэ.', 'They can focus on studying; four years of costs.'),
      opt('half', 'Хагасыг нь төлнө', 'Pay half', 'Үлдсэнийг нь өөрөө ажиллаж олно.', 'They work part-time for the rest.'),
      opt('self', 'Өөрөө зохицуулна', 'They manage on their own', 'Зээл, тэтгэлэг, ажил. Сургуулиа орхих эрсдэл бий.', 'Loans, grants, work. A risk of dropping out.'),
    ],
    apply: (s, _ctx, o) => {
      const k = uniKid(s)!
      const c = k.child!
      c.uniPaid = o as 'full' | 'half' | 'self'
      c.bond = Math.round(clamp(c.bond + (o === 'full' ? 6 : o === 'half' ? 2 : -3)))
      return { ...ev('child-uni', b(`${k.name} оюутан боллоо`, `${k.name} became a student`), o === 'full' ? b('Сургалтын төлбөрийг нь бүрэн төлөхөөр шийдэв. Анхны өдөр нь чи хотхоны хаалган дээр хүргэж өгөв.', 'You decided to pay all the tuition. On the first day you walked them to the campus gate.') : o === 'half' ? b('Төлбөрийн хагасыг чи, үлдсэнийг нь хүүхэд чинь оройн ажлаар олохоор тохирлоо.', 'You agreed to pay half; they would earn the rest with an evening job.') : b('Хүүхэд чинь оюутны зээл аваад, амралтын өдрүүдэд ажиллаж эхлэв.', 'They took a student loan and started working weekends.'), [b('Өөрөө төлж сурвал сургуулиа орхих магадлал жилд ~6% (загварын таамаг).', 'Paying their own way, the chance of dropping out is ~6% a year (model assumption).')]), category: 'family' }
    },
  },
  {
    // v7: a business idea, only when there is a job to leave and savings to start with.
    id: 'startBiz',
    due: (s, ctx) => rulesV7(ctx) && !!s.job && !s.business && !s.retired && s.age >= 25 && s.age <= 55 && s.cash + s.investments >= ctx.W * 3 &&
      roll(ctx, 'startBiz', s.age).chance(clamp(0.035 + tz(ctx.ch.personality, 'openness') * 0.01, 0.01, 0.07)),
    title: () => b('Өөрийн бизнес эхлүүлэх үү?', 'Start a business of your own?'),
    text: (s, ctx) => b(`Нэг найз чинь хамтдаа бизнес эхлүүлэхийг санал болгов. Хуримтлал чинь ${Math.round((s.cash + s.investments) / ctx.W)} сарын дундаж цалинтай тэнцэнэ; дутууг нь зээлээр.`, `A friend suggests starting a business together. Your savings equal ${Math.round((s.cash + s.investments) / ctx.W)} months of the average wage; a loan would cover the rest.`),
    options: (_s, ctx) => {
      const r = roll(ctx, 'startBiz-kinds', 0)
      const kinds = r.shuffle(BUSINESSES.filter((x) => !x.mongoliaOnly || isMongolia(ctx))).slice(0, 2)
      return [
        ...kinds.map((k) => opt(k.kind, k.name.mn, k.name.en, `Эхлэх хөрөнгө ~${k.capital} сарын цалин. Ажлаасаа гарна; амжилт баталгаагүй.`, `Start-up capital ~${k.capital} months of wages. You leave your job; success is not guaranteed.`)),
        opt('notNow', 'Одоо биш, ажлаа хийнэ', 'Not now, keep the job', 'Тогтвортой цалин.', 'A steady wage.'),
      ]
    },
    apply: (s, ctx, o, r) => {
      if (o === 'notNow') return ev('biz-no', b('Ажлаа үргэлжлүүлэв', 'Kept the job'), b('Санааг нь сонирхолтой гэж бодсон ч тогтвортой цалингаа сонгов.', 'The idea was tempting, but you chose the steady wage.'))
      const t = businessType(o as BusinessKind)
      return startBusiness(s, ctx, r, ctx.W * t.capital, t.kind)
    },
  },
  {
    id: 'jobOffer',
    due: (s, ctx) => !!s.job && s.age >= 23 && s.age <= 55 && !s.retired && roll(ctx, 'jobOffer', s.age).chance(0.07),
    title: () => b('Гэнэтийн ажлын санал', 'An unexpected job offer'),
    text: () => b('Өөр хотод илүү өндөр цалинтай ажлын санал ирлээ.', 'A better-paid offer arrived, in another city.'),
    options: () => [
      opt('accept', 'Зөвшөөрөх', 'Accept', 'Цалин нэмэгдэнэ, нүүх шаардлагатай.', 'Higher pay; you must move.'),
      opt('decline', 'Татгалзах', 'Decline', 'Тогтвортой амьдрал, ойр дотныхон хажууд.', 'Stability and people you love.'),
    ],
    apply: (s, ctx, o, r) => {
      if (o === 'accept') {
        moveTo(s, ctx, s.location.settlement === 'capital' ? 'city' : 'capital', r)
        if (rulesV7(ctx)) changeEmployer(s, ctx, r, 0.15 + r.next() * 0.1)
        else s.earningsFactor *= 1.12
        s.career = clamp(s.career + 6)
        s.relationships = clamp(s.relationships - 5)
        return ev('job-offer-yes', b('Шинэ ажилд орлоо', 'Took the new job'), b('Ачаагаа баглаад шинэ хот руу нүүв. Шинэ ажлын өрөөний цонхноос харагдах үзэмж чамд таалагдав.', 'You packed up and moved to a new city. You liked the view from your new office window.'))
      }
      s.happiness = clamp(s.happiness + 2)
      return ev('job-offer-no', b('Саналаас татгалзлаа', 'Turned down the offer'), b('"Баярлалаа, гэхдээ үгүй" гэж хариулав. Тэр орой гэр бүлээрээ гэртээ үлдсэндээ баярлав.', '"Thank you, but no." That evening, at home with your family, you were glad you stayed.'))
    },
  },
  {
    id: 'familyEmergency',
    due: (s, ctx) => s.age >= 28 && s.age <= 60 && roll(ctx, 'familyEmergency', s.age).chance(0.04),
    title: () => b('Гэр бүлийн яаралтай байдал', 'A family emergency'),
    text: () => b('Ойрын хамаатан чинь өвчтэй болж эмчилгээ, асаргаа хэрэгтэй боллоо.', 'A close relative fell ill and needs treatment and care.'),
    options: () => [
      opt('money', 'Эмчилгээний зардлыг төлөх', 'Pay for treatment', 'Хуримтлал буурна.', 'Savings drop.'),
      opt('time', 'Ажлаасаа чөлөө авч асрах', 'Take time off to care', 'Карьер, орлого түр буурна.', 'Career and income dip.'),
      opt('little', 'Чадах чинээгээрээ туслах', 'Help a little, as you can', 'Санхүү хэвээр, сэтгэлд хүнд.', 'Finances intact; emotionally hard.'),
    ],
    apply: (s, ctx, o) => {
      if (o === 'money') {
        s.cash -= ctx.W * 6
        s.relationships = clamp(s.relationships + 8)
      } else if (o === 'time') {
        s.career = clamp(s.career - 8)
        cutPay(s, 0.7)
        s.relationships = clamp(s.relationships + 10)
      } else {
        s.happiness = clamp(s.happiness - 6)
      }
      return { ...ev('familyEmergency', b('Гэр бүлдээ тусалсан', 'Helped the family'), b('Эмнэлгийн коридорт олон шөнө өнгөрөв. Хэцүү үе байсан ч гэр бүл чинь хамтдаа давлаа.', 'Many nights went by in hospital corridors. It was hard, but the family got through it together.')), category: 'family' }
    },
  },
  {
    id: 'retire',
    due: (s) => s.age === 60 && !s.retired && (!!s.job || !!s.business),
    title: () => b('60 нас: Тэтгэвэрт гарах уу?', 'Age 60: Retire now?'),
    text: () => b('Тэтгэвэрт гарах эсвэл хэдэн жил үргэлжлүүлэн ажиллах.', 'Retire, or work a few more years.'),
    options: () => [
      opt('retire', 'Тэтгэвэрт гарах', 'Retire', 'Тэтгэвэр бага ч чөлөөт цаг их.', 'Smaller income, more free time.'),
      opt('work', '65 хүртэл ажиллах', 'Work until 65', 'Орлого үргэлжилнэ, ядаргаа нэмэгдэнэ.', 'Income continues; more fatigue.'),
    ],
    apply: (s, _ctx, o) => {
      if (o === 'retire') {
        s.retired = true
        s.job = null
        s.happiness = clamp(s.happiness + 5)
        return { ...ev('retire', b('Тэтгэвэрт гарлаа', 'Retired'), b('Сүүлийн ажлын өдөр хамт олон чинь бялуу барьж ирэв. Маргааш өглөө нь сэрүүлэг дуугарсангүй.', 'On your last working day colleagues brought a cake. The next morning, no alarm rang.')), category: 'milestone' }
      }
      return ev('keep-working', b('Ажлаа үргэлжлүүлэв', 'Kept working'), b('"Би одоохондоо ядраагүй" гэж даргадаа хэлэв. Залуу хамт олон чинь чамаас зөвлөгөө авах дуртай.', '"I’m not tired yet," you told your boss. The younger staff love asking you for advice.'))
    },
  },
  // ——— Dating (engine v13): looking for someone, and the one-year question ———
  ...DATING,
  // ——— Dialogue scenes (engine v10): asked after the year's other decisions ———
  ...TALKS,
]

export const decisionById = (id: string) => {
  const d = DECISIONS.find((x) => x.id === id)
  if (!d) throw new Error(`Unknown decision ${id}`)
  return d
}

export { wageAt }
