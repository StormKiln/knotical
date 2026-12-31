/**
 * Share-by-link, no backend. Two kinds of link, both carrying their data in the URL fragment only
 * (the part after `#`, which browsers never send to a server):
 *
 *  - the crew link `#/crew?p=<base64url>`: a tiny summary (best % per section, mock best, readiness, date, an
 *    optional name). A fixed 27-byte header + name keeps the whole URL phone-scannable as a QR code.
 *  - the move link `#/crew?m=<base64url>`: everything (scores, checks, per-question history) deflated, to carry
 *    your own progress to another device. It asks merge or replace before it touches anything.
 *
 * Decoding is untrusted-input parsing: anything wrong returns `{ ok: false, error }` with a friendly message and
 * nothing is written. Writing only happens through `applyTransfer`, after the student confirms.
 */
import { SECTION_META } from '../content/meta'
import { importHistory } from './history'
import { computeReadiness } from './readiness'
import { mergeDrill } from './drillStats'
import { mergeExams, parseProgress, updateProgress, type Progress } from './progress'
import { formatDay, parseDay } from './srs'

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })

export interface CrewSummary {
  /** optional, as typed by the student */
  name: string
  /** best quiz % per section id (sections never attempted are absent) */
  best: Record<string, number>
  /** best mock exam % */
  mock?: number
  /** how exam-ready the sender is, 0..100 */
  ready: number
  /** the day the snapshot was made, `YYYY-MM-DD` */
  day: string
}

export const NAME_MAX = 24
const NONE = 255
const VERSION = 1
const HEADER = 7
const MS_DAY = 86_400_000
const EPOCH_DAY = parseDay('2020-01-01') as number
/** A crew link should stay phone-scannable: the longest possible one (with a maximum-length name) is well under this. */
export const MAX_SUMMARY_PARAM = 220
export const MAX_QR_URL = 300

// ---------- helpers ----------

/** Tidy a typed name: no control characters, collapsed spaces, at most NAME_MAX characters. */
export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const s = raw.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()
  return Array.from(s).slice(0, NAME_MAX).join('').trim()
}

function toB64Url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromB64Url(s: string): Uint8Array | undefined {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return undefined
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
    return Uint8Array.from(bin, c => c.charCodeAt(0))
  } catch {
    return undefined
  }
}

/** FNV-1a folded to a byte. */
function hash8(bytes: ArrayLike<number>): number {
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193)
  return (h ^ (h >>> 8) ^ (h >>> 16) ^ (h >>> 24)) & 0xff
}

const SECTION_IDS = SECTION_META.map(s => s.id)
/** Changes whenever sections are added, removed or reordered, so a link from another version is refused rather than misread. */
const SECTION_HASH = hash8(new TextEncoder().encode(SECTION_IDS.join(',')))

const pct = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : undefined)

// ---------- readiness ----------

/** How exam-ready this progress looks, 0..100: the same score as the home page's readiness card. */
export function readinessOf(p: Progress, now = Date.now()): number {
  return computeReadiness(p, p.history, now).score
}

export function summarize(p: Progress, name = '', now = Date.now()): CrewSummary {
  const best: Record<string, number> = {}
  for (const id of SECTION_IDS) {
    const v = pct(p.best[id])
    if (v !== undefined) best[id] = v
  }
  const mock = pct(p.examBest)
  return { name: cleanName(name), best, ...(mock !== undefined ? { mock } : {}), ready: readinessOf(p, now), day: formatDay(now) }
}

// ---------- crew link: encode / decode ----------

export function encodeSummary(s: CrewSummary): string {
  const name = new TextEncoder().encode(cleanName(s.name))
  const day = (parseDay(s.day) ?? EPOCH_DAY) - EPOCH_DAY
  const out = new Uint8Array(HEADER + SECTION_IDS.length + name.length + 1)
  out[0] = VERSION
  out[1] = SECTION_IDS.length
  out[2] = SECTION_HASH
  out[3] = (day >> 8) & 0xff
  out[4] = day & 0xff
  out[5] = pct(s.mock) ?? NONE
  out[6] = pct(s.ready) ?? 0
  SECTION_IDS.forEach((id, i) => (out[HEADER + i] = pct(s.best[id]) ?? NONE))
  out.set(name, HEADER + SECTION_IDS.length)
  out[out.length - 1] = hash8(out.subarray(0, out.length - 1))
  return toB64Url(out)
}

export function decodeSummary(param: string | null | undefined): Result<CrewSummary> {
  const bad = fail('That crew link looks damaged. Ask for it to be sent again, in full.')
  if (!param || param.length > MAX_SUMMARY_PARAM) return bad
  const b = fromB64Url(param)
  const n = SECTION_IDS.length
  if (!b || b.length < HEADER + n + 1 || hash8(b.subarray(0, b.length - 1)) !== b[b.length - 1]) return bad
  if (b[0] !== VERSION) return fail('That link was made by a different version of Knotical. Ask for a fresh one.')
  if (b[1] !== n || b[2] !== SECTION_HASH) return fail('That link was made by a different version of Knotical. Ask for a fresh one.')
  const best: Record<string, number> = {}
  for (let i = 0; i < n; i++) {
    const v = b[HEADER + i]
    if (v === NONE) continue
    if (v > 100) return bad
    best[SECTION_IDS[i]] = v
  }
  const mock = b[5]
  if (mock !== NONE && mock > 100) return bad
  if (b[6] > 100) return bad
  let name: string
  try {
    name = new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(HEADER + n, b.length - 1))
  } catch {
    return bad
  }
  if (name !== cleanName(name)) return bad
  const day = new Date((EPOCH_DAY + ((b[3] << 8) | b[4])) * MS_DAY).toISOString().slice(0, 10)
  return { ok: true, value: { name, best, ...(mock !== NONE ? { mock } : {}), ready: b[6], day } }
}

/** The page URL a link should point at: this app's own address with a `#/crew` hash route. */
export function crewUrl(kind: 'p' | 'm', param: string, base = defaultBase()): string {
  return `${base}#/crew?${kind}=${param}`
}

function defaultBase(): string {
  return typeof location === 'undefined' ? 'https://stormkiln.github.io/knotical/' : `${location.origin}${location.pathname}`
}

// ---------- move link: full progress ----------

const MAX_COMPRESSED = 400_000
const MAX_RAW = 2_000_000

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit: number): Promise<Uint8Array> {
  const writer = stream.writable.getWriter()
  void writer.write(bytes as BufferSource).then(() => writer.close()).catch(() => {})
  const reader = stream.readable.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > limit) {
      void reader.cancel().catch(() => {})
      throw new Error('too large')
    }
    chunks.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

export async function encodeTransfer(p: Progress): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify({ k: 'knotical-move', v: 1, p }))
  return toB64Url(await pipe(raw, new CompressionStream('deflate-raw'), MAX_RAW))
}

export async function decodeTransfer(param: string | null | undefined): Promise<Result<Progress>> {
  const bad = fail('That move link looks damaged or cut short. Make a new one on the other device and send it again, in full.')
  if (!param || param.length > MAX_COMPRESSED) return bad
  const bytes = fromB64Url(param)
  if (!bytes) return bad
  let data: unknown
  try {
    const raw = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_RAW)
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw))
  } catch {
    return bad
  }
  if (typeof data !== 'object' || data === null) return bad
  const d = data as { k?: unknown; v?: unknown; p?: unknown }
  if (d.k !== 'knotical-move' || d.v !== 1 || typeof d.p !== 'object' || d.p === null || Array.isArray(d.p)) return bad
  return { ok: true, value: parseProgress(JSON.stringify(d.p)) }
}

/** Does this progress hold anything worth carrying over? */
export const hasProgress = (p: Progress) =>
  Object.keys(p.best).length + Object.keys(p.history).length + Object.keys(p.checks).length + Object.keys(p.visited).length > 0 || p.examBest !== undefined

/** Combine two progresses keeping the better side of everything (merge never lowers a score or forgets a question). */
export function mergeProgress(local: Progress, incoming: Progress): Progress {
  const max = (a: Record<string, number>, b: Record<string, number>) => {
    const out = { ...a }
    for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v)
    return out
  }
  const examBest = Math.max(local.examBest ?? -1, incoming.examBest ?? -1)
  const exams = mergeExams(local.exams, incoming.exams)
  const drill = mergeDrill(local.drill, incoming.drill)
  return {
    best: max(local.best, incoming.best),
    attempts: max(local.attempts, incoming.attempts),
    visited: { ...local.visited, ...incoming.visited },
    checks: max(local.checks, incoming.checks),
    history: local.history, // folded in by importHistory
    ...((incoming.examDate ?? local.examDate) ? { examDate: (incoming.examDate ?? local.examDate) as string } : {}),
    ...(local.last ?? incoming.last ? { last: (local.last ?? incoming.last) as string } : {}),
    ...(examBest >= 0 ? { examBest } : {}),
    ...(exams.length ? { exams } : {}),
    ...(drill ? { drill } : {}),
  }
}

/** Bring a decoded move link into this device. The only writer in this module. */
export function applyTransfer(incoming: Progress, mode: 'merge' | 'replace') {
  updateProgress(p => (mode === 'replace' ? { ...incoming, history: p.history } : mergeProgress(p, incoming)))
  importHistory({ version: 1, ...(incoming.examDate ? { examDate: incoming.examDate } : {}), history: incoming.history }, mode)
}

// ---------- the crew as a whole ----------

export interface Weakest {
  id: string
  /** the crew's average best % on it (people who never tried it count as 0) */
  avg: number
  /** how many have taken its quiz */
  tried: number
}

/**
 * The section the crew is collectively weakest on: the best group topic. Sections someone has actually tried come
 * first (a section nobody has opened isn't "weak", it's unstarted); if nobody has tried anything, the earliest one.
 * Ties go to the earlier section.
 */
export function crewWeakest(members: Pick<CrewSummary, 'best'>[]): Weakest | undefined {
  if (!members.length) return undefined
  let worst: Weakest | undefined
  for (const id of SECTION_IDS) {
    const avg = Math.round(members.reduce((s, m) => s + (m.best[id] ?? 0), 0) / members.length)
    const tried = members.filter(m => m.best[id] !== undefined).length
    if (!worst || (tried > 0 && (worst.tried === 0 || avg < worst.avg))) worst = { id, avg, tried }
  }
  return worst
}
