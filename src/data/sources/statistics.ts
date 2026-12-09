import type { Statistic } from '../../types/provenance'

/**
 * Real, sourced statistics used on the landing page.
 * Rule: never type a number here without its source, data year and retrieval date.
 * If a value is unavailable, leave it out rather than estimating silently.
 */

const WB_UPDATED_LE = '2026-04-14'
const RETRIEVED = '2026-12-08'

const wbLifeExp = (
  id: string,
  iso3: string,
  iso2: string,
  mn: string,
  en: string,
  value: number,
): Statistic => ({
  id,
  value,
  unit: { mn: 'жил', en: 'years' },
  label: { mn: 'Төрөхөд хүлээгдэх дундаж наслалт', en: 'Life expectancy at birth' },
  coverage: iso3,
  coverageLabel: { mn, en },
  dataYear: 2024,
  lastUpdated: WB_UPDATED_LE,
  retrieved: RETRIEVED,
  source: {
    name: 'World Bank — World Development Indicators (SP.DYN.LE00.IN)',
    url: `https://data.worldbank.org/indicator/SP.DYN.LE00.IN?locations=${iso2}`,
  },
})

export const LIFE_EXPECTANCY: Statistic[] = [
  wbLifeExp('le-mng', 'MNG', 'MN', 'Монгол', 'Mongolia', 72.4),
  wbLifeExp('le-kaz', 'KAZ', 'KZ', 'Казахстан', 'Kazakhstan', 74.5),
  wbLifeExp('le-nor', 'NOR', 'NO', 'Норвеги', 'Norway', 83.2),
  wbLifeExp('le-kor', 'KOR', 'KR', 'Өмнөд Солонгос', 'South Korea', 83.6),
  wbLifeExp('le-jpn', 'JPN', 'JP', 'Япон', 'Japan', 84.0),
  wbLifeExp('le-nga', 'NGA', 'NG', 'Нигери', 'Nigeria', 54.6),
  {
    id: 'le-wld',
    value: 73.3,
    unit: { mn: 'жил', en: 'years' },
    label: { mn: 'Төрөхөд хүлээгдэх дундаж наслалт', en: 'Life expectancy at birth' },
    coverage: 'WLD',
    coverageLabel: { mn: 'Дэлхий', en: 'World' },
    dataYear: 2024,
    lastUpdated: '2024-07-11',
    retrieved: RETRIEVED,
    source: {
      name: 'UN DESA — World Population Prospects 2024, Key Messages',
      url: 'https://population.un.org/WPP/Publications/Files/WPP2024_Key-Messages.pdf',
    },
    note: {
      mn: 'Дэлхийн дүн НҮБ-аас, улсуудын дүн Дэлхийн банкнаас тул аргачлал бага зэрэг ялгаатай.',
      en: 'World figure is from the UN, country figures from the World Bank, so methods differ slightly.',
    },
  },
]

export const WORLD_POPULATION: Statistic = {
  id: 'pop-wld',
  value: 8_200_000_000,
  unit: { mn: 'хүн', en: 'people' },
  label: { mn: 'Дэлхийн хүн ам', en: 'World population' },
  coverage: 'WLD',
  coverageLabel: { mn: 'Дэлхий', en: 'World' },
  dataYear: 2024,
  lastUpdated: '2024-07-11',
  retrieved: RETRIEVED,
  source: {
    name: 'UN DESA — World Population Prospects 2024, Key Messages',
    url: 'https://population.un.org/WPP/Publications/Files/WPP2024_Key-Messages.pdf',
  },
  note: { mn: 'НҮБ "8.2 тэрбум" гэж бөөрөнхийлсөн.', en: 'Rounded by the UN to "8.2 billion".' },
}

export const MONGOLIA_POPULATION: Statistic = {
  id: 'pop-mng',
  value: 3_568_978,
  unit: { mn: 'хүн', en: 'people' },
  label: { mn: 'Монгол Улсын хүн ам', en: 'Population of Mongolia' },
  coverage: 'MNG',
  coverageLabel: { mn: 'Монгол', en: 'Mongolia' },
  dataYear: 2025,
  lastUpdated: '2026-07-07',
  retrieved: RETRIEVED,
  source: {
    name: 'World Bank — World Development Indicators (SP.POP.TOTL)',
    url: 'https://data.worldbank.org/indicator/SP.POP.TOTL?locations=MN',
  },
}

export const MONGOLIA_MEDIAN_AGE: Statistic = {
  id: 'median-age-mng',
  value: 26.8,
  unit: { mn: 'нас', en: 'years' },
  label: { mn: 'Хүн амын дундаж нас (медиан)', en: 'Median age' },
  coverage: 'MNG',
  coverageLabel: { mn: 'Монгол', en: 'Mongolia' },
  dataYear: 2023,
  lastUpdated: null,
  retrieved: RETRIEVED,
  source: {
    name: 'Our World in Data — Mongolia profile (UN World Population Prospects)',
    url: 'https://ourworldindata.org/profile/population-demography/mongolia',
  },
}

export const MONGOLIA_FERTILITY: Statistic = {
  id: 'tfr-mng',
  value: 2.69,
  unit: { mn: 'хүүхэд / эмэгтэй', en: 'births per woman' },
  label: { mn: 'Нийт төрөлтийн коэффициент', en: 'Total fertility rate' },
  coverage: 'MNG',
  coverageLabel: { mn: 'Монгол', en: 'Mongolia' },
  dataYear: 2023,
  lastUpdated: null,
  retrieved: RETRIEVED,
  source: {
    name: 'Our World in Data — Mongolia profile (UN World Population Prospects)',
    url: 'https://ourworldindata.org/profile/population-demography/mongolia',
  },
}

export const MONGOLIA_CITY_SHARE: Statistic = {
  id: 'city-share-mng',
  value: 47.2,
  unit: { mn: '%', en: '%' },
  label: { mn: 'Хотод амьдардаг хүн амын хувь', en: 'Share of people living in cities' },
  coverage: 'MNG',
  coverageLabel: { mn: 'Монгол', en: 'Mongolia' },
  dataYear: 2020,
  lastUpdated: null,
  retrieved: RETRIEVED,
  source: {
    name: 'Our World in Data — Mongolia profile (degree of urbanisation)',
    url: 'https://ourworldindata.org/profile/population-demography/mongolia',
  },
  note: {
    mn: 'Үлдсэн нь: 23.3% суурин, 29.5% хөдөө. "Хот" гэдэг нь олон улсын ангиллаар, Улаанбаатар дангаараа биш.',
    en: 'The rest: 23.3% towns, 29.5% rural. "Cities" follows the international definition, not Ulaanbaatar alone.',
  },
}

/** Derived: how many people on Earth for each person in Mongolia. Mixes 2024 (world) and 2025 (Mongolia). */
export const PEOPLE_PER_MONGOLIAN: Statistic = {
  id: 'ratio-wld-mng',
  value: Math.round(WORLD_POPULATION.value / MONGOLIA_POPULATION.value),
  unit: { mn: 'хүн', en: 'people' },
  label: {
    mn: 'Дэлхийн хэдэн хүн тутмын нэг нь Монголд амьдардаг вэ',
    en: 'People on Earth for every one person in Mongolia',
  },
  coverage: 'WLD',
  coverageLabel: { mn: 'Дэлхий / Монгол', en: 'World / Mongolia' },
  dataYear: 2025,
  lastUpdated: null,
  retrieved: RETRIEVED,
  source: { name: '1in3M calculation', url: '#sources' },
  derived: true,
  derivedFrom: [WORLD_POPULATION.id, MONGOLIA_POPULATION.id],
  note: {
    mn: 'Дэлхийн 2024 оны, Монголын 2025 оны тоог хуваасан ойролцоо утга.',
    en: 'Approximate: world 2024 divided by Mongolia 2025.',
  },
}

export const ALL_STATISTICS: Statistic[] = [
  WORLD_POPULATION,
  MONGOLIA_POPULATION,
  PEOPLE_PER_MONGOLIAN,
  MONGOLIA_MEDIAN_AGE,
  MONGOLIA_FERTILITY,
  MONGOLIA_CITY_SHARE,
  ...LIFE_EXPECTANCY,
]

/** Breakdown that accompanies MONGOLIA_CITY_SHARE (same source and year). */
export const MONGOLIA_URBANISATION_SPLIT = { statId: MONGOLIA_CITY_SHARE.id, city: 47.2, town: 23.3, rural: 29.5 } as const
