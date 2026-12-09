import { COUNTRIES, countryByIso, INDICATORS } from '../../data/countries/countries'
import { UNEMPLOYMENT, UNEMPLOYMENT_SOURCE } from '../../data/sources/labour'
import { clamp } from '../probability/math'
import { Rng } from '../rng/rng'
import { b, isMongolia, type Ctx } from '../simulation/context'
import { vary } from '../simulation/texts'
import type { DecisionOption, EventRecord, LifeState } from '../types'

/**
 * Migration: choosing where to go, settling in, and deciding years later whether to stay or come home.
 * Pay abroad follows the ratio of GDP per person (PPP), the same rule the engine already uses (context.wageAt).
 */

/** Mongolia's main work destinations shown first. MODEL ASSUMPTION based on where Mongolians commonly work abroad. */
const MN_FIRST = ['KOR', 'JPN']
const MN_MORE = ['AUS', 'USA', 'DEU', 'GBR', 'CAN', 'SWE']
/** Years abroad before the "stay or return" question. MODEL ASSUMPTION. */
export const RETURN_QUESTION_AFTER = 5

export const KOREA_EPS = { name: 'Employment Permit System (EPS), Republic of Korea', url: 'https://www.eps.go.kr' }

/** Three destinations to choose from, fixed by the seed and age so a replay offers the same ones. */
export function destinations(ctx: Ctx, age: number): string[] {
  const r = Rng.from(ctx.seed, 'destinations', age)
  const home = countryByIso(ctx.home)
  if (isMongolia(ctx)) return [...MN_FIRST, r.pick(MN_MORE)]
  const richer = COUNTRIES.filter((c) => c.iso3 !== ctx.home && c.gdpPppPerCapita > home.gdpPppPerCapita)
  const pool = (richer.length >= 3 ? richer : COUNTRIES.filter((c) => c.iso3 !== ctx.home)).map((c) => c.iso3)
  const out: string[] = []
  while (out.length < 3 && pool.length) out.push(pool.splice(r.int(0, pool.length - 1), 1)[0])
  return out
}

/** Pay where you'd go, relative to home: GDP per person (PPP) ratio. */
export const payRatio = (home: string, dest: string) => countryByIso(dest).gdpPppPerCapita / countryByIso(home).gdpPppPerCapita

const fmt = (x: number) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10)

export function destinationOptions(s: LifeState, ctx: Ctx): DecisionOption[] {
  const opts = destinations(ctx, s.age).map((iso) => {
    const c = countryByIso(iso)
    const k = fmt(payRatio(ctx.home, iso))
    const u = UNEMPLOYMENT[iso]
    const eps = isMongolia(ctx) && iso === 'KOR'
    return {
      id: iso,
      label: c.name,
      hint: b(
        `Цалин ойролцоогоор ×${k}. Ажилгүйдэл ${u}%.${eps ? ' EPS хөтөлбөрөөр явахад солонгос хэлний EPS-TOPIK шалгалт шаардлагатай.' : ''}`,
        `Pay about ×${k}. Unemployment ${u}%.${eps ? ' Going through EPS needs the EPS-TOPIK Korean test.' : ''}`,
      ),
    }
  })
  return [...opts, { id: 'stay', label: b('Эцэст нь үлдэх', 'Stay after all'), hint: b('Гэр бүл, найз нөхдийнхөө дэргэд.', 'Close to family and friends.') }]
}

export function moveAbroadTo(s: LifeState, iso: string) {
  const c = countryByIso(iso)
  s.location = { countryIso: iso, name: b(`${c.name.mn}, хот`, `a city in ${c.name.en}`), region: c.name, settlement: 'urban' }
  s.livingWithParents = false
  s.abroadSince = s.age
}

export function applyDestination(s: LifeState, ctx: Ctx, o: string, r: Rng): EventRecord {
  s.planAbroad = undefined
  if (o === 'stay') {
    s.happiness = clamp(s.happiness + 2)
    return { id: 'stayed-home', category: 'decision', important: true, title: b('Нутагтаа үлдэв', 'Stayed home'), text: vary(r, [
      ['Онгоцны тасалбараа худалдаж авахын өмнөх шөнө ээжийнхээ гэрт хоол идээд, үлдэхээр шийдэв.', 'The night before buying the ticket, you ate dinner at your mother’s and decided to stay.'],
      ['Чемоданаа буцааж шүүгээнд хийв. Энд хийх юм их байна гэж өөртөө хэлэв.', 'You put the suitcase back in the wardrobe. There is plenty to do here, you told yourself.'],
    ]), why: [] }
  }
  const c = countryByIso(o)
  const k = fmt(payRatio(ctx.home, o))
  moveAbroadTo(s, o)
  s.job = null
  s.relationships = clamp(s.relationships - 8)
  s.skills.english = clamp(s.skills.english + 6)
  const why = [
    b(`Цалингийн харьцаа ×${k}: нэг хүнд ногдох ДНБ (ХЧТ)-ий харьцаа (загварын таамаглал).`, `Pay ratio ×${k}: GDP per person (PPP) ratio (model assumption).`),
    b(`Эх сурвалж: ${INDICATORS.gdpPppPerCapita.source.name}; ажилгүйдэл: ${UNEMPLOYMENT_SOURCE.name}.`, `Sources: ${INDICATORS.gdpPppPerCapita.source.name}; unemployment: ${UNEMPLOYMENT_SOURCE.name}.`),
  ]
  if (isMongolia(ctx) && o === 'KOR') why.push(b(`EPS: ${KOREA_EPS.url}`, `EPS: ${KOREA_EPS.url}`))
  return { id: 'move-abroad', category: 'decision', important: true, title: b(`${c.name.mn} руу ажиллахаар явлаа`, `Moved to ${c.name.en} for work`), text: vary(r, [
    [`Нисэх онгоцны буудал дээр ээж чинь чамайг удаан тэвэрлээ. ${c.name.mn} улсад буухад агаар хүртэл өөр үнэртэй байв.`, `At the airport your mother held you for a long time. When you landed in ${c.name.en}, even the air smelled different.`],
    [`Эхний сард ${c.name.mn} улсын дэлгүүрт юу худалдаж авахаа ч мэдэхгүй байв. Гэхдээ өдөр бүр нэг шинэ үг сурав.`, `The first month in ${c.name.en} you didn’t even know what to buy at the shop. But every day you learned one new word.`],
  ]), why }
}

export function returnOptions(s: LifeState, ctx: Ctx): DecisionOption[] {
  const k = fmt(payRatio(ctx.home, s.location.countryIso))
  const parentOld = [s.kin.mother, s.kin.father].some((p) => p && p.alive && p.age >= 70)
  return [
    { id: 'stay', label: b('Энд үлдэж суурьших', 'Settle here for good'), hint: b(`Цалин ×${k} хэвээр. Гэртээ ховор очно.`, `Pay stays ×${k}. Home visits stay rare.`) },
    { id: 'return', label: b('Эх орондоо буцах', 'Go back home'), hint: parentOld ? b('Аав ээж чинь хөгширч байна. Ажлаа шинээр хайна.', 'Your parents are getting old. You will look for work again.') : b('Хуримтлал, туршлагатайгаа буцна. Ажлаа шинээр хайна.', 'Come back with savings and experience. You will look for work again.') },
  ]
}

export function applyReturn(s: LifeState, ctx: Ctx, o: string, r: Rng): EventRecord {
  const there = s.location.region ?? countryByIso(s.location.countryIso).name
  if (o === 'stay') {
    s.abroadSince = undefined
    s.settledAbroad = true
    s.relationships = clamp(s.relationships + 3)
    return { id: 'settled-abroad', category: 'decision', important: true, title: b(`${there.mn} улсад суурьшив`, `Settled in ${there.en}`), text: vary(r, [
      ['Хөршүүд чинь нэрээр чинь дууддаг болж, дэлгүүрийн худалдагч "ердийнхөөсөө юу авах вэ?" гэж асуудаг болов. Энэ газар гэр болжээ.', 'The neighbours call you by name now, and the shopkeeper asks if you want "the usual". This place has become home.'],
      ['Гэрийн цонхон дээр төрсөн нутгийнхаа туг, хөргөгчин дээр шинэ орны газрын зураг. Хоёр нутаг хоёулаа чинийх.', 'A flag from home in the window, a map of your new country on the fridge. Both places are yours now.'],
    ]), why: [] }
  }
  s.location = { ...ctx.ch.identity.birthplace }
  s.abroadSince = undefined
  s.job = null
  s.happiness = clamp(s.happiness + 6)
  s.relationships = clamp(s.relationships + 8)
  s.career = clamp(s.career + 3)
  return { id: 'return-home', category: 'decision', important: true, title: b('Эх орондоо буцаж ирэв', 'Came back home'), text: vary(r, [
    ['Онгоцны цонхоор танил уулс харагдахад нулимс чинь өөрийн эрхгүй гоожив. Буудал дээр гэр бүл чинь бүгдээрээ хүлээж байлаа.', 'When familiar mountains appeared under the plane window, tears came on their own. Your whole family was waiting at the airport.'],
    ['Гадаадад сурсан хэл, ажлын дадлаа авч ирэв. Найзууд чинь "чи өөрчлөгдөж" гэлээ. Чи ч бас тэднийг өөрчлөгдсөн гэж бодов.', 'You brought back a language and new work habits. Friends said you had changed. You thought they had too.'],
  ]), why: [b(`Гадаадад ${RETURN_QUESTION_AFTER} жил болсны дараах сонголт.`, `A choice after ${RETURN_QUESTION_AFTER} years abroad.`)] }
}
