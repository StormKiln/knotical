/**
 * Can this boat take this load? The three limits on a capacity plate (Section IV Part A deck, slides 18–20; standard
 * item 20): the maximum number of persons (and their weight), the recommended gross load capacity, which counts the
 * people, gear, fuel, supplies and the engine itself, and the recommended safe limit of engine power. Pure: the plate
 * figure's "Load it" mode and the generated question both call it.
 */

export interface Plate {
  persons: number
  /** what those persons may weigh together, kg */
  personWeight: number
  /** recommended gross load capacity, kg: people, engine, fuel and gear */
  gross: number
  /** recommended safe limit of engine power */
  kw: number
  hp: number
}

/** The figure's plate: 6 persons / 450 kg, 680 kg gross, 67 kW (90 hp). */
export const PLATE: Plate = { persons: 6, personWeight: 450, gross: 680, kw: 67, hp: 90 }

/** Gasoline, kg per litre. */
export const FUEL_KG_PER_L = 0.75

export interface Load {
  /** each person's weight, kg */
  people: number[]
  gear: number
  /** litres of gasoline aboard */
  fuel: number
  engine: { kg: number; hp: number }
}

export interface Limit {
  value: number
  limit: number
  over: boolean
}

export interface LoadCheck {
  persons: Limit
  personWeight: Limit
  gross: Limit & { people: number; gear: number; fuel: number; engine: number }
  power: Limit
  ok: boolean
  reasons: string[]
}

const limit = (value: number, max: number): Limit => ({ value, limit: max, over: value > max })
const kg = (n: number) => Math.round(n)

export function checkLoad(plate: Plate, load: Load): LoadCheck {
  const people = load.people.reduce((a, b) => a + b, 0)
  const fuel = load.fuel * FUEL_KG_PER_L
  const total = people + load.gear + fuel + load.engine.kg
  const persons = limit(load.people.length, plate.persons)
  const personWeight = limit(people, plate.personWeight)
  const gross = { ...limit(total, plate.gross), people, gear: load.gear, fuel, engine: load.engine.kg }
  const power = limit(load.engine.hp, plate.hp)
  const reasons: string[] = []
  if (persons.over) reasons.push(`${persons.value} people: over the ${plate.persons}-person limit${personWeight.over ? '' : ' even though their weight fits'}.`)
  if (personWeight.over) reasons.push(`The people weigh ${kg(people)} kg: over the ${plate.personWeight} kg for persons.`)
  if (gross.over) reasons.push(`Gross load ${kg(total)} kg: over ${plate.gross} kg.${personWeight.over ? '' : ' The engine, fuel and gear count too, not just the people.'}`)
  if (power.over) reasons.push(`A ${load.engine.hp} hp engine: over the ${plate.hp} hp (${plate.kw} kW) limit.`)
  return { persons, personWeight, gross, power, ok: reasons.length === 0, reasons }
}

/** "people 300 + gear 60 + fuel 45 + engine 160 = 565 kg" */
export const grossSum = (c: LoadCheck) => `people ${kg(c.gross.people)} + gear ${kg(c.gross.gear)} + fuel ${kg(c.gross.fuel)} + engine ${kg(c.gross.engine)} = ${kg(c.gross.value)} kg`
