import { blinkFrames, cyclePeriod, parseCharacter, type LightChar } from './lightRhythm'

/**
 * The blink of a buoy's lamp, generated from the same light character as its label (Buoy.tsx `LIGHT`), so the
 * animation's period can never drift from the period printed beside it (#242).
 */

/** The first character a label gives: "Q(3) W 10s (or VQ(3) W 5s)" → "Q(3) W 10s"; "Fl(2) W 5s or 10s" → "Fl(2) W 5s". */
export function primaryCharacter(label: string): string {
  return label
    .replace(/\s*\(or .*\)\s*$/, '')
    .replace(/(\d+(?:\.\d+)?s)\s+or\s+\d+(?:\.\d+)?s$/, '$1')
    .trim()
}

export interface Blink {
  char: LightChar
  /** the @keyframes name */
  name: string
  /** one period, seconds */
  seconds: number
  /** the @keyframes rule */
  css: string
}

const cache = new Map<string, Blink>()

export function blinkFor(label: string): Blink {
  const text = primaryCharacter(label)
  const hit = cache.get(text)
  if (hit) return hit
  const char = parseCharacter(text)
  const name = `k-${text.replace(/[^A-Za-z0-9]+/g, '-').replace(/-+$/, '')}`
  const pct = (o: number) => `${Math.round(o * 1e6) / 1e4}%`
  const frames = blinkFrames(char)
    .map(f => `${pct(f.offset)}{opacity:${f.opacity}}`)
    .join(' ')
  const b = { char, name, seconds: cyclePeriod(char), css: `@keyframes ${name} { ${frames} }` }
  cache.set(text, b)
  return b
}
