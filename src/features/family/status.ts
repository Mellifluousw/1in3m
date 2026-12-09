import type { Kin } from '../../engine/family/kin'
import type { Bilingual } from '../../engine/types'

/** A relative's age, or a gentle, non-religious note that they have passed away. */
export function kinStatus(k: Pick<Kin, 'alive' | 'age'>): Bilingual {
  return k.alive ? { mn: `${k.age} нас`, en: `${k.age}` } : { mn: `${k.age} насандаа таалал төгссөн`, en: `passed away at ${k.age}` }
}
