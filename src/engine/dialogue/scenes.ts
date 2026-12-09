import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import { b, isMongolia, rulesV7, rulesV10, type Ctx } from '../simulation/context'
import type { DecisionDef } from '../decisions/decisions'
import type { Bilingual, DecisionOption, EventRecord, LifeState, SkillId, TalkLine, TalkMeta } from '../types'
import { addTrust, bossName, CAST_ROLE, eldestChild, petName, remember, said, saidIn, talks, teacherName, trustOf, type CastId } from './cast'

/**
 * Structured dialogue (roadmap Phase 4, engine v10). A fixed library of scenes: no text is generated.
 * Each scene is a decision with a speaker, their lines and 2–4 answers. Every answer has a fixed reply, so
 * the player hears it before the story moves on, and a lasting effect: trust, memory and the usual stats.
 * Later scenes read what you said earlier (`said`) and how far the person trusts you (`trustOf`).
 * Nothing here is violent or harsh: a parent's answers are support, honesty or a gentle condition.
 */

interface Scene {
  id: string
  cast: CastId
  due(s: LifeState, ctx: Ctx): boolean
  /** Who speaks: their name (role label comes from the cast). */
  who(s: LifeState, ctx: Ctx): { name: string; role?: Bilingual }
  title(s: LifeState, ctx: Ctx): Bilingual
  lines(s: LifeState, ctx: Ctx): TalkLine[]
  answers(s: LifeState, ctx: Ctx): Answer[]
  /** Story line for the timeline, before the reply is quoted. */
  intro(s: LifeState, ctx: Ctx): Bilingual
  category?: EventRecord['category']
  important?: boolean
}

interface Answer {
  id: string
  say: Bilingual
  hint: Bilingual
  reply: Bilingual
  /** Effects; may return extra story text or a reason. */
  then(s: LifeState, ctx: Ctx, r: Rng): { more?: Bilingual; why?: Bilingual[] } | void
}

const them = (mn: string, en: string): TalkLine => ({ who: 'them', text: b(mn, en) })
const narr = (mn: string, en: string): TalkLine => ({ who: 'narr', text: b(mn, en) })
const ans = (id: string, say: [string, string], hint: [string, string], reply: [string, string], then: Answer['then']): Answer => ({ id, say: b(...say), hint: b(...hint), reply: b(...reply), then })
const bump = (s: LifeState, k: SkillId, n: number) => (s.skills[k] = clamp(s.skills[k] + n))
const once = (ctx: Ctx, id: string) => !ctx.decisions.some((d) => d.decisionId === id)
const roll = (ctx: Ctx, id: string, age: number) => Rng.from(ctx.seed, 'talk-due', id, age)
const given = (ctx: Ctx) => ctx.ch.identity.givenName
const rural = (s: LifeState) => ['countryside', 'soumCentre'].includes(s.location.settlement)
const living = <T extends { alive: boolean }>(k: T | null | undefined): k is T => !!k && k.alive

/** The parent who talks: father if he is alive, otherwise mother. */
const talkingParent = (s: LifeState) => (living(s.kin.father) ? s.kin.father : living(s.kin.mother) ? s.kin.mother : undefined)
const motherFirst = (s: LifeState) => (living(s.kin.mother) ? s.kin.mother : living(s.kin.father) ? s.kin.father : undefined)
const addressParent = (ctx: Ctx) => (ctx.ch.identity.gender === 'female' ? b('Ээж ээ', 'Mum') : b('Аав аа', 'Dad'))

const SKILL_WORD: Record<SkillId, Bilingual> = {
  study: b('математик', 'maths'),
  tech: b('програмчлал', 'programming'),
  english: b('англи хэл', 'English'),
  sport: b('спорт', 'sport'),
  art: b('зураг', 'drawing'),
  trade: b('гар урлал', 'craft work'),
}
const CONTEST: Record<SkillId, Bilingual> = {
  study: b('аймгийн математикийн олимпиад', 'the regional maths olympiad'),
  tech: b('сурагчдын програмчлалын тэмцээн', 'the school programming contest'),
  english: b('англи хэлний олимпиад', 'the English olympiad'),
  sport: b('аймгийн аварга шалгаруулах тэмцээн', 'the regional championship'),
  art: b('хүүхдийн зургийн үзэсгэлэн', 'the children’s art exhibition'),
  trade: b('залуу техникчдийн уралдаан', 'the young technicians’ contest'),
}
const DREAM: Record<SkillId, Bilingual> = {
  study: b('эрдэмтэн', 'scientist'),
  tech: b('програмист', 'programmer'),
  english: b('орчуулагч', 'translator'),
  sport: b('дасгалжуулагч', 'coach'),
  art: b('зураач', 'artist'),
  trade: b('өөрийн бизнестэй хүн', 'business owner'),
}
const topSkill = (s: LifeState): SkillId => (Object.keys(s.skills) as SkillId[]).reduce((a, k) => (s.skills[k] > s.skills[a] ? k : a), 'study')
const parentWish = (s: LifeState, ctx: Ctx): Bilingual => {
  const p = talkingParent(s)
  const edu = p?.role === 'father' ? ctx.ch.family.father?.eduLevel ?? 1 : ctx.ch.family.mother.eduLevel
  return edu >= 3 ? b('эмч', 'doctor') : rural(s) && isMongolia(ctx) ? b('мал эмч', 'vet') : b('инженер', 'engineer')
}
const parentWord = (role: string | undefined) => (role === 'mother' ? b('ээж', 'mother') : b('аав', 'father'))

const SCENES: Scene[] = [
  // ——— 6: the night before school, with mother ———
  {
    id: 'talk:mom6', cast: 'mother', category: 'family',
    due: (s, ctx) => rulesV10(ctx) && s.age === 6 && living(s.kin.mother) && once(ctx, 'talk:mom6'),
    who: (s) => ({ name: s.kin.mother.name }),
    title: () => b('Анхны хонхны өмнөх орой', 'The night before school'),
    lines: (_s, ctx) => {
      const pet = petName(ctx.ch)
      return [
        narr('Маргааш анхны хонх. Ээж чинь шинэ цүнхийг чинь гурав дахь удаагаа шалгаж байна.', 'Tomorrow is your first day of school. Your mother is checking your new schoolbag for the third time.'),
        them(`Харандаа, дэвтэр, үдийн хоол... бүгд байна. ${pet.mn.charAt(0).toUpperCase() + pet.mn.slice(1)}, маргааш айж байна уу?`, `Pencils, notebooks, lunch... all there. Are you scared about tomorrow, ${pet.en}?`),
      ]
    },
    intro: () => b('Анхны хонхны өмнөх орой ээж чинь:', 'The night before your first day of school, your mother said:'),
    answers: () => [
      ans('honest', ['Жаахан айж байна', 'A little bit scared'], ['Үнэнээ хэлэх', 'Tell the truth'],
        ['Айх нь зүгээр шүү. Ээж нь ч анх сургуульд орохдоо уйлж байсан юм. Тэр өдөр л хамгийн сайн найзтайгаа танилцсан даа.', 'It’s fine to be scared. I cried on my first day too. And that was the day I met my best friend.'],
        (s) => { addTrust(s, 'mother', 8); s.happiness = clamp(s.happiness + 2) }),
      ans('brave', ['Огт айхгүй!', 'Not scared at all!'], ['Зоригтой харагдах', 'Act brave'],
        ['Тийм үү? За за, манай баатар. Гэхдээ айвал ээждээ хэлээрэй, болох уу?', 'Really? All right, my little hero. But if you ever get scared, you tell me, okay?'],
        (s) => { addTrust(s, 'mother', 3); s.happiness = clamp(s.happiness + 1) }),
      ans('stay', ['Ээж хаалган дээр хүлээж байх уу?', 'Will you wait for me at the gate?'], ['Ээжээсээ тусламж хүсэх', 'Ask your mother for help'],
        ['Хүлээнэ ээ. Цонхоор харвал ээж нь тэнд зогсож байгаа.', 'I will. If you look out of the window, I’ll be standing right there.'],
        (s) => { addTrust(s, 'mother', 6); s.relationships = clamp(s.relationships + 2) }),
    ],
  },
  // ——— 11: the friend and the homework ———
  {
    id: 'talk:friend11', cast: 'friend', category: 'lifestyle',
    due: (s, ctx) => rulesV10(ctx) && s.age === 11 && s.studying === 'school' && once(ctx, 'talk:friend11'),
    who: (s) => ({ name: s.kin.friend }),
    title: () => b('Найзын гуйлт', 'A favour for a friend'),
    lines: (s, ctx) => [
      narr(`Өглөөний хичээлийн өмнө ${s.kin.friend} чам руу гүйж ирэв.`, `${s.kin.friend} runs up to you before the first lesson.`),
      isMongolia(ctx)
        ? them('Хөөе, найзаа! Математикийн даалгаврыг чинь нэг хараад авъя л даа. Өчигдөр барилдаан үзээд ёстой мартчихсан.', 'Hey! Let me have a quick look at your maths homework. I was watching the wrestling last night and totally forgot.')
        : them('Хөөе, найзаа! Математикийн даалгаврыг чинь нэг хараад авъя л даа. Өчигдөр тоглолт үзээд ёстой мартчихсан.', 'Hey! Let me have a quick look at your maths homework. I was watching the match last night and totally forgot.'),
    ],
    intro: (s) => b(`Даалгавраа мартсан ${s.kin.friend}:`, `${s.kin.friend}, who had forgotten the homework, said:`),
    answers: () => [
      ans('explain', ['Хамт хийцгээе, би тайлбарлаж өгье', 'Let’s do it together, I’ll explain'], ['Цаг гарна, гэхдээ хоёулаа ойлгоно', 'Takes time, but you both understand it'],
        ['Ёстой уйтгартай юм... Өө, хүлээ, ойлгочихлоо! Чи багш болох юм биш биз?', 'This is so boring... oh wait, I get it! Are you going to be a teacher or what?'],
        (s) => { addTrust(s, 'friend', 7); bump(s, 'study', 3) }),
      ans('copy', ['За, хурдан хуулчих', 'Fine, copy it quickly'], ['Найз баярлана; багш анзаарч магадгүй', 'Your friend is happy; the teacher may notice'],
        ['Чи л байна шүү дээ! Би чиний өрөнд орлоо.', 'You’re the best! I owe you one.'],
        (s, _ctx, r) => {
          addTrust(s, 'friend', 4)
          if (r.chance(0.35)) {
            s.education = clamp(s.education - 2)
            return { more: b('Гэвч багш хоёр ижилхэн алдааг анзаараад, та хоёрыг хичээлийн дараа үлдээв.', 'But the teacher spotted two identical mistakes and kept you both after class.') }
          }
        }),
      ans('no', ['Үгүй, өөрөө хий', 'No, do it yourself'], ['Шударга, гэхдээ найз гомдож магадгүй', 'Fair, but your friend may be hurt'],
        ['За яахав... Тэгэхээр ингэ л дээ.', 'Fine... if that’s how it is.'],
        (s) => { addTrust(s, 'friend', -6); bump(s, 'study', 1) }),
    ],
  },
  // ——— 14: the teacher sees a talent ———
  {
    id: 'talk:teacher14', cast: 'teacher', category: 'education',
    due: (s, ctx) => rulesV10(ctx) && s.age === 14 && s.studying === 'school' && once(ctx, 'talk:teacher14'),
    who: (_s, ctx) => ({ name: teacherName(ctx.ch) }),
    title: () => b('Багшийн санал', 'Your teacher’s offer'),
    lines: (s, ctx) => {
      const k = topSkill(s)
      return [
        narr(`Хичээлийн дараа ${teacherName(ctx.ch)} багш чамайг ангид үлдээв.`, `After class, your teacher ${teacherName(ctx.ch)} asks you to stay behind.`),
        them(`${given(ctx)}, чамд нэг санал байна. Чиний ${SKILL_WORD[k].mn} их сайн байна. ${CONTEST[k].mn.charAt(0).toUpperCase() + CONTEST[k].mn.slice(1)}д оролцож үзэхгүй юу? Долоо хоногт гурван удаа хичээлийн дараа бэлдэнэ.`, `${given(ctx)}, I have a proposal. Your ${SKILL_WORD[k].en} is very good. Would you like to try ${CONTEST[k].en}? We’d prepare three times a week after class.`),
      ]
    },
    intro: (_s, ctx) => b(`${teacherName(ctx.ch)} багш чинь:`, `Your teacher ${teacherName(ctx.ch)} said:`),
    answers: (s, ctx) => [
      ans('yes', ['Тийм ээ, оролдоод үзье', 'Yes, I’ll give it a go'], ['Ур чадвар өснө; чөлөөт цаг багасна', 'Skills grow; less free time'],
        ['Сайн байна. Хичээл зүтгэл авъяасаас илүү чухал гэдгийг санаарай. Мягмар гарагаас эхэлье.', 'Good. Remember, effort matters more than talent. We start on Tuesday.'],
        (s2, _c, r) => {
          const k = topSkill(s2)
          bump(s2, k, 8); s2.education = clamp(s2.education + 2); s2.happiness = clamp(s2.happiness - 1); addTrust(s2, 'teacher', 8)
          const p = clamp(0.2 + (s2.skills[k] - 50) / 120, 0.1, 0.6)
          if (r.chance(p)) {
            s2.happiness = clamp(s2.happiness + 5)
            return { more: b(`Хэдэн сарын дараа ${CONTEST[k].mn}д байр эзэлж, багш чинь бүхэл бүтэн ангийн өмнө чамайг магтав.`, `A few months later you placed in ${CONTEST[k].en}, and your teacher praised you in front of the whole class.`), why: [b(`Шагнал авах магадлал ~${Math.round(p * 100)}%: ур чадвараас хамаарна.`, `Chance of a place ~${Math.round(p * 100)}%: depends on skill.`)] }
          }
          return { more: b('Энэ удаад шагнал авсангүй, гэхдээ бэлтгэлийн үеэр сурсан зүйл чинь үлдэв.', 'No prize this time, but what you learned in those practice sessions stayed with you.') }
        }),
      ...(rural(s) || ctx.ch.family.economic === 'struggling'
        ? [ans('home', ['Хичээлийн дараа гэртээ туслах хэрэгтэй', 'I have to help at home after school'], ['Гэр бүлд тус; боломж алдана', 'Helps the family; a chance missed'],
          ['Ойлголоо. Гэр бүлээ бодож байгаа чинь зөв. Гэхдээ энэ номыг аваад яв, завтай үедээ уншаарай.', 'I understand. Thinking of your family is right. But take this book, and read it when you have time.'],
          (s2) => { s2.relationships = clamp(s2.relationships + 3); bump(s2, topSkill(s2), 3); addTrust(s2, 'teacher', 4) })]
        : []),
      ans('no', ['Үгүй ээ, би сонирхохгүй байна', 'No thanks, I’m not interested'], ['Чөлөөт цаг хэвээр', 'Keep your free time'],
        ['За, ойлголоо. Миний хаалга үргэлж нээлттэй шүү.', 'All right. My door is always open.'],
        (s2) => { s2.happiness = clamp(s2.happiness + 2); addTrust(s2, 'teacher', -3) }),
    ],
  },
  // ——— 17: what will you become? ———
  {
    id: 'talk:parent17', cast: 'father', category: 'family', important: true,
    due: (s, ctx) => rulesV10(ctx) && s.age === 17 && s.studying === 'school' && !!talkingParent(s) && once(ctx, 'talk:parent17'),
    who: (s) => { const p = talkingParent(s)!; return { name: p.name, role: CAST_ROLE[p.role as CastId] } },
    title: () => b('Ирээдүйн тухай яриа', 'A talk about the future'),
    lines: (s, ctx) => {
      const p = talkingParent(s)!
      const w = parentWish(s, ctx)
      const out: TalkLine[] = p.role === 'father'
        ? [narr('Аав чинь оройн мэдээг унтраагаад чам руу харав.', 'Your father turns off the evening news and looks at you.'),
          them(`Ирэх жил сургуулиа төгсөнө. Би бодсон л доо: ${w.mn} бол найдвартай мэргэжил. Ажил хийвэл ам тосдоно гэдэг. Чи өөрөө юу гэж бодож байна?`, `Next year you finish school. I’ve been thinking: ${w.en} is a reliable job. Work hard and you’ll never go hungry, as they say. What do you think?`)]
        : [narr('Ээж чинь цай аягалж өгөөд хажууд чинь суув.', 'Your mother pours you some tea and sits down beside you.'),
          them(`Ээж нь чамд муу юм хүсэхгүй ээ, ${petName(ctx.ch).mn}. ${w.mn.charAt(0).toUpperCase() + w.mn.slice(1)} болбол ажилгүй үлдэхгүй. Харин чи өөрөө юу хүсэж байна?`, `I only want good things for you, ${petName(ctx.ch).en}. As a ${w.en} you’d never be out of work. But what do you want?`)]
      if (p.role === 'mother' && said(s, 'talk:mom6:honest')) out.push(them('Чи жаахан байхдаа анхны хонхноосоо айж байснаа надад хэлж байсан. Одоо ч гэсэн надад үнэнээ хэлээрэй.', 'When you were little you told me you were scared of your first day. Tell me the truth now too.'))
      return out
    },
    intro: (s) => b(`Сургуулиа төгсөхийн өмнөх жил ${parentWord(talkingParent(s)?.role).mn} чинь ирээдүйн тухай асуув. Тэгээд:`, `The year before you finished school, your ${parentWord(talkingParent(s)?.role).en} asked about your future, and then said:`),
    answers: (s, ctx) => {
      const p = talkingParent(s)!
      const c: CastId = p.role === 'mother' ? 'mother' : 'father'
      const w = parentWish(s, ctx)
      const d = DREAM[topSkill(s)]
      const keep = (st: LifeState) => remember(st, 'talk:parent17who', p.role)
      return [
        ans('follow', [`Таны зөв, ${w.mn} болъё`, `You’re right, I’ll be a ${w.en}`], ['Гэр бүл тайвшрана; өөрийн мөрөөдөл хойшилно', 'The family is relieved; your own dream waits'],
          p.role === 'father' ? ['Сайн байна. Чамаар бахархаж байна.', 'Good. I’m proud of you.'] : ['Ээж нь баярлаж байна. Чи ухаантай хүүхэд.', 'I’m so glad. You’re a sensible one.'],
          (st) => { keep(st); addTrust(st, c, 6); st.happiness = clamp(st.happiness - 2); st.education = clamp(st.education + 2) }),
        ans('own', [`Би ${d.mn} болохыг хүсэж байна`, `I want to be a ${d.en}`], ['Өөрийнхөөрөө; маргаан гарч магадгүй', 'Your own way; there may be an argument'],
          ['Хм. Тэгээд түүгээр чинь гэдэс цадах уу?', 'Hm. And will that put food on the table?'],
          (st) => { keep(st); st.happiness = clamp(st.happiness + 3) }),
        ans('time', ['Жаахан бодох хугацаа өгөөч', 'Give me a little time to think'], ['Яарахгүй', 'No rush'],
          ['Болно. Гэхдээ хэт удаж болохгүй шүү.', 'All right. But don’t take too long.'],
          (st) => { keep(st); addTrust(st, c, 2) }),
      ]
    },
  },
  // ——— 17, part two: when you chose your own way ———
  {
    id: 'talk:parent17b', cast: 'father', category: 'family', important: true,
    due: (s, ctx) => rulesV10(ctx) && s.age === 17 && said(s, 'talk:parent17:own') && !!talkingParent(s) && once(ctx, 'talk:parent17b'),
    who: (s) => { const p = talkingParent(s)!; return { name: p.name, role: CAST_ROLE[p.role as CastId] } },
    title: () => b('Ирээдүйн тухай яриа', 'A talk about the future'),
    lines: (s) => [
      them('Хм. Тэгээд түүгээр чинь гэдэс цадах уу?', 'Hm. And will that put food on the table?'),
      narr(`${talkingParent(s)!.role === 'mother' ? 'Ээж' : 'Аав'} чинь чиний хариуг хүлээн чимээгүй суув.`, `Your ${talkingParent(s)!.role} sits quietly, waiting for your answer.`),
    ],
    intro: (s) => b(`Мөрөөдлөө хэлэхэд ${parentWord(talkingParent(s)?.role).mn} чинь эхлээд эргэлзсэн ч, эцэст нь:`, `When you told them your dream, your ${parentWord(talkingParent(s)?.role).en} hesitated at first, and then said:`),
    answers: (s) => {
      const c: CastId = talkingParent(s)!.role === 'mother' ? 'mother' : 'father'
      return [
        ans('prove', ['Би чадна гэдгээ харуулна', 'I’ll show you I can do it'], ['Зориг; амлалт', 'Courage; a promise to keep'],
          ['Хүний эрхээр жаргахаар өөрийн эрхээр зовсон нь дээр гэдэг. За, оролдоод үз.', 'They say it’s better to struggle by your own will than to be happy by someone else’s. All right, try.'],
          (st) => { addTrust(st, c, 4); bump(st, topSkill(st), 6); st.happiness = clamp(st.happiness + 3) }),
        ans('both', ['Хоёуланг нь хослуулах арга олъё', 'Let’s find a way to combine both'], ['Буулт; хоёуланд нь цаг гаргана', 'A compromise; time for both'],
          ['Ухаантай санаа байна. Тэгье.', 'That’s a wise idea. Let’s do that.'],
          (st) => { addTrust(st, c, 7); st.education = clamp(st.education + 2); bump(st, topSkill(st), 3) }),
        ans('upset', ['Та ойлгохгүй л дээ', 'You just don’t understand'], ['Уур гарна; харилцаа хөрнө', 'Anger; things cool between you'],
          ['...За. Өөрөө мэд.', '...Fine. Suit yourself.'],
          (st) => { addTrust(st, c, -8); st.happiness = clamp(st.happiness - 2) }),
      ]
    },
  },
  // ——— early twenties: the friend needs money ———
  {
    id: 'talk:friend23', cast: 'friend', category: 'lifestyle',
    due: (s, ctx) => rulesV10(ctx) && s.age >= 21 && s.age <= 28 && s.cash >= ctx.W * 2 && once(ctx, 'talk:friend23') && roll(ctx, 'friend23', s.age).chance(0.3),
    who: (s) => ({ name: s.kin.friend }),
    title: () => b('Хуучин найзын дуудлага', 'A call from an old friend'),
    lines: (s) => {
      const out = [
        narr(`${s.kin.friend} олон сарын дараа утасдав. Хоолой нь ядарсан сонсогдоно.`, `${s.kin.friend} calls after many months. They sound tired.`),
        them('Найзаа, сонин юу байна? ...Үнэнээ хэлэхэд надад тусламж хэрэг болчихлоо. Түрээсээ төлж чадахгүй нь. Хоёр сарын цалинтай тэнцэх мөнгө зээлж болох уу? Удахгүй өгнө, ам өгье.', 'Hey, how are things? ...Honestly, I need help. I can’t make rent. Could you lend me about two months’ pay? I’ll pay you back soon, I promise.'),
      ]
      if (said(s, 'talk:friend11:explain')) out.push(them('Чи надад математик тайлбарлаж өгдөг байсныг санаж байна уу? Чамаас өөр хэнээс гуйхаа мэдэхгүй байна.', 'Remember when you used to explain maths to me? You’re the only one I can ask.'))
      else if (said(s, 'talk:friend11:no')) out.push(them('Чи бага байхдаа ч шулуухан хүн байсан. Тийм болохоор гуйхаас ичиж байна.', 'You were always straight with me, even as kids. That’s why this is hard to ask.'))
      return out
    },
    intro: (s) => b(`Хүнд үедээ ${s.kin.friend} чамаас мөнгө зээлэхийг гуйв. Чиний хариуг сонсоод:`, `In a hard moment ${s.kin.friend} asked to borrow money. Hearing your answer, they said:`),
    answers: () => [
      ans('lend', ['За, зээлье', 'OK, I’ll lend it'], ['Найз тусламж авна; буцаж ирэх эсэх тодорхойгүй', 'Your friend gets help; repayment is uncertain'],
        ['Чи үнэхээр... Баярлалаа. Мартахгүй шүү.', 'You really... Thank you. I won’t forget this.'],
        (s, ctx, r) => {
          s.cash -= ctx.W * 2; addTrust(s, 'friend', 10)
          // Whether it comes back is settled now (seeded) and paid next year (consequences.ts).
          if (r.chance(0.65)) remember(s, 'loan', 'back')
          return { why: [b('Найздаа зээлсэн мөнгө буцаж ирэх магадлал ~65% (загварын таамаг).', 'Chance a loan to a friend comes back: ~65% (model assumption).')] }
        }),
      ans('half', ['Хагасыг нь өгье, буцааж өгөх хэрэггүй', 'I’ll give you half, no need to pay it back'], ['Бэлэг; бага эрсдэл', 'A gift; less risk'],
        ['Чи... Тэгэх хэрэггүй ээ. За, баярлалаа. Нэг өдөр би ч гэсэн чамд тусална.', 'You... you don’t have to. Okay, thank you. One day I’ll help you too.'],
        (s, ctx) => { s.cash -= ctx.W; addTrust(s, 'friend', 8) }),
      ans('no', ['Уучлаарай, одоо боломжгүй байна', 'Sorry, I can’t right now'], ['Хуримтлал хэвээр; найз гомдож магадгүй', 'Savings stay; your friend may be hurt'],
        ['Ойлголоо. Зүгээр ээ, ямар нэг юм бодож олно.', 'I get it. It’s fine, I’ll figure something out.'],
        (s) => { addTrust(s, 'friend', -7) }),
    ],
  },
  // ——— career: the manager offers a big project ———
  {
    id: 'talk:boss', cast: 'boss', category: 'career',
    due: (s, ctx) => rulesV10(ctx) && rulesV7(ctx) && !!s.employment && !!s.job && !s.retired && s.age >= 26 && s.age <= 48 && s.employment.since < s.age && once(ctx, 'talk:boss') && roll(ctx, 'boss', s.age).chance(0.2),
    who: (s, ctx) => ({ name: bossName(ctx.ch, s.employment!.employer.en) }),
    title: () => b('Даргын өрөөнд', 'In the manager’s office'),
    lines: (s, ctx) => [
      narr(`Дарга ${bossName(ctx.ch, s.employment!.employer.en)} чамайг өрөөндөө дуудав. (${s.employment!.employer.mn})`, `${bossName(ctx.ch, s.employment!.employer.en)}, your manager at ${s.employment!.employer.en}, calls you into the office.`),
      them('Суугаарай. Ирэх улиралд бид шинэ төсөл эхлүүлнэ. Хугацаа шахуу, ачаалал их. Би Таныг ахлуулахаар бодож байна. Ямар бодолтой байна?', 'Have a seat. Next quarter we’re starting a new project. Tight deadlines, a lot of work. I’m thinking of putting you in charge. What do you say?'),
    ],
    intro: (s, ctx) => b(`${bossName(ctx.ch, s.employment!.employer.en)} дарга шинэ төсөл ахлахыг санал болгов. Чиний хариуг сонсоод:`, `Your manager ${bossName(ctx.ch, s.employment!.employer.en)} offered you a big project. Hearing your answer:`),
    answers: (s, ctx) => {
      // Whether the manager agrees to a raise is settled before you ask (seeded), so the reply is fixed.
      const yes = Rng.from(ctx.seed, 'boss-terms', s.age).chance(clamp(0.3 + (s.career - 50) / 100, 0.15, 0.7))
      const own = (st: LifeState) => { talks(st).bossOf = st.employment?.employer.en }
      return [
        ans('lead', ['Тийм ээ, хариуцъя', 'Yes, I’ll lead it'], ['Карьер урагшилна; ядаргаа, гэр бүлд бага цаг', 'Career moves; tiredness, less family time'],
          ['Сайн. Үр дүнг нь харъя.', 'Good. Let’s see results.'],
          (st) => { own(st); addTrust(st, 'boss', 10); st.career = clamp(st.career + 6); st.health = clamp(st.health - 3); st.relationships = clamp(st.relationships - 2) }),
        ans('terms', ['Цалингийн тухай ярилцаж болох уу?', 'Can we talk about the pay?'], ['Зоригтой; хариу нь тодорхойгүй', 'Bold; the answer is uncertain'],
          yes ? ['Шударга хүсэлт. Цалинг тань 8% нэмье.', 'A fair request. We’ll raise your pay by 8%.'] : ['Одоогоор төсөв алга. Гэхдээ санаж явъя.', 'There’s no budget for it right now. But I’ll keep it in mind.'],
          (st) => {
            own(st)
            if (yes) { if (st.employment) st.employment.pay *= 1.08; addTrust(st, 'boss', 3); st.career = clamp(st.career + 4) } else addTrust(st, 'boss', -2)
          }),
        ans('family', ['Одоо гэр бүлдээ илүү цаг гаргах хэрэгтэй байна', 'Right now I need more time for my family'], ['Гэр бүл; дэвших боломж хойшилно', 'Family first; promotion waits'],
          ['Ойлгож байна. Гэр бүл чухал. Дараагийн удаа.', 'I understand. Family matters. Next time, then.'],
          (st) => { own(st); addTrust(st, 'boss', -3); st.relationships = clamp(st.relationships + 4) }),
      ]
    },
  },
  // ——— partner: are we still us? ———
  {
    id: 'talk:partner', cast: 'partner', category: 'family',
    due: (s, ctx) => rulesV10(ctx) && s.partner && living(s.kin.partner) && s.age >= 28 && s.age <= 50 && once(ctx, 'talk:partner') && roll(ctx, 'partner', s.age).chance(said(s, 'talk:boss:lead') ? 0.5 : 0.15),
    who: (s) => ({ name: s.kin.partner!.name }),
    title: () => b('Гал тогооны яриа', 'A talk in the kitchen'),
    lines: (s) => [
      s.kin.kids.some((k) => k.alive && k.age < 16)
        ? narr(`Хүүхдүүд унтсаны дараа ${s.kin.partner!.name} гал тогоонд чамайг хүлээж байв.`, `After the children are asleep, ${s.kin.partner!.name} is waiting for you in the kitchen.`)
        : narr(`Оройн хоолны дараа ${s.kin.partner!.name} чамтай ярилцах юм байгаагаа хэлэв.`, `After dinner ${s.kin.partner!.name} says there is something to talk about.`),
      said(s, 'talk:boss:lead')
        ? them('Чи тэр төслийг хүлээж авснаас хойш би чамайг гэртээ бараг харсангүй. Би ганцаардаж байна.', 'Since you took on that project I’ve barely seen you at home. I feel alone.')
        : them('Сүүлийн үед бид хоёр зөвхөн төлбөр, ажлын тухай л ярьдаг болсон. Хамгийн сүүлд хоёулаа хаа нэг газар явсан нь хэзээ билээ?', 'Lately all we talk about is bills and work. When did the two of us last go anywhere together?'),
    ],
    intro: (s) => b(`${s.kin.partner!.name} бид хоёрын харилцааны тухай ярихад:`, `When you and ${s.kin.partner!.name} talked about the two of you:`),
    answers: () => {
      const bond = (st: LifeState, n: number) => { const m = st.kin.partner?.mate; if (m) m.bond = Math.round(clamp(m.bond + n)) }
      return [
        ans('trip', ['Хоёулаа хаа нэг газар явъя', 'Let’s go away somewhere, just us'], ['Мөнгө зарна; ойртоно', 'Costs money; brings you closer'],
          ['Үнэн үү? ...Чамтай аялах ямар байдгийг бүр мартчихсан байна.', 'Really? ...I’d almost forgotten what it’s like to travel with you.'],
          (st, ctx) => { st.cash -= ctx.W * 0.6; bond(st, 10); st.happiness = clamp(st.happiness + 3); addTrust(st, 'partner', 8) }),
        ans('home', ['Ажлаа багасгаж, гэртээ илүү байя', 'I’ll cut back on work and be home more'], ['Гэр бүл ойртоно; карьер удаашрна', 'Family grows closer; career slows'],
          ['Чи үүнийг үнэхээр хийх юм уу? ...Баярлалаа.', 'You’d really do that? ...Thank you.'],
          (st, ctx) => { if (rulesV7(ctx)) st.yearFocus = 'family'; st.career = clamp(st.career - 3); bond(st, 8); addTrust(st, 'partner', 6) }),
        ans('explain', ['Энэ бүхнийг бид хоёрын төлөө хийж байна шүү дээ', 'I’m doing all this for us, you know'], ['Үнэн ч, ганцаардлыг нь арилгахгүй', 'True, but it doesn’t ease the loneliness'],
          ['Мэдэж байна. Гэхдээ надад мөнгө биш, чи хэрэгтэй байна.', 'I know. But it’s you I need, not the money.'],
          (st) => { bond(st, -4); addTrust(st, 'partner', -4) }),
      ]
    },
  },
  // ——— your teenage child asks you something big ———
  {
    id: 'talk:child15', cast: 'child', category: 'family', important: true,
    due: (s, ctx) => rulesV10(ctx) && eldestChild(s)?.age === 15 && !!eldestChild(s)?.child && once(ctx, 'talk:child15'),
    who: (s) => ({ name: eldestChild(s)!.name, role: eldestChild(s)!.role === 'son' ? b('Хүү', 'Son') : b('Охин', 'Daughter') }),
    title: () => b('Хүүхдийн чинь хүсэлт', 'Your child asks'),
    lines: (s, ctx) => {
      const k = eldestChild(s)!
      const a = addressParent(ctx)
      const abroad = (k.child?.school ?? 50) >= 65
      const out = [
        narr(`${k.name} хаалгаа тогшоод өрөөнд чинь орж ирэв. Гартаа утсаа эргүүлсээр.`, `${k.name} knocks and comes into your room, turning a phone over and over.`),
        abroad
          ? them(`${a.mn}, нэг юм ярих гэсэн юм. Сургууль дээр гадаадад нэг жил солилцоогоор сурах хөтөлбөр байна. Би шалгалтад нь тэнцсэн. Гэхдээ зардал нь... их.`, `${a.en}, I need to talk to you. There’s a one-year exchange programme abroad. I passed the test. But it costs... a lot.`)
          : them(`${a.mn}, би урлагийн сургуульд орохыг хүсэж байна. Бүгд "түүгээр яаж амьдрах юм" гэдэг. Харин та юу гэж бодож байна?`, `${a.en}, I want to go to art school. Everyone says, “How will you live off that?” What do you think?`),
      ]
      const who = saidIn(s, 'talk:parent17who')
      if (said(s, 'talk:parent17:own')) out.push(narr(`Чи өөрийн ${who === 'mother' ? 'ээжийн' : 'аавын'} тэр асуултыг санав: "Тэгээд түүгээр чинь гэдэс цадах уу?"`, `You remember your own ${who === 'mother' ? 'mother' : 'father'}’s question: “And will that put food on the table?”`))
      return out
    },
    intro: (s) => b(`15 настай ${eldestChild(s)!.name} том хүсэлтээ хэлэхэд, чиний хариуг сонсоод:`, `When ${eldestChild(s)!.name}, fifteen, came to you with a big wish and heard your answer:`),
    answers: (s) => {
      const k = eldestChild(s)!
      const abroad = (k.child?.school ?? 50) >= 65
      const bond = (st: LifeState, n: number) => { const c = eldestChild(st)?.child; if (c) c.bond = Math.round(clamp(c.bond + n)) }
      return [
        ans('support', abroad ? ['Явах хэрэгтэй. Мөнгийг нь бид шийднэ', 'You should go. We’ll find the money'] : ['Мөрөөдлөө дага, би чамайг дэмжинэ', 'Follow your dream, I’m behind you'],
          abroad ? ['Их мөнгө; хүүхэд чинь өөртөө итгэнэ', 'A lot of money; your child grows in confidence'] : ['Хүүхэд чинь өөртөө итгэнэ', 'Your child grows in confidence'],
          ['Үнэхээр үү?! Баярлалаа! Би таныг гомдоохгүй ээ.', 'Really?! Thank you! I won’t let you down.'],
          (st, ctx) => { st.cash -= ctx.W * (abroad ? 3 : 0.5); bond(st, 10); addTrust(st, 'child', 10); const c = eldestChild(st)?.child; if (c) c.school = Math.round(clamp(c.school + (abroad ? 5 : 2))) }),
        ans('worry', ['Санаа зовж байгаагаа хэлье, гэхдээ шийдвэр чинийх', 'I’ll tell you my worries, but it’s your choice'], ['Шударга; хүүхэд өөрөө шийднэ', 'Honest; your child decides'],
          ['Сонссонд баярлалаа. Би сайн бодно.', 'Thanks for listening. I’ll think it over.'],
          (st) => { bond(st, 5); addTrust(st, 'child', 5) }),
        ans('later', ['Эхлээд сургуулиа сайн төгс, дараа нь ярья', 'Finish school well first, then we’ll talk'], ['Болгоомжтой; хүүхэд гомдож магадгүй', 'Careful; your child may feel let down'],
          ['...За. Ойлголоо.', '...Fine. Got it.'],
          (st) => { bond(st, -4); addTrust(st, 'child', -4); const c = eldestChild(st)?.child; if (c) c.school = Math.round(clamp(c.school + 3)) }),
      ]
    },
  },
  // ——— an ageing parent calls ———
  {
    id: 'talk:parentOld', cast: 'mother', category: 'family', important: true,
    due: (s, ctx) => {
      const p = motherFirst(s)
      return rulesV10(ctx) && !!p && p.age >= 70 && s.age >= 36 && once(ctx, 'talk:parentOld') && roll(ctx, 'parentOld', s.age).chance(0.3)
    },
    who: (s) => { const p = motherFirst(s)!; return { name: p.name, role: CAST_ROLE[p.role as CastId] } },
    title: (s) => b(motherFirst(s)!.role === 'mother' ? 'Ээжийн дуудлага' : 'Аавын дуудлага', motherFirst(s)!.role === 'mother' ? 'Your mother calls' : 'Your father calls'),
    lines: (s, ctx) => {
      const p = motherFirst(s)!
      const out: TalkLine[] = p.role === 'mother'
        ? [narr('Ээж чинь утасдав. Ард нь цай буцалж байгаа чимээ сонсогдоно.', 'Your mother calls. You can hear tea boiling in the background.'),
          them(`${petName(ctx.ch).mn.charAt(0).toUpperCase() + petName(ctx.ch).mn.slice(1)}, хоолоо идсэн үү? ...Би зүгээр, зүгээр. Зүгээр л дуу чинь сонсох гэсэн юм. Сүүлийн үед хөл өвдөөд, гадагшаа их гарахгүй байна.`, `Have you eaten, ${petName(ctx.ch).en}? ...I’m fine, I’m fine. I just wanted to hear your voice. My legs have been aching lately, so I don’t go out much.`)]
        : [narr('Аав чинь утасдав. Удаан чимээгүй байснаа ярьж эхлэв.', 'Your father calls. He is quiet for a while before he speaks.'),
          them('Сайн уу. ...Юу байна. Би зүгээр. Хашааны хаалга эвдэрчихлээ, засах хүн алга.', 'Hello. ...How are things. I’m fine. The yard gate broke, and there’s no one to fix it.')]
      const p17 = saidIn(s, 'talk:parent17who') === p.role ? saidIn(s, 'talk:parent17') : undefined
      if (p17 === 'own') out.push(them('Чи тэр үед өөрийнхөөрөө явсан нь зөв байжээ. Одоо л ойлгож байна.', 'You were right to go your own way back then. I see that now.'))
      else if (p17 === 'follow') out.push(them('Чи тэр үед бидний үгийг дагасан. Заримдаа гэмшдэг үү?', 'Back then you did what we asked. Do you ever regret it?'))
      else if (p.role === 'mother' && said(s, 'talk:mom6:honest')) out.push(them('Чамайг анхны хонхноосоо айгаад надад хэлж байсныг санаж байна. Одоо том хүн болчихоод...', 'I remember you telling me you were scared of your first day. And now look at you, all grown up...'))
      return out
    },
    intro: (s) => b(`Настай ${parentWord(motherFirst(s)?.role).mn} чинь утасдахад, чиний хариуг сонсоод:`, `When your elderly ${parentWord(motherFirst(s)?.role).en} called and heard your answer:`),
    answers: (s) => {
      const p = motherFirst(s)!
      const c: CastId = p.role === 'mother' ? 'mother' : 'father'
      return [
        ans('visit', ['Энэ амралтаар очно оо', 'I’ll come this weekend'], ['Цаг, замын зардал; ойртоно', 'Time and travel costs; closer ties'],
          p.role === 'mother' ? ['Үнэн үү? Тэгвэл бууз хийгээд хүлээж байя.', 'Really? Then I’ll make buuz and wait for you.'] : ['За. Хаалгыг хамт засъя.', 'Good. We’ll fix the gate together.'],
          (st, ctx) => { st.cash -= ctx.W * 0.3; st.relationships = clamp(st.relationships + 6); st.happiness = clamp(st.happiness + 3); addTrust(st, c, 8) }),
        ans('live', ['Манайд ирж хамт амьдраач', 'Come and live with us'], ['Ойр байна; гэрт ачаалал нэмэгдэнэ', 'Close by; more to manage at home'],
          ['Чамд дарамт болохгүй гэж үү? ...За, бодъё оо.', 'Won’t I be a burden? ...All right, let me think about it.'],
          (st, ctx) => { st.cash -= ctx.W * 0.5; st.relationships = clamp(st.relationships + 8); st.happiness = clamp(st.happiness + 1); addTrust(st, c, 10) }),
        ans('call', ['Долоо хоног бүр утасдаж байя', 'I’ll call every week'], ['Хялбар; биечлэн уулзахгүй', 'Easy; not the same as being there'],
          ['Тэгээрэй. Дуу чинь сонсогдохоор л болно.', 'Do that. Hearing your voice is enough.'],
          (st) => { st.relationships = clamp(st.relationships + 2); addTrust(st, c, 3) }),
      ]
    },
  },
  // ——— around fifty: the friend again ———
  {
    id: 'talk:friend50', cast: 'friend', category: 'lifestyle',
    due: (s, ctx) => rulesV10(ctx) && s.age >= 48 && s.age <= 58 && once(ctx, 'talk:friend50') && roll(ctx, 'friend50', s.age).chance(0.3),
    who: (s) => ({ name: s.kin.friend }),
    title: (s) => (trustOf(s, 'friend') >= 62 ? b('Хуучин найзын урилга', 'An invitation from an old friend') : b('Олон жилийн дараа', 'After many years')),
    lines: (s) => {
      const close = trustOf(s, 'friend') >= 62
      const out = close
        ? [them('Хөөе, хөгшөөн! Бид хоёр тавь хүрэх нь ээ. Ангийнхнаа цуглуулаад хөдөө гаръя. Чи ирэхгүй бол болохгүй шүү!', 'Hey, old timer! We’re both hitting fifty. Let’s get the class together and head out to the countryside. It’s no good without you!')]
        : [narr(`Олон жил сураггүй байсан ${s.kin.friend} мессеж бичжээ.`, `${s.kin.friend}, who you hadn’t heard from in years, sends a message.`),
          them('Сайн уу... Бид хоёр олон жил ярьсангүй шүү. Би чамайг санаж явсан. Хуучин зүйлсийн төлөө уучлаарай гэж хэлмээр санагдлаа.', 'Hi... We haven’t spoken in years. I’ve missed you. I wanted to say sorry for the old stuff.')]
      if (said(s, 'talk:friend23:lend')) out.push(said(s, 'loan:back')
        ? them('Тэр үед чи надад мөнгө зээлээгүй бол би яах байсныг мэдэхгүй.', 'If you hadn’t lent me that money back then, I don’t know what I’d have done.')
        : them('Тэр мөнгийг чинь одоо ч буцааж өгч амжаагүйдээ ичдэг. Энэ удаа өгье.', 'I’m still ashamed I never paid you back. Let me do it this time.'))
      return out
    },
    intro: (s) => b(`Тавь гарсан хойноо хуучин найз ${s.kin.friend} чинь дахин холбогдоход:`, `In your fifties, talking again with ${s.kin.friend}:`),
    answers: (s, ctx) => {
      const close = trustOf(s, 'friend') >= 62
      const repay = (st: LifeState) => {
        if (said(st, 'talk:friend23:lend') && !said(st, 'loan:back') && !said(st, 'loan:late')) { st.cash += ctx.W * 2; remember(st, 'loan', 'late') }
      }
      return close
        ? [
          ans('go', ['Мэдээж явна!', 'Of course I’ll come!'], ['Хөгжилтэй; бага зардал', 'Fun; a little cost'],
            ['Ёстой! Майхнаа бэлдээрэй.', 'Yes! Get your tent ready.'],
            (st) => { repay(st); st.cash -= ctx.W * 0.3; st.happiness = clamp(st.happiness + 6); addTrust(st, 'friend', 5) }),
          ans('host', ['Манайд цуглацгаая', 'Let’s all meet at my place'], ['Зардал; дурсамжтай орой', 'Costs a bit; an evening of memories'],
            ['Чи үргэлж л ийм байсан даа. За, би бялуу авчирна.', 'You were always like this. Okay, I’ll bring the cake.'],
            (st) => { repay(st); st.cash -= ctx.W * 0.4; st.relationships = clamp(st.relationships + 6); addTrust(st, 'friend', 7) }),
          ans('busy', ['Ажил их байна, дараа уулзъя', 'Too much work, maybe later'], ['Цаг хэмнэнэ; найз гомдоно', 'Saves time; your friend is disappointed'],
            ['Чи үргэлж завгүй... За яахав.', 'Always busy... Oh well.'],
            (st) => { repay(st); addTrust(st, 'friend', -5) }),
        ]
        : [
          ans('meet', ['Би ч бас уучлалт гуйя. Уулзъя', 'I’m sorry too. Let’s meet'], ['Эвлэрэх боломж', 'A chance to make up'],
            ['Үнэн үү? ...Би хуучин кафе дээрээ хүлээж байя.', 'Really? ...I’ll wait for you at our old café.'],
            (st) => { repay(st); addTrust(st, 'friend', 15); st.happiness = clamp(st.happiness + 5) }),
          ans('thanks', ['Баярлалаа. Сайн яваарай', 'Thank you. Take care'], ['Эелдэг; зай хэвээр', 'Kind; the distance stays'],
            ['Чи ч гэсэн. Сайн яваарай.', 'You too. Take care.'],
            (st) => { repay(st); addTrust(st, 'friend', 3) }),
          ans('past', ['Өнгөрсөн нь өнгөрсөн', 'The past is the past'], ['Хаалгаа хаана', 'You close the door'],
            ['...Ойлголоо.', '...I understand.'],
            (st) => { repay(st); addTrust(st, 'friend', -5) }),
        ]
    },
  },
  // ——— later life: the grown child invites you ———
  {
    id: 'talk:childOld', cast: 'child', category: 'family', important: true,
    due: (s, ctx) => rulesV10(ctx) && s.age >= 66 && (eldestChild(s)?.age ?? 0) >= 30 && once(ctx, 'talk:childOld') && roll(ctx, 'childOld', s.age).chance(0.3),
    who: (s) => ({ name: eldestChild(s)!.name, role: eldestChild(s)!.role === 'son' ? b('Хүү', 'Son') : b('Охин', 'Daughter') }),
    title: () => b('Хүүхдийн чинь санал', 'Your child’s offer'),
    lines: (s, ctx) => {
      const k = eldestChild(s)!
      const a = addressParent(ctx)
      const grand = (k.child?.grandkids ?? 0) > 0
      const out = [
        them(`${a.mn}, бид ярилцсан л даа. Та манайд ирж амьдраач. ${grand ? 'Ач нар чинь таныг үргэлж асуудаг.' : 'Ганцаараа байгаа чинь бидний санааг зовоож байна.'}`, `${a.en}, we’ve talked it over. Come and live with us. ${grand ? 'The grandchildren always ask about you.' : 'We worry about you being on your own.'}`),
      ]
      if (said(s, 'talk:child15:support')) out.push(them('Та намайг тэр үед дэмжсэнийг би хэзээ ч мартаагүй.', 'I never forgot how you backed me back then.'))
      else if (said(s, 'talk:child15:later')) out.push(them('Тэр үед та "эхлээд сургуулиа төгс" гэж хэлсэн. Одоо ойлгож байна, та миний төлөө санаа зовж байсан юм.', 'Back then you told me to finish school first. I understand now: you were worried for me.'))
      return out
    },
    intro: (s) => b(`Том болсон ${eldestChild(s)!.name} чамайг хамт амьдрахыг урихад, чиний хариуг сонсоод:`, `When your grown-up child ${eldestChild(s)!.name} asked you to move in, and heard your answer:`),
    answers: () => [
      ans('move', ['За, нүүж очъё', 'All right, I’ll move in'], ['Ач нартайгаа ойр; өөрийн гэр үгүй', 'Close to family; no home of your own'],
        ['Өрөөг чинь аль хэдийн бэлдчихсэн байгаа!', 'Your room is already ready!'],
        (s) => { s.relationships = clamp(s.relationships + 8); s.happiness = clamp(s.happiness + 3); addTrust(s, 'child', 6) }),
      ans('near', ['Ойрхон байр олоод нүүе', 'I’ll find a place nearby'], ['Бие даасан, гэхдээ ойр', 'Independent, but close'],
        ['Тэгвэл бид өдөр бүр уулзаж болно. Сайхан санаа.', 'Then we can see each other every day. Good idea.'],
        (s, ctx) => { s.cash -= ctx.W * 1.5; s.relationships = clamp(s.relationships + 5); s.happiness = clamp(s.happiness + 2); addTrust(s, 'child', 4) }),
      ans('stay', ['Би өөрийн гэртээ байя, та нар ойр ойрхон ирээрэй', 'I’ll stay in my own home; come and visit often'], ['Бие даасан; заримдаа ганцаардна', 'Independent; sometimes lonely'],
        ['За. Гэхдээ ням гараг бүр очно шүү.', 'Okay. But we’re coming every Sunday.'],
        (s) => { s.happiness = clamp(s.happiness + 1); addTrust(s, 'child', 1) }),
    ],
  },
  // ——— the teacher remembers you ———
  {
    id: 'talk:teacherOld', cast: 'teacher', category: 'education',
    due: (s, ctx) => rulesV10(ctx) && s.age >= 30 && s.age <= 42 && said(s, 'talk:teacher14:yes') && (s.career >= 60 || s.eduLevel >= 3) && once(ctx, 'talk:teacherOld') && roll(ctx, 'teacherOld', s.age).chance(0.25),
    who: (_s, ctx) => ({ name: teacherName(ctx.ch) }),
    title: () => b('Хуучин багшийн захидал', 'A letter from your old teacher'),
    lines: (_s, ctx) => [
      narr('Шуудангаар гараар бичсэн захидал ирэв.', 'A handwritten letter arrives in the post.'),
      them(`${given(ctx)}, сайн байна уу! Би ${teacherName(ctx.ch)} багш чинь байна. Чиний тухай сонсоод баярласандаа бичлээ. Хичээлийн дараа олимпиадад бэлддэг байсан тэр сурагч минь одоо ийм болжээ. Бахархаж байна.`, `Hello ${given(ctx)}! It’s your old teacher, ${teacherName(ctx.ch)}. I heard about you and was so glad I had to write. The pupil who stayed after class to prepare for the olympiad has come so far. I’m proud of you.`),
    ],
    intro: (_s, ctx) => b(`Олон жилийн дараа ${teacherName(ctx.ch)} багш чинь захидал бичжээ. Хариуд нь чамаас:`, `Years later your teacher ${teacherName(ctx.ch)} wrote to you. In return:`),
    answers: () => [
      ans('school', ['Сургууль дээр очиж сурагчидтай ярилцъя', 'I’ll visit the school and talk to the pupils'], ['Цаг гарна; сэтгэл ханамж', 'Takes time; deeply rewarding'],
        ['Сурагчид маань чамаас их зүйл сурна даа. Хүлээж байна.', 'My pupils will learn so much from you. I’ll be waiting.'],
        (s) => { s.happiness = clamp(s.happiness + 4); addTrust(s, 'teacher', 6) }),
      ans('letter', ['Талархлын захидал бичье', 'I’ll write back to say thank you'], ['Энгийн, чин сэтгэлийн', 'Simple and sincere'],
        ['Захидлыг чинь ширээн дээрээ хадгална аа.', 'I’ll keep your letter on my desk.'],
        (s) => { s.happiness = clamp(s.happiness + 2); addTrust(s, 'teacher', 3) }),
    ],
  },
]

/** Scenes the character answers alone when the player wants only the big questions. */
export const SMALL_TALKS = ['talk:teacherOld']

/** Scenes as decisions: the prompt carries the speaker and lines, each option its reply. */
export const TALKS: (DecisionDef & { talk: (s: LifeState, ctx: Ctx) => TalkMeta })[] = SCENES.map((sc) => ({
  id: sc.id,
  due: sc.due,
  title: sc.title,
  text: (s, ctx) => {
    const l = sc.lines(s, ctx).filter((x) => x.who === 'them')
    return l[l.length - 1]?.text ?? b('', '')
  },
  talk: (s, ctx) => {
    const w = sc.who(s, ctx)
    return { cast: sc.cast, name: w.name, role: w.role ?? CAST_ROLE[sc.cast], lines: sc.lines(s, ctx) }
  },
  options: (s, ctx): DecisionOption[] => sc.answers(s, ctx).map((a) => ({ id: a.id, label: a.say, hint: a.hint, reply: a.reply })),
  apply: (s, ctx, optionId, r) => {
    const a = sc.answers(s, ctx).find((x) => x.id === optionId)!
    const intro = sc.intro(s, ctx)
    remember(s, sc.id, optionId)
    const res = a.then(s, ctx, r) || {}
    const text = b(`${intro.mn} "${a.reply.mn}"${res.more ? ' ' + res.more.mn : ''}`, `${intro.en} “${a.reply.en}”${res.more ? ' ' + res.more.en : ''}`)
    return { id: sc.id.replace(':', '-'), category: sc.category ?? 'family', title: sc.title(s, ctx), text, why: [b('Яриа: энэ хүн чиний хэлснийг санаж, дараа нь дурсана.', 'A conversation: they will remember what you said and bring it up later.'), ...(res.why ?? [])], important: sc.important }
  },
}))
