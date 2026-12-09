import type { Bilingual, Source } from '../../types/provenance'

/**
 * Country database (config version 2). Values are national averages from the sources below.
 * The engine uses them as *centres of distributions*, never as anyone's fixed circumstances.
 * Add a country by appending one record; every field must come from INDICATORS or be omitted.
 */
export const COUNTRY_DATA_VERSION = 2
const RETRIEVED = '2026-12-08'

export interface Indicator {
  id: string
  label: Bilingual
  unit: Bilingual
  dataYear: number
  retrieved: string
  source: Source
  note?: Bilingual
}

export const INDICATORS = {
  population: {
    id: 'population', label: { mn: 'Хүн ам', en: 'Population' }, unit: { mn: 'хүн', en: 'people' }, dataYear: 2023, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Population (UN WPP 2024, HYDE, Gapminder)', url: 'https://ourworldindata.org/grapher/population' },
  },
  lifeExpectancy: {
    id: 'lifeExpectancy', label: { mn: 'Дундаж наслалт', en: 'Life expectancy at birth' }, unit: { mn: 'жил', en: 'years' }, dataYear: 2023, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Life expectancy (UN WPP 2024, HMD, Zijdeman et al.)', url: 'https://ourworldindata.org/grapher/life-expectancy' },
  },
  gdpPppPerCapita: {
    id: 'gdpPppPerCapita', label: { mn: 'Нэг хүнд ногдох ДНБ (ХЧТ)', en: 'GDP per capita (PPP)' }, unit: { mn: 'олон улсын $ (2021 үнээр)', en: 'international $ (2021 prices)' }, dataYear: 2025, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — GDP per capita, PPP (World Bank WDI NY.GDP.PCAP.PP.KD)', url: 'https://ourworldindata.org/grapher/gdp-per-capita-worldbank' },
  },
  urbanShare: {
    id: 'urbanShare', label: { mn: 'Хотын хүн амын хувь', en: 'Urban population share' }, unit: { mn: '%', en: '%' }, dataYear: 2025, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Share of population urban (UN World Urbanization Prospects)', url: 'https://ourworldindata.org/grapher/share-of-population-urban' },
    note: { mn: 'Улс бүр "хот"-ыг өөрөөр тодорхойлдог.', en: 'Each country defines "urban" differently.' },
  },
  fertility: {
    id: 'fertility', label: { mn: 'Төрөлтийн коэффициент', en: 'Fertility rate' }, unit: { mn: 'хүүхэд / эмэгтэй', en: 'births per woman' }, dataYear: 2023, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Fertility rate (UN WPP 2024)', url: 'https://ourworldindata.org/grapher/children-born-per-woman' },
  },
  sexRatioAtBirth: {
    id: 'sexRatioAtBirth', label: { mn: 'Төрөлтийн хүйсийн харьцаа', en: 'Sex ratio at birth' }, unit: { mn: 'хүү / 100 охин', en: 'boys per 100 girls' }, dataYear: 2023, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Sex ratio at birth (UN WPP 2024)', url: 'https://ourworldindata.org/grapher/sex-ratio-at-birth' },
  },
  pppPrivate: {
    id: 'pppPrivate', label: { mn: 'ХЧТ хөрвүүлэх коэффициент (өрхийн хэрэглээ)', en: 'PPP conversion factor (private consumption)' }, unit: { mn: 'үндэсний валют / олон улсын $', en: 'local currency per international $' }, dataYear: 2025, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — PPP conversion factor for private consumption (World Bank ICP, PA.NUS.PRVT.PP)', url: 'https://ourworldindata.org/grapher/ppp-conversion-factor-for-private-consumption' },
    note: { mn: 'Дэлхийн горимд мөнгийг тухайн улсын валютаар илэрхийлэхэд ашиглана.', en: 'Used to express World-mode money in each country’s own currency.' },
  },
  inflation: {
    id: 'inflation', label: { mn: 'Инфляц (хэрэглээний үнэ)', en: 'Inflation (consumer prices)' }, unit: { mn: '% / жил', en: '% per year' }, dataYear: 2024, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Inflation of consumer prices (World Bank WDI FP.CPI.TOTL.ZG)', url: 'https://ourworldindata.org/grapher/inflation-of-consumer-prices' },
    note: { mn: 'Загварын төв утга = 2015 ба 2024 оны дундаж.', en: 'The model centre is the average of the 2015 and 2024 values.' },
  },
  internet: {
    id: 'internet', label: { mn: 'Интернэт хэрэглэгчид', en: 'Internet users' }, unit: { mn: '% хүн ам', en: '% of population' }, dataYear: 2025, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Share of the population using the Internet (ITU via World Bank)', url: 'https://ourworldindata.org/grapher/share-of-individuals-using-the-internet' },
  },
  under5: {
    id: 'under5', label: { mn: '5 хүртэлх насны хүүхдийн эндэгдэл', en: 'Under-five mortality' }, unit: { mn: '% төрөлт', en: '% of births' }, dataYear: 2024, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Child mortality rate (UN IGME)', url: 'https://ourworldindata.org/grapher/child-mortality' },
  },
  lifeSatisfaction: {
    id: 'lifeSatisfaction', label: { mn: 'Амьдралын сэтгэл ханамж', en: 'Life satisfaction' }, unit: { mn: '0–10 оноо', en: '0–10 score' }, dataYear: 2025, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Self-reported life satisfaction (World Happiness Report, Gallup)', url: 'https://ourworldindata.org/grapher/happiness-cantril-ladder' },
  },
  schooling: {
    id: 'schooling', label: { mn: 'Хүлээгдэж буй сургуулийн жил', en: 'Expected years of schooling' }, unit: { mn: 'жил', en: 'years' }, dataYear: 2025, retrieved: RETRIEVED,
    source: { name: 'Our World in Data — Expected years of schooling (UNDP Human Development Report)', url: 'https://ourworldindata.org/grapher/expected-years-of-schooling' },
  },
} satisfies Record<string, Indicator>

export type IndicatorId = keyof typeof INDICATORS

export interface Country {
  iso3: string
  name: Bilingual
  currency: { code: string; symbol: string }
  population: number
  lifeExpectancy: number
  gdpPppPerCapita: number
  urbanShare: number
  fertility: number
  sexRatioAtBirth: number
  /** Name order for display. */
  familyNameFirst?: boolean
  facts: CountryFacts
}

/** More sourced facts per country (see INDICATORS for sources and years). */
export interface CountryFacts {
  pppPrivate: number
  inflation2015: number
  inflation2024: number
  internet: number
  under5: number
  lifeSatisfaction: number
  schooling: number
}

// iso3: [PPP private consumption 2025, CPI inflation 2015, 2024, internet %, under-5 mortality %, life satisfaction, expected schooling]
const FACTS: Record<string, [number, number, number, number, number, number, number]> = {
  MNG: [1180.725, 5.735683, 6.197799, 85.1235, 1.34, 5.936, 14.82619],
  KOR: [880.12537, 0.7063318, 2.3217432, 97.89564, 0.28, 6.04, 16.85166],
  JPN: [103.33658, 0.7952796, 2.7385368, 85.541534, 0.24, 6.13, 15.3955],
  CHN: [3.459558, 1.4370238, 0.21812893, 91.6, 0.57, 6.074, 15.935719],
  USA: [1, 0.11862714, 2.949525, 94.6938, 0.65, 6.816, 15.778411],
  GBR: [0.701529, 0.36804685, 3.2715728, 95.4721, 0.47, 6.694, 17.73738],
  DEU: [0.718883, 0.5144261, 2.256498, 93.49999, 0.37, 6.882, 17.33709],
  FRA: [0.732501, 0.03751438, 1.9990494, 88.65382, 0.43, 6.586, 16.06392],
  AUS: [1.464593, 1.508368, 3.1665666, 96.1314, 0.36, 6.916, 20.6299],
  CAN: [1.260483, 1.1252414, 2.381584, 94.3533, 0.54, 6.741, 15.49171],
  IND: [19.838917, 4.9069734, 4.9530354, 70, 2.66, 4.536, 13.020777],
  RUS: [30.753168, 15.534396, 8.434864, 94.36495, 0.52, 5.834, 14.91318],
  KAZ: [190.98277, 6.678286, 8.690822, 93.39167, 0.94, 6.633, 16.080563],
  THA: [10.606258, -0.8981434, 0.39833334, 90.86719, 0.9, 6.296, 14.564567],
  SGP: [1.0238146, -0.52197564, 2.3895113, 94.37757, 0.27, 6.585, 16.75061],
  VNM: [7203.3696, 0.6312009, 3.6210928, 84.15, 1.73, 6.428, 14.615425],
  BRA: [2.58149, 9.029901, 4.367464, 84.46347, 1.42, 6.634, 16.11896],
  NGA: [318.05957, 9.009435, 33.241657, 41.2114, 11.56, 4.788, 8.81791],
  SWE: [8.889005, -0.046784744, 2.8358166, 95.7663, 0.24, 7.255, 18.57849],
  NOR: [10.001321, 2.1711366, 3.1453013, 99, 0.25, 7.242, 18.50376],
}

/**
 * US GDP deflator, annual average of quarterly values (2017 = 100): 2021 = 110.13, 2025 = 128.885.
 * Converts 2021 international $ to 2025 international $. Source: FRED GDPDEF (BEA), retrieved 2026-12-08.
 */
export const US_DEFLATOR_2021_TO_2025 = 128.885 / 110.13
export const US_DEFLATOR_SOURCE = { name: 'FRED — GDP Implicit Price Deflator (BEA, GDPDEF)', url: 'https://fred.stlouisfed.org/series/GDPDEF' }

const c = (
  iso3: string, mn: string, en: string, code: string, symbol: string,
  population: number, lifeExpectancy: number, gdpPppPerCapita: number, urbanShare: number, fertility: number, sexRatioAtBirth: number,
  familyNameFirst = false,
): Country => {
  const [pppPrivate, inflation2015, inflation2024, internet, under5, lifeSatisfaction, schooling] = FACTS[iso3]
  return { iso3, name: { mn, en }, currency: { code, symbol }, population, lifeExpectancy, gdpPppPerCapita, urbanShare, fertility, sexRatioAtBirth, familyNameFirst, facts: { pppPrivate, inflation2015, inflation2024, internet, under5, lifeSatisfaction, schooling } }
}

export const COUNTRIES: Country[] = [
  c('MNG', 'Монгол', 'Mongolia', 'MNT', '₮', 3431938, 71.7341, 17772.535, 71.14507, 2.685, 104.236946),
  c('KOR', 'Өмнөд Солонгос', 'South Korea', 'KRW', '₩', 51748744, 84.3288, 55697.086, 81.17403, 0.72, 105.75381, true),
  c('JPN', 'Япон', 'Japan', 'JPY', '¥', 124370947, 84.7123, 48283.37, 92.30015, 1.208, 105.061775, true),
  c('CHN', 'Хятад', 'China', 'CNY', '¥', 1422584930, 77.9529, 25066.521, 66.342995, 0.999, 110.63025, true),
  c('USA', 'АНУ', 'United States', 'USD', '$', 343477330, 79.3043, 76931.31, 80.19218, 1.624, 104.7463),
  c('GBR', 'Их Британи', 'United Kingdom', 'GBP', '£', 68682965, 81.3015, 53993.117, 83.32361, 1.56, 105.41969),
  c('DEU', 'Герман', 'Germany', 'EUR', '€', 84548233, 81.3777, 62823.773, 82.13822, 1.441, 105.54921),
  c('FRA', 'Франц', 'France', 'EUR', '€', 66438828, 83.3253, 55124.54, 78.84496, 1.639, 104.818886),
  c('AUS', 'Австрали', 'Australia', 'AUD', 'A$', 26451126, 83.9228, 60194.062, 87.71927, 1.638, 105.59271),
  c('CAN', 'Канад', 'Canada', 'CAD', 'C$', 39299098, 82.6302, 57989.58, 82.8757, 1.349, 105.25542),
  c('IND', 'Энэтхэг', 'India', 'INR', '₹', 1438069597, 72.0026, 10039.071, 35.689156, 1.975, 107.284874),
  c('RUS', 'Орос', 'Russia', 'RUB', '₽', 145440502, 73.1541, 42357.99, 75.25066, 1.449, 105.63103),
  c('KAZ', 'Казахстан', 'Kazakhstan', 'KZT', '₸', 20330109, 74.4021, 37850.58, 62.385555, 3.012, 106.22929),
  c('THA', 'Тайланд', 'Thailand', 'THB', '฿', 71702436, 76.4115, 22431.752, 62.79934, 1.212, 106.23875),
  c('SGP', 'Сингапур', 'Singapore', 'SGD', 'S$', 5789092, 83.7362, 139592.61, 100, 0.943, 105.205345),
  c('VNM', 'Вьетнам', 'Vietnam', 'VND', '₫', 100352189, 74.5883, 15457.35, 38.829918, 1.913, 110.47855, true),
  c('BRA', 'Бразил', 'Brazil', 'BRL', 'R$', 211140731, 75.8482, 20024.697, 88.1773, 1.619, 104.213745),
  c('NGA', 'Нигери', 'Nigeria', 'NGN', '₦', 227882949, 54.4623, 8145.148, 63.775417, 4.482, 103.07064),
  c('SWE', 'Швед', 'Sweden', 'SEK', 'kr', 10551493, 83.2624, 63362.46, 89.077866, 1.43, 105.74057),
  c('NOR', 'Норвеги', 'Norway', 'NOK', 'kr', 5519167, 83.3078, 95173.43, 83.57058, 1.405, 105.71113),
]

export const countryByIso = (iso3: string): Country => {
  const x = COUNTRIES.find((k) => k.iso3 === iso3)
  if (!x) throw new Error(`Unknown country ${iso3}`)
  return x
}
