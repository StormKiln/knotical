/**
 * Hypothermia triage drill (#416): pure data and scoring.
 * Every sentence here comes from the lessons cold › hypothermia and cold › treating (sectionsB).
 * It deliberately leaves out the slides’ caffeine, jolting, steam and naked-warming points, which are open
 * questions in instructorQuestions.ts.
 */

export type CasualtyId = 'talking' | 'confused' | 'unconscious'

export interface Choice {
  id: string
  label: string
  /** Right for this casualty. */
  ok: boolean
  /** What the lesson says: the step and why, or the consequence of the wrong choice. */
  says: string
}

export interface Casualty {
  id: CasualtyId
  name: string
  /** Shown to the student: what you see. */
  seen: string
  /** Body figure state. */
  face: 'cold' | 'drowsy'
  /** 0 (warm) to 100 (coldest), for the figure’s skin colour. */
  cold: number
  shiver: number
  /** Which of the lesson’s stages this is, and which treatment applies: the heading over `treatment`. */
  stage: string
  /** The lesson’s treatment for this stage, once they’ve got it. */
  treatment: string[]
  choices: Choice[]
}

const AFTERDROP = 'Warming or rubbing the limbs sends cold blood from them back to the core, so the core temperature carries on falling (afterdrop).'
const ALCOHOL = 'Alcohol opens up blood vessels in the skin, so the body loses heat faster.'
const RUBBING = 'Rubbing the skin causes afterdrop, as cold blood from the skin and limbs flows back to the core. It can also damage the skin and nerves.'

const limbs = (label: string): Choice => ({ id: 'limbs', label, ok: false, says: AFTERDROP })
const alcohol = (label: string): Choice => ({ id: 'alcohol', label, ok: false, says: ALCOHOL })
const rub = (label: string): Choice => ({ id: 'rub', label, ok: false, says: RUBBING })

export const CASUALTIES: Casualty[] = [
  {
    id: 'talking',
    name: 'Shivering and talking',
    seen: 'They’re shivering, with numb hands, and clumsy and pale. They’re conscious and talking clearly, and insist they’re fine.',
    face: 'cold',
    cold: 40,
    shiver: 0.4,
    stage: 'Mild hypothermia: they’re conscious and talking clearly. The lesson’s treatment',
    treatment: [
      'Get them out of the wind, gently, into the cabin if you have one',
      'Take off the wet clothes gently and put on dry layers, with a hat and scarf',
      'Wrap them up and warm the core: warm objects (40–45 °C) at the chest, armpits and groin',
      'A warm, sweet, non-alcoholic drink, and a sweet, high-energy snack once they’re fully alert',
    ],
    choices: [
      { id: 'wind', label: 'Get them out of the wind, gently', ok: true, says: 'Mild hypothermia: get them out of the wind, gently, into the cabin if you have one.' },
      { id: 'clothes', label: 'Take off the wet clothes, gently, and put on dry layers with a hat and scarf', ok: true, says: 'Take off the wet clothes, handling them gently, and put on dry layers, with a hat and scarf to cover the head and neck.' },
      { id: 'core', label: 'Warm the core with warm objects at the chest, armpits and groin', ok: true, says: 'Wrap them up and warm the core: heat packs or lukewarm objects (40–45 °C) at the chest, armpits and groin, or body contact.' },
      limbs('Warm their arms and legs, where it’s coldest'),
      alcohol('Give them a drink of alcohol'),
      rub('Massage their limbs to get the blood moving'),
    ],
  },
  {
    id: 'confused',
    name: 'Stopped shivering, confused',
    seen: 'They’ve stopped shivering. They’re confused, with slurred speech, drowsy and exhausted, and their pulse and breathing are weak and slow.',
    face: 'drowsy',
    cold: 85,
    shiver: 0,
    stage: 'Moderate to severe hypothermia: shivering has stopped and they aren’t talking clearly, so the mild treatment doesn’t fit. The lesson’s treatment for severe hypothermia',
    treatment: [
      'Handle very gently and keep them lying flat',
      'Remove wet clothing gently and wrap the torso in a sleeping bag or blankets (a hypothermia wrap)',
      'Warm only the core, with warm objects (40–45 °C) at the chest, armpits and groin',
      'Call the Coast Guard on the VHF (Mayday or Pan-Pan) and head for the nearest medical aid',
    ],
    choices: [
      { id: 'flat', label: 'Handle them very gently and keep them lying flat', ok: true, says: 'Severe hypothermia is life-threatening: handle very gently and keep them lying flat.' },
      { id: 'core', label: 'Wrap the torso and warm only the core, at the chest, armpits and groin', ok: true, says: 'Remove wet clothing gently and wrap the torso in a sleeping bag or blankets (a hypothermia wrap), then warm only the core with warm objects (40–45 °C) at the chest, armpits and groin.' },
      { id: 'vhf', label: 'Call the Coast Guard on the VHF and head for the nearest medical aid', ok: true, says: 'Call the Coast Guard on the VHF (Mayday or Pan-Pan) and head for the nearest medical aid. Severe hypothermia has to be dealt with quickly.' },
      limbs('Warm their arms and legs, where it’s coldest'),
      alcohol('Give them a drink of alcohol'),
      rub('Rub their skin to get the blood moving'),
      { id: 'snack', label: 'Give them a warm, sweet drink and a high-energy snack', ok: false, says: 'The lesson gives the warm, sweet, non-alcoholic drink for mild hypothermia, and the snack only once they’re fully alert. This person is confused and drowsy. For severe hypothermia, the lesson’s treatment is gentle handling, warming the core and calling for help.' },
    ],
  },
  {
    id: 'unconscious',
    name: 'Unconscious',
    seen: 'They’re unconscious. There is little or no breathing, and their skin is cold and waxy, with dilated pupils.',
    face: 'drowsy',
    cold: 100,
    shiver: 0,
    stage: 'Severe hypothermia: they may appear dead. The lesson’s treatment',
    treatment: [
      'Don’t give up on them: they may appear dead, so start care anyway',
      'Handle very gently, keep them lying flat and warm only the core',
      'Call the Coast Guard on the VHF (Mayday or Pan-Pan) and head for the nearest medical aid',
      'Give rescue breathing if they aren’t breathing, and CPR if the heart has stopped',
    ],
    choices: [
      { id: 'breathing', label: 'Give rescue breathing, and CPR if the heart has stopped', ok: true, says: 'Give rescue breathing if they aren’t breathing, and CPR if the heart has stopped.' },
      { id: 'flat', label: 'Handle them very gently, keep them lying flat and warm only the core', ok: true, says: 'Handle very gently and keep them lying flat. Wrap the torso, then warm only the core with warm objects (40–45 °C) at the chest, armpits and groin.' },
      { id: 'vhf', label: 'Call the Coast Guard on the VHF and head for the nearest medical aid', ok: true, says: 'Call the Coast Guard on the VHF (Mayday or Pan-Pan) and head for the nearest medical aid.' },
      { id: 'giveup', label: 'Treat them as dead: they’re cold, waxy and not breathing', ok: false, says: 'If they appear dead (little or no breathing, dilated pupils, cold, waxy skin), don’t give up on them. Start care anyway.' },
      limbs('Warm their arms and legs, where it’s coldest'),
      rub('Rub their skin to get the blood moving'),
    ],
  },
]

export interface Drill {
  /** Index of the casualty being treated. */
  at: number
  /** Choice ids tried so far on this casualty. */
  tried: string[]
  /** Whether this casualty has been treated correctly. */
  cleared: boolean
  /** Casualties cleared at the first pick. */
  firstTry: number
}

export const START: Drill = { at: 0, tried: [], cleared: false, firstTry: 0 }

/** Pick a choice. Picking a choice already tried, or after the casualty is cleared, changes nothing. */
export function pick(d: Drill, id: string): Drill {
  const c = CASUALTIES[d.at]
  const ch = c?.choices.find(x => x.id === id)
  if (!ch || d.cleared || d.tried.includes(id)) return d
  const tried = [...d.tried, id]
  if (!ch.ok) return { ...d, tried }
  return { ...d, tried, cleared: true, firstTry: d.firstTry + (d.tried.length === 0 ? 1 : 0) }
}

/** Move on to the next casualty once this one is cleared. */
export function next(d: Drill): Drill {
  return d.cleared && d.at < CASUALTIES.length - 1 ? { ...d, at: d.at + 1, tried: [], cleared: false } : d
}

export const finished = (d: Drill) => d.cleared && d.at === CASUALTIES.length - 1
