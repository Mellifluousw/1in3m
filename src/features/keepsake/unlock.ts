import { SHOP } from '../../app/shop'
import { load, save } from '../../utils/storage'
import { CODE_HASHES, CODE_SALT } from './codes'

/**
 * Keepsake unlock. A code bought from the 1in3M team unlocks the pack on this device for every life.
 * Codes are checked against salted SHA-256 prefixes, so the app never contains the codes themselves.
 * This is a light honour-system lock for a small price, not DRM.
 */
const KEY = '1in3m.keepsake.v1'

export function normalizeCode(raw: string): string {
  const s = raw.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^1IN3M/, '')
  return s
}

async function hash(code: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(CODE_SALT + code))
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function checkCode(raw: string): Promise<boolean> {
  const c = normalizeCode(raw)
  if (c.length !== 8) return false
  return CODE_HASHES.has(await hash(c))
}

/** True when the pack is free. When it is paid, use verifySaved(): a saved code is never trusted unchecked. */
export function isUnlocked(paid = SHOP.keepsakePaid): boolean {
  return !paid
}

/** Re-checks the code saved on this device against the issued list. Clears it if it is not valid. */
export async function verifySaved(paid = SHOP.keepsakePaid): Promise<boolean> {
  if (!paid) return true
  const code = load<{ code?: string }>(KEY, {}).code
  if (!code) return false
  const ok = await checkCode(code)
  if (!ok) save(KEY, {})
  return ok
}

export async function redeem(raw: string): Promise<boolean> {
  const ok = await checkCode(raw)
  if (ok) save(KEY, { code: normalizeCode(raw), at: new Date().toISOString() })
  return ok
}
