import { load, save } from '../../utils/storage'
import type { BirthSetup } from '../../engine/types'

export type { BirthSetup, DecadePref, GenderPref, Realism, SimMode } from '../../engine/types'

export const SETUP_KEY = '1in3m.setup.v1'
export const DEFAULT_SETUP: BirthSetup = { version: 1, mode: 'mongolia', gender: 'random', decade: 'random', realism: 'realistic' }

export const loadSetup = (): BirthSetup => load(SETUP_KEY, DEFAULT_SETUP)
export const saveSetup = (s: BirthSetup) => save(SETUP_KEY, s)
