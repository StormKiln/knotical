import { gear, parts, sailing } from './sectionsA'
import { cold, distress, hazards } from './sectionsB'
import { lights, regs, rules, weather } from './sectionsC'
import { buoys, charts, crew, seamanship } from './sectionsD'
import { anchoring, knots, power, radio, tides, undersail } from './sectionsE'
import type { Section } from './types'

export const SECTIONS: Section[] = [parts, sailing, gear, cold, hazards, distress, lights, rules, regs, weather, crew, seamanship, charts, buoys, tides, anchoring, knots, radio, power, undersail]

export const sectionById = (id: string) => SECTIONS.find(s => s.id === id)
export const sectionIndex = (id: string) => SECTIONS.findIndex(s => s.id === id)
