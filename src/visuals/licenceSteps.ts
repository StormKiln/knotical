import { checkLicence, KW_PER_HP, powered, powerText, SAIL_LENGTH_LIMIT, SOURCES, type Boat, type BoatType, type LicenceResult, type PowerUnit } from './licence'

/**
 * The "Licence or registration?" decision tree (#421). It asks the questions, then hands the finished boat to
 * `checkLicence` in licence.ts, so the thresholds (10 hp / 7.5 kW, 6 m, the 2027 date) live only there.
 * Pure: the component renders whatever this says.
 */

export type StepId = 'type' | 'length' | 'power' | 'registered' | 'when' | 'size'

export interface Answers {
  type?: BoatType
  length?: number
  power?: number
  unit: PowerUnit
  registered?: boolean
  from2027?: boolean
  big?: boolean
}

export const NO_ANSWERS: Answers = { unit: 'hp' }

/** Proof of competency belongs to this regulation in the lesson's list of acts. */
export const OPERATOR_REGULATION = 'Competency of Operators of Pleasure Craft Regulations'

/**
 * The questions to ask, in order. The date question appears only when it can change the answer: an unregistered
 * sailboat over 6 m whose engine is under the licence threshold.
 */
export function stepsFor(a: Answers): StepId[] {
  const steps: StepId[] = ['type', 'length', 'power', 'registered']
  if (needsDate(a)) steps.push('when')
  steps.push('size')
  return steps
}

export function needsDate(a: Answers): boolean {
  if (a.type !== 'sail' || a.length === undefined || a.power === undefined || a.registered !== false) return false
  return a.length > SAIL_LENGTH_LIMIT && !powered({ power: a.power, unit: a.unit })
}

/** The first question with no answer yet, or null when the tree has landed. */
export function nextStep(a: Answers): StepId | null {
  return stepsFor(a).find(s => !isAnswered(a, s)) ?? null
}

export function isAnswered(a: Answers, s: StepId): boolean {
  switch (s) {
    case 'type':
      return a.type !== undefined
    case 'length':
      return a.length !== undefined
    case 'power':
      return a.power !== undefined
    case 'registered':
      return a.registered !== undefined
    case 'when':
      return a.from2027 !== undefined
    case 'size':
      return a.big !== undefined
  }
}

/** Forget the answers to a question and every later one, so “Back” and “Change” re-ask from there. */
export function clearFrom(a: Answers, s: StepId): Answers {
  const order: StepId[] = ['type', 'length', 'power', 'registered', 'when', 'size']
  const drop = new Set(order.slice(order.indexOf(s)))
  const next: Answers = { unit: a.unit }
  if (!drop.has('type')) next.type = a.type
  if (!drop.has('length')) next.length = a.length
  if (!drop.has('power')) next.power = a.power
  if (!drop.has('registered')) next.registered = a.registered
  if (!drop.has('when')) next.from2027 = a.from2027
  if (!drop.has('size')) next.big = a.big
  return next
}

/** Parse a typed number: a plain, finite, non-negative decimal, or null. */
export function parseNumber(text: string): number | null {
  const t = text.trim()
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** Convert a power figure between units for display, keeping it to a figure a person would say. */
export function convertPower(power: number, to: PowerUnit): number {
  const round = (n: number, step: number) => Math.round(n / step) * step
  return to === 'kW' ? round(power * KW_PER_HP, 0.5) : round(power / KW_PER_HP, 1)
}

export interface TreeResult extends LicenceResult {
  /** the licence rules the lesson cites for this answer */
  cite: string
  /** what the operator needs, in the lesson's terms */
  operator: string
  operatorCite: string
}

/** The finished boat, or null while a question is unanswered. */
export function boatFrom(a: Answers): Boat | null {
  if (nextStep(a) !== null) return null
  return {
    type: a.type!,
    length: a.length!,
    power: a.power!,
    unit: a.unit,
    big: a.big!,
    registered: a.registered!,
    // a boat the date question never reached is not affected by the 2027 rule
    from2027: a.from2027 ?? false,
  }
}

export function resultFor(a: Answers): TreeResult | null {
  const boat = boatFrom(a)
  if (!boat) return null
  const r = checkLicence(boat)
  const sailboatRule = r.verdict === 'licence' && !powered(boat)
  const cite = r.verdict === 'registered' ? SOURCES.registration : sailboatRule ? `${SOURCES.licence}, as amended by ${SOURCES.sailboat2027}` : SOURCES.licence
  const motor = boat.power > 0
  const operator = motor
    ? 'Its operator needs proof of competency, such as the Pleasure Craft Operator Card (PCOC). Once you are awarded Basic Cruising you can apply for the PCOC without another exam.'
    : 'Proof of competency is needed if the boat has a motor; this one has none.'
  return { ...r, cite, operator, operatorCite: OPERATOR_REGULATION }
}

export const TYPE_LABEL: Record<BoatType, string> = {
  sail: 'Sailboat',
  power: 'Powerboat',
  paddle: 'Canoe or kayak',
  tender: 'Dinghy or tender',
}

/** A line for the “your answers” list. */
export function describe(a: Answers, s: StepId): string {
  switch (s) {
    case 'type':
      return a.type ? TYPE_LABEL[a.type] : ''
    case 'length':
      return a.length === undefined ? '' : `${a.length} m`
    case 'power':
      return a.power === undefined ? '' : a.power === 0 ? 'No engine' : powerText({ power: a.power, unit: a.unit })
    case 'registered':
      return a.registered ? 'In the Canadian Register of Vessels' : 'Not registered'
    case 'when':
      return a.from2027 ? 'From 31 December 2027' : 'Before 31 December 2027'
    case 'size':
      return a.big ? '15 gross tons or more' : 'Under 15 gross tons'
  }
}
