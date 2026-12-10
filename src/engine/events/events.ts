import { medicalBill } from '../finance/budget'
import { PERSONALITY_EFFECTS as PE, tz } from '../character/personality'
import { COUNTRIES } from '../../data/countries/countries'
import { vary } from '../simulation/texts'
import { familyNames, freshName, nameFor, type Kin } from '../family/kin'
import { economyYear } from '../finance/economy'
import { clamp } from '../probability/math'
import { b, isMongolia, type Ctx, rulesV7, rulesV8, rulesV13 } from '../simulation/context'
import { Rng } from '../rng/rng'
import { divorceChance, newChild, newPartner } from '../family/children'
import type { Bilingual, EventRecord, LifeState } from '../types'

/**
 * Random life events. `p` returns this year's probability given the state (age-appropriate,
 * place-aware); `apply` changes the state and explains why it could happen.
 * Probabilities are MODEL ASSUMPTIONS tuned for plausibility, not measured rates.
 * Each event has several written variants so lives read differently; the variant is chosen
 * by the same seeded stream, so replays stay exact. Hard moments are told gently.
 */
export interface EventDef {
  id: string
  category: EventRecord['category']
  p(s: LifeState, ctx: Ctx): number
  apply(s: LifeState, ctx: Ctx, r: Rng): Omit<EventRecord, 'id' | 'category'>
  severe?: boolean
}

const rural = (s: LifeState) => s.location.settlement === 'countryside' || s.location.settlement === 'soumCentre' || s.location.settlement === 'rural'
const reason = (mn: string, en: string): Bilingual => ({ mn, en })
const he = (s: LifeState) => s.kin.partner?.role === 'partner' ? s.kin.partner.name : ''
const city = (s: LifeState) => s.location.name
/** Last year's economy, so news events fire when a downturn or boom begins, not every year of it. */
const prev = (s: LifeState, ctx: Ctx) => economyYear(ctx.seed, s.location.countryIso, s.year - 1)

export const EVENTS: EventDef[] = [
  // ——— Early childhood ———
  {
    id: 'early-memory', category: 'lifestyle', p: (s) => (s.age >= 2 && s.age <= 5 ? 0.35 : 0),
    apply: (s, ctx, r) => {
      s.happiness = clamp(s.happiness + 2)
      const mn = isMongolia(ctx)
      const t = mn
        ? vary(r, [
            ['Цагаан сараар өвөө чинь чамайг өвөр дээрээ суулгаж, анхны ханцуйгаа золгуулсан. Халаасанд чинь шинэхэн мөнгө шургуулав.', 'At Tsagaan Sar your grandfather sat you on his lap for your first proper greeting, and slipped a crisp new banknote into your pocket.'],
            ['Анхны цасан дээр гараад, гутлынхаа мөрийг хараад удаан инээлээ.', 'You ran out into the first snow and laughed for ages at your own footprints.'],
            ['Наадмын өдөр аав чинь чамайг мөрөн дээрээ суулгаж, бөхийн барилдааныг харуулав.', 'On Naadam day your father lifted you onto his shoulders to watch the wrestling.'],
            ['Ээжийн чинь хийсэн бууз хамгийн амттай гэж бүх хүнд зарлав.', 'You announced to everyone that your mother’s buuz were the best in the world.'],
          ])
        : vary(r, [
            ['Анхны төрсөн өдрийн бялуун дээрх лааг үлээх гэж оролдоод нүүрээ цөцгийд будлаа.', 'You tried to blow out your birthday candles and ended up with cream all over your face.'],
            ['Анх удаа унадаг дугуй унаж, хоёр метр яваад унасан ч дахин суув.', 'You rode a bicycle for the first time, fell after two metres, and climbed straight back on.'],
            ['Борооны шалбааг болгоноор үсэрч, гэртээ шал норгоод ирэв.', 'You jumped in every puddle on the way home and came back soaked to the knees.'],
          ])
      return { title: b('Бага насны дурсамж', 'An early memory'), text: t, why: [] }
    },
  },
  // ——— Childhood ———
  {
    id: 'best-friend', category: 'lifestyle', p: (s) => (s.age >= 5 && s.age <= 12 ? 0.12 : 0),
    apply: (s, _ctx, r) => {
      s.relationships = clamp(s.relationships + 6); s.happiness = clamp(s.happiness + 3)
      const f = s.kin.friend
      return { title: b('Дотны найзтай боллоо', 'Made a best friend'), text: vary(r, [
        [`Ангийн ${f} чамд үдийн хоолоо хуваан өгснөөс хойш та хоёр салшгүй болов.`, `${f} from your class shared their lunch with you one day, and after that you were inseparable.`],
        [`${f} бид хоёр завсарлагаар шагай харваж, хичээлдээ хоцрохоо шахав.`, `You and ${f} played knucklebones every break and nearly missed class more than once.`],
        [`${f} чиний хажуугийн ширээнд суудаг байв. Нэг жилийн дараа та хоёр нууц хэлтэй болсон.`, `${f} sat at the next desk. A year later the two of you had invented your own secret language.`],
      ]), why: [reason('Энэ насны хүүхдүүдэд түгээмэл.', 'Common at this age.')] }
    },
  },
  {
    id: 'grandparents-summer', category: 'family', p: (s, ctx) => (isMongolia(ctx) && s.age >= 5 && s.age <= 13 && !rural(s) && s.kin.grandparents.some((g) => g.alive) ? 0.2 : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness + 4); s.health = clamp(s.health + 2)
      const g = s.kin.grandparents.find((x) => x.alive)!
      const gw = g.role === 'grandmother' ? 'эмээ' : 'өвөө'
      const gwWith = g.role === 'grandmother' ? 'эмээтэйгээ' : 'өвөөтэйгөө'
      return { title: b('Зуныг хөдөө өнгөрүүлэв', 'A summer in the countryside'), text: vary(r, [
        [`Зуныг хөдөө ${gwWith} өнгөрүүлэв. Өглөө бүр хурга хариулж, оройдоо гал дээр шарсан хорхог идлээ.`, `You spent the summer at your ${g.role} ${g.name}’s ger. Mornings herding lambs, evenings eating khorkhog by the fire.`],
        [`${cap(gw)} чинь чамайг морь унуулж сургав. Эхний өдөр гурван удаа унасан ч зуны эцэст давхидаг болов.`, `Your ${g.role} taught you to ride. You fell off three times on day one, and by August you were galloping.`],
        [`Шөнө ${gw} чинь одод заан, долоон бурханы домгийг ярьж өгөв.`, `At night your ${g.role} pointed at the stars and told you the legend of the Seven Old Men.`],
      ]), why: [reason('Хотын олон хүүхэд зунаа хөдөө өнгөрүүлдэг.', 'Many city children spend summers in the countryside.')] }
    },
  },
  {
    id: 'naadam-race', category: 'lifestyle', p: (s, ctx) => (isMongolia(ctx) && rural(s) && s.age >= 7 && s.age <= 12 ? 0.08 : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness + 6); s.skills.sport = clamp(s.skills.sport + 4)
      return { title: b('Наадмын уралдаанд морь унав', 'Rode in a Naadam horse race'), text: vary(r, [
        ['Сумын наадамд 25 км давхиж, айргийн тавд орлоо. Магтаалч чиний морийг шүлгээр магтав.', 'You rode 25 km in the soum Naadam and finished in the top five. The praise-singer recited a poem for your horse.'],
        ['Уралдааны өглөө хүйтэн байсан ч чи "гий-гоо" хашгиран барианд хүрэв. Ам бүл чинь бахархан угтлаа.', 'The race morning was freezing, but you crossed the line shouting "giingoo". Your family came running to meet you.'],
      ]), why: [reason('Хөдөөгийн хүүхдүүд наадмын уралдаанд оролцох нь түгээмэл.', 'Common for rural children.')] }
    },
  },
  {
    id: 'child-illness', category: 'health', p: (s, ctx) => (s.age >= 1 && s.age <= 10 ? 0.05 * (1.4 - ctx.ch.environment.healthcareAccess / 100) : 0),
    apply: (s, ctx, r) => {
      s.health = clamp(s.health - 6 + ctx.ch.environment.healthcareAccess / 25)
      return { title: b('Хүнд ханиад хүрэв', 'A bad bout of illness'), text: vary(r, [
        ['Өндөр халуурч, ээж чинь гурван шөнө унтаагүй чиний хажууд суув. Хоёр долоо хоногийн дараа эдгэрлээ.', 'You ran a high fever and your mother sat up with you three nights in a row. Two weeks later you were well again.'],
        ['Уушгины хатгалгаагаар эмнэлэгт хэвтэв. Сувилагч эгч чамд жаахан баавгай бэлэглэсэн.', 'You spent a week in hospital with pneumonia. A nurse gave you a little teddy bear.'],
      ]), why: [reason('Эрүүл мэндийн үйлчилгээний хүртээмж эдгэрэлтэд нөлөөлнө.', 'Healthcare access affects recovery.')] }
    },
  },
  {
    id: 'smog-winter', category: 'health', p: (s, ctx) => (isMongolia(ctx) && s.location.settlement === 'capital' && s.age >= 1 && s.age <= 12 ? 0.1 : 0),
    apply: (s, _ctx, r) => {
      s.health = clamp(s.health - 2)
      return { title: b('Утаатай өвөл', 'A smoggy winter'), text: vary(r, [
        ['Өвлийн утаа хотыг бүрхэж, чи бараг сар ханиалгалаа. Ээж чинь гэрээ агаар цэвэршүүлэгчтэй болгохоор мөнгө хуримтлуулж эхлэв.', 'Winter smog smothered the city and you coughed for almost a month. Your mother started saving for an air purifier.'],
        ['Утаанаас болж сургууль хэд хоног хаагдав. Чи гэртээ цонхоор саарал тэнгэрийг ширтэн суулаа.', 'Schools closed for a few days because of the smog. You watched the grey sky from the window.'],
      ]), why: [reason('Улаанбаатарын өвлийн агаарын бохирдол хүүхдийн амьсгалын замын өвчинтэй холбоотой.', 'Ulaanbaatar’s winter air pollution is linked to children’s respiratory illness.')] }
    },
  },
  {
    id: 'inspiring-teacher', category: 'education', p: (s) => (s.age >= 9 && s.age <= 17 && s.studying === 'school' ? 0.05 : 0),
    apply: (s, _ctx, r) => {
      s.skills.study = clamp(s.skills.study + 5); s.education = clamp(s.education + 3); s.happiness = clamp(s.happiness + 2)
      return { title: b('Онцгой багш', 'A teacher who believed in you'), text: vary(r, [
        ['Шинэ багш чиний дэвтэрт "Чи үүнийг чадна" гэж улаан бэхээр бичжээ. Тэр мөчөөс хичээл өөр санагдаж эхлэв.', 'A new teacher wrote "You can do this" in red ink in your notebook. From then on, school felt different.'],
        ['Математикийн багш чинь хичээлийн дараа үлдэж, чамд бодлого тайлбарлаж өгдөг болов.', 'Your maths teacher started staying after class to go through problems with you.'],
      ]), why: [reason('Сайн багш хүүхдийн сурлагад урт хугацаанд нөлөөлдөг.', 'A good teacher has lasting effects on learning.')] }
    },
  },
  {
    id: 'bullied', category: 'lifestyle', p: (s) => (s.age >= 8 && s.age <= 15 ? 0.03 : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness - 6); s.relationships = clamp(s.relationships - 2)
      return { title: b('Хэцүү үе сургууль дээр', 'A hard time at school'), text: vary(r, [
        [`Ангийн хэдэн хүүхэд чамайг шоолдог болов. ${s.kin.friend} чиний талд зогсож, ангийн багшид хэлэхэд тусалсан.`, `A few classmates started picking on you. ${s.kin.friend} stood by you and helped you tell your teacher.`],
        ['Онлайн группт чиний тухай муу юм бичжээ. Чи ээждээ хэлж, хамтдаа сургуульд хандлаа. Аажмаар намжив.', 'Someone posted mean things about you in an online group chat. You told your mother and together you went to the school. Slowly it stopped.'],
      ]), why: [reason('Ийм зүйл тохиолдвол итгэдэг насанд хүрэгчдээ хэлэх нь чухал.', 'If this happens, telling a trusted adult matters.')] }
    },
  },
  {
    id: 'broken-arm', category: 'health', p: (s) => (s.age >= 6 && s.age <= 16 ? 0.03 : 0),
    apply: (s, _ctx, r) => {
      s.health = clamp(s.health - 3)
      return { title: b('Гар хугарав', 'A broken arm'), text: vary(r, [
        ['Мөсөн гулгуур дээрээс унаж гараа хугалав. Гипсэн дээр чинь бүх анги нэрээ бичиж өгсөн.', 'You slipped on the ice slide and broke your arm. The whole class signed your cast.'],
        ['Модонд авирч байгаад унав. Зургаан долоо хоног нэг гараараа бичиж сурлаа.', 'You fell out of a tree and spent six weeks learning to write with your other hand.'],
      ]), why: [] }
    },
  },
  {
    id: 'olympiad', category: 'education', p: (s) => (s.age >= 10 && s.age <= 17 && s.skills.study > 55 ? 0.07 : 0),
    apply: (s, _ctx, r) => {
      s.education = clamp(s.education + 4); s.skills.study = clamp(s.skills.study + 4); s.happiness = clamp(s.happiness + 4)
      return { title: b('Олимпиадад медаль авав', 'Won an olympiad medal'), text: vary(r, [
        ['Олимпиадын сүүлийн бодлогыг хугацаа дуусахаас хоёр минутын өмнө бодож, хүрэл медаль авлаа.', 'You cracked the last olympiad problem two minutes before time ran out and took bronze.'],
        ['Нэрээ шагналтнуудын жагсаалтаас олоод итгэж ядан гурав дахин уншив. Сургуулийн самбарт зураг чинь өлгөгдлөө.', 'You read your name on the winners’ list three times to be sure. Your photo went up on the school board.'],
      ]), why: [reason('Сурлагын өндөр түвшинтэй сурагчдад тохиолдоно.', 'Happens to strong students.')] }
    },
  },
  {
    id: 'parent-job-loss', category: 'family', severe: true, p: (s, ctx) => (s.age < 18 && s.livingWithParents ? (ctx.econ.recession ? 0.12 : 0.03) : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness - 5)
      const k = s.kin.father?.alive && !s.kin.parentsSplit && r.chance(0.5) ? s.kin.father : s.kin.mother
      const w = k.role === 'father' ? b('Аав', 'Your father') : b('Ээж', 'Your mother')
      return { title: b('Эцэг эхийн нэг нь ажилгүй болов', 'A parent lost their job'), text: vary(r, [
        [`${w.mn} чинь ажилгүй болов. Оройн хоолон дээр хэн ч их юм ярьсангүй. Чи шинэ гутал гуйхаа больсон.`, `${w.en} lost ${k.role === 'father' ? 'his' : 'her'} job. Nobody said much at dinner, and you stopped asking for new shoes.`],
        [`${w.mn} чинь ажлаасаа гарч, шөнө такси барьж эхлэв. Гэр бүл хэдэн сар хэмнэлттэй амьдарлаа.`, `${w.en} was let go and started driving a taxi at night. The family tightened its belt for months.`],
      ]), why: [reason('Эдийн засгийн уналтын жилд эрсдэл өндөр.', 'Risk is higher in recession years.')] }
    },
  },
  {
    id: 'school-move', category: 'education', p: (s) => (s.age >= 7 && s.age <= 16 ? 0.03 : 0),
    apply: (s, _ctx, r) => {
      s.relationships = clamp(s.relationships - 3)
      return { title: b('Сургуулиа солив', 'Changed schools'), text: vary(r, [
        ['Шинэ сургуулийн эхний өдөр хэнийг ч танихгүй, ганцаараа үдийн хоолоо идэв. Хоёр долоо хоногийн дараа шинэ найзтай болсон.', 'First day at the new school you knew no one and ate lunch alone. Two weeks later you had a new friend.'],
        ['Гэр бүл чинь нүүж, чи шинэ ангид орлоо. Хуучин найзуудтайгаа утсаар чатлах нь цөөрсөөр...', 'The family moved and you joined a new class. The chats with old friends slowly grew quieter.'],
      ]), why: [reason('Гэр бүл нүүх, сургуулийн байршил өөрчлөгдөх үед.', 'Happens when families move.')] }
    },
  },
  // ——— Teen ———
  {
    id: 'part-time', category: 'career', p: (s) => (s.age >= 15 && s.age <= 18 ? 0.12 : 0),
    apply: (s, ctx, r) => {
      s.skills.trade = clamp(s.skills.trade + 3)
      return { title: b('Зун цагийн ажил хийв', 'A summer job'), text: isMongolia(ctx) ? vary(r, [
        ['Зун нь кафед аяга таваг угааж, анхны цалингаараа ээждээ ороолт авч өгөв.', 'You washed dishes at a café all summer and bought your mother a scarf with your first pay.'],
        ['Худалдааны төвд хувцас өлгөж, хүмүүстэй ярилцаж сурав. Хөл чинь өдөр бүр өвдөж байсан ч бахархалтай байлаа.', 'You folded clothes in a shopping mall and learned to talk to strangers. Your feet ached every day, but you were proud.'],
      ]) : vary(r, [
        ['You delivered food all summer and learned every shortcut in town.', 'You delivered food all summer and learned every shortcut in town.'],
        ['Зун нь дэлгүүрт касс барьж, анхны цалингаа гэр бүлдээ зориулав.', 'You worked the till at a shop all summer and spent your first pay on a family dinner.'],
      ]), why: [reason('Өсвөр насныханд түгээмэл.', 'Common for teenagers.')] }
    },
  },
  {
    id: 'coding-project', category: 'education', p: (s) => (s.age >= 14 && s.age <= 25 && s.skills.tech > 60 ? 0.1 : 0),
    apply: (s, _ctx, r) => {
      s.skills.tech = clamp(s.skills.tech + 6)
      return { title: b('Анхны програмаа бүтээв', 'Built a first app'), text: vary(r, [
        [`${com(s.kin.friend)} хамт ангийнхаа хуваарийг харуулдаг апп хийв. Долоо хоногт бүх сургууль хэрэглэж эхэллээ.`, `You and ${s.kin.friend} built an app for your class timetable. Within a week the whole school was using it.`],
        ['Шөнө дунд хүртэл суугаад анхны тоглоомоо дуусгав. Дүү чинь түүнийг 50 удаа тоглосон.', 'You stayed up past midnight to finish your first game. Your sibling played it fifty times.'],
      ]), why: [reason('Технологийн ур чадвар өндөр үед.', 'When tech skills are strong.')] }
    },
  },
  {
    id: 'sports-win', category: 'lifestyle', p: (s) => (s.age >= 12 && s.age <= 30 && s.skills.sport > 60 ? 0.1 : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness + 6); s.health = clamp(s.health + 2)
      return { title: b('Тэмцээнд түрүүлэв', 'Won a competition'), text: vary(r, [
        ['Финалын сүүлийн секундэд оноо авч, баг чинь чамайг агаарт шидэв.', 'You scored in the last second of the final and your team threw you in the air.'],
        ['Олон жилийн өглөөний гүйлт үр дүнгээ өгч, аварга боллоо. Аав чинь медалийг чинь ханан дээр өлгөв.', 'Years of early-morning runs paid off: you became champion. Your father hung the medal on the wall.'],
      ]), why: [reason('Спортын ур чадвар өндөр үед.', 'When sport skills are strong.')] }
    },
  },
  {
    id: 'art-show', category: 'lifestyle', p: (s) => (s.age >= 14 && s.skills.art > 60 ? 0.07 : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness + 6); s.relationships = clamp(s.relationships + 3)
      return { title: b('Бүтээлээ олонд үзүүлэв', 'Showed work in public'), text: vary(r, [
        ['Чиний зураг үзэсгэлэнд шалгарч, нэг танихгүй хүн түүний өмнө удаан зогсож байхыг харав.', 'Your painting was chosen for an exhibition, and you watched a stranger stand in front of it for a long time.'],
        ['Тайзан дээр гарахын өмнө гар чинь чичирч байсан ч, дуу дуусахад танхим нижигнэтэл алга ташив.', 'Your hands shook before you went on stage, but when the song ended the hall roared.'],
      ]), why: [reason('Урлагийн ур чадвар өндөр үед.', 'When art skills are strong.')] }
    },
  },
  // ——— Adult: work and money ———
  {
    id: 'promotion', category: 'career', p: (s, ctx) => (!rulesV7(ctx) && s.job && s.job.years >= 2 ? 0.06 + s.career / 1200 : 0),
    apply: (s, _ctx, r) => {
      s.earningsFactor *= 1.1; s.career = clamp(s.career + 8); s.happiness = clamp(s.happiness + 4)
      return { title: b('Албан тушаал дэвшив', 'Got promoted'), text: vary(r, [
        ['Дарга чинь өрөөндөө дуудаад "Багаа чи ахлаарай" гэв. Тэр орой гэр бүлээрээ хуушуур идэж тэмдэглэлээ.', 'Your boss called you in and said, "I want you to lead the team." That night the family celebrated with khuushuur.'],
        ['Олон жилийн шаргуу ажил анзаарагдаж, цалин чинь нэмэгдэв. Шинэ нэрийн хуудсаа ээждээ үзүүлэв.', 'Years of quiet hard work got noticed and your pay went up. You showed your new business card to your mother.'],
      ]), why: [reason('Ажлын туршлага, карьерын оноо өндөр байх тусам магадлал өснө.', 'More experience and career score raise the odds.')] }
    },
  },
  {
    id: 'layoff', category: 'career', severe: true, p: (s, ctx) => (!rulesV7(ctx) && s.job && !s.retired ? (ctx.econ.recession ? 0.1 : 0.03) * (1.2 - s.career / 200) : 0),
    apply: (s, _ctx, r) => {
      s.job = null; s.happiness = clamp(s.happiness - 8)
      return { title: b('Ажилгүй болов', 'Lost the job'), text: vary(r, [
        ['Даваа гарагийн өглөө бүх ажилтныг цуглуулаад компани цомхотгол хийхээ зарлав. Чи хайрцагтай эд зүйлсээ барин гарлаа.', 'On a Monday morning the company gathered everyone and announced cuts. You walked out carrying a cardboard box.'],
        ['Компани чинь дампуурч, сүүлийн сарын цалингаа ч авч чадсангүй.', 'The company went under, and your last month’s pay never came.'],
      ]), why: [reason('Уналтын жилд цомхотгол олширно; туршлага эрсдэлийг бууруулна.', 'Layoffs rise in recessions; experience lowers the risk.')] }
    },
  },
  {
    id: 'scam', category: 'finance', severe: true, p: (s, ctx) => (s.age >= 18 && s.cash > ctx.W * 2 ? 0.02 : 0),
    apply: (s, ctx, r) => {
      const lost = Math.min(s.cash, ctx.W * 1.5); s.cash -= lost; s.happiness = clamp(s.happiness - 4)
      return { title: b('Луйварт өртөв', 'Fell for a scam'), text: vary(r, [
        ['"Таны данс хаагдах гэж байна" гэсэн мессежийн холбоосыг дарав. Маргааш нь данснаас чинь мөнгө алга болжээ.', 'You clicked a link in a text saying "your account will be blocked". The next morning money was missing.'],
        ['Онлайнаар "хямд утас" захиалж, мөнгөө шилжүүлсэн ч бараа хэзээ ч ирсэнгүй.', 'You paid for a "cheap phone" online. It never arrived, and the seller vanished.'],
      ]), why: [reason('Онлайн луйвар түгээмэл; банк хэзээ ч нууц үгээ асуудаггүй.', 'Online scams are common; a bank never asks for your password.')] }
    },
  },
  {
    id: 'recession', category: 'world', p: (s, ctx) => (ctx.econ.recession && !prev(s, ctx).recession && s.age >= 12 ? 1 : 0),
    apply: (s, _ctx, r) => {
      s.happiness = clamp(s.happiness - 2)
      return { title: b('Эдийн засгийн уналт', 'Economic downturn'), text: vary(r, [
        ['Мэдээгээр төгрөг суларч байгааг өдөр бүр ярив. Хүмүүс том худалдан авалтаа хойшлуулж эхлэв.', 'The news talked every night about the falling currency. People started putting off big purchases.'],
        ['Улсын эдийн засаг агшиж, ажлын зар цөөрөв. Танилууд чинь нэг нэгээрээ ажилгүй болж байлаа.', 'The economy shrank and job ads dried up. One by one, people you knew were let go.'],
      ]), why: [reason('Жил бүр ~10% магадлалтай гэж загварчилсан.', 'Modelled at ~10% chance per year.')] }
    },
  },
  {
    id: 'inflation-spike', category: 'finance', p: (s, ctx) => (ctx.econ.inflation > 16 && s.age >= 18 ? 1 : 0),
    apply: (s, ctx) => {
      s.happiness = clamp(s.happiness - 2)
      return { title: b('Үнийн өсөлт огцом', 'Prices jumped'), text: b(`Инфляц ${ctx.econ.inflation.toFixed(1)}% болов. Өчигдрийн 10,000 төгрөгөөр өнөөдөр арай цөөн талх авна.`, `Inflation hit ${ctx.econ.inflation.toFixed(1)}%. The same money bought noticeably less bread than last year.`), why: [reason('Бэлэн мөнгө инфляцад үнэ цэнээ алддаг.', 'Cash loses value to inflation.')] }
    },
  },
  {
    id: 'mining-boom', category: 'world', p: (s, ctx) => (isMongolia(ctx) && ctx.econ.boom && !prev(s, ctx).boom && s.age >= 16 ? 1 : 0),
    apply: (s, _ctx, r) => {
      if (s.job) s.earningsFactor *= 1.03
      return { title: b('Уул уурхайн өсөлт', 'Mining boom'), text: vary(r, [
        ['Нүүрс, зэсийн үнэ өсөж, хотод шинэ барилгууд ээлж дараалан босов.', 'Coal and copper prices climbed, and new buildings rose all over the city.'],
        ['Өмнөговь руу ажилд явагсад том цалинтай буцаж ирэв. Эдийн засаг сэргэж байгаа мэдрэгдэв.', 'People who went to work in the Gobi came back with big pay cheques. You could feel the economy waking up.'],
      ]), why: [reason('Монголын эдийн засаг уул уурхайгаас ихээхэн хамааралтай.', 'Mongolia’s economy depends heavily on mining.')] }
    },
  },
  {
    id: 'dzud', category: 'world', severe: true, p: (s, ctx) => (isMongolia(ctx) && s.location.settlement === 'countryside' ? 0.08 : 0),
    apply: (s, _ctx, r) => {
      s.cash *= 0.7; s.happiness = clamp(s.happiness - 8)
      return { title: b('Зуд болов', 'A dzud winter'), text: vary(r, [
        ['−45 хэмийн хүйтэн долоо хоног үргэлжилж, хашаандаа малаа дулаацуулах гэж бүтэн шөнөжин бөхийв. Хаврын эхэнд сүргийн гуравны нэг үлдлээ.', 'Weeks of −45° cold. You spent whole nights trying to keep the animals warm. By spring, a third of the herd was left.'],
        ['Зузаан цас бэлчээрийг дарж, өвс тэжээл дуусав. Аав чинь ганцхан үг хэлэлгүй цонхоор харж суусныг чи мартдаггүй.', 'Deep snow buried the pasture and the hay ran out. You never forgot your father sitting silently at the window.'],
      ]), why: [reason('Хөдөө, мал аж ахуйтай газарт зудын эрсдэл бий.', 'Herding areas face dzud risk.')] }
    },
  },
  {
    id: 'disaster', category: 'world', severe: true, p: (s, ctx) => (!isMongolia(ctx) && s.age >= 5 ? 0.012 : 0),
    apply: (s, _ctx, r) => {
      s.cash *= 0.85; s.happiness = clamp(s.happiness - 5)
      return { title: b('Байгалийн гамшиг', 'A natural disaster'), text: vary(r, [
        ['Үерийн ус гэрийн чинь босгыг давав. Хөршүүд хамтдаа элсэн шуудай зөөж, шөнөжин ажиллав.', 'Floodwater came over your doorstep. The neighbours carried sandbags together through the night.'],
        ['Хүчтэй шуурга дээврийг чинь хуулж хаяв. Засварын мөнгө хуримтлалыг чинь идлээ.', 'A powerful storm tore off part of the roof. Repairs ate into your savings.'],
      ]), why: [reason('Байгалийн гамшгийн магадлалыг ерөнхийд нь загварчилсан.', 'Disaster risk is modelled generically.')] }
    },
  },
  {
    id: 'rural-migration', category: 'lifestyle', p: (s, ctx) => (isMongolia(ctx) && rural(s) && s.age >= 18 && s.age <= 35 && !s.studying && s.serviceUntil === undefined ? 0.05 : 0),
    apply: (s, _ctx, r) => {
      s.location = { countryIso: 'MNG', name: b('Улаанбаатар', 'Ulaanbaatar'), region: b('Улаанбаатар', 'Ulaanbaatar'), settlement: 'capital' }; s.job = null; s.livingWithParents = false
      return { title: b('Нийслэл рүү нүүв', 'Moved to the capital'), text: vary(r, [
        ['Нэг цүнх, хэдэн хувцас, ээжийн өгсөн боодолтой бууз барин Улаанбаатар руу автобусанд суулаа.', 'One bag, a few clothes and a parcel of your mother’s buuz: you boarded the bus to Ulaanbaatar.'],
        ['Гэр хорооллын хамаатныхаа хашаанд майхан барьж, ажил хайж эхлэв. Хотын чимээ эхэндээ унтуулдаггүй байв.', 'You pitched a ger in a relative’s yard in the ger district and started job hunting. The city noise kept you awake at first.'],
      ]), why: [reason('Хөдөөнөөс хот руу шилжих хөдөлгөөн Монголд их.', 'Rural-to-urban migration is common in Mongolia.')] }
    },
  },
  {
    id: 'return-countryside', category: 'lifestyle', p: (s, ctx) => (isMongolia(ctx) && s.location.settlement === 'capital' && ctx.ch.identity.birthplace.settlement !== 'capital' && s.age >= 30 ? 0.015 : 0),
    apply: (s, ctx) => {
      s.location = { ...ctx.ch.identity.birthplace }; s.happiness = clamp(s.happiness + 4); s.job = null
      return { title: b('Нутагтаа буцав', 'Returned home to the countryside'), text: b(`Хотын түгжрэл, утаанаас залхаж ${ctx.ch.identity.birthplace.name.mn} руугаа буцав. Анхны өглөө тал нутгийн чимээгүйд сэрэхэд нүд чинь чийглэв.`, `Tired of traffic and smog, you went back to ${ctx.ch.identity.birthplace.name.en}. The first morning, waking to the silence of the steppe, your eyes filled with tears.`), why: [reason('Зарим хүн хожим нутагтаа буцдаг.', 'Some people return home later.')] }
    },
  },
  {
    id: 'buy-car', category: 'finance', p: (s, ctx) => (!rulesV7(ctx) && s.car === 0 && s.cash > ctx.W * 14 && s.age >= 20 ? 0.3 : 0),
    apply: (s, ctx, r) => {
      const price = ctx.W * 8; s.cash -= price; s.car = price; s.happiness = clamp(s.happiness + 3)
      return { title: b('Машин авав', 'Bought a car'), text: vary(r, [
        ['Олон жилийн хуримтлалаараа хуучин Приус авав. Анхны аялалдаа ээжийгээ суулгаж, хотыг тойрлоо.', 'Years of savings bought a used Prius. Your first drive was a lap of the city with your mother in the passenger seat.'],
        ['Анхны машинаа авсан өдөр түүнийгээ гурван удаа угаав.', 'The day you bought your first car, you washed it three times.'],
      ]), why: [reason('Хуримтлал хангалттай үед.', 'When savings allowed it.')] }
    },
  },
  {
    id: 'travel', category: 'lifestyle', p: (s, ctx) => (s.age >= 20 && s.cash > ctx.W * 6 ? 0.12 * Math.max(0.3, 1 + tz(ctx.ch.personality, 'openness') * PE.travelOpenness) : 0),
    apply: (s, ctx, r) => {
      s.cash -= ctx.W * 1.5; s.happiness = clamp(s.happiness + 5)
      const dest = r.pick(COUNTRIES.filter((c) => c.iso3 !== s.location.countryIso))
      return { title: b('Аялалд гарав', 'Went travelling'), text: vary(r, [
        [`${dest.name.mn} руу аялав. Үл мэдэх хэлтэй гудамжаар төөрч явахдаа өөрийгөө хамгийн чөлөөтэй мэдэрлээ.`, `You travelled to ${dest.name.en}. Getting lost in streets where you couldn’t read a single sign, you felt freer than ever.`],
        [`${dest.name.mn} улсад анх удаа далай харав. Гутлаа тайлаад, долгион руу гүйлээ.`, `In ${dest.name.en} you saw the sea for the first time. You kicked off your shoes and ran into the waves.`],
      ]), why: [reason('Хуримтлалтай үед аялал хийх боломжтой.', 'Possible with savings.')] }
    },
  },
  {
    id: 'volunteer', category: 'lifestyle', p: (s) => (s.age >= 16 && s.age <= 70 ? 0.03 : 0),
    apply: (s, _ctx, r) => {
      s.relationships = clamp(s.relationships + 4); s.happiness = clamp(s.happiness + 3)
      return { title: b('Сайн дурын ажил', 'Volunteering'), text: vary(r, [
        ['Амралтын өдрүүдэд асрамжийн газрын хүүхдүүдэд англи хэл заав. Нэг хүү чамд зурсан зургаа бэлэглэв.', 'You taught English to children at a care home on weekends. One boy gave you a drawing he had made.'],
        ['Туул голын эргийн хог цэвэрлэх аянд нэгдэж, шинэ найзуудтай боллоо.', 'You joined a clean-up along the river and came away with new friends.'],
      ]), why: [] }
    },
  },
  // ——— Relationships and family ———
  {
    id: 'partner', category: 'family', p: (s, ctx) => (!s.partner && s.age >= 19 && s.age <= 50 ? Math.max(0.01, 0.05 + s.relationships / 700 + tz(ctx.ch.personality, 'extraversion') * PE.partnerExtraversion) : 0),
    apply: (s, ctx, r) => {
      s.partner = true; s.happiness = clamp(s.happiness + 6)
      const g = ctx.ch.identity.gender === 'female' ? 'male' : 'female'
      const name = freshName(ctx.ch, r, g, familyNames(s.kin))
      s.kin.partner = { name, role: 'partner', age: Math.max(18, Math.round(s.age + r.normal(1, 3))), alive: true }
      if (rulesV8(ctx)) s.kin.partner.mate = newPartner(s, ctx, Rng.from(ctx.seed, 'partner-new', s.age))
      return { title: b('Хайртай хүнтэйгээ учрав', 'Met someone special'), text: vary(r, [
        [`Найзынхаа төрсөн өдөр дээр ${com(name)} танилцав. Та хоёр шөнө дундыг өнгөртөл ярилцаж, хэн нь ч гэртээ харих гэж яарсангүй.`, `You met ${name} at a friend’s birthday. You talked past midnight and neither of you wanted to go home.`],
        [`Автобусны буудал дээр шүхрээ хуваалцсан ${name} дараагийн долоо хоногт дахин тааралдав. Энэ удаа утасны дугаараа солилцлоо.`, `You shared an umbrella with ${name} at a bus stop. A week later you met again, and this time you swapped numbers.`],
        [`Ажлын хамт олны аялал дээр ${name} чамайг инээлгэсээр байв. Удалгүй та хоёр салшгүй болов.`, `On a work trip ${name} kept making you laugh. Soon the two of you were inseparable.`],
      ]), why: [reason('Нийгмийн харилцаа идэвхтэй байх тусам магадлал өснө.', 'More social connection raises the odds.')] }
    },
  },
  {
    id: 'wedding', category: 'family', p: (s, ctx) => (s.partner && !s.married && s.age >= 20 ? (rulesV8(ctx) ? 0.1 * clamp((s.kin.partner?.mate?.bond ?? 65) / 65, 0.3, 1.3) : 0.1) : 0),
    apply: (s, ctx, r) => {
      s.married = true; s.happiness = clamp(s.happiness + 6)
      const n = he(s)
      return { title: b('Хурим хийв', 'Got married'), text: isMongolia(ctx) ? vary(r, [
        [`${com(n)} хуримаа хийв. Хоёр талын ураг төрөл нийлж, хадаг барин ерөөл айлтгалаа. Аав чинь дуу дуулахдаа нулимсаа арчив.`, `You married ${n}. Both families gathered with blue khadags and blessings, and your father wiped away a tear while he sang.`],
        [`${n} бид хоёр гэрээ барьж, гэр бүл болов. Шинэ гэрийн тооно дээр анхны цайгаа өргөлөө.`, `You and ${n} raised your own ger and became a family. The first tea was offered at the new roof ring.`],
      ]) : vary(r, [
        [`Та ${com(n)} гэрлэв. Найр дээр хамгийн их бүжиглэсэн хүн чиний эмээ байлаа.`, `You married ${n}. The person who danced the most at the party was your grandmother.`],
        [`Энгийн, жижигхэн хурим: ${n}, хэдэн найз, гэр бүл. Тэр өдрийг чи насан туршдаа санана.`, `A small, simple wedding: ${n}, a few friends, family. You remembered that day all your life.`],
      ]), why: [] }
    },
  },
  {
    id: 'divorce', category: 'family', severe: true, p: (s, ctx) => (s.married && s.age < 65 ? (rulesV8(ctx) ? divorceChance(s) : 0.008) : 0),
    apply: (s, _ctx, r) => {
      const n = he(s)
      s.married = false; s.partner = false
      s.kin.partner = null
      s.happiness = clamp(s.happiness - 12); s.cash *= 0.75
      return { title: b('Гэр бүл салав', 'A divorce'), text: vary(r, [
        [`${n} бид хоёр олон жил хамт амьдарсны эцэст тусдаа замаар явахаар шийдэв. Гэр хоосон санагдаж, хоёр аяга цай хийх зуршил чинь удаан арилсангүй.`, `After many years, you and ${n} decided to go separate ways. The home felt empty, and the habit of making two cups of tea took a long time to fade.`],
        [`Хэрүүл, чимээгүй байдал ээлжилсээр ${com(n)} салав. Хүүхдүүддээ "энэ та нарын буруу биш" гэж хэлсэн.`, `After long stretches of arguing and silence, you and ${n} separated. You told the children: "It is not your fault."`],
      ]), why: [reason('Гэр бүл салалтын давтамжийг ерөнхий загвараар тооцсон (загварын таамаглал).', 'Divorce frequency is a generic model assumption.')] }
    },
  },
  {
    id: 'child', category: 'family', p: (s, ctx) => {
      return s.married && s.age >= 21 && s.age <= 43 && s.children < 5 ? clamp((countryFertility(ctx) / 16) * (s.children === 0 ? 1.3 : 0.8), 0, 0.4) : 0
    },
    apply: (s, ctx, r) => {
      s.children++; s.happiness = clamp(s.happiness + 7)
      const g = r.chance(0.5) ? 'female' : 'male'
      const name = freshName(ctx.ch, r, g, familyNames(s.kin))
      const kid: Kin = { name, role: g === 'female' ? 'daughter' : 'son', age: 0, alive: true }
      if (rulesV8(ctx)) kid.child = newChild(ctx.ch.personality, Rng.from(ctx.seed, 'child-new', s.age), ctx.ch.environment.healthcareAccess)
      s.kin.kids.push(kid)
      const first = s.children === 1
      const w = g === 'female' ? b('охин', 'daughter') : b('хүү', 'son')
      return { title: first ? b('Анхны хүүхэд', 'Your first child') : b('Хүүхэдтэй боллоо', 'A child was born'), text: vary(r, [
        [`${first ? 'Анхны ' : ''}${w.mn} чинь мэндэлж, нэрийг нь ${name} гэв. Түүнийг анх тэвэрсэн мөчид чи бүх юмыг өөрөөр харж эхлэв.`, `Your ${first ? 'first ' : ''}${w.en} was born, and you named them ${name}. The moment you first held them, everything looked different.`],
        [`Шөнийн гурван цагт ${name} төрлөө. Чи ${first ? 'эцэг/эх болсноо' : 'дахин нэг хүүхэдтэй болсноо'} итгэж ядан цонхоор үүр цайхыг харж суув.`, `${name} arrived at three in the morning. You sat by the window watching the dawn, hardly believing ${first ? 'you were a parent now' : 'the family had grown again'}.`],
      ]), why: [reason('Хүүхэд төрөх магадлал улсын төрөлтийн коэффициентэд тулгуурласан.', 'Based on the country’s fertility rate.')] }
    },
  },
  {
    id: 'kid-milestone', category: 'family', p: (s, ctx) => (!rulesV8(ctx) && s.kin.kids.some((k) => k.age === 6 || k.age === 18) ? 0.8 : 0),
    apply: (s, _ctx, r) => {
      const k = s.kin.kids.find((x) => x.age === 6 || x.age === 18)!
      s.happiness = clamp(s.happiness + 3)
      if (k.age === 6) return { title: b('Хүүхэд чинь сургуульд орлоо', 'Your child started school'), text: vary(r, [
        [`${k.name} анхны хонхны баяраар том цүнх үүрээд, эргэж ч харалгүй анги руугаа орлоо. Чи хаалганы гадаа удаан зогсов.`, `${k.name} marched into class on the first day with a backpack bigger than they were, and didn’t look back. You stood at the gate for a long time.`],
      ]), why: [] }
      return { title: b('Хүүхэд чинь насанд хүрэв', 'Your child came of age'), text: vary(r, [
        [`${k.name} 18 нас хүрч, өөрийн замаа сонгов. Чи өөрийнхөө 18 насыг санаж инээмсэглэв.`, `${k.name} turned 18 and chose their own path. You smiled, remembering yourself at that age.`],
      ]), why: [] }
    },
  },
  {
    id: 'grandchild', category: 'family', p: (s, ctx) => (!rulesV8(ctx) && s.children > 0 && s.age >= 48 ? 0.1 : 0),
    apply: (s, ctx, r) => {
      s.happiness = clamp(s.happiness + 5)
      const parent = s.kin.kids.length ? r.pick(s.kin.kids).name : ''
      const gname = nameFor(ctx.ch, r, r.chance(0.5) ? 'female' : 'male')
      return { title: b('Ач/зээтэй боллоо', 'Became a grandparent'), text: vary(r, [
        [`${parent ? `${parent} хүүхэдтэй болж, ` : ''}чи ач/зээтэй боллоо. Бяцхан ${gname} чиний хуруунаас чанга атгав.`, `${parent ? `${parent} had a baby, and ` : ''}you became a grandparent. Little ${gname} gripped your finger tight.`],
        [`Ач/зээ ${gname} мэндэлсэн өдөр чи өөрийн эмээ өвөөгөө санав. Одоо ээлж чинь ирсэн байлаа.`, `The day your grandchild ${gname} was born, you thought of your own grandparents. Now it was your turn.`],
      ]), why: [] }
    },
  },
  {
    id: 'inheritance', category: 'finance', p: (s) => (s.age >= 20 && s.kin.griefAge === s.age && !s.kin.mother.alive && (!s.kin.father || !s.kin.father.alive) ? 1 : 0),
    apply: (s, ctx) => {
      const months = { struggling: 1, modest: 6, comfortable: 18, affluent: 48 }[ctx.ch.family.economic]
      const share = months / Math.max(1, s.kin.siblings.filter((x) => x.alive).length + 1)
      s.cash += ctx.W * share
      return { title: b('Өв залгамжлал', 'An inheritance'), text: b('Эцэг эхийн чинь үлдээсэн бага сага хөрөнгийг ах дүүс хуваав. Мөнгөнөөс илүү ээжийн хуучин аяга, аавын бээлий хамгийн үнэтэй санагдлаа.', 'Your parents’ modest estate was divided among the siblings. More than the money, it was your mother’s old cup and your father’s gloves that felt priceless.'), why: [reason('Хэмжээ нь гэр бүлийн эдийн засгийн байдал, ах дүүсийн тооноос хамаарна (загварын таамаглал).', 'The amount depends on the family’s means and the number of siblings (model assumption).')] }
    },
  },
  {
    id: 'reunion', category: 'lifestyle', p: (s) => (s.age >= 30 && s.age % 10 === 0 ? 0.5 : 0),
    apply: (s, _ctx, r) => {
      s.relationships = clamp(s.relationships + 4)
      return { title: b('Ангийн уулзалт', 'Class reunion'), text: vary(r, [
        [`${s.age - 17} жилийн ангийн уулзалт дээр ${s.kin.friend} чамайг хараад "Чи огт өөрчлөгдөөгүй!" гэж хашгирав. Энэ нь худлаа ч сайхан байлаа.`, `At the ${s.age - 17}-year class reunion ${s.kin.friend} shouted, "You haven’t changed at all!" It wasn’t true, but it felt good.`],
        ['Хуучин ангийнхантайгаа уулзаж, хэн хаана юу хийж байгааг сонсов. Зарим нь танигдахааргүй өөрчлөгдсөн байв.', 'You caught up with old classmates. Some had changed beyond recognition.'],
      ]), why: [] }
    },
  },
  // ——— Health (gentle, non-graphic) ———
  {
    id: 'health-challenge', category: 'health', severe: true, p: (s) => (s.age >= 30 ? 0.01 + Math.max(0, s.age - 40) * 0.003 + (60 - s.health) / 1500 : 0),
    apply: (s, ctx, r) => {
      const hit = 8 + (1 - ctx.ch.environment.healthcareAccess / 100) * 10; s.health = clamp(s.health - hit); s.happiness = clamp(s.happiness - 4); s.cash -= medicalBill(s, ctx, ctx.W * 1)
      return { title: b('Эрүүл мэндийн бэрхшээл', 'A health challenge'), text: vary(r, [
        ['Эмч цусны даралт чинь хэт өндөр байгааг хэлэв. Давс, тамхиа хасаж, өдөр бүр эм уудаг боллоо.', 'The doctor said your blood pressure was far too high. You cut salt, gave up smoking and started daily pills.'],
        ['Нэг шөнө цээж чинь шаналж, түргэн тусламж дуудав. Хэдэн долоо хоног эмнэлэгт хэвтэж, амьдралаа эргэн харлаа.', 'One night your chest tightened and you called an ambulance. Weeks in hospital gave you time to rethink your life.'],
        ['Шинжилгээгээр чихрийн шижин илэрлээ. Хооллолтоо бүрэн өөрчлөх хэрэгтэй болов.', 'A check-up found diabetes. Your whole way of eating had to change.'],
      ]), why: [reason('Нас, эрүүл мэндийн байдал, үйлчилгээний хүртээмжээс хамаарна.', 'Depends on age, health and access to care.')] }
    },
  },
  {
    id: 'healthy-habit', category: 'health', p: (s) => (s.age >= 25 && s.health < 70 ? 0.06 : 0),
    apply: (s, _ctx, r) => {
      s.health = clamp(s.health + 5)
      return { title: b('Эрүүл зуршил тогтоов', 'Built a healthy habit'), text: vary(r, [
        ['Өглөө бүр 30 минут алхаж эхлэв. Гурван сарын дараа шат өгсөхөд амьсгаадахаа больсон.', 'You started walking thirty minutes every morning. Three months later the stairs no longer left you breathless.'],
        [`Гэрийнхээ ойролцоох фитнесс клубт бүртгүүлж, долоо хоногт гурав очдог болов.`, `You joined a gym in ${city(s).en} and kept going three times a week.`],
      ]), why: [] }
    },
  },
  // ——— Engine v13: an unmarried relationship can end; likelier when the bond is weak. Told gently. ———
  {
    id: 'breakup', category: 'family', p: (s, ctx) => {
      const P = s.kin.partner
      if (!rulesV13(ctx) || !s.partner || s.married || !P?.alive || P.since === undefined || s.age - P.since < 1) return 0
      const bond = P.mate?.bond ?? 65
      return bond < 45 ? 0.18 : bond < 60 ? 0.05 : 0.015
    },
    apply: (s, _ctx, r) => {
      const n = he(s)
      s.partner = false; s.kin.partner = null
      s.happiness = clamp(s.happiness - 7)
      return { title: b('Салсан', 'A break-up'), text: vary(r, [
        [`${n} бид хоёрын хооронд аажмаар хүйтэн салхи орж ирэв. Нэг орой та хоёр тайван ярилцаад, тус тусдаа явахаар шийдэв.`, `Slowly a distance grew between you and ${n}. One evening you talked it through calmly and decided to go your own ways.`],
        [`${n} өөр хотод ажил олж, холын харилцаа удаан тэссэнгүй. Сүүлчийн дуудлага дээр хоёулаа "чамд амжилт хүсье" гэв.`, `${n} found work in another city, and the long-distance relationship didn’t last. On the last call you both said, "I wish you well."`],
        [`Хэдэн сар маргалдсаны эцэст ${com(n)} салав. Ээж чинь ирж, чамд дуртай хоолыг чинь хийж өгөв.`, `After months of arguing you and ${n} broke up. Your mother came over and cooked your favourite meal.`],
      ]), why: [reason('Харилцаа сул байх тусам салах магадлал өснө (загварын таамаг).', 'The weaker the bond, the likelier a break-up (model assumption).')] }
    },
  },
]

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Mongolian comitative case ("with X") by vowel harmony: -тай / -той / -тэй. */
export function com(name: string): string {
  if (!/[а-яөүё]/i.test(name)) return `${name}-тай`
  const v = [...name.toLowerCase()].reverse().find((c) => 'аоуяёэүөе'.includes(c))
  return name + (v && 'ауя'.includes(v) ? 'тай' : v && 'оё'.includes(v) ? 'той' : 'тэй')
}

/** Uses the home country's sourced fertility rate. */
export const countryFertility = (ctx: Ctx) => FERT[ctx.home] ?? 1.8
const FERT: Record<string, number> = Object.fromEntries(COUNTRIES.map((c) => [c.iso3, c.fertility]))
