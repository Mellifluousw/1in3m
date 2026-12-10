import { countryByIso } from '../../data/countries/countries'
import { KAZAKH_MN, MORE_GIVEN, mongolianPool, MORE_KAZAKH_MN, WORLD_NAMES } from '../../data/names/names'
import { calibrate, individualQ, typicalHealth } from '../mortality/mortality'
import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import type { Personality } from '../character/personality'
import type { Bilingual, Character, EventRecord, Gender, LifeState } from '../types'

/**
 * The people around the character: parents, grandparents, siblings, partner and children.
 * Relatives age every year and face the same calibrated mortality model as the character
 * (life expectancy of the home country), so a parent's death is a statistical event, not a script.
 * Texts are gentle and non-graphic: the audience includes teenagers.
 */
export type KinRole = 'mother' | 'father' | 'grandmother' | 'grandfather' | 'brother' | 'sister' | 'partner' | 'son' | 'daughter'

export interface Kin {
  name: string
  role: KinRole
  age: number
  alive: boolean
  /** Long-term illness: raises mortality risk. */
  ill?: boolean
  /** Grandparents: which side of the family. */
  side?: 'maternal' | 'paternal'
  /** Older or younger than the character (siblings). */
  older?: boolean
  diedAtYourAge?: number
  /** Engine v8: a child of the character as a person of their own. */
  child?: ChildLife
  /** Engine v8: the partner's own work, health and how the relationship is going. */
  mate?: PartnerLife
  /** Engine v11: a sibling's life milestones already told (each wedding or move abroad happens once). */
  told?: string[]
  /** Engine v11: how often this partner has been asked the marriage question. */
  asked?: number
  /** Engine v13: the character's age when this partner and they got together. */
  since?: number
  /** Engine v13: how they met (chance, a friend's introduction, going out, an app, first love). */
  met?: 'chance' | 'friend' | 'out' | 'app' | 'firstLove'
  /** Engine v13: the one-year "where is this going" question has been answered. */
  checked?: boolean
}

export type ChildStage = 'baby' | 'kindergarten' | 'school' | 'student' | 'working' | 'looking' | 'home'

export interface ChildLife {
  health: number
  traits: Personality
  stage: ChildStage
  /** School performance 0–100 (grades, from traits, parent time and tutoring). */
  school: number
  /** How close the child feels to the character, 0–100. */
  bond: number
  /** Highest finished: 0 none, 1 secondary, 2 vocational, 3 bachelor. */
  eduLevel: number
  /** Years of study left at university or college. */
  studyLeft?: number
  /** Who pays university: the parent in full, half, or the child (loan, work, grant). */
  uniPaid?: 'full' | 'half' | 'self'
  occupationId?: string
  movedOut?: boolean
  married?: boolean
  grandkids?: number
  hadPox?: boolean
  /** Age (of the child) at the last serious health event, for a calm cool-down. */
  lastHard?: number
  /** Extra lessons paid this year. */
  tutor?: boolean
  /** Engine v11: the child's age at the last cold shown (at most one every two years). */
  lastCold?: number
}

export interface PartnerLife {
  occupationId: string | null
  /** Gross monthly pay in the engine's money unit (0 when not working). */
  pay: number
  bond: number
}

export interface Kinship {
  mother: Kin
  father: Kin | null
  grandparents: Kin[]
  siblings: Kin[]
  partner: Kin | null
  kids: Kin[]
  friend: string
  pet: null | { name: string; kind: 'dog' | 'cat' | 'horse'; age: number }
  parentsSplit: boolean
  /** Age at which the character lost a parent (used for a follow-up decision). */
  griefAge?: number
  griefFor?: KinRole
}

const b = (mn: string, en: string): Bilingual => ({ mn, en })

function pool(ch: Character) {
  const iso = ch.identity.birthplace.countryIso
  if (iso === 'MNG') {
    const kaz = KAZAKH_MN.female.includes(ch.identity.givenName) || KAZAKH_MN.male.includes(ch.identity.givenName)
    return kaz ? KAZAKH_MN : mongolianPool(ch.engineVersion)
  }
  return WORLD_NAMES[iso]
}

export const nameFor = (ch: Character, r: Rng, g: Gender) => {
  const p = pool(ch)
  return r.pick(g === 'female' ? p.female : p.male)
}

/** Engine v11: draw a name nobody in `taken` has (a few tries), so no two siblings or children share one. */
export function freshName(ch: Character, r: Rng, g: Gender, taken: (string | undefined)[]): string {
  if (ch.engineVersion < 11) return nameFor(ch, r, g)
  const p = pool(ch)
  const iso = ch.identity.birthplace.countryIso
  const more = iso === 'MNG' ? (p === KAZAKH_MN ? MORE_KAZAKH_MN : { male: [], female: [] }) : MORE_GIVEN[iso] ?? { male: [], female: [] }
  const all = g === 'female' ? [...p.female, ...more.female] : [...p.male, ...more.male]
  const t = new Set([ch.identity.givenName, ...taken])
  const free = all.filter((n) => !t.has(n))
  return r.pick(free.length ? free : all)
}

/** Names already in the family (v11 uniqueness). */
export const familyNames = (K: Kinship) => [K.mother.name, K.father?.name, ...K.grandparents.map((x) => x.name), ...K.siblings.map((x) => x.name), K.partner?.name, ...K.kids.map((x) => x.name), K.friend]

export function initialKin(ch: Character): Kinship {
  const r = Rng.from(ch.seed, 'kin')
  const f = ch.family
  const used: string[] = ch.identity.patronymic ? [ch.identity.patronymic] : []
  const name = (g: Gender) => { const n = freshName(ch, r, g, used); used.push(n); return n }
  const mother: Kin = { name: name('female'), role: 'mother', age: f.mother.age, alive: true }
  // In Mongolia the father's given name is the character's patronymic (овог).
  const father: Kin | null = f.father ? { name: ch.identity.patronymic ?? name('male'), role: 'father', age: f.father.age, alive: true } : null
  const grandparents: Kin[] = []
  for (const side of ['maternal', 'paternal'] as const) {
    const base = side === 'maternal' ? mother.age : (father?.age ?? mother.age + 3)
    for (const role of ['grandmother', 'grandfather'] as const) {
      const age = Math.round(base + clamp(r.normal(27, 3.5), 18, 40))
      // Older grandparents may already have passed before the birth (rough life-table odds).
      const gone = r.chance(clamp((age - 50) / 45, 0, 0.8))
      if (!gone) grandparents.push({ name: name(role === 'grandmother' ? 'female' : 'male'), role, age, alive: true, side })
    }
  }
  const siblings: Kin[] = []
  for (let i = 0; i < f.siblings; i++) {
    const g: Gender = r.chance(0.5) ? 'female' : 'male'
    siblings.push({ name: name(g), role: g === 'female' ? 'sister' : 'brother', age: Math.max(1, Math.min(mother.age - 17, 2 + i * r.int(2, 3))), alive: true, older: true })
  }
  siblings.sort((a, c) => c.age - a.age)
  const fg: Gender = r.chance(0.5) ? 'female' : 'male'
  return { mother, father, grandparents, siblings, partner: null, kids: [], friend: name(fg), pet: null, parentsSplit: false }
}

// ——— words ———

export const ROLE: Record<KinRole, Bilingual> = {
  mother: b('ээж', 'mother'),
  father: b('аав', 'father'),
  grandmother: b('эмээ', 'grandmother'),
  grandfather: b('өвөө', 'grandfather'),
  brother: b('ах/дүү', 'brother'),
  sister: b('эгч/дүү', 'sister'),
  partner: b('хань', 'partner'),
  son: b('хүү', 'son'),
  daughter: b('охин', 'daughter'),
}

/** "your grandmother Наран" etc. Mongolian siblings get the correct older/younger word. */
export function who(k: Kin, ch: Character): Bilingual {
  let mn = ROLE[k.role].mn
  if (k.role === 'brother') mn = k.older ? 'ах' : 'дүү'
  if (k.role === 'sister') mn = k.older ? 'эгч' : 'дүү'
  const enSide = k.side ? `${k.side === 'maternal' ? 'maternal' : 'paternal'} ` : ''
  const mnSide = k.side === 'maternal' ? 'нагац ' : ''
  const en = k.role === 'brother' || k.role === 'sister' ? `${k.older ? 'older' : 'younger'} ${k.role}` : `${enSide}${ROLE[k.role].en}`
  void ch
  return b(`${mnSide}${mn} ${k.name}`, `your ${en} ${k.name}`)
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const pick = <T,>(r: Rng, xs: readonly T[]) => r.pick(xs)

// ——— yearly family life ———

interface Ctx2 {
  ch: Character
  balanced: boolean
  fertility: number
}

/** Relatives' risk uses the home country's calibrated life table and a typical-health baseline. */
function kinQ(k: Kin, c: Ctx2) {
  const m = calibrate(countryByIso(c.ch.identity.birthplace.countryIso).lifeExpectancy)
  const h = typicalHealth(k.age) - (k.ill ? 18 : 0)
  // Balanced realism softens early losses of parents as it does for the character.
  return individualQ(m, k.age, h, c.balanced)
}

function loss(s: LifeState, k: Kin, c: Ctx2, r: Rng): EventRecord {
  const w = who(k, c.ch)
  const young = s.age < 18
  const close = k.role === 'mother' || k.role === 'father'
  const hit = close ? (young ? 18 : 11) : k.role === 'partner' ? 20 : k.role === 'son' || k.role === 'daughter' ? 24 : k.role === 'grandmother' || k.role === 'grandfather' ? (s.age < 25 ? 7 : 4) : 9
  s.happiness = clamp(s.happiness - hit)
  s.relationships = clamp(s.relationships - Math.round(hit / 3))
  k.alive = false
  k.diedAtYourAge = s.age
  const en = w.en.replace(/^your /, '')
  const texts: [string, string][] = close
    ? [
        [`${cap(w.mn)} ${k.age} насандаа бурхан болов. Гэр орон гэнэт нам гүм болж, ${k.role === 'mother' ? 'түүний хийдэг цай' : 'түүний инээд'} хаа сайгүй дутагдаж байлаа.`, `Your ${en} passed away at ${k.age}. The home went quiet all at once, and ${k.role === 'mother' ? 'her morning tea' : 'his laugh'} was missing from everything.`],
        [`${cap(w.mn)} ${k.age} насандаа өвчний улмаас хорвоогоос халив. Сүүлийн удаа хамт суухдаа хэлсэн үг нь чиний санаанаас гарахгүй.`, `Your ${en} died at ${k.age} after an illness. The last thing ${k.role === 'mother' ? 'she' : 'he'} said to you stayed with you for years.`],
        [`Нэг өглөө ${w.mn} ${k.age} насандаа гэнэт бурхан болсон мэдээ ирэв. Бүх хамаатан цугларч, чи анх удаа насанд хүрсэн хүн шиг санагдлаа.`, `One morning the news came: your ${en} had died suddenly at ${k.age}. The whole family gathered, and for the first time you felt like the grown-up.`],
      ]
    : k.role === 'grandmother' || k.role === 'grandfather'
      ? [
          [`${cap(w.mn)} ${k.age} насандаа тайван бурхан болов. ${k.role === 'grandmother' ? 'Боов хийх үнэр, үлгэр хоёр нь' : 'Морины тухай яриа, хөөрөг нь'} дурсамж болон үлдлээ.`, `Your ${en} passed away peacefully at ${k.age}. ${k.role === 'grandmother' ? 'The smell of her baking and her bedtime stories' : 'His stories about horses and his snuff bottle'} became memories.`],
          [`${cap(w.mn)} ${k.age} насандаа хорвоог орхив. Оршуулгын дараа гэр бүлийнхэн хуучин зургуудаа гаргаж үзэн шөнөжин ярилцлаа.`, `Your ${en} died at ${k.age}. After the funeral the family took out the old photos and talked late into the night.`],
        ]
      : [
          [`${cap(w.mn)} ${k.age} насандаа хорвоог орхив. Энэ бол чиний амьдралын хамгийн хүнд өдөр байлаа.`, `${cap(w.en)} died at ${k.age}. It was the hardest day of your life.`],
          [`${cap(w.mn)} ${k.age} насандаа бурхан болов. Хамт өнгөрүүлсэн өдрүүд чинь одоо илүү үнэтэй санагдана.`, `${cap(w.en)} passed away at ${k.age}. Every day you shared now feels more precious.`],
        ]
  const [mn, enT] = pick(r, texts)
  const why: Bilingual[] = [b('Хамаатнууд ч бас нас ахих тусам улсынхаа дундаж наслалтаар тохируулсан эрсдэлтэй тулгардаг.', 'Relatives age too, and face mortality risk calibrated to the country’s life expectancy.')]
  if (k.ill) why.push(b('Удаан хугацааны өвчин эрсдэлийг нэмсэн.', 'A long illness raised the risk.'))
  if (close && young) why.push(b('Бага насандаа эцэг эхээ алдах нь аз жаргал, гэр бүлийн санхүүд удаан нөлөөлдөг.', 'Losing a parent young weighs on happiness and family finances for years.'))
  return { id: k.role === 'mother' ? 'mother-died' : k.role === 'father' ? 'father-died' : k.role === 'partner' ? 'partner-died' : k.role.startsWith('grand') ? 'grandparent-died' : 'relative-died', category: 'family', important: close || k.role === 'partner' || k.role === 'son' || k.role === 'daughter', title: b(close ? `${cap(ROLE[k.role].mn)} бурхан болов` : `${cap(w.mn)} бурхан болов`, close ? `Your ${ROLE[k.role].en} died` : `${cap(w.en)} died`), text: b(mn, enT), why }
}

export function kinYear(s: LifeState, ch: Character, balanced: boolean, fertility: number, out: EventRecord[]) {
  const K = s.kin
  const c: Ctx2 = { ch, balanced, fertility }
  const r = Rng.from(ch.seed, 'kin-year', s.age)
  const everyone = [K.mother, K.father, ...K.grandparents, ...K.siblings, K.partner, ...K.kids].filter((k): k is Kin => !!k && k.alive)

  // Illness of a parent or partner (gentle; may lead to a care decision).
  for (const k of [K.mother, K.father, K.partner]) {
    if (!k || !k.alive || k.ill || k.age < 45) continue
    if (r.chance(0.006 + (k.age - 45) * 0.0012)) {
      k.ill = true
      const w = who(k, ch)
      s.happiness = clamp(s.happiness - 4)
      const [mn, en] = pick(r, [
        [`Эмч нар "${w.mn} удаан хугацаанд эмчлүүлэх шаардлагатай" гэж хэлэв. Гэрийнхэн ээлжлэн эмнэлэгт хоноглож эхэллээ.`, `Doctors said ${w.en} would need a long treatment. The family began taking turns at the hospital.`],
        [`${cap(w.mn)} сүүлийн үед их ядардаг болсныг чи анзаарав. Шинжилгээний хариу гэр бүлийг бүхэлд нь түгшээлээ.`, `You noticed ${w.en} getting tired more often. The test results worried the whole family.`],
      ] as [string, string][])
      out.push({ id: 'kin-ill', category: 'family', important: true, title: b(`${cap(ROLE[k.role].mn)} өвчтэй болов`, `Your ${ROLE[k.role].en} fell ill`), text: b(mn, en), why: [b('Нас ахих тусам архаг өвчний эрсдэл нэмэгддэг.', 'The risk of chronic illness rises with age.')] })
    }
  }

  // Deaths. Children of the character are not modelled as dying young (kept out for a teen audience).
  for (const k of everyone) {
    if (k.role === 'son' || k.role === 'daughter') continue
    if (r.chance(kinQ(k, c))) {
      out.push(loss(s, k, c, r))
      if (k.role === 'mother' || k.role === 'father') {
        K.griefAge = s.age + 1
        K.griefFor = k.role
      }
      if (k.role === 'partner') {
        s.partner = false
        s.married = false
      }
    }
  }

  // Younger siblings while the mother is young enough. Rate follows the country's fertility rate.
  if (s.age >= 1 && s.age <= 14 && K.mother.alive && K.mother.age <= 42 && !K.parentsSplit && (!K.father || K.father.alive)) {
    const p = clamp((fertility - 1) / 12, 0.02, 0.3) * (K.siblings.length >= 4 ? 0.4 : 1)
    if (r.chance(p)) {
      const g: Gender = r.chance(0.5) ? 'female' : 'male'
      const sib: Kin = { name: freshName(ch, r, g, familyNames(K)), role: g === 'female' ? 'sister' : 'brother', age: 0, alive: true, older: false }
      K.siblings.push(sib)
      s.happiness = clamp(s.happiness + 3)
      const first = K.siblings.filter((x) => !x.older).length === 1
      const [mn, en] = pick(r, [
        [`Гэрт шинэ дуу хоолой нэмэгдэв: ${g === 'female' ? 'дүү охин' : 'дүү хүү'} ${sib.name} мэндэллээ. ${first ? 'Чи анх удаа ах/эгч боллоо.' : ''}`, `A new voice in the house: your little ${g === 'female' ? 'sister' : 'brother'} ${sib.name} was born.${first ? ' You became a big sibling for the first time.' : ''}`],
        [`Ээж эмнэлгээс нялх дүүг чинь тэвэрч ирэв. Түүнд ${sib.name} гэж нэр өгөв. Чи жижигхэн хуруунаас нь атгаад удаан суулаа.`, `Your mother came home from the hospital carrying little ${sib.name}. You held one tiny finger for a long time.`],
      ] as [string, string][])
      out.push({ id: 'sibling-born', category: 'family', title: b('Дүүтэй боллоо', `A little ${g === 'female' ? 'sister' : 'brother'}`), text: b(mn, en), why: [b('Төрөлтийн давтамжийг улсын төрөлтийн нийлбэр коэффициентээр тохируулсан.', 'Birth frequency follows the country’s total fertility rate.')] })
    }
  }

  // Parents separate (gentle). Model assumption: ~1% a year while the character is a child.
  if (s.age >= 3 && s.age <= 17 && K.father && K.father.alive && !K.parentsSplit && r.chance(0.01)) {
    K.parentsSplit = true
    s.happiness = clamp(s.happiness - 8)
    const [mn, en] = pick(r, [
      [`Аав ээж хоёр чинь салахаар шийдэв. Аав ${K.father.name} тусдаа байр түрээсэлж, чи амралтын өдрүүдэд түүн дээр очдог болов.`, `Your parents decided to separate. Your father ${K.father.name} rented his own place, and you started spending weekends with him.`],
      [`Гэрт хэрүүл олширсоор, эцэст нь аав ээж чинь тусдаа амьдрахаар болов. Хоёулаа чамд "чиний буруу биш" гэж хэлсэн.`, `After a long stretch of arguments, your parents chose to live apart. Both told you: "It is not your fault."`],
    ] as [string, string][])
    out.push({ id: 'parents-split', category: 'family', important: true, title: b('Аав ээж салав', 'Your parents separated'), text: b(mn, en), why: [b('Гэр бүл салалтын давтамжийг ерөнхий загвараар тооцсон (загварын таамаглал).', 'Separation frequency is a generic model assumption.')] })
  }

  // Sibling milestones in adulthood.
  for (const sib of K.siblings) {
    if (!sib.alive || sib.age < 22) continue
    if (r.chance(0.025)) {
      const w = who(sib, ch)
      s.relationships = clamp(s.relationships + 2)
      const all: [Bilingual, string, string, string][] = [
        [b('Ах дүүгийн хурим', 'A sibling’s wedding'), `${cap(w.mn)} хуримаа хийв. Чи найрын үеэр дуу дуулж, бүгдийг инээлгэлээ.`, `${cap(w.en.replace(/^your /, 'Your '))} got married. You sang at the party and made everyone laugh.`, 'wed'],
        [b('Ах дүү холын замд', 'A sibling moves far away'), `${cap(w.mn)} ажил хайж гадагшаа явав. Онгоцны буудал дээр удаан тэвэрцгээлээ.`, `${cap(w.en.replace(/^your /, 'Your '))} moved abroad for work. You hugged for a long time at the airport.`, 'abroad'],
        [b('Шинэ зээ', 'A new niece or nephew'), `${cap(w.mn)} хүүхэдтэй болж, чи анх удаа нагац/авга боллоо.`, `${cap(w.en.replace(/^your /, 'Your '))} had a baby, and you became an aunt or uncle.`, 'baby'],
      ]
      // v11: each sibling marries and moves abroad at most once; a first niece or nephew only once.
      const v11 = ch.engineVersion >= 11
      const options = v11 ? all.filter((x) => !(sib.told ?? []).includes(x[3])) : all
      if (!options.length) continue
      const [t, mn, en, kind] = pick(r, options)
      if (v11) sib.told = [...(sib.told ?? []), kind]
      out.push({ id: 'sibling-life', category: 'family', title: t, text: b(mn, en), why: [] })
      break
    }
  }

  // Pets: a childhood companion.
  if (!K.pet && s.age >= 5 && s.age <= 14 && r.chance(0.07)) {
    const mn = ch.identity.birthplace.countryIso === 'MNG'
    const ruralMn = ch.identity.birthplace.countryIso === 'MNG' && ['countryside', 'soumCentre'].includes(s.location.settlement)
    const kind = ruralMn && r.chance(0.5) ? 'horse' : r.chance(0.6) ? 'dog' : 'cat'
    const pn = kind === 'dog' ? r.pick(mn ? ['Банхар', 'Хасар', 'Хоточ'] : ['Max', 'Luna', 'Rocky']) : kind === 'horse' ? r.pick(['Хээр', 'Зээрд', 'Шарга']) : r.pick(mn ? ['Мяу', 'Цагаахай', 'Бар'] : ['Mochi', 'Tiger', 'Snow'])
    K.pet = { name: pn, kind, age: 0 }
    s.happiness = clamp(s.happiness + 5)
    const text = kind === 'horse'
      ? b(`Аав чамд өөрийн гэсэн унага өгөв. Чи түүнд "${pn}" гэж нэр өгч, өглөө бүр ус уулгадаг боллоо.`, `Your father gave you a foal of your own. You named it "${pn}" and watered it every morning.`)
      : kind === 'dog'
        ? b(`Хөршийн нохой гөлөглөж, нэг гөлгийг нь чамд өгөв. "${pn}" чамайг сургуулиас ирэхэд үргэлж хаалган дээр хүлээдэг болов.`, `The neighbour’s dog had puppies and you got one. "${pn}" waited at the door every day when you came home from school.`)
        : b(`Гудамжнаас даарсан муур дагуулж ирэв. "${pn}" чиний орны хөлд унтдаг болов.`, `You brought home a cold little cat from the street. "${pn}" started sleeping at the foot of your bed.`)
    out.push({ id: 'pet', category: 'lifestyle', title: kind === 'horse' ? b('Өөрийн морьтой боллоо', 'A horse of your own') : b('Шинэ найз', 'A new furry friend'), text, why: [] })
  } else if (K.pet) {
    K.pet.age++
    const life = K.pet.kind === 'horse' ? 20 : K.pet.kind === 'dog' ? 12 : 14
    if (K.pet.age >= life - 2 && r.chance(0.35)) {
      out.push({ id: 'pet-gone', category: 'lifestyle', title: b('Хуучин найзтайгаа салах', 'Goodbye to an old friend'), text: b(`"${K.pet.name}" ${K.pet.age} насандаа өтөлж, тайван нойрсов. Чи түүнийг уулын энгэрт нутаглуулав.`, `"${K.pet.name}" grew old and slipped away peacefully at ${K.pet.age}. You laid them to rest on a quiet hillside.`), why: [] })
      s.happiness = clamp(s.happiness - 4)
      K.pet = null
    }
  }

  // Age everyone.
  for (const k of [K.mother, K.father, ...K.grandparents, ...K.siblings, K.partner, ...K.kids]) if (k && k.alive) k.age++
}

/** Family members alive now, for the UI. */
export const living = (K: Kinship) => [K.mother, K.father, ...K.grandparents, ...K.siblings, K.partner, ...K.kids].filter((k): k is Kin => !!k && k.alive)
