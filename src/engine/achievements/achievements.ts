import { averageMonthlyWage } from '../finance/economy'
import type { Bilingual, Life } from '../types'

/**
 * Achievements. Per-life badges are tested on a finished life; collection badges look across
 * all saved lives. Nothing here rewards wealth alone: most badges are about experiences.
 */
export interface AchievementDef {
  id: string
  glyph: string
  title: Bilingual
  desc: Bilingual
}

const b = (mn: string, en: string): Bilingual => ({ mn, en })

interface LifeAchievement extends AchievementDef {
  test(life: Life, has: (id: string) => boolean): boolean
}

export const LIFE_ACHIEVEMENTS: LifeAchievement[] = [
  { id: 'long-life', glyph: '90', title: b('Урт наслагч', 'Long life'), desc: b('90 нас хүрэх', 'Live to 90'), test: (l) => l.state.age >= 90 },
  { id: 'centenarian', glyph: '100', title: b('Зуун настан', 'Centenarian'), desc: b('100 нас хүрэх', 'Live to 100'), test: (l) => l.state.age >= 100 },
  { id: 'scholar', glyph: 'M', title: b('Эрдэмтэн', 'Scholar'), desc: b('Магистр ба түүнээс дээш зэрэг хамгаалах', 'Earn a master’s or higher'), test: (l) => l.state.eduLevel >= 4 },
  { id: 'first-grad', glyph: '1st', title: b('Гэр бүлийн анхны төгсөгч', 'First in the family'), desc: b('Эцэг эхээсээ илүү боловсрол эзэмших', 'Out-study both your parents'), test: (l) => l.state.eduLevel >= 3 && Math.max(l.character.family.mother.eduLevel, l.character.family.father?.eduLevel ?? 0) < 3 },
  { id: 'abroad', glyph: '✈\uFE0E', title: b('Дэлхийн иргэн', 'Citizen of the world'), desc: b('Гадаадад амьдрах', 'Live abroad'), test: (_l, has) => has('study-abroad') || has('move-abroad') },
  { id: 'founder', glyph: '★\uFE0E', title: b('Бизнес эрхлэгч', 'Founder'), desc: b('Бизнесээ 5+ жил авч явах', 'Keep a business going for 5+ years'), test: (_l, has) => has('business-5') },
  { id: 'herder', glyph: '♞\uFE0E', title: b('Малчны амьдрал', 'A herder’s life'), desc: b('Малчин болж ажиллах', 'Work as a herder'), test: (l) => l.records.some((r) => r.occupation?.en.toLowerCase().includes('herder')) },
  { id: 'olympiad', glyph: '∑', title: b('Олимпиадын медальт', 'Olympiad medallist'), desc: b('Олимпиадад медаль авах', 'Win an olympiad medal'), test: (_l, has) => has('olympiad') },
  { id: 'champion', glyph: '◎', title: b('Аварга', 'Champion'), desc: b('Спортын тэмцээнд түрүүлэх', 'Win a sports competition'), test: (_l, has) => has('sports-win') || has('naadam-race') },
  { id: 'artist', glyph: '✎\uFE0E', title: b('Уран бүтээлч', 'Artist'), desc: b('Бүтээлээ олонд үзүүлэх', 'Show your work in public'), test: (_l, has) => has('art-show') },
  { id: 'big-family', glyph: '4+', title: b('Өнөр өтгөн', 'Big family'), desc: b('4 ба түүнээс дээш хүүхэдтэй болох', 'Have four or more children'), test: (l) => l.state.children >= 4 },
  { id: 'grandparent', glyph: '∞', title: b('Үе дамжсан', 'Generations'), desc: b('Ач зээтэй болох', 'Become a grandparent'), test: (_l, has) => has('grandchild') },
  { id: 'homeowner', glyph: '⌂', title: b('Өөрийн гэр', 'A home of your own'), desc: b('Орон сууц худалдаж авах', 'Buy a home'), test: (_l, has) => has('property') },
  { id: 'rise', glyph: '↗', title: b('Хүнд үеэс тогтвортой амьдрал руу', 'From struggle to stability'), desc: b('Амьжиргаа хүнд гэр бүлд төрөөд, 5 жилийн цалинтай тэнцэх хуримтлалтай болох', 'Born into a struggling family, end with savings worth 5 years of average wages'), test: (l) => l.character.family.economic === 'struggling' && l.state.netWorth > averageMonthlyWage(l.character.identity.birthplace.countryIso) * 60 },
  { id: 'caregiver', glyph: '♡\uFE0E', title: b('Асрагч', 'Caregiver'), desc: b('Өвчтэй эцэг эхээ асрах', 'Care for an ailing parent'), test: (_l, has) => has('parentCare') },
  { id: 'dzud', glyph: '❄\uFE0E', title: b('Зудыг давсан', 'Survived a dzud'), desc: b('Зудын өвлийг давах', 'Live through a dzud winter'), test: (_l, has) => has('dzud') },
  { id: 'brave', glyph: '!', title: b('Зоригтой зүрх', 'Brave heart'), desc: b('16 насандаа зориг гаргах', 'Gather your courage at 16'), test: (l) => l.decisions.some((d) => d.decisionId === 'crush16' && d.optionId === 'ask') },
  { id: 'city-move', glyph: '→', title: b('Хот руу', 'To the city'), desc: b('Хөдөөнөөс нийслэл рүү нүүх', 'Move from the countryside to the capital'), test: (_l, has) => has('rural-migration') },
  { id: 'coder', glyph: '</>', title: b('Хөгжүүлэгч', 'Builder'), desc: b('Анхны програмаа бүтээх', 'Build your first app'), test: (_l, has) => has('coding-project') },
  { id: 'volunteer', glyph: '+', title: b('Сайн дурын', 'Volunteer'), desc: b('Сайн дурын ажил хийх', 'Volunteer'), test: (_l, has) => has('volunteer') },
]

/** Ids of the per-life achievements this finished life earned. */
export function lifeAchievements(life: Life): string[] {
  const ids = new Set(life.records.flatMap((r) => r.events.map((e) => e.id)))
  const has = (id: string) => ids.has(id)
  return LIFE_ACHIEVEMENTS.filter((a) => a.test(life, has)).map((a) => a.id)
}

/** What collection badges need from saved lives. */
export interface LifeDigest {
  seed: string
  countryIso?: string
  mode: 'mongolia' | 'world'
  achievements?: string[]
  daily?: string
}

interface CollectionAchievement extends AchievementDef {
  test(lives: LifeDigest[]): boolean
}

export const COLLECTION_ACHIEVEMENTS: CollectionAchievement[] = [
  { id: 'both-worlds', glyph: '◐', title: b('Хоёр ертөнц', 'Both worlds'), desc: b('Монгол ба Дэлхийн горимд амьдрал дуусгах', 'Finish a life in both modes'), test: (ls) => ls.some((l) => l.mode === 'mongolia') && ls.some((l) => l.mode === 'world') },
  { id: 'five-countries', glyph: '5', title: b('Таван улс', 'Five countries'), desc: b('5 өөр улсад төрөх', 'Be born in five different countries'), test: (ls) => new Set(ls.map((l) => l.countryIso).filter(Boolean)).size >= 5 },
  { id: 'ten-lives', glyph: '10', title: b('Арван амьдрал', 'Ten lives'), desc: b('10 амьдрал дуусгах', 'Finish ten lives'), test: (ls) => ls.length >= 10 },
  { id: 'daily', glyph: '☀\uFE0E', title: b('Өдрийн сорил', 'Daily challenger'), desc: b('Өдрийн сорилыг дуусгах', 'Finish a daily challenge'), test: (ls) => ls.some((l) => !!l.daily) },
  { id: 'collector', glyph: '◆', title: b('Цуглуулагч', 'Collector'), desc: b('10 өөр амжилт нээх', 'Unlock ten different badges'), test: (ls) => new Set(ls.flatMap((l) => l.achievements ?? [])).size >= 10 },
]

export const ALL_ACHIEVEMENTS: AchievementDef[] = [...LIFE_ACHIEVEMENTS, ...COLLECTION_ACHIEVEMENTS]

export function unlocked(lives: LifeDigest[]): Set<string> {
  const s = new Set(lives.flatMap((l) => l.achievements ?? []))
  for (const c of COLLECTION_ACHIEVEMENTS) if (c.test(lives)) s.add(c.id)
  return s
}
