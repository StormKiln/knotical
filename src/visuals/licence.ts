/**
 * Does a pleasure craft need a licence? Current law (Small Vessel Regulations ss. 100–105, with the 31 December 2027
 * sailboat rule from SOR/2025-272; Canada Shipping Act, 2001 ss. 46–47) beside the course's 2014 deck (Section IV
 * Part A, slides 6–12), which keys "15 gross tons or more → must be registered, identified by name" (#194 item 1).
 * Pure: the widget and the generated question both call it.
 */

export type BoatType = 'sail' | 'power' | 'paddle' | 'tender'
export type PowerUnit = 'hp' | 'kW'
export type Verdict = 'licence' | 'none' | 'registered'

export interface Boat {
  type: BoatType
  /** hull length in metres */
  length: number
  /** total power of all its engines, in `unit`; 0 for none */
  power: number
  unit: PowerUnit
  /** 15 gross tons or more */
  big: boolean
  /** in the Canadian Register of Vessels */
  registered: boolean
  /** on or after 31 December 2027, when sailboats over 6 m join the licence rule */
  from2027: boolean
}

export interface Answer {
  verdict: Verdict
  /** the rule that decided it */
  rule: string
}

export interface LicenceResult extends Answer {
  /** where the identification goes */
  marking: string
  /** the course deck's answer, when its answer or its reason differs from current law */
  course: Answer | null
}

/** The licence threshold: 10 hp, which the regulations give as 7.5 kW. */
export const HP_LIMIT = 10
export const KW_LIMIT = 7.5
export const KW_PER_HP = 0.7457
/** From 31 December 2027 a sailboat over this length (m) needs a licence whatever its engine. */
export const SAIL_LENGTH_LIMIT = 6

/** What the lesson cites for the licence rules, so the figure and the decision tree quote the same sources. */
export const SOURCES = {
  licence: 'Small Vessel Regulations ss. 100–105',
  sailboat2027: 'SOR/2025-272',
  registration: 'Canada Shipping Act, 2001 ss. 46–47',
}

export const powered = (b: Pick<Boat, 'power' | 'unit'>) => (b.unit === 'hp' ? b.power >= HP_LIMIT : b.power >= KW_LIMIT)

/** "10 hp" or "7.5 kW", as entered. */
export const powerText = (b: Pick<Boat, 'power' | 'unit'>) => (b.power === 0 ? 'no engine' : `${fmt(b.power)} ${b.unit}`)
// as entered: rounding would print 6.04 m as “6.0 m”, or 9.96 hp as “10.0 hp”, on the wrong side of a line
const fmt = (n: number) => String(n)

/** What each kind of boat is called, in the licence helper and the decision tree. */
export const TYPE_LABEL: Record<BoatType, string> = {
  sail: 'Sailboat',
  power: 'Powerboat',
  paddle: 'Canoe or kayak',
  tender: 'Dinghy or tender',
}

export const VERDICT_TEXT: Record<Verdict, string> = {
  licence: 'Licence required',
  none: 'No licence required',
  registered: 'Registered instead: no licence',
}

const MARK_LICENCE = 'The licence number goes on both sides of the bow, as far forward as practical and above the waterline, in block characters at least 7.5 cm high that contrast with the hull. Keep proof of the licence aboard.'
const MARK_REGISTERED = 'No licence number: a registered boat is marked with its name and official number under the registry’s own rules. Keep the certificate of registry aboard.'
const MARK_NONE = 'Nothing to display. It still needs its safety equipment, and its operator still needs proof of competency if it has a motor.'

const isTender = (b: Boat) => b.type === 'tender'

/** Current law. */
export function currentRule(b: Boat): Answer {
  if (b.registered) return { verdict: 'registered', rule: 'A boat in the Canadian Register of Vessels doesn’t need a licence. Registration is optional for a pleasure craft of any size.' }
  if (powered(b)) {
    const engine = `Engine power ${powerText(b)}: 10 hp (7.5 kW) or more in total needs a licence`
    if (isTender(b)) return { verdict: 'licence', rule: `${engine}. A tender with its own engine of 10 hp or more needs its own licence: the big boat’s licence doesn’t cover it.` }
    return { verdict: 'licence', rule: `${engine}${b.type === 'sail' ? ', and that includes auxiliary sailboats' : ''}.` }
  }
  if (b.type === 'sail' && b.length > SAIL_LENGTH_LIMIT) {
    if (b.from2027) return { verdict: 'licence', rule: `From 31 December 2027, a sailboat over 6 m needs a licence whatever its engine (this one is ${fmt(b.length)} m, ${powerText(b)}).` }
    return { verdict: 'none', rule: `Under 10 hp (7.5 kW), so no licence yet. From 31 December 2027 a sailboat over 6 m, like this ${fmt(b.length)} m one, will need one whatever its engine.` }
  }
  const small = b.type === 'sail' ? ` The 2027 sailboat rule is for boats over 6 m; this one is ${fmt(b.length)} m.` : ''
  const tender = isTender(b) ? ' A tender under 10 hp is covered by none, even when its big boat is licensed.' : ''
  return { verdict: 'none', rule: `${b.power === 0 ? 'No engine' : `${powerText(b)} is under 10 hp (7.5 kW)`}, so no licence.${small}${tender}` }
}

/** The course's 2014 deck: under 15 gross tons with 10 hp or more → licensed (or registered); 15 gross tons or more → registered. */
export function courseRule(b: Boat): Answer {
  if (b.big) return { verdict: 'registered', rule: 'A boat of 15 gross tons or more must be registered, and is identified by its name, not a licence number.' }
  if (b.registered) return { verdict: 'registered', rule: 'Under 15 gross tons, registration is an option instead of a licence.' }
  if (powered(b)) return { verdict: 'licence', rule: `Under 15 gross tons with an engine of 10 hp (7.5 kW) or more${isTender(b) ? ', and a tender is licensed separately' : ''}.` }
  return { verdict: 'none', rule: 'Under 10 hp (7.5 kW), no licence. The 2014 deck has no sailboat rule.' }
}

export function checkLicence(b: Boat): LicenceResult {
  const now = currentRule(b)
  const course = courseRule(b)
  const marking = now.verdict === 'licence' ? MARK_LICENCE : now.verdict === 'registered' ? MARK_REGISTERED : MARK_NONE
  // the deck's 15-ton rule is a different reason even where the verdict matches (registration is optional today)
  const differs = course.verdict !== now.verdict || b.big
  return { ...now, marking, course: differs ? course : null }
}
