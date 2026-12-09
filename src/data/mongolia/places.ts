import type { Bilingual, Source } from '../../types/provenance'

/**
 * Mongolian birthplaces, weighted by population from the 2020 Population and Housing Census.
 * Within an aimag, the split between aimag centre, soum centre and countryside is a
 * labelled MODEL ASSUMPTION (see SETTLEMENT_SPLIT), not census data.
 */
export const CENSUS_2020: Source = {
  name: 'National Statistics Office of Mongolia — 2020 Population and Housing Census, table 2.5 (via Wikipedia, Provinces of Mongolia)',
  url: 'https://en.wikipedia.org/wiki/Provinces_of_Mongolia',
}

export interface Aimag {
  id: string
  name: Bilingual
  centre: Bilingual
  population2020: number
  /** Special urban units treated as cities. */
  city?: boolean
}

const a = (id: string, mn: string, en: string, cmn: string, cen: string, population2020: number, city = false): Aimag => ({
  id, name: { mn, en }, centre: { mn: cmn, en: cen }, population2020, city,
})

export const AIMAGS: Aimag[] = [
  a('ub', 'Улаанбаатар', 'Ulaanbaatar', 'Улаанбаатар', 'Ulaanbaatar', 1539810, true),
  a('darkhan', 'Дархан-Уул', 'Darkhan-Uul', 'Дархан', 'Darkhan', 107018, true),
  a('orkhon', 'Орхон', 'Orkhon', 'Эрдэнэт', 'Erdenet', 107634, true),
  a('arkhangai', 'Архангай', 'Arkhangai', 'Цэцэрлэг', 'Tsetserleg', 94994),
  a('bayankhongor', 'Баянхонгор', 'Bayankhongor', 'Баянхонгор', 'Bayankhongor', 88672),
  a('bayanolgii', 'Баян-Өлгий', 'Bayan-Ölgii', 'Өлгий', 'Ölgii', 108530),
  a('bulgan', 'Булган', 'Bulgan', 'Булган', 'Bulgan', 62089),
  a('dornod', 'Дорнод', 'Dornod', 'Чойбалсан', 'Choibalsan', 82054),
  a('dornogovi', 'Дорноговь', 'Dornogovi', 'Сайншанд', 'Sainshand', 71014),
  a('dundgovi', 'Дундговь', 'Dundgovi', 'Мандалговь', 'Mandalgovi', 47104),
  a('goviAltai', 'Говь-Алтай', 'Govi-Altai', 'Алтай', 'Altai', 57748),
  a('govisumber', 'Говьсүмбэр', 'Govisümber', 'Чойр', 'Choir', 17928),
  a('khentii', 'Хэнтий', 'Khentii', 'Чингис', 'Chinggis', 77957),
  a('khovd', 'Ховд', 'Khovd', 'Ховд', 'Khovd', 89712),
  a('khovsgol', 'Хөвсгөл', 'Khövsgöl', 'Мөрөн', 'Mörön', 135095),
  a('omnogovi', 'Өмнөговь', 'Ömnögovi', 'Даланзадгад', 'Dalanzadgad', 69187),
  a('ovorkhangai', 'Өвөрхангай', 'Övörkhangai', 'Арвайхээр', 'Arvaikheer', 116732),
  a('selenge', 'Сэлэнгэ', 'Selenge', 'Сүхбаатар', 'Sükhbaatar', 110110),
  a('sukhbaatar', 'Сүхбаатар', 'Sükhbaatar', 'Баруун-Урт', 'Baruun-Urt', 63182),
  a('tov', 'Төв', 'Töv', 'Зуунмод', 'Zuunmod', 94250),
  a('uvs', 'Увс', 'Uvs', 'Улаангом', 'Ulaangom', 83223),
  a('zavkhan', 'Завхан', 'Zavkhan', 'Улиастай', 'Uliastai', 72823),
]

/** MODEL ASSUMPTION (no per-aimag census split bundled yet): share of an aimag's births by settlement. */
export const SETTLEMENT_SPLIT = { aimagCentre: 0.38, soumCentre: 0.3, countryside: 0.32 } as const

/** Anchors for the Mongolian economy. */
export const MN_ECONOMY = {
  averageMonthlyWage: {
    value: 3_026_600, unit: 'MNT / month', dataYear: 2026, period: 'Q2 2026', retrieved: '2026-12-08',
    source: { name: 'National Statistics Office of Mongolia (via Trading Economics)', url: 'https://tradingeconomics.com/mongolia/wages' },
  },
  minimumWage: {
    value: 792_000, unit: 'MNT / month', dataYear: 2025, retrieved: '2026-12-08',
    source: { name: 'PwC Mongolia tax alert — minimum wage from 1 April 2025', url: 'https://pwc.com/mn/en/tax_alerts/tax_alert_01_2025.html' },
  },
  /** Ulaanbaatar, new apartments, February 2026. */
  ubApartmentPricePerM2: {
    value: 4_760_000, unit: 'MNT / m²', dataYear: 2026, period: 'February 2026', retrieved: '2026-12-08',
    source: { name: 'Global Property Guide — Mongolia residential market (Mongol Bank and NSO price index)', url: 'https://www.globalpropertyguide.com/asia/mongolia' },
  },
  inflationLongRunAvg: {
    value: 9.39, unit: '% per year', dataYear: 2026, period: '2007–2026 average', retrieved: '2026-12-08',
    source: { name: 'National Statistics Office of Mongolia (via Trading Economics)', url: 'https://tradingeconomics.com/mongolia/inflation-cpi' },
  },
} as const
