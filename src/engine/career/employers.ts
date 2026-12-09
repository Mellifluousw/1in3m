import type { Occupation, Sector } from '../../data/occupations/occupations'
import type { Rng } from '../rng/rng'
import type { Bilingual, Place } from '../types'

/**
 * Fictional employers, made up from word lists per sector and place. They are invented on purpose and
 * never name a real company, school or hospital.
 */

const b = (mn: string, en: string): Bilingual => ({ mn, en })

const MN_WORDS: Bilingual[] = [
  b('Хөх Уул', 'Khukh Uul'), b('Мөнх Тал', 'Munkh Tal'), b('Тэнгэр Од', 'Tenger Od'), b('Шинэ Нүүдэл', 'Shine Nuudel'), b('Сүлд Хангай', 'Suld Khangai'),
  b('Алтан Жолоо', 'Altan Joloo'), b('Цагаан Сар', 'Tsagaan Sar'), b('Гурван Мөрөн', 'Gurvan Muren'), b('Ногоон Хөндий', 'Nogoon Khundii'), b('Хүрэн Морь', 'Khuren Mori'),
  b('Нарны Зам', 'Narny Zam'), b('Их Өргөө', 'Ikh Urguu'),
]
const WORLD_WORDS = ['Northgate', 'Riverside', 'Bluefield', 'Cedar Point', 'Harbourline', 'Silverbay', 'Oakridge', 'Brightwell', 'Stonebridge', 'Westmere', 'Larkspur', 'Fairhaven']

const SECTOR_KIND: Record<Sector, [string, string][]> = {
  agri: [['Мал аж ахуй', 'Farm'], ['Тариалан', 'Agriculture']],
  mining: [['Майнинг ХХК', 'Mining'], ['Ресурс ХХК', 'Resources']],
  education: [],
  health: [],
  tech: [['Софт ХХК', 'Software'], ['Диджитал ХХК', 'Digital'], ['Дата ХХК', 'Data']],
  business: [['Финанс ХХК', 'Finance'], ['Консалтинг ХХК', 'Consulting'], ['Даатгал ХХК', 'Insurance']],
  public: [],
  trade: [['Трейд ХХК', 'Trading'], ['Худалдааны төв', 'Market'], ['Логистик ХХК', 'Logistics']],
  service: [['Ресторан', 'Restaurant'], ['Зочид буудал', 'Hotel'], ['Тур ХХК', 'Travel']],
  industry: [['Барилга ХХК', 'Construction'], ['Үйлдвэр ХХК', 'Works'], ['Инженеринг ХХК', 'Engineering']],
  creative: [['Студи', 'Studio'], ['Медиа ХХК', 'Media'], ['Дизайн ХХК', 'Design']],
}

const OCC_KIND: Record<string, [string, string][]> = {
  driver: [['Тээвэр ХХК', 'Transport'], ['Такси ХХК', 'Taxi']],
  casual: [['Барилга ХХК', 'Construction'], ['Худалдааны төв', 'Market'], ['Үйлчилгээ ХХК', 'Services']],
  translator: [['Орчуулгын товчоо', 'Translations'], ['Медиа ХХК', 'Media']],
}

/** Where the employer is, in a short form: the city or aimag, not "a soum in …". */
const town = (p: Place): Bilingual => p.settlement === 'soumCentre' || p.settlement === 'countryside' ? (p.region ?? p.name) : p.name

export function makeEmployer(occ: Occupation, place: Place, home: string, r: Rng): Bilingual {
  const t = town(place)
  const mongolia = place.countryIso === 'MNG'
  const n = r.int(1, 120)
  if (occ.id === 'herder') return b('Өөрийн малын аж ахуй', 'Own family herd')
  if (occ.id === 'police') return b(`${t.mn}, цагдаагийн газар`, `${t.en} Police Department`)
  if (occ.id === 'coach') return b(`${t.mn}, "${r.pick(['Аварга', 'Хүч', 'Од', 'Бүргэд'])}" спорт клуб`, `${t.en} sports club`)
  if (occ.sector === 'education') {
    if (occ.id === 'lecturer' || occ.minEdu >= 4) return mongolia ? b(`${t.mn} дахь их сургууль`, `a university in ${t.en}`) : b(`${t.mn} дахь их сургууль`, `a university in ${t.en}`)
    return mongolia ? b(`${t.mn}-ийн ${n}-р сургууль`, `School No. ${n}, ${t.en}`) : b(`${t.mn}, ${n}-р сургууль`, `School No. ${n}, ${t.en}`)
  }
  if (occ.sector === 'health') {
    return r.chance(0.6)
      ? b(`${t.mn}-ийн нэгдсэн эмнэлэг`, `${t.en} General Hospital`)
      : b(`${t.mn}, өрхийн эрүүл мэндийн төв №${r.int(1, 40)}`, `Family Health Centre No. ${r.int(1, 40)}, ${t.en}`)
  }
  if (occ.sector === 'public') {
    const office = r.pick([b('Татварын хэлтэс', 'Tax Office'), b('Нийгмийн даатгалын хэлтэс', 'Social Insurance Office'), b('Засаг даргын Тамгын газар', 'Governor’s Office'), b('Бүртгэлийн хэлтэс', 'Registration Office')])
    return b(`${t.mn}, ${office.mn}`, `${t.en} ${office.en}`)
  }
  const kinds = OCC_KIND[occ.id] ?? SECTOR_KIND[occ.sector]
  const [kmn, ken] = kinds.length ? r.pick(kinds) : ['ХХК', 'Ltd']
  if (mongolia) {
    const w = r.pick(MN_WORDS)
    return b(`${w.mn} ${kmn}`, `${w.en} ${ken}`)
  }
  const w = r.pick(WORLD_WORDS)
  return b(`${w} ${home === 'MNG' ? kmn : ken}`, `${w} ${ken}`)
}

export const LEVELS: Bilingual[] = [
  b('Дадлагажигч', 'Junior'), b('Мэргэжилтэн', 'Specialist'), b('Ахлах мэргэжилтэн', 'Senior'), b('Багийн ахлагч', 'Team lead'), b('Менежер', 'Manager'),
]
