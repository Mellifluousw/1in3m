import type { Source } from '../../types/provenance'

/**
 * Unemployment rate, % of the labour force, 2025 (ILO modelled estimates).
 * Retrieved 2026-12-08 from Our World in Data, which republishes the World Bank / ILO series.
 */
export const UNEMPLOYMENT_SOURCE: Source = { name: 'Our World in Data — Unemployment rate (ILO modelled estimates via World Bank, SL.UEM.TOTL.ZS)', url: 'https://ourworldindata.org/grapher/unemployment-rate' }
export const UNEMPLOYMENT_YEAR = 2025

export const UNEMPLOYMENT: Record<string, number> = {
  MNG: 5.233, KOR: 2.683, JPN: 2.451, CHN: 4.615, USA: 4.198, GBR: 4.746, DEU: 3.711, FRA: 7.542, AUS: 4.09, CAN: 6.907,
  IND: 4.219, RUS: 2.133, KAZ: 4.771, THA: 0.781, SGP: 2.818, VNM: 1.523, BRA: 5.97, NGA: 3.064, SWE: 8.694, NOR: 4.637,
}
