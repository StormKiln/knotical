/**
 * The sync code and what is made from it. The code is 100 random bits, so nobody can guess it, and it never leaves the
 * student's devices: the service is only given an id derived from it, plus data encrypted with a key derived from it.
 */
import { deflate, fromB64Url, inflate, toB64Url } from './bytes'

/** Crockford base 32: no I, L, O or U, so a code read off a screen can't be mistyped as a lookalike. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const LENGTH = 20
const MAX_RAW = 2_000_000
const utf8 = new TextEncoder()

export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(LENGTH)), b => ALPHABET[b & 31]).join('')

/** A typed or pasted code in its plain form, or undefined if it can't be one. */
export function cleanCode(raw: string): string | undefined {
  const s = raw.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  return s.length === LENGTH && [...s].every(c => ALPHABET.includes(c)) ? s : undefined
}

export const showCode = (code: string) => code.replace(/(.{4})(?=.)/g, '$1-')

export interface Keys {
  id: string
  key: CryptoKey
}

export async function deriveKeys(code: string): Promise<Keys> {
  const base = await crypto.subtle.importKey('raw', utf8.encode(code), 'HKDF', false, ['deriveBits', 'deriveKey'])
  const hkdf = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: utf8.encode('knotical-sync-v1'), info: utf8.encode(info) })
  const id = new Uint8Array(await crypto.subtle.deriveBits(hkdf('id'), base, 256))
  const key = await crypto.subtle.deriveKey(hkdf('key'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return { id: Array.from(id, b => b.toString(16).padStart(2, '0')).join(''), key }
}

export async function seal(text: string, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const packed = await deflate(utf8.encode(text), MAX_RAW)
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, packed as BufferSource))
  const out = new Uint8Array(12 + body.length)
  out.set(iv)
  out.set(body, 12)
  return toB64Url(out)
}

/** Throws when the data is damaged or was sealed with another code. */
export async function open(data: string, key: CryptoKey): Promise<string> {
  const bytes = fromB64Url(data)
  if (!bytes || bytes.length < 28) throw new Error('unreadable')
  const packed = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12))
  return new TextDecoder('utf-8', { fatal: true }).decode(await inflate(new Uint8Array(packed), MAX_RAW))
}
