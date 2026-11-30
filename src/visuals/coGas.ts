/**
 * Carbon monoxide in a cabin and cockpit (#417). An illustration, not a physical simulation: the numbers are
 * arbitrary units chosen so the lesson's points show up. Sources that burn fuel add gas; ventilation takes it away;
 * an engine or generator running adds exhaust at the stern that blows back into the cockpit (when motoring, the
 * "station wagon effect").
 * The lesson does not say where CO collects, so nothing here places it high or low.
 */

export const SOURCES = ['engine', 'generator', 'stove', 'heater'] as const
export type Source = (typeof SOURCES)[number]

export const SOURCE_LABEL: Record<Source, string> = { engine: 'Engine', generator: 'Generator', stove: 'Stove', heater: 'Heater' }

export interface Settings {
  sources: Record<Source, boolean>
  hatchOpen: boolean
  ventilated: boolean
  alarmFitted: boolean
}

export interface Gas {
  cabin: number
  cockpit: number
}

/** Gas added to the cabin each tick by each burning source. */
export const CABIN_INFLOW: Record<Source, number> = { engine: 4, generator: 4, stove: 2.5, heater: 2.5 }
/** Share of the cabin's gas lost each tick: a shut cabin leaks a little; an open hatch and ventilation each add to it. */
export const CABIN_LOSS = { closed: 0.02, hatch: 0.07, vent: 0.07 }
/** Exhaust added to the cockpit each tick while the engine or generator runs, and the share lost each tick. */
export const COCKPIT_INFLOW = 3
export const COCKPIT_LOSS = 0.06
/** The alarm chirps at or above this level of the cabin's gas. */
export const ALARM_AT = 40

export const MAX = 100
export const NONE: Settings = { sources: { engine: false, generator: false, stove: false, heater: false }, hatchOpen: false, ventilated: false, alarmFitted: true }
export const CLEAR: Gas = { cabin: 0, cockpit: 0 }

const clamp = (n: number) => Math.min(MAX, Math.max(0, n))

/** One step of time. */
export function tick(g: Gas, s: Settings): Gas {
  const inflow = SOURCES.reduce((sum, k) => sum + (s.sources[k] ? CABIN_INFLOW[k] : 0), 0)
  const loss = CABIN_LOSS.closed + (s.hatchOpen ? CABIN_LOSS.hatch : 0) + (s.ventilated ? CABIN_LOSS.vent : 0)
  return {
    cabin: clamp(g.cabin + inflow - g.cabin * loss),
    cockpit: clamp(g.cockpit + (exhausting(s) ? COCKPIT_INFLOW : 0) - g.cockpit * COCKPIT_LOSS),
  }
}

export function advance(g: Gas, s: Settings, ticks: number): Gas {
  let out = g
  for (let i = 0; i < ticks; i++) out = tick(out, s)
  return out
}

/** Where the cabin's gas settles if the settings never change (the "end state" for the stepped version). */
export function settled(s: Settings): Gas {
  let g = CLEAR
  for (let i = 0; i < 1000; i++) {
    const n = tick(g, s)
    if (Math.abs(n.cabin - g.cabin) < 0.01 && Math.abs(n.cockpit - g.cockpit) < 0.01) return n
    g = n
  }
  return g
}

export const isAlarming = (g: Gas, s: Settings) => s.alarmFitted && g.cabin >= ALARM_AT

export type Phase = 'none' | 'building' | 'alarm' | 'unwarned'

/** What the student should read about the cabin right now. */
export function phase(g: Gas, s: Settings): Phase {
  if (g.cabin < 1) return 'none'
  if (g.cabin >= ALARM_AT) return s.alarmFitted ? 'alarm' : 'unwarned'
  return 'building'
}

export const anyBurning = (s: Settings) => SOURCES.some(k => s.sources[k])

/** Engines and generators exhaust at the stern, where it can blow back into the cockpit. */
export const exhausting = (s: Settings) => s.sources.engine || s.sources.generator

/** Said whenever fuel burns with no alarm fitted: an open hatch or ventilation is not detection. */
const NO_ALARM = 'No alarm is fitted, so nothing would warn you if the level rose. Ventilating helps, but only an alarm detects CO.'

/** The status line for the cabin; it changes only when the phase does, so a live region does not chatter. */
export function cabinStatus(g: Gas, s: Settings): string {
  switch (phase(g, s)) {
    case 'none':
      if (!anyBurning(s)) return 'Nothing is burning fuel. The cabin air is clear.'
      return `A source is burning fuel, and the cabin air is still clear.${s.alarmFitted ? '' : ` ${NO_ALARM}`}`
    case 'building':
      return `Gas is in the cabin. You cannot see, smell or taste carbon monoxide: it is colourless, odourless and tasteless.${s.alarmFitted ? ' The alarm has not reached its level, but the gas is still there.' : ` ${NO_ALARM}`}`
    case 'alarm':
      return 'The CO alarm is chirping. Shut off the source and get into fresh air.'
    case 'unwarned':
      return 'No alarm is fitted, so nothing warns you. Its symptoms (headache, dizziness, nausea, fatigue) are easily mistaken for seasickness. Only an alarm detects CO.'
  }
}

/** The line about the stern; shown only while the engine or generator runs. */
export function cockpitStatus(g: Gas, s: Settings): string | null {
  if (!exhausting(s)) return null
  const what = s.sources.engine && s.sources.generator ? 'the engine and generator run' : s.sources.engine ? 'the engine runs' : 'the generator runs'
  if (g.cockpit < 1) return `Exhaust leaves at the stern while ${what}.`
  return s.sources.engine
    ? `Exhaust is being drawn back into the cockpit: the “station wagon effect” when motoring. Keep away from the transom while ${what}.`
    : `Exhaust is blowing back into the cockpit. Keep away from the transom while ${what}.`
}

/** Simple words for a gas level, so no invented unit is ever shown. */
export function levelWord(level: number, where: 'cabin' | 'cockpit' = 'cabin'): 'clear' | 'building' | 'past the alarm level' | 'high' {
  if (level < 1) return 'clear'
  if (level < ALARM_AT) return 'building'
  return where === 'cabin' ? 'past the alarm level' : 'high'
}
