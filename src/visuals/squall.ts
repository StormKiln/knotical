/**
 * A thunderstorm (squall line) approaching a small keelboat, in six stages (#214). Section V deck slides 8–10 and
 * 13–15, paraphrased: towering cloud building in the west, a wind shift, a calm, a fast-approaching line of dark
 * water, then violent gusts, rain, lightning and poor visibility, all over fairly quickly. Course warning time:
 * 15–30 minutes. The wind and heel numbers are illustrative, not a forecast.
 */
import { heelState } from './heel'

export type SquallStageId = 'towers' | 'anvil' | 'calm' | 'gustfront' | 'rain' | 'passed'

export interface SquallStage {
  id: SquallStageId
  /** minutes from the gust front's arrival at the boat (negative = before) */
  t: number
  title: string
  /** what you see or hear (the deck's sign) */
  sign: string
  /** what to do now */
  action: string
  /** sustained wind at the boat, knots */
  wind: number
  /** peak gust at the boat, knots */
  gust: number
  /** compass direction the wind blows from */
  from: string
  visibility: 'good' | 'fair' | 'poor'
  /** 0–1: how far the cloud has grown and spread overhead */
  cloud: number
  /** 0–1: rain curtain reaching the boat */
  rain: number
  /** the dark line of water: where it is, 0 under the cloud, 1 at the boat; undefined when not visible */
  darkLine?: number
  static: boolean
  lightning: boolean
}

export const SQUALL_STAGES: SquallStage[] = [
  {
    id: 'towers',
    t: -30,
    title: 'Towers in the west',
    sign: 'Cumulus to the west is growing upwards fast into cauliflower towers (cumulus congestus), with dark, flat bases. A light south-westerly, sunshine overhead.',
    action: 'This is your warning: about 15 to 30 minutes. Check the radar and the forecast, and decide now where you’ll go and when the sails come down.',
    wind: 8,
    gust: 10,
    from: 'south-west',
    visibility: 'good',
    cloud: 0.25,
    rain: 0,
    static: false,
    lightning: false,
  },
  {
    id: 'anvil',
    t: -20,
    title: 'Anvil and static',
    sign: 'The top flattens and spreads towards you into an anvil (cumulonimbus). Crackling static on an AM radio; distant flickers of lightning.',
    action: 'Get the sails down and the motor on now. PFDs on, loose gear stowed, hatches shut. Head for shelter, or open water clear of a lee shore.',
    wind: 10,
    gust: 13,
    from: 'south-west',
    visibility: 'good',
    cloud: 0.55,
    rain: 0,
    static: true,
    lightning: true,
  },
  {
    id: 'calm',
    t: -8,
    title: 'The calm and the dark line',
    sign: 'The breeze dies away: the calm before the storm. Under the low roll of cloud, a line of dark, ruffled water and whitecaps is racing towards you.',
    action: 'Minutes left. If any sail is still up, get it down now. Everyone low in the cockpit, clipped on if you have harnesses.',
    wind: 2,
    gust: 4,
    from: 'variable',
    visibility: 'fair',
    cloud: 0.8,
    rain: 0,
    darkLine: 0.45,
    static: true,
    lightning: true,
  },
  {
    id: 'gustfront',
    t: 0,
    title: 'The gust front hits',
    sign: 'Cold air pouring out of the storm spreads ahead of the rain. The wind jumps from almost nothing to gale-force gusts and swings round to the west or north-west.',
    action: 'Bare poles: motor slowly, bow or stern to the gusts, and keep a lookout. A boat still under full sail is knocked flat.',
    wind: 26,
    gust: 38,
    from: 'west-north-west',
    visibility: 'fair',
    cloud: 1,
    rain: 0.35,
    darkLine: 1,
    static: true,
    lightning: true,
  },
  {
    id: 'rain',
    t: 5,
    title: 'Rain, lightning, no visibility',
    sign: 'A curtain of heavy rain (sometimes hail). Lightning close by, visibility down to a few boat lengths.',
    action: 'Keep low and away from the mast and shrouds. Slow down, keep a lookout and sound signals if you can’t see; hold clear of other boats and the shore.',
    wind: 22,
    gust: 32,
    from: 'north-west',
    visibility: 'poor',
    cloud: 1,
    rain: 1,
    static: true,
    lightning: true,
  },
  {
    id: 'passed',
    t: 15,
    title: 'It passes',
    sign: 'Short but violent: the rain eases, the sky brightens in the west, and the wind settles from the north-west.',
    action: 'Check the crew and the boat (rig, lines over the side before the motor goes in gear). Watch for the next cell before you set sail again.',
    wind: 12,
    gust: 16,
    from: 'north-west',
    visibility: 'good',
    cloud: 0.35,
    rain: 0,
    static: false,
    lightning: false,
  },
]

export const GUST_FRONT = SQUALL_STAGES.findIndex(s => s.id === 'gustfront')

/** What the crew decided, and when (the stage index the decision was made at). */
export type SquallChoice = 'sail' | 'reef' | 'down'

export const CHOICES: { id: SquallChoice; label: string }[] = [
  { id: 'sail', label: 'Keep sailing' },
  { id: 'reef', label: 'Reef' },
  { id: 'down', label: 'Sails down, motor on, PFDs on, hatches shut' },
]

/** Heel above this and the boat is on its side: a knockdown. */
export const KNOCKDOWN = 40

/** Heel (degrees) under the given rig in `kn` of wind. Bare poles still heel a little from the windage of mast and hull. */
export function heelFor(choice: SquallChoice, kn: number): number {
  if (choice === 'down') return 46 * (1 - Math.exp(-(kn * kn * 0.035) / 420))
  return heelState(kn, choice === 'sail' ? 'full' : 'reef2').heel
}

export interface SquallMoment {
  stage: SquallStage
  /** the rig in effect at this stage */
  rig: SquallChoice
  heel: number
  knockdown: boolean
}

/**
 * The boat at a stage, given the crew's decision and the stage it was made at. A decision takes effect from the
 * stage it was made at; until then the boat is under full sail. From the gust front on, nobody changes sail, so a
 * decision made then is too late for that gust.
 */
export function squallMoment(i: number, decision?: { choice: SquallChoice; at: number }): SquallMoment {
  const stage = SQUALL_STAGES[i]
  const rig: SquallChoice = decision && decision.at <= i && decision.at < GUST_FRONT ? decision.choice : 'sail'
  const heel = heelFor(rig, stage.gust)
  return { stage, rig, heel, knockdown: heel >= KNOCKDOWN }
}

/** How many minutes of warning the crew used: from the decision to the gust front. */
export function warningUsed(at: number): number {
  return SQUALL_STAGES[GUST_FRONT].t - SQUALL_STAGES[at].t
}
