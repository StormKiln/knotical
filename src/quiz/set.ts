import type { SetQ } from './types'
import { COMPASS_WORD, compass } from '../visuals/leeShore'
import { NO_GO, norm, pointOfSail, tackOf, twa } from '../visuals/sailing'
import { telltales } from '../visuals/telltales'
import { fmt, tideAt } from '../visuals/tides'

/** What the control of a `set` question can do: its range, the keyboard steps and the buttons (every action has a button, so nothing is drag-only). */
export interface SetControl {
  min: number
  max: number
  /** arrow keys, with Shift for `fine` where there is one */
  step: number
  fine?: number
  /** PageUp / PageDown */
  big: number
  unit: string
  /** the four buttons, as [label, change in the answer's own units] */
  buttons: [string, number][]
  /** a slider whose right-hand end is a smaller value (trim in = a smaller sheet angle): position = invert - value */
  invert?: number
}

/** Trim control range: the jib sheet's angle off the centreline, as the telltale tool offers it. */
const SHEET_MAX = 78

export function setControl(q: Pick<SetQ, 'figure' | 'scene' | 'target'>): SetControl {
  switch (q.figure) {
    case 'pos':
      return { min: 0, max: 359, step: 5, fine: 1, big: 45, unit: '°', buttons: [['↺ 5°', -5], ['↺ 1°', -1], ['1° ↻', 1], ['5° ↻', 5]] }
    case 'wind':
      return { min: 0, max: 359, step: 5, fine: 1, big: 45, unit: '°', buttons: [['↺ 45°', -45], ['↺ 5°', -5], ['5° ↻', 5], ['45° ↻', 45]] }
    case 'trim':
      return q.scene?.steer
        ? { min: 30, max: 150, step: 5, fine: 1, big: 15, unit: '°', buttons: [['↺ Head up 5°', -5], ['↺ 1°', -1], ['1° ↻', 1], ['Bear away 5° ↻', 5]] }
        : { min: 0, max: SHEET_MAX, step: 2, fine: 1, big: 10, unit: '°', invert: SHEET_MAX, buttons: [['Ease 10°', 10], ['Ease 2°', 2], ['Trim 2°', -2], ['Trim 10°', -10]] }
    case 'tide':
      return { min: 0, max: 1439, step: 10, fine: 5, big: 60, unit: ' min', buttons: [['−1 h', -60], ['−10 min', -10], ['+10 min', 10], ['+1 h', 60]] }
    case 'scope': {
      const max = Math.max(250, Math.ceil((q.target.max * 1.5) / 25) * 25)
      return { min: 0, max, step: 5, big: 25, unit: ' ft', buttons: [['−25 ft', -25], ['−5 ft', -5], ['+5 ft', 5], ['+25 ft', 25]] }
    }
  }
}

/** Keep a value in the control's range (angles wrap instead). */
export function clampSet(q: Pick<SetQ, 'figure' | 'scene' | 'target'>, v: number): number {
  const c = setControl(q)
  if (q.figure === 'pos' || q.figure === 'wind') return norm(Math.round(v))
  return Math.max(c.min, Math.min(c.max, Math.round(v)))
}

const side = (tack: string) => (tack === 'port' ? 'port' : 'starboard')

/** Geometry of a heading, in words, without naming the point of sail: "wind 130 degrees off the bow, on the starboard side". */
export function windAngleText(heading: number, wind = 0, showSide = true): string {
  const h = norm(heading - wind)
  const a = Math.round(twa(h))
  const t = tackOf(h)
  if (a === 0) return 'wind dead ahead'
  if (a === 180) return 'wind dead astern'
  return `wind ${a} degrees off the bow${showSide ? `, on the ${side(t)} side` : ''}`
}

/** What the student set, in words, for the verdict and the results ("Broad reach, starboard tack (wind 95° off the bow)"). */
export function describeSet(q: SetQ, v: number): string {
  const s = q.scene ?? {}
  switch (q.figure) {
    case 'pos': {
      const h = norm(v - (s.wind ?? 0))
      const a = Math.round(twa(h))
      const t = tackOf(h)
      if (twa(h) < NO_GO) return `In irons, head to wind (wind ${a}° off the bow)`
      return `${pointOfSail(h)}, ${t === 'none' ? 'wind dead astern' : `${t} tack`} (wind ${a}° off the bow${t === 'none' ? '' : `, ${t} side`})`
    }
    case 'wind': {
      const from = Math.round(norm(v))
      return `a ${COMPASS_WORD[compass(from)]} wind (arrow set to ${from}°)`
    }
    case 'trim': {
      const sheet = s.steer ? (s.sheet ?? 0) : v
      const angle = s.steer ? v : (s.twa ?? 60)
      const st = telltales(angle, sheet)
      const said = { both: 'both telltales streaming', windward: 'the windward telltale lifting', leeward: 'the leeward telltale fluttering', irons: 'the whole luff shaking' }[st]
      return s.steer ? `${Math.round(v)}° off the wind with the sheet at ${Math.round(sheet)}°: ${said}` : `Jib sheeted ${Math.round(v)}° off the centreline: ${said}`
    }
    case 'tide': {
      const h = tideAt(v)
      return `${fmt(v)} PST (${fmt(v + 60)} DST): ${h.toFixed(1)} ft of tide${s.charted !== undefined ? `, ${(s.charted + h).toFixed(1)} ft of water` : ''}`
    }
    case 'scope': {
      const height = (s.charted ?? 0) + (s.rise ?? 0) + (s.bow ?? 0)
      return `${Math.round(v)} ft of rode${height ? ` (${(v / height).toFixed(1)}:1)` : ''}`
    }
  }
}

/** The spoken value of the control: geometry only, never the answer's name (a point of sail, a good trim). */
export function setValueText(q: SetQ, v: number, answered = false): string {
  const s = q.scene ?? {}
  switch (q.figure) {
    case 'pos':
      return `${windAngleText(v, s.wind, !s.hideSide || answered)}; heading ${Math.round(v)} degrees`
    case 'wind':
      return `wind arrow set to blow from ${Math.round(v)} degrees, ${COMPASS_WORD[compass(v)]}`
    case 'trim':
      return s.steer ? `boat ${Math.round(v)} degrees off the wind, jib sheeted ${Math.round(s.sheet ?? 0)} degrees` : `jib sheeted ${Math.round(v)} degrees off the centreline, boat ${Math.round(s.twa ?? 60)} degrees off the wind`
    case 'tide':
      return `${fmt(v)} PST, ${fmt(v + 60)} DST; tide ${tideAt(v).toFixed(1)} feet${s.charted !== undefined ? `, water ${(s.charted + tideAt(v)).toFixed(1)} feet deep` : ''}`
    case 'scope':
      return `${Math.round(v)} feet of rode`
  }
}

/** Minutes as the student would say them: "7 h 1 min". */
export const minutesText = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`)

/** The target in words, for the caption once the answer is shown ("Accepted: 100 to 160 degrees..."). */
export function bandText(q: SetQ): string {
  const { min, max } = q.target
  switch (q.figure) {
    case 'pos': {
      const w = q.scene?.wind ?? 0
      // the wind angle at every degree of the band (a run spans both sides of dead astern)
      const angles: number[] = []
      for (let h = min, n = norm(max - min); n >= 0; h = norm(h + 1), n--) angles.push(Math.round(twa(norm(h - w))))
      return `the wind ${Math.min(...angles)}° to ${Math.max(...angles)}° off the bow`
    }
    case 'wind':
      return `the arrow within ${Math.round(norm(max - min) / 2)}° of ${Math.round(norm(min + norm(max - min) / 2))}°`
    case 'trim':
      return q.scene?.steer ? `${Math.round(min)}° to ${Math.round(max)}° off the wind` : `a sheet angle of ${Math.round(min)}° to ${Math.round(max)}°`
    case 'tide':
      return `${fmt(min + 60)} to ${fmt(max + 60)} DST (${fmt(min)} to ${fmt(max)} PST)`
    case 'scope':
      return `${Math.round(min)} to ${Math.round(max)} ft of rode`
  }
}

/** The line under the figure while the student works: what the control stands at, without naming the answer. */
export function readoutText(q: SetQ, v: number, answered = false): string {
  const s = q.scene ?? {}
  switch (q.figure) {
    case 'pos': {
      const h = norm(v - (s.wind ?? 0))
      const a = Math.round(twa(h))
      const t = tackOf(h)
      return a === 0 ? 'Wind dead ahead' : a === 180 ? 'Wind dead astern' : `Wind ${a}° off the bow${s.hideSide && !answered ? '' : `, on the ${side(t)} side`}`
    }
    case 'wind':
      return `Arrow starts at ${Math.round(norm(v))}°`
    case 'trim':
      return s.steer ? `${Math.round(v)}° off the wind, jib sheeted ${Math.round(s.sheet ?? 0)}°` : `Jib sheeted ${Math.round(v)}° off the centreline`
    case 'tide': {
      const h = tideAt(v)
      return `${fmt(v + 60)} DST (${fmt(v)} PST): tide ${h.toFixed(1)} ft${s.charted !== undefined ? `, water ${(s.charted + h).toFixed(1)} ft deep` : ''}`
    }
    case 'scope':
      return `${Math.round(v)} ft of rode out`
  }
}
