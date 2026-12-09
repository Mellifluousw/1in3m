import { traitWords } from '../character/personality'
import { countryByIso } from '../../data/countries/countries'
import { occupationById } from '../../data/occupations/occupations'
import { b } from './context'
import type { Bilingual, EventRecord, Life } from '../types'

const an = (w: string) => (/^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`)

const EDU: Bilingual[] = [b('албан боловсролгүй', 'no formal schooling'), b('бүрэн дунд боловсрол', 'secondary school'), b('мэргэжлийн боловсрол', 'vocational training'), b('бакалаврын зэрэг', 'a bachelor’s degree'), b('магистр ба түүнээс дээш', 'a master’s or higher')]

export interface LifeSummary {
  yearsLived: number
  birthDate: string
  deathYear: number
  birthplace: Bilingual
  finalPlace: Bilingual
  education: Bilingual
  career: Bilingual
  milestones: EventRecord[]
  achievements: Bilingual[]
  family: Bilingual
  finance: Bilingual
  biography: Bilingual[]
}

/** A respectful narrative of the life. Wealth is reported, never used to judge the person. */
export function summarize(life: Life): LifeSummary {
  const ch = life.character, s = life.state, id = ch.identity
  const n = id.displayName
  const all = life.records.flatMap((r) => r.events.map((e) => ({ ...e, age: r.age })))
  const has = (eid: string) => all.some((e) => e.id === eid)
  const jobs = [...new Set(life.records.map((r) => r.occupation?.en).filter(Boolean))] as string[]
  const mainJob = (() => {
    const count = new Map<string, number>()
    for (const r of life.records) if (r.occupation) count.set(r.occupation.en, (count.get(r.occupation.en) ?? 0) + 1)
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    return life.records.find((r) => r.occupation?.en === top)?.occupation
  })()
  const career: Bilingual = mainJob
    ? b(`${mainJob.mn}${jobs.length > 1 ? `, нийт ${jobs.length} төрлийн ажил хийсэн` : ''}`, `${mainJob.en}${jobs.length > 1 ? `, among ${jobs.length} kinds of work` : ''}`)
    : s.age < 18 ? b('Ажил хийх насанд хүрээгүй', 'Did not reach working age') : b('Тогтвортой ажилгүй', 'No steady job')
  const achievements: Bilingual[] = []
  if (has('graduate')) achievements.push(b('Сургуулиа төгссөн', 'Graduated'))
  if (has('scholarship-won')) achievements.push(b('Тэтгэлэг хүртсэн', 'Won a scholarship'))
  if (has('teacher-grant')) achievements.push(b('Төрийн тэтгэлгээр багшаар сурсан', 'Trained as a teacher on a state grant'))
  if (has('rural-teacher')) achievements.push(b('Хөдөөгийн сургуульд багшилсан', 'Taught in a rural school'))
  if (has('olympiad')) achievements.push(b('Олимпиадад медаль авсан', 'Olympiad medallist'))
  if (has('business-5')) achievements.push(b('Бизнесээ 5+ жил авч явсан', 'Ran a business for 5+ years'))
  if (has('promotion')) achievements.push(b('Ажил дээрээ дэвшсэн', 'Promoted at work'))
  if (has('sports-win')) achievements.push(b('Спортын тэмцээнд түрүүлсэн', 'Won a sports competition'))
  if (has('art-show')) achievements.push(b('Бүтээлээ олонд хүргэсэн', 'Shared creative work with the public'))
  if (has('property')) achievements.push(b('Өөрийн гэртэй болсон', 'Owned a home'))
  if (has('study-abroad') || has('move-abroad')) achievements.push(b('Гадаадад амьдарч үзсэн', 'Lived abroad'))
  if (has('parentCare')) achievements.push(b('Өвчтэй эцэг эхээ асарсан', 'Cared for an ailing parent'))
  if (has('familyEmergency')) achievements.push(b('Хэцүү үед гэр бүлдээ тусалсан', 'Stood by family in a hard time'))

  const family: Bilingual = s.married
    ? b(`Гэрлэсэн, ${s.children} хүүхэдтэй${has('grandchild') ? ', ач зээтэй' : ''}.`, `Married, ${s.children} ${s.children === 1 ? 'child' : 'children'}${has('grandchild') ? ', and grandchildren' : ''}.`)
    : s.children ? b(`${s.children} хүүхэдтэй.`, `${s.children} ${s.children === 1 ? 'child' : 'children'}.`) : b('Гэр бүл, найз нөхөдтэйгөө ойр байсан.', 'Stayed close to family and friends.')

  const nw = s.netWorth
  const finance: Bilingual =
    nw > 0 ? b('Амьдралынхаа төгсгөлд эерэг хөрөнгөтэй байсан.', 'Ended life with positive net worth.')
      : nw < 0 ? b('Амьдралынхаа төгсгөлд өртэй байсан.', 'Ended life with some debt.')
      : b('Хөрөнгө, өр аль аль нь бага байсан.', 'Little in assets or debt.')

  const home = countryByIso(id.birthplace.countryIso)
  const p1 = b(
    `${n} ${id.birthDate.slice(0, 4)} онд мэндэлсэн. Төрсөн газар: ${id.birthplace.name.mn}. ${ch.family.structure === 'single-mother' ? 'Ээж нь ганцаараа өсгөсөн' : ch.family.structure === 'extended' ? 'Өвөө эмээ, хамаатан садантайгаа хамт өссөн' : 'Аав ээжийнхээ гар дээр өссөн'}${ch.family.siblings ? `, ${ch.family.siblings} ах дүүтэй` : ''}.`,
    `${n} was born in ${id.birthDate.slice(0, 4)} in ${id.birthplace.name.en}. ${ch.family.structure === 'single-mother' ? 'Raised by their mother' : ch.family.structure === 'extended' ? 'Grew up with grandparents and relatives' : 'Grew up with both parents'}${ch.family.siblings ? `, with ${ch.family.siblings} ${ch.family.siblings === 1 ? 'sibling' : 'siblings'}` : ''}.`,
  )
  const parentJob = occupationById(ch.family.mother.occupationId).name
  const p2 = b(
    `Ээж нь ${parentJob.mn.toLowerCase()} байв. Хүүхэд насанд нь гэр бүлийн дэмжлэг ${ch.start.familySupport >= 70 ? 'их' : ch.start.familySupport >= 45 ? 'дунд зэрэг' : 'бага'} байсан.`,
    `Their mother worked as ${an(parentJob.en.toLowerCase())}. Family support in childhood was ${ch.start.familySupport >= 70 ? 'strong' : ch.start.familySupport >= 45 ? 'moderate' : 'limited'}.`,
  )
  if (ch.personality) {
    const w = traitWords(ch.personality)
    p2.mn += ` Зан төрхөөрөө ${w.mn} хүн байв.`
    p2.en += ` By nature they were ${w.en}.`
  }
  const p3 = s.age >= 18
    ? b(`Боловсрол: ${EDU[s.eduLevel].mn}. ${mainJob ? `Голдуу ${mainJob.mn.toLowerCase()} мэргэжлээр ажилласан.` : ''}`, `They completed ${EDU[s.eduLevel].en}. ${mainJob ? `Most of their working life was as ${an(mainJob.en.toLowerCase())}.` : ''}`)
    : b('Насанд хүрэх хүртлээ амьдарсангүй.', 'They did not live to adulthood.')
  const big = all.filter((e) => e.important && e.category !== 'decision' && !['born', 'death', 'school-start'].includes(e.id)).slice(0, 5)
  const p4 = big.length
    ? b(`Амьдралын чухал мөчүүд: ${big.map((e) => `${e.title.mn.toLowerCase()} (${e.age} нас)`).join(', ')}.`, `Turning points: ${big.map((e) => `${e.title.en.toLowerCase()} (age ${e.age})`).join(', ')}.`)
    : null
  const lossAt = (eid: string) => all.find((e) => e.id === eid)?.age
  const fa = lossAt('father-died'), ma = lossAt('mother-died')
  const kids = s.kin.kids.map((k) => k.name)
  const famMn: string[] = [], famEn: string[] = []
  if (ma !== undefined) { famMn.push(`${ma} настайдаа ээжээ`); famEn.push(`their mother at ${ma}`) }
  if (fa !== undefined) { famMn.push(`${fa} настайдаа аавыгаа`); famEn.push(`their father at ${fa}`) }
  const pFam = famMn.length || kids.length
    ? b(
        `${famMn.length ? `${famMn.join(', ')} алдсан. ` : ''}${kids.length ? `Хүүхдүүд: ${kids.join(', ')}.` : ''}`.trim(),
        `${famEn.length ? `Lost ${famEn.join(' and ')}. ` : ''}${kids.length ? `Children: ${kids.join(', ')}.` : ''}`.trim(),
      )
    : null
  const p5 = b(
    `${s.age} насандаа таалал төгсөв (${s.location.name.mn}). ${home.name.mn} улсад төрсөн хүний дундаж наслалт ${home.lifeExpectancy.toFixed(1)} жил. Хүний үнэ цэнэ хөрөнгөөр биш, үлдээсэн ул мөрөөр хэмжигддэг.`,
    `They passed away in ${s.location.name.en} at ${s.age}. Life expectancy for someone born in ${home.name.en} is ${home.lifeExpectancy.toFixed(1)} years. A life is measured by what it left behind, not by what it owned.`,
  )
  return {
    yearsLived: s.age,
    birthDate: id.birthDate,
    deathYear: life.deathYear ?? s.year,
    birthplace: id.birthplace.name,
    finalPlace: s.location.name,
    education: EDU[s.eduLevel],
    career,
    milestones: all.filter((e) => e.important),
    achievements,
    family,
    finance,
    biography: [p1, p2, p3, ...(pFam ? [pFam] : []), ...(p4 ? [p4] : []), p5],
  }
}
