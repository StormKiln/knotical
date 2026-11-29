import type { Question } from '../quiz/types'
import { mc } from '../quiz/helpers'
import { coin, pick } from '../lib/random'
import { checkLicence, powerText, VERDICT_TEXT, type Boat } from '../visuals/licence'

/**
 * "Does this boat need a licence?" drawn from the same rules as the licensing helper (#201). Boats of 15 gross tons or
 * more are left out: there the course deck's answer and current law differ (#194), and the helper shows both.
 */
function scenario(): Boat {
  const base = { unit: 'hp' as const, big: false, registered: false, from2027: coin() }
  switch (pick(['sail', 'sail', 'power', 'tender', 'tender', 'paddle', 'registered'] as const)) {
    case 'sail':
      return { ...base, type: 'sail', length: pick([5.5, 6, 7, 8, 9.5]), ...pick([{ power: 0 }, { power: 6 }, { power: 9.9 }, { power: 10 }, { power: 15 }, { power: 7.5, unit: 'kW' as const }, { power: 5, unit: 'kW' as const }]) }
    case 'power':
      return { ...base, type: 'power', length: pick([4.5, 5, 6.5]), power: pick([9.9, 10, 25, 40, 90]) }
    case 'tender':
      return { ...base, type: 'tender', length: pick([2.7, 3.1]), power: pick([2.5, 6, 9.9, 10, 15]) }
    case 'paddle':
      return { ...base, type: 'paddle', length: pick([4.9, 5.2]), power: pick([0, 2.5]) }
    case 'registered':
      return { ...base, type: pick(['sail', 'power'] as const), length: pick([9, 11]), power: pick([20, 40, 150]), registered: true }
  }
}

const NOUN: Record<Boat['type'], string> = { sail: 'sailboat', power: 'powerboat', paddle: 'canoe', tender: 'inflatable tender' }

export function licenceQ(): Question {
  const b = scenario()
  const r = checkLicence(b)
  const engine = b.power === 0 ? 'no engine' : `a ${powerText(b)} ${b.type === 'sail' ? 'auxiliary engine' : 'outboard'}`
  const extra = b.type === 'tender' ? ' It goes with a licensed 9 m sailboat.' : b.registered ? ' It is in the Canadian Register of Vessels.' : ''
  const when = b.type === 'sail' && b.length > 6 ? ` The date: ${b.from2027 ? 'on or after' : 'before'} 31 December 2027.` : ''
  const prompt = `A ${b.length} m ${NOUN[b.type]} with ${engine}, under 15 gross tons.${extra}${when} Does it need a pleasure craft licence?`
  const answer = VERDICT_TEXT[r.verdict]
  const fourth = b.type === 'tender' ? 'Covered by the big boat’s licence' : 'Only at 15 gross tons or more'
  const wrong = [...Object.values(VERDICT_TEXT).filter(v => v !== answer), fourth]
  const course = r.course ? ' Your 2014 Section IV Part A slides predate this rule: it licenses only boats with 10 hp (7.5 kW) or more.' : ''
  return { ...mc(prompt, answer, wrong, `${r.rule}${course}`), key: 'licence:check' }
}
