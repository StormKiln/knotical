import type { Question } from '../quiz/types'
import { shuffle, pick } from '../lib/random'
import { nightCase, RULE_TITLE, SIDE_WORD, VARIANT_KINDS, windyCase, type Rule, type VariantKind } from '../visuals/rowVariants'

/**
 * Right-of-way generators for the rules lesson (#372): wind from any side, more kinds of vessel, a stem that names the
 * encounter about half the time and a plain one ("Two boats are converging, as shown") the rest, a "which rule
 * decides?" form, and a night version that shows only the other vessel's lights. Every case carries its rule number.
 */

const pair = (a: string) => (a === 'A' ? 'B' : 'A')

const optionsFor = (answer: 'A' | 'B' | 'both') =>
  answer === 'both'
    ? ['Both alter course to starboard', 'Both alter course to port', 'Boat A keeps clear; B stands on', 'Boat B keeps clear; A stands on']
    : [`Boat ${answer} keeps clear`, `Boat ${pair(answer)} keeps clear`, 'Both alter course to starboard']

const windNote = (hasWind: boolean, side: 0 | 90 | 180 | 270) => (hasWind ? ` The wind blows from the ${SIDE_WORD[side]} of the picture.` : '')

/** Who must keep clear? `style` picks a stem that names the encounter, a plain one, or either. */
export const rowWhoQ = (kind?: VariantKind, style: 'named' | 'plain' | 'either' = 'either') => (): Question => {
  const c = windyCase(kind)
  const plain = style === 'plain' || (style === 'either' && Math.random() < 0.5)
  const [right, ...wrong] = optionsFor(c.answer)
  return {
    kind: 'mcq',
    key: `row:${c.kind}:${plain ? 'plain' : 'named'}`,
    prompt: `${plain ? c.plain : c.named}${windNote(c.hasWind, c.side)}`,
    options: [right, ...wrong],
    answer: 0,
    explain: c.explain,
    visual: { type: 'row', scenario: c.scenario, avoid: { kind: c.avoidKind, answer: c.answer } },
  }
}

/** Which rule of the Collision Regulations decides? */
export const rowRuleQ = (): Question => {
  let c = windyCase()
  while (!c.ruleQuestion) c = windyCase()
  const right = RULE_TITLE[c.rule]
  const wrong = (Object.keys(RULE_TITLE).map(Number) as Rule[]).filter(r => r !== c.rule).map(r => RULE_TITLE[r])
  return {
    kind: 'mcq',
    key: `row:${c.kind}:rule`,
    prompt: `Two boats are converging, as shown.${windNote(c.hasWind, c.side)} Which rule of the Collision Regulations decides who must keep clear?`,
    options: [right, ...shuffle(wrong).slice(0, 3)],
    answer: 0,
    explain: c.explain,
    visual: { type: 'row', scenario: c.scenario, avoid: { kind: c.avoidKind, answer: c.answer } },
  }
}

/** The vessel kinds beyond sail and power: fishing, not under command, restricted, a sailboat motoring. */
export const rowTypesQ = (): Question => rowWhoQ(pick<VariantKind>(['fishing', 'nuc', 'ram', 'motoring', 'headonMix']), 'either')()

/** Night: the picture shows the other vessel's lights; the same give-way question. */
export const rowNightQ = (): Question => rowNight(nightCase())
/** Night lights of vessels not under command, restricted or fishing: described, with no picture of them. */
export const rowSpecialLightsQ = (): Question => rowNight(nightCase('specials'))

function rowNight(n: ReturnType<typeof nightCase>): Question {
  return {
    kind: 'mcq',
    key: n.key,
    prompt: n.prompt,
    options: [n.answer, ...n.wrong.slice(0, 3)],
    answer: 0,
    explain: `${n.explain} (Collision Regulations, ${RULE_TITLE[n.rule]}.)`,
    visual: n.vessel ? { type: 'lights', vessel: n.vessel, aspect: n.aspect ?? 0 } : undefined,
  }
}

export { VARIANT_KINDS }
