/** Every section, imported up front: for tests and scripts. The app loads sections on demand from ./load (#295). */
import { gear, parts, sailing } from './sectionsA'
import { cold, distress, hazards } from './sectionsB'
import { lights, regs, rules, weather } from './sectionsC'
import { buoys, charts, crew, seamanship } from './sectionsD'
import { anchoring, knots, power, radio, tides, undersail } from './sectionsE'
import { SECTION_META } from './meta'
import type { Section } from './types'
import { registerSection } from './load'
export { findLesson, lessonIds } from './lessons'

const BY_ID: Record<string, Section> = Object.fromEntries([parts, sailing, gear, cold, hazards, distress, lights, rules, regs, weather, crew, seamanship, charts, buoys, tides, anchoring, knots, radio, power, undersail].map(s => [s.id, s]))

/** In the order of SECTION_META, which owns the order. */
export const SECTIONS: Section[] = SECTION_META.map(m => {
  const s = BY_ID[m.id]
  if (!s) throw new Error(`No section file for meta id "${m.id}"`)
  registerSection(s)
  return s
})

export const sectionById = (id: string) => SECTIONS.find(s => s.id === id)
export const sectionIndex = (id: string) => SECTIONS.findIndex(s => s.id === id)

