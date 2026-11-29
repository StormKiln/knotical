import type { Section } from './types'

/**
 * The single source for each section's id, titles, summary and standard citation, and for the section order.
 * The section files spread `meta('<id>')` into their `Section`, and SECTIONS in ./index is built in this order.
 * It is also a lightweight list for the chart, header and home page, which therefore don't pull in every lesson
 * and question bank.
 */
export type SectionMeta = Pick<Section, 'id' | 'title' | 'short' | 'summary' | 'standard'>

export const SECTION_META: SectionMeta[] = [
  { id: 'parts', title: 'Parts of the boat', short: 'Parts of the boat', summary: 'Hull, deck, rigging and sails: the names you’ll hear on board from the first minute.', standard: 'Ashore knowledge, Section I (item 1)' },
  { id: 'sailing', title: 'Points of sail and manoeuvres', short: 'Points of sail', summary: 'Directions on board, port and starboard tack, the sailing circle, tacking and gybing, sailing by the lee and the accidental gybe, and the words that go with them.', standard: 'Ashore knowledge, Section I (items 2–3)' },
  { id: 'gear', title: 'Required gear and equipment', short: 'Gear & equipment', summary: 'What Transport Canada requires aboard, what Sail Canada recommends, caring for and testing PFDs, stowage, maintenance and your grab bag.', standard: 'Ashore knowledge, Section II (items 4–5)' },
  { id: 'cold', title: 'Cold water, hypothermia and carbon monoxide', short: 'Cold water & CO', summary: 'What cold water does to you minute by minute, cold-water survival (HELP, treading water and why not drownproofing), treating mild and severe hypothermia, and the invisible gas that mimics seasickness.', standard: 'Ashore knowledge, Section III (items 8–10)' },
  { id: 'hazards', title: 'Fire, fuel and onboard hazards', short: 'Fire & hazards', summary: 'Fire and the four explosion hazards, the 13-step refuelling procedure, batteries, planning around local hazards like low-head dams and outflow winds, the compass, radar reflectors, power lines and diver flags.', standard: 'Ashore knowledge, Section III (items 11–17)' },
  { id: 'distress', title: 'Harnesses, flares, distress signals and float plans', short: 'Distress & float plans', summary: 'Rules for keeping safe, staying aboard, calling for help visually, what to do in a capsize, and telling someone where you’re going.', standard: 'Ashore knowledge, Section III (items 6, 15, 18)' },
  { id: 'lights', title: 'Navigation lights', short: 'Navigation lights', summary: 'Which lights you show under sail, under power and at anchor, their arcs, and reading other boats at night.', standard: 'Ashore knowledge, Section III (item 7)' },
  { id: 'rules', title: 'Rules of the road', short: 'Rules of the road', summary: 'The Collision Regulations: lookout, safe speed, who gives way, sound signals, fog and shipping lanes.', standard: 'Ashore knowledge, Section IV (items 19, 21) and afloat items 11, 15' },
  { id: 'regs', title: 'Canadian regulations', short: 'Canadian regulations', summary: 'The laws that apply to boaters, vessel definitions, licensing, the publications you need, and speed limits and your wake.', standard: 'Ashore knowledge, Section IV (items 20, 22)' },
  { id: 'weather', title: 'Weather', short: 'Weather', summary: 'Where to get forecasts, what the wind categories and warnings mean, reading the clouds, local hazards like thunderstorms, and fog and reduced visibility.', standard: 'Ashore knowledge, Section V (items 23–25)' },
  { id: 'crew', title: 'Skipper, crew and commands', short: 'Skipper & crew', summary: 'Who is responsible for what, the four usual causes of boating incidents, the crew briefing, and the standard commands and responses.', standard: 'Ashore knowledge, Section VI (item 26) and afloat items 3, 16' },
  { id: 'seamanship', title: 'Reefing, lee shores and emergencies', short: 'Seamanship', summary: 'When and how to reduce sail, why a lee shore is dangerous, and the first move in common emergencies.', standard: 'Ashore knowledge, Section VII (items 27, 28, 32)' },
  { id: 'charts', title: 'Charts and chart symbols', short: 'Charts', summary: 'Reading a Canadian Hydrographic Service chart: depths, the bottom, hazards, lights, distance and position.', standard: 'Ashore knowledge, Section VII (item 29)' },
  { id: 'buoys', title: 'Buoys and aids to navigation', short: 'Buoys', summary: 'The Canadian lateral system, bifurcation, fairway, isolated danger, cardinal and special buoys, and ranges.', standard: 'Ashore knowledge, Section VII (item 29)' },
  { id: 'tides', title: 'Tides and currents', short: 'Tides & currents', summary: 'Reading tide and current tables, converting to daylight time, and working out real depth.', standard: 'Ashore knowledge, Section VII (item 30)' },
  { id: 'anchoring', title: 'Anchoring', short: 'Anchoring', summary: 'Choosing a spot, types of anchors, rode, scope, and setting and weighing anchor under power.', standard: 'Ashore knowledge, Section VII (item 31) and afloat items 12–13' },
  { id: 'knots', title: 'Knots, lines and docking', short: 'Knots & lines', summary: 'The seven knots plus belaying to a cleat, coiling and stowing lines, winch safety, and securing the boat to a dock.', standard: 'Ashore knowledge, Section VII (item 33) and afloat items 5–7, 21, 23' },
  { id: 'radio', title: 'VHF radio', short: 'VHF radio', summary: 'Getting weather on the radio, channel 16, and making Mayday, Pan-Pan and Sécurité calls.', standard: 'Ashore knowledge, Section VII (item 34)' },
  { id: 'power', title: 'Engine and handling under power', short: 'Under power', summary: 'Starting and troubleshooting the outboard, leaving and returning to the dock, stopping, and steering in reverse.', standard: 'Afloat skills, Section IX (items 8–13)' },
  { id: 'undersail', title: 'Handling under sail and crew overboard', short: 'Under sail & COB', summary: 'Preliminaries (PFD in the water, heaving line, bending on sails), hoisting, trimming and dousing, heaving to, and crew overboard.', standard: 'Afloat skills, Sections VIII (items 1–2, 4) and X (items 14–20)' },
]

export function meta(id: string): SectionMeta {
  const m = SECTION_META.find(s => s.id === id)
  if (!m) throw new Error(`No section meta for "${id}"`)
  return m
}

export const metaIndex = (id: string) => SECTION_META.findIndex(s => s.id === id)
