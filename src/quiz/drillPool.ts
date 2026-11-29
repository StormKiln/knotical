import type { Section } from '../content/types'
import { lessonTag, questionKey, resolve } from './helpers'
import { rand } from '../lib/random'
import type { BankItem, Question } from './types'

/** The generator skills a quick drill covers. `id` is the drill's key in the stats; `section` is the bank it draws from. */
export interface DrillSkill {
  id: string
  section: string
  title: string
  blurb: string
}

export const DRILL_SKILLS: DrillSkill[] = [
  { id: 'rules', section: 'rules', title: 'Who keeps clear', blurb: 'Two boats, one picture: who gives way?' },
  { id: 'buoys', section: 'buoys', title: 'Buoys', blurb: 'Name the buoy, its side and what to do about it.' },
  { id: 'lights', section: 'lights', title: 'Night lights', blurb: 'Read the lights you see and work out what the other boat is doing.' },
  { id: 'sailing', section: 'sailing', title: 'Points of sail and tack', blurb: 'Which point of sail, which tack, from the boat’s heading.' },
]

export const drillSkill = (id: string): DrillSkill | undefined => DRILL_SKILLS.find(s => s.id === id)

/** The drill skill whose bank is this section, if any. */
export const drillSkillForSection = (sectionId: string): DrillSkill | undefined => DRILL_SKILLS.find(s => s.section === sectionId)

const DRILLABLE = new Set<Question['kind']>(['mcq', 'tf', 'fill', 'multi'])

/**
 * The bank's scenario generators: items that build a fresh picture each time (a crossing, a buoy, a set of lights, a
 * heading). Definitions and fixed questions are left out; a drill is for repeating what a picture asks.
 */
export function drillItems(section: Section): BankItem[] {
  return section.bank.items.filter(item => {
    if (typeof item !== 'function') return false
    const q = item()
    return !!q.visual && DRILLABLE.has(q.kind)
  })
}

const RECENT = 6

/**
 * The next drill question: a fresh draw from a random generator that is not one of the last few asked (the same
 * generator can repeat, but not the same scene). Carries `source`/`origin`/`lesson`, so the answer feeds the review deck.
 */
export function nextDrillQuestion(section: Section, items: BankItem[], recent: string[]): Question {
  let q: Question | undefined
  for (let i = 0; i < 12; i++) {
    const item = items[rand(items.length)]
    const drawn = resolve(item)
    q = { ...drawn, source: section.bank, origin: item, lesson: drawn.lesson ?? lessonTag(item) }
    if (!recent.includes(questionKey(q))) break
  }
  return q!
}

/** `recent` with `q` added, keeping the last few. */
export const remember = (recent: string[], q: Question): string[] => [...recent, questionKey(q)].slice(-RECENT)
