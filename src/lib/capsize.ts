/**
 * Capsize recovery steps and the float plan (#418), both from the "Capsize, float plans and checklists" lesson
 * (Distress). Pure data and text-building; the widget lives in components/widgets/Capsize.tsx.
 */

export interface CapsizeStep {
  id: 'count' | 'stay' | 'climb' | 'pfd' | 'signal'
  title: string
  /** the lesson's words for this step */
  text: string
  /** where the picture shows each of the three people after this step */
  where: 'water' | 'beside' | 'hull'
  /** every head counted */
  counted: boolean
  /** PFDs on */
  pfd: boolean
  /** signalling for help */
  signal: boolean
}

/** In the lesson's order: count heads first, then stay with the boat, climb up on it, PFDs, signal. */
export const CAPSIZE_STEPS: CapsizeStep[] = [
  { id: 'count', title: 'Count heads', text: 'Count heads first: confirm everyone is there and safe.', where: 'water', counted: true, pfd: false, signal: false },
  { id: 'stay', title: 'Stay with the boat', text: 'Stay with the boat: it floats, and it’s much easier for rescuers to see than heads in the water.', where: 'beside', counted: false, pfd: false, signal: false },
  { id: 'climb', title: 'Climb up on it if you can', text: 'If you can, climb up on the boat to get more of your body out of the cold water.', where: 'hull', counted: false, pfd: false, signal: false },
  { id: 'pfd', title: 'PFDs on', text: 'Put on PFDs if you aren’t wearing them.', where: 'hull', counted: false, pfd: true, signal: false },
  { id: 'signal', title: 'Signal for help', text: 'Signal for help.', where: 'hull', counted: false, pfd: true, signal: true },
]

export interface FloatField {
  id: 'skipper' | 'boat' | 'people' | 'gear' | 'route' | 'times' | 'car' | 'overdue'
  label: string
  hint: string
}

/** The eight items under "What goes in a float plan". */
export const FLOAT_FIELDS: FloatField[] = [
  { id: 'skipper', label: 'Skipper’s name and contact details', hint: 'name and phone number' },
  { id: 'boat', label: 'Boat name, licence number, type, size and colours', hint: 'name, licence number, type, size, colours' },
  { id: 'people', label: 'Number of people aboard', hint: 'how many' },
  { id: 'gear', label: 'Safety and communication gear', hint: 'VHF, MMSI, phone, flares, life raft' },
  { id: 'route', label: 'Departure point, route, stops and destination', hint: 'where from, where to, and any stops' },
  { id: 'times', label: 'Departure time and expected return', hint: 'date and time of each' },
  { id: 'car', label: 'Car and trailer description and where it’s parked', hint: 'what it looks like and where it’s parked' },
  { id: 'overdue', label: 'Who to call if you’re overdue, and when', hint: 'JRCC or police, and how late before they are called' },
]

export type FloatValues = Record<FloatField['id'], string>

export const EMPTY_PLAN: FloatValues = { skipper: '', boat: '', people: '', gear: '', route: '', times: '', car: '', overdue: '' }

/** Shown in the plan for a field left blank. */
export const NOT_FILLED = 'not filled in'

/** Shown when the plan is left with the Coast Guard: the lesson says a friend, family member or marina office instead. */
export const FILED_WITH_COAST_GUARD = 'File it with a friend, family member or marina office, not the Coast Guard.'

export interface FloatPlan {
  /** each field with what to print for it */
  lines: { id: FloatField['id']; label: string; value: string; filled: boolean }[]
  /** labels of the fields still blank */
  missing: string[]
  /** who the plan is left with, as typed */
  filedWith: string
  /** why that holder is wrong, or null */
  wrongHolder: string | null
}

/** Build the plan document from what was typed. Blank (or whitespace-only) fields are flagged rather than dropped. */
export function buildFloatPlan(values: FloatValues, filedWith = ''): FloatPlan {
  const lines = FLOAT_FIELDS.map(f => {
    const value = (values[f.id] ?? '').trim()
    return { id: f.id, label: f.label, value: value || NOT_FILLED, filled: value !== '' }
  })
  return {
    lines,
    missing: lines.filter(l => !l.filled).map(l => l.label),
    filedWith: filedWith.trim(),
    wrongHolder: /coast\s*guard/i.test(filedWith) ? FILED_WITH_COAST_GUARD : null,
  }
}

/** The plan as plain text, for copying. */
export function floatPlanText(plan: FloatPlan): string {
  const head = ['FLOAT PLAN', plan.filedWith ? `Left with: ${plan.filedWith}` : 'Left with: (a friend, family member or marina office)']
  return [...head, '', ...plan.lines.map(l => `${l.label}: ${l.value}`), '', 'Close the plan when you get back.'].join('\n')
}
