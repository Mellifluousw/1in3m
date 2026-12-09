import type { Source } from '../../types/provenance'

/**
 * Mongolian education rules used by the engine (retrieved 2026-12-08). Every number has its source;
 * anything the engine adds on top is marked MODEL ASSUMPTION where it is used.
 */
export const EXAM = {
  /** Scaled score = 100 × (raw − mean) / SD + 500, held between 200 and 800. */
  mean: 500, sd: 100, min: 200, max: 800,
  scaleSource: { name: 'ЭЕШ-ийн хэмжээст оноо: 100 × (RS − AV) / SD + 500 (edu.blogmn.net, describing the Education Evaluation Center method)', url: 'https://edu.blogmn.net/28813/elseltiin-yerunhii-shalgaltiin-hemjeest-onoo-gej-yuu-vz.html' } as Source,
  /** Threshold score; 84.5% of 83,374 takers passed it in the spring 2025 Mongolian language exam. */
  threshold: 400,
  passShare2025: 0.845,
  thresholdSource: { name: 'ikon.mn — 83,374 сурагчийн 84.5% нь 400-гаас дээш оноо авсан (БҮТ, 2025)', url: 'https://ikon.mn/n/3ehh' } as Source,
}

export const TEACHER_GRANT = {
  /** From 2024–25, new teacher-training students scoring above 480 study free; GPA must stay above 2.7. */
  minScore: 480,
  /** Graduates work 3–5 years in a rural area. */
  ruralYears: [3, 5] as const,
  source: { name: 'ikon.mn — 480 онооны босгыг давсан оюутнууд багш мэргэжлээр үнэгүй сурна', url: 'https://ikon.mn/n/37oq' } as Source,
}

export const TVET = {
  /** All TVET students, public and private, receive a monthly stipend from the TVET Promotion Fund. Vocational education: 2.5 years. */
  years: 2.5,
  source: { name: 'UNESCO-UNEVOC — TVET country profile: Mongolia', url: 'https://unesdoc.unesco.org/ark:/48223/pf0000373912' } as Source,
}
