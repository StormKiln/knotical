import type { Question } from '../quiz/types'
import { mc } from '../quiz/helpers'
import { pick, sample } from '../lib/random'
import { glyphs, patternOf, patternText, SIGNALS, type Signal } from '../lib/horn'

/**
 * Sound-signal questions generated from the eight signals the Rules lesson sounds (lib/horn.ts, #382): hear a signal
 * and say what it means, or read what it means and pick the signal. Distractors come from the same Rule (the
 * manoeuvring signals of Rule 34, or the fog signals of Rule 35), so the situation in the prompt settles the answer.
 */

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
/** one answer option for a signal: the blasts in words, then as glyphs */
const optionFor = (s: Signal) => (s.bell ? `A bell rung rapidly for 5 seconds (${glyphs('bell')})` : `${s.name.startsWith('Five') ? 'Five or more short blasts' : cap(patternText(s.pattern))} (${glyphs(s.pattern)})`)

const SHORT_PROLONGED = 'A short blast is about 1 second and a prolonged blast 4 to 6 seconds (Collision Regulations, Rule 32).'
const BLIND_BEND = ' One prolonged blast is also what a vessel sounds approaching a bend or an obstruction that hides other vessels (Collision Regulations, Rule 34(e)).'

const explainFor = (s: Signal) => `${s.rule}. ${SHORT_PROLONGED}${s.name === 'One prolonged' ? BLIND_BEND : ''}`

/** Wrong options come from the same Rule. The three overtaking signals borrow the doubt signal as a fourth option. */
const poolFor = (s: Signal) => (s.group === 'overtake' ? [...SIGNALS.filter(x => x.group === 'overtake' && x !== s), SIGNALS.find(x => x.name === 'Five or more short')!] : SIGNALS.filter(x => x.group === s.group && x !== s))

/** Listen, then say what the signal means. The pattern is shown only after answering. */
export const hornListenQ = (): Question => {
  const s = pick(SIGNALS)
  const pool = poolFor(s)
  const lead = s.group === 'fog' ? 'You hear this signal in fog.' : s.group === 'overtake' ? 'You are in a narrow channel, where one vessel is overtaking another, and you hear this signal.' : 'A power-driven vessel in sight of you sounds this signal.'
  return mc(`Tap Play and listen. ${lead} What does it mean?`, s.means, sample(pool, 3).map(x => x.means), explainFor(s), { type: 'horn', pattern: patternOf(s), mode: 'listen' })
}

/** Read what a vessel is doing, then pick the signal it sounds; each option has its own Play button. */
export const hornReverseQ = (): Question => {
  const s = pick(SIGNALS)
  const pool = poolFor(s)
  return mc(s.ask, optionFor(s), sample(pool, 3).map(optionFor), explainFor(s), { type: 'horn', pattern: patternOf(s), mode: 'options' })
}
