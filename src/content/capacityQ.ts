import type { Question } from '../quiz/types'
import { mc } from '../quiz/helpers'
import { between, pick } from '../lib/random'
import { checkLoad, FUEL_KG_PER_L, grossSum, PLATE, type Load, type LoadCheck } from '../visuals/capacity'

/**
 * "Is this load within the plate's limits?" against the figure's plate (#200). Each draw breaks at most one limit, so
 * one option is right: within limits, too many people, over the gross load, or too powerful an engine.
 */
const ANSWERS = { ok: 'Within all three limits', persons: 'Too many people', gross: 'Over the gross load', power: 'Engine too powerful' } as const
type Kind = keyof typeof ANSWERS

const ENGINES = { small: { kg: 40, hp: 15 }, mid: { kg: 115, hp: 50 }, big: { kg: 165, hp: 90 }, huge: { kg: 190, hp: 115 } }

const people = (n: number, lo: number, hi: number) => Array.from({ length: n }, () => between(lo, hi))

function draft(kind: Kind): Load {
  switch (kind) {
    case 'ok':
      return { people: people(between(2, 5), 65, 85), gear: between(2, 6) * 10, fuel: between(1, 3) * 20, engine: pick([ENGINES.small, ENGINES.mid, ENGINES.big]) }
    case 'persons':
      return { people: people(7, 52, 62), gear: between(1, 3) * 10, fuel: 20, engine: ENGINES.small }
    case 'gross':
      return { people: people(5, 76, 88), gear: between(6, 9) * 10, fuel: between(3, 4) * 20, engine: ENGINES.big }
    case 'power':
      return { people: people(between(2, 3), 65, 85), gear: between(2, 4) * 10, fuel: between(1, 2) * 20, engine: ENGINES.huge }
  }
}

const kindOf = (c: LoadCheck): Kind | null => {
  const over = [c.persons.over && 'persons', c.personWeight.over && 'weight', c.gross.over && 'gross', c.power.over && 'power'].filter(Boolean)
  if (over.length === 0) return 'ok'
  return over.length === 1 && over[0] !== 'weight' ? (over[0] as Kind) : null
}

export function capacityQ(): Question {
  const kind = pick(Object.keys(ANSWERS) as Kind[])
  let load = draft(kind)
  while (kindOf(checkLoad(PLATE, load)) !== kind) load = draft(kind)
  const c = checkLoad(PLATE, load)
  const n = load.people.length
  const prompt = `This boat’s capacity plate: ${PLATE.persons} persons or ${PLATE.personWeight} kg; recommended gross load ${PLATE.gross} kg; engine power ${PLATE.hp} hp (${PLATE.kw} kW). Aboard: ${n} people weighing ${load.people.join(', ')} kg, ${load.gear} kg of gear, ${load.fuel} L of gasoline (${FUEL_KG_PER_L} kg per litre) and a ${load.engine.hp} hp outboard weighing ${load.engine.kg} kg. Is this within the plate’s limits?`
  const lines = [
    `Persons: ${n} of ${PLATE.persons}, weighing ${c.personWeight.value} of ${PLATE.personWeight} kg${c.persons.over ? ': too many people, even though their weight fits' : ''}.`,
    `Gross load: ${grossSum(c)}, against ${PLATE.gross} kg${c.gross.over ? ': over. The engine and fuel count too, not just the people' : ''}.`,
    `Engine: ${load.engine.hp} of ${PLATE.hp} hp${c.power.over ? ': too powerful' : ''}.`,
  ]
  const explain = `${lines.join(' ')} The plate gives the builder’s recommended safe limits; stay inside all three.`
  return { ...mc(prompt, ANSWERS[kind], Object.values(ANSWERS).filter(a => a !== ANSWERS[kind]), explain), key: 'capacity:check' }
}
