import { gear, parts, sailing } from './sectionsA'
import { cold, distress, hazards } from './sectionsB'
import { lights, regs, rules, weather } from './sectionsC'
import { buoys, charts, crew, seamanship } from './sectionsD'
import { anchoring, knots, power, radio, tides, undersail } from './sectionsE'
import { SECTION_META } from './meta'
import type { Lesson, Section } from './types'

const BY_ID: Record<string, Section> = Object.fromEntries([parts, sailing, gear, cold, hazards, distress, lights, rules, regs, weather, crew, seamanship, charts, buoys, tides, anchoring, knots, radio, power, undersail].map(s => [s.id, s]))

/** In the order of SECTION_META, which owns the order. */
export const SECTIONS: Section[] = SECTION_META.map(m => {
  const s = BY_ID[m.id]
  if (!s) throw new Error(`No section file for meta id "${m.id}"`)
  return s
})

export const sectionById = (id: string) => SECTIONS.find(s => s.id === id)
export const sectionIndex = (id: string) => SECTIONS.findIndex(s => s.id === id)

/** The lesson with this id, or the one that lists it among its `aliases` (an old id from before a split). */
export const findLesson = (s: Section, id: string): Lesson | undefined => s.lessons.find(l => l.id === id) ?? s.lessons.find(l => l.aliases?.includes(id))

/** A lesson's current id and its old ones, for reading progress recorded under either. */
export const lessonIds = (l: Lesson): string[] => [l.id, ...(l.aliases ?? [])]
