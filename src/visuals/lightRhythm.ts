/**
 * Light characters as printed on a chart (CHS Chart 1, section 10): parse an abbreviation such as `Oc(2) R 8s`
 * into its parts, and lay one period of it out as light and dark spells. The period bar (LightCharBar.tsx), the
 * blinking lamps and the bank all draw from this, so a drawing can never disagree with its label.
 *
 * Proportions are conventional, not official: a flash ≈ 0.5 s, a long flash 2 s, quick 60 a minute, very quick
 * 120 a minute, an occulting eclipse ≈ 1 s, isophase half and half. What Chart 1 does fix, and the tests check:
 * flashing classes show less light than dark, occulting more, isophase equal, and a long flash lasts 2 s or more.
 */

export type LightClass = 'F' | 'Fl' | 'LFl' | 'Q' | 'VQ' | 'IQ' | 'Oc' | 'Iso' | 'Mo'
export type LightColour = 'W' | 'R' | 'G' | 'Y'

export interface LightChar {
  cls: LightClass
  /** flashes (or eclipses) per group: [] single, [3] a group of 3, [2, 1] composite 2 + 1 */
  groups: number[]
  /** a long flash after the group of quick flashes, as on the south cardinal: Q(6)+LFl */
  plusLFl: boolean
  /** the Morse letter of a Mo(…) light */
  morse?: string
  colour?: LightColour
  /** the printed period in seconds, if any */
  period?: number
}

export interface Segment {
  on: boolean
  /** seconds */
  s: number
}

/** National (older Canadian chart) forms, longest first so `GpOcc` is read before `Occ`. */
const NATIONAL: [RegExp, string][] = [
  [/^Int\s*Qk\s*Fl/, 'IQ'],
  [/^E\s*Int/, 'Iso'],
  [/^GpOcc/, 'Oc'],
  [/^Occ/, 'Oc'],
  [/^GpFl/, 'Fl'],
  [/^Qk\s*Fl/, 'Q'],
]

const PATTERN = /^(LFl|Fl|F|VQ|IQ|Q|Oc|Iso|Mo)(?:\(([^)]+)\))?(\+LFl)?(?:\s+([WRGY]))?(?:\s+(\d+(?:\.\d+)?)\s*s)?$/

/** Parse a light character in its international or national form. Throws on anything it can't read. */
export function parseCharacter(text: string): LightChar {
  let t = text.trim().replace(/\s+/g, ' ')
  for (const [re, intl] of NATIONAL) t = t.replace(re, intl)
  const m = PATTERN.exec(t)
  if (!m) throw new Error(`Unreadable light character: ${text}`)
  const [, cls, inner, plus, colour, period] = m
  const c: LightChar = { cls: cls as LightClass, groups: [], plusLFl: !!plus }
  if (inner) {
    if (cls === 'Mo') c.morse = inner
    else c.groups = inner.split('+').map(Number)
  }
  if (colour) c.colour = colour as LightColour
  if (period) c.period = Number(period)
  return c
}

const groupText = (c: LightChar) => (c.cls === 'Mo' ? `(${c.morse})` : c.groups.length ? `(${c.groups.join('+')})` : '')

/** The international abbreviation, e.g. `Oc(2) R 8s`. */
export function format(c: LightChar): string {
  return [`${c.cls}${groupText(c)}${c.plusLFl ? '+LFl' : ''}`, c.colour, c.period !== undefined ? `${c.period}s` : undefined].filter(Boolean).join(' ')
}

/** The national form Canadian charts may print instead (Chart 1's second column), or undefined when it's the same. */
export function nationalForm(c: LightChar): string | undefined {
  const g = groupText(c)
  const grouped = c.groups.length === 1 && c.groups[0] > 1
  const name: Partial<Record<LightClass, string>> = { Fl: grouped ? `GpFl${g}` : undefined, Oc: grouped ? `GpOcc${g}` : c.groups.length ? undefined : 'Occ', Iso: 'E Int', Q: c.groups.length || c.plusLFl ? undefined : 'QkFl', IQ: 'Int Qk Fl' }
  return name[c.cls]
}

const COLOUR_NAME: Record<LightColour, string> = { W: 'white', R: 'red', G: 'green', Y: 'yellow' }
const CLASS_NAME: Record<LightClass, string> = { F: 'Fixed', Fl: 'Flashing', LFl: 'Long flashing', Q: 'Quick flashing', VQ: 'Very quick flashing', IQ: 'Interrupted quick flashing', Oc: 'Occulting', Iso: 'Isophase', Mo: 'Morse code' }

/** A spoken description: "Occulting, group of 2, red, every 8 seconds". */
export function describe(c: LightChar): string {
  const parts: string[] = []
  const g = c.groups
  if (c.cls === 'Mo') parts.push(`Morse code ${c.morse}`)
  else if (g.length > 1) parts.push(`Composite group ${CLASS_NAME[c.cls].toLowerCase()}, groups of ${g.join(' and ')}`)
  else if (g.length === 1 && (g[0] > 1 || c.cls === 'Q' || c.cls === 'VQ')) parts.push(`${c.cls === 'Q' ? 'Group quick' : c.cls === 'VQ' ? 'Group very quick' : `Group ${CLASS_NAME[c.cls].toLowerCase()}`}, group of ${g[0]}${c.plusLFl ? ' then a long flash' : ''}`)
  else parts.push(CLASS_NAME[c.cls])
  if (c.colour) parts.push(COLOUR_NAME[c.colour])
  if (c.period !== undefined) parts.push(`every ${c.period} seconds`)
  return parts.join(', ')
}

/* ---------- timing ---------- */


const FLASH = 0.5
/** a long flash: Chart 1 says 2 s or longer */
export const LONG_FLASH = 2
/** dark between flashes of one group, and between the groups of a composite */
const GAP = 1
const GROUP_GAP = 2
const ECLIPSE = 1
const Q = { on: 0.3, cycle: 1 }
const VQ = { on: 0.15, cycle: 0.5 }
const MORSE: Record<string, string> = { A: '.-', U: '..-', D: '-..', N: '-.', K: '-.-', B: '-...' }
const DOT = 0.5
const DASH = 1.5

/** Seconds per cycle: the printed period, or a nominal one (Q repeats every second; an unmarked IQ about every 10). */
export function cyclePeriod(c: LightChar): number {
  if (c.period !== undefined) return c.period
  if (c.cls === 'Q' && !c.groups.length && !c.plusLFl) return Q.cycle
  if (c.cls === 'VQ' && !c.groups.length && !c.plusLFl) return VQ.cycle
  return { F: 1, Fl: 4, LFl: 10, Q: 10, VQ: 5, IQ: 10, Oc: 4, Iso: 4, Mo: 8 }[c.cls]
}

/** Join runs of the same state and drop empty ones. */
function tidy(segs: Segment[]): Segment[] {
  const out: Segment[] = []
  for (const s of segs) {
    if (s.s <= 1e-9) continue
    const last = out[out.length - 1]
    if (last && last.on === s.on) last.s += s.s
    else out.push({ ...s })
  }
  return out
}

/** Flash groups: `n` flashes of `on` seconds separated by `gap`, groups separated by `groupGap`. */
function flashes(groups: number[], on: number, gap: number, groupGap: number, state = true): Segment[] {
  const out: Segment[] = []
  groups.forEach((n, gi) => {
    if (gi) out.push({ on: !state, s: groupGap })
    for (let i = 0; i < n; i++) {
      if (i) out.push({ on: !state, s: gap })
      out.push({ on: state, s: on })
    }
  })
  return out
}

/**
 * One period of the light as alternating spells, starting at the first flash (or, for occulting lights, the first
 * eclipse). The durations sum to `cyclePeriod(c)`. The closing spell is kept longer than any gap inside the pattern,
 * so the groups read as groups; if the printed period is too short for that, the pattern is squeezed to fit.
 */
export function segments(c: LightChar): Segment[] {
  const p = cyclePeriod(c)
  if (c.cls === 'F') return [{ on: true, s: p }]
  if (c.cls === 'Iso') return [{ on: true, s: p / 2 }, { on: false, s: p / 2 }]

  let pattern: Segment[]
  let rest: boolean // the state of the closing spell
  switch (c.cls) {
    case 'Oc':
      pattern = flashes(c.groups.length ? c.groups : [1], ECLIPSE, GAP, GROUP_GAP, false)
      rest = true
      break
    case 'Mo': {
      const code = MORSE[c.morse ?? 'A'] ?? '.-'
      pattern = [...code].flatMap((ch, i) => [...(i ? [{ on: false, s: DOT }] : []), { on: true, s: ch === '-' ? DASH : DOT }])
      rest = false
      break
    }
    case 'LFl':
      pattern = flashes(c.groups.length ? c.groups : [1], LONG_FLASH, GROUP_GAP, GROUP_GAP * 2)
      rest = false
      break
    case 'Q':
    case 'VQ':
    case 'IQ': {
      const q = c.cls === 'VQ' ? VQ : Q
      const n = c.cls === 'IQ' ? Math.max(3, Math.floor(p * 0.7 / q.cycle)) : c.groups[0] ?? 1
      pattern = flashes([n], q.on, q.cycle - q.on, 0)
      if (c.plusLFl) pattern.push({ on: false, s: q.cycle - q.on }, { on: true, s: LONG_FLASH })
      rest = false
      break
    }
    default:
      pattern = flashes(c.groups.length ? c.groups : [1], FLASH, GAP, GROUP_GAP)
      rest = false
  }

  const used = pattern.reduce((a, s) => a + s.s, 0)
  // the closing spell must out-last every same-state spell inside the pattern (a single Q needs no such margin)
  const inner = Math.max(0, ...pattern.filter(s => s.on === rest).map(s => s.s))
  const minRest = inner * 1.25
  if (used + minRest > p) {
    const k = p / (used + minRest)
    // a long flash is never squeezed below 2 s: squeeze the rest of the pattern instead
    pattern = pattern.map(s => ({ ...s, s: s.on && s.s >= LONG_FLASH && c.cls !== 'Oc' ? s.s : s.s * k }))
  }
  const left = p - pattern.reduce((a, s) => a + s.s, 0)
  return tidy([...pattern, { on: rest, s: left }])
}

/** Total seconds of light and of dark in one period. */
export function lightDark(c: LightChar): { light: number; dark: number } {
  const segs = segments(c)
  const light = segs.filter(s => s.on).reduce((a, s) => a + s.s, 0)
  const dark = segs.filter(s => !s.on).reduce((a, s) => a + s.s, 0)
  return { light, dark }
}

/** The Chart 1 family a character belongs to, by the light-versus-dark rule. */
export function family(c: LightChar): 'fixed' | 'flashing' | 'occulting' | 'isophase' {
  if (c.cls === 'F') return 'fixed'
  const { light, dark } = lightDark(c)
  if (Math.abs(light - dark) < 1e-6) return 'isophase'
  return light > dark ? 'occulting' : 'flashing'
}

/** Opacity keyframes for one period, as offsets 0–1 (for the Web Animations API or a generated @keyframes rule). */
export function blinkFrames(c: LightChar, dim = 0.08): { offset: number; opacity: number }[] {
  const segs = segments(c)
  const p = cyclePeriod(c)
  const frames: { offset: number; opacity: number }[] = []
  let t = 0
  for (const s of segs) {
    const o = s.on ? 1 : dim
    frames.push({ offset: t / p, opacity: o })
    t += s.s
    frames.push({ offset: Math.min(1, t / p) - 1e-4, opacity: o })
  }
  frames[frames.length - 1].offset = 1
  return frames
}

export const COLOUR_HEX: Record<LightColour, string> = { W: '#fff7d6', R: '#ff5a5a', G: '#3ee07a', Y: '#ffd84a' }

const secs = (x: number) => `${Math.round(x * 10) / 10} s`

/**
 * The rhythm without naming its class, for a screen reader when the class is what a question asks:
 * "Red. Dark 1 s, light 1 s, dark 1 s, light 5 s, then repeats (period 8 s)".
 */
export function spellOut(c: LightChar): string {
  const col = c.colour ? COLOUR_NAME[c.colour] : 'white'
  const lead = col[0].toUpperCase() + col.slice(1)
  if (c.cls === 'F') return `${lead}. Light all the time, never dark`
  const p = cyclePeriod(c)
  const spells = segments(c).map(s => `${s.on ? 'light' : 'dark'} ${secs(s.s)}`)
  const body = spells.join(', ')
  return `${lead}. ${body[0].toUpperCase()}${body.slice(1)}, then repeats (${c.period !== undefined ? 'period' : 'cycle'} ${secs(p)})`
}

/** The light characters of Chart 1 (the deck's slides 13–14), one example each. */
export const LIGHT_EXAMPLES: { short: string; char: string }[] = [
  { short: 'F', char: 'F R' },
  { short: 'Fl', char: 'Fl G 4s' },
  { short: 'Fl(3)', char: 'Fl(3) R 10s' },
  { short: 'Fl(2+1)', char: 'Fl(2+1) G 10s' },
  { short: 'LFl', char: 'LFl W 10s' },
  { short: 'Q', char: 'Q W' },
  { short: 'Q(3)', char: 'Q(3) W 10s' },
  { short: 'IQ', char: 'IQ G' },
  { short: 'Oc', char: 'Oc R 4s' },
  { short: 'Oc(2)', char: 'Oc(2) G 8s' },
  { short: 'Oc(2+3)', char: 'Oc(2+3) W 15s' },
  { short: 'Iso', char: 'Iso W 4s' },
]
