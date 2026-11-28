/**
 * Facts behind the hypothermia widgets. Sources: the course handout's exam key (heat-loss areas: groin,
 * armpits and sides of the chest; what not to do; how to increase survival time in cold water) and
 * Transport Canada / Lifesaving Society guidance (HELP, huddle, core-only rewarming). Points marked “Course deck” come from
 * the Section III Part A slides (7–12) and are not in the handout key.
 */
import type { BodyRegion, Posture } from '../../visuals/spec'
export type { Posture }

export interface RegionInfo {
  id: BodyRegion
  name: string
  /** 'main': a main heat-loss area in the handout key; 'also': the head and neck, also noted; 'limb'/'core' otherwise */
  loss: 'main' | 'also' | 'core' | 'limb'
  explore: string
  /** where a heat pack belongs when treating mild hypothermia */
  treat: 'core' | 'cover' | 'limb'
  treatNote: string
}

export const REGIONS: RegionInfo[] = [
  {
    id: 'groin',
    name: 'Groin',
    loss: 'main',
    explore: 'A main heat-loss area (handout answer). Large blood vessels run close to the skin here. In HELP you press your legs together to protect it.',
    treat: 'core',
    treatNote: 'Right. The groin is part of the core: warmth here goes straight into the blood heading for the heart.',
  },
  {
    id: 'armpits',
    name: 'Armpits and sides of chest',
    loss: 'main',
    explore: 'A main heat-loss area (handout answer). In HELP you cross your arms tightly over your chest, clamping the armpits shut.',
    treat: 'core',
    treatNote: 'Right. Heat packs in the armpits and along the sides of the chest warm the core.',
  },
  {
    id: 'chest',
    name: 'Chest',
    loss: 'core',
    explore: 'The core: heart and lungs. Everything you do in cold water, and every treatment, is about keeping this warm.',
    treat: 'core',
    treatNote: 'Right. Warm the chest, the centre of the core, gently.',
  },
  {
    id: 'head',
    name: 'Head and neck',
    loss: 'also',
    explore: 'Also loses a lot of heat. Keep your head out of the water, and wear a hat on a cold sail.',
    treat: 'cover',
    treatNote: 'Cover the head and neck with a hat or a hood to stop the heat loss, but the heat packs go on the core: chest, armpits and groin.',
  },
  {
    id: 'arms',
    name: 'Arms and hands',
    loss: 'limb',
    explore: 'The arms cool first, which is cold incapacitation: within about 10 minutes you can’t grip. Hands go numb in mild hypothermia.',
    treat: 'limb',
    treatNote: 'Don’t. Warming or rubbing the arms opens their blood vessels and sends cold blood back to the core, cooling it further.',
  },
  {
    id: 'legs',
    name: 'Legs and feet',
    loss: 'limb',
    explore: 'Like the arms, the legs cool early and the feet go numb. Keep them together and still: kicking pumps cold water past the skin.',
    treat: 'limb',
    treatNote: 'Don’t. Warm legs send cold, stagnant blood back to the heart. Warm only the core.',
  },
]

export const region = (id: BodyRegion) => REGIONS.find(r => r.id === id)!

/** The places a heat pack belongs (the core), in the order the lesson names them. */
export const CORE_SPOTS: BodyRegion[] = ['chest', 'armpits', 'groin']

/** Centre of each region in the body figure's viewBox (0 0 240 420), used to snap a dropped heat pack. */
export const REGION_CENTRES: Record<BodyRegion, [number, number][]> = {
  head: [[120, 56]],
  chest: [[120, 138]],
  armpits: [
    [89, 126],
    [151, 126],
  ],
  groin: [[120, 238]],
  arms: [
    [70, 150],
    [56, 228],
    [170, 150],
    [184, 228],
  ],
  legs: [
    [101, 296],
    [97, 372],
    [139, 296],
    [143, 372],
  ],
}

/** The region nearest a point in the figure's coordinates, or null if the point is well off the body. */
export function nearestRegion(x: number, y: number, maxDist = 46): BodyRegion | null {
  let best: BodyRegion | null = null
  let bestD = maxDist
  for (const [id, pts] of Object.entries(REGION_CENTRES) as [BodyRegion, [number, number][]][]) {
    for (const [cx, cy] of pts) {
      const d = Math.hypot(x - cx, y - cy)
      if (d < bestD) {
        bestD = d
        best = id
      }
    }
  }
  return best
}

/* ---------- severity ---------- */

export type Stage = 'normal' | 'mild' | 'severe'

export const STAGES: Record<Stage, { name: string; signs: string[]; care: { title: string; steps: string[] }; says: string }> = {
  normal: {
    name: 'Warm and well',
    signs: ['Alert and chatty', 'Warm hands, steady grip'],
    says: 'Lovely breeze!',
    care: {
      title: 'Prevent it',
      steps: ['Dress in layers under a windproof, waterproof shell, and carry spare clothing', 'Wear a hat', 'Stay dry, eat well, have hot non-alcoholic drinks', 'Wear your PFD: it insulates your core', 'Clip on your harness when deck work is hazardous', 'Watch your crew: people rarely notice their own hypothermia'],
    },
  },
  mild: {
    name: 'Mild hypothermia',
    signs: ['Shivering', 'Numb hands and feet', 'Clumsiness', 'Pale, cold skin', 'Course deck: intense cold, impaired judgement, fatigue and weakness'],
    says: 'I’m f-fine, my h-hands are just numb…',
    care: {
      title: 'Treat mild hypothermia',
      steps: ['Get them out of the wind, gently', 'Swap wet clothes for dry, add a hat and scarf, and wrap them up', 'Warm the core: chest, armpits and groin (lukewarm objects, 40–45 °C)', 'Warm, sweet, non-alcoholic drinks and a high-energy snack if fully alert', 'Don’t warm the arms and legs, give alcohol, or massage or handle roughly'],
    },
  },
  severe: {
    name: 'Moderate to severe hypothermia',
    signs: ['Shivering slows or stops', 'Confusion and slurred speech', 'Drowsiness, apathy, exhaustion', 'Weak, slow pulse and breathing', 'Then unconsciousness', 'Course deck: may appear dead (dilated pupils, cold waxy skin)'],
    says: 'wh…whr’re we…',
    care: {
      title: 'Treat severe hypothermia',
      steps: ['Handle very gently and keep them lying flat', 'Insulate, and warm only the core', 'Call the Coast Guard on the VHF now (Mayday or Pan-Pan)', 'Head for the nearest medical aid', 'Give rescue breathing if they aren’t breathing', 'Be ready to start CPR'],
    },
  },
}

/** Slider position (0 to 100, colder to the right) to stage. */
export function stageAt(v: number): Stage {
  if (v < 25) return 'normal'
  if (v < 65) return 'mild'
  return 'severe'
}

/** Shivering strength, 0 to 1: builds through mild hypothermia, then fades and stops as it becomes severe. */
export function shiverAt(v: number): number {
  if (v < 15) return 0
  if (v < 45) return (v - 15) / 30
  if (v < 65) return 1
  if (v < 90) return 1 - (v - 65) / 25
  return 0
}

/* ---------- in the water ---------- */


export const POSTURES: Record<Posture, { name: string; short: string; verdict: 'bad' | 'good'; body: string }> = {
  swim: {
    name: 'Swimming',
    short: 'Swim',
    verdict: 'bad',
    body: 'Swimming or thrashing pumps cold water past your skin and moves warm blood out to the arms and legs, so you cool much faster. Only swim if rescue or safety is very close.',
  },
  help: {
    name: 'HELP: Heat Escape Lessening Posture',
    short: 'HELP',
    verdict: 'good',
    body: 'Alone: knees drawn up to your chest, legs together, arms crossed tightly over your chest. It protects the groin, armpits and sides of the chest. Stay as still as you can.',
  },
  huddle: {
    name: 'Huddle',
    short: 'Huddle',
    verdict: 'good',
    body: 'With others: get close with chests touching and arms around each other. You share heat, protect your chests, keep each other’s spirits up, and a group is easier for rescuers to spot.',
  },
}

/**
 * Relative survival time for the bar chart, 0 to 1. These are not measured times: they only show the
 * direction of each effect from the handout key (stay still, keep clothing on, adopt HELP or huddle).
 */
export function relativeSurvival(p: Posture, clothesOn: boolean): number {
  const base = p === 'swim' ? 0.34 : 0.86
  return clothesOn ? base : base * 0.62
}

/** How many heat wisps escape per cycle in the scene: more heat loss, more wisps. */
export function heatWisps(p: Posture, clothesOn: boolean): number {
  const base = p === 'swim' ? 9 : 3
  return clothesOn ? base : base + 4
}
