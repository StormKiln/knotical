import { describe, expect, it } from 'vitest'
import { sectionById } from '.'
import { gradeFill, gradeList } from '../quiz/grade'
import type { Fill, Question } from '../quiz/types'
import { ANCHOR_CALLS, ANCHOR_TYPES, anchorType, COB_ENGINE, CREW_DUTIES, DUTY_PAIRS, LOCAL_HAZARDS, SKIPPER_DUTIES, WEATHER_HAZARDS, scopeRule } from './terms'
import { tackOf } from '../visuals/sailing'
import { LOCAL_HAZARD_ANSWERS } from './sectionsB'
import { BUOYS, CARDINAL, LATERAL, SPECIAL } from './buoys'
import type { BuoyKind } from '../visuals/spec'

/** The fixed (non-generator) items of a section's bank. */
const fixed = (id: string) => sectionById(id)!.bank.items.filter((i): i is Question => typeof i !== 'function')
const find = (id: string, start: string) => {
  const q = fixed(id).find(i => i.prompt.startsWith(start))
  if (!q) throw new Error(`no item “${start}” in ${id}`)
  return q
}

describe('Section I Part A deck quiz (#103)', () => {
  it('has all five true/false statements, with the deck’s answers, stable keys and their lessons', () => {
    const expected: [string, string, boolean, string][] = [
      ['sailing', 'At night, the port side', false, 'directions'],
      ['sailing', 'Port is the left side', true, 'directions'],
      ['parts', 'The bow is the rear part', false, 'explore'],
      ['sailing', '“Forward” means the area in front', false, 'directions'],
      ['sailing', '“Ahead” means the area towards the bow', false, 'directions'],
    ]
    for (const [sec, start, answer, lesson] of expected) {
      const q = find(sec, start)
      expect(q.kind).toBe('tf')
      expect(q.kind === 'tf' && q.answer, start).toBe(answer)
      expect(q.key, start).toMatch(/^deckA:/)
      expect(q.lesson).toBe(lesson)
    }
  })
})

describe('typed recall items accept the usual spellings (#103, #121)', () => {
  const cases: [string, string, string[]][] = [
    ['parts', 'Name the part: the low rail', ['toe rail', 'Toerail', 'toe-rail']],
    ['parts', 'Name the part: a storage locker under the cockpit seats', ['Lazarette', 'lazaret', 'lazarettes']],
    ['parts', 'Name the part: the deck at the front', ['foredeck', 'fore deck']],
    ['parts', 'Name the part: the sealable door', ['hatch', 'companionway hatch']],
    ['parts', 'The lifelines run from the pushpit', ['pulpit', 'bow pulpit']],
    ['parts', 'Name the parts: the stainless upright posts', ['stanchions', 'stanchion']],
    ['parts', 'Name the fitting: a block and tackle', ['boom vang', 'vang', 'kicker']],
    ['parts', 'Name the fitting: where the forestay is attached', ['stemhead fitting', 'stem fitting', 'stemhead']],
    ['parts', 'Name the stay: the wire that supports the mast from the bow', ['forestay', 'headstay']],
    ['parts', 'Name the line: it holds up the aft end', ['topping lift', 'topping-lift']],
    ['parts', 'Name the yarns or fabric strips', ['telltales', 'tell-tales', 'tell tales']],
    ['sailing', 'Name the position: on board, roughly in the middle', ['amidships', 'midships']],
    ['sailing', 'Name the position: on board, towards the bow', ['forward', 'forrard']],
    ['sailing', 'What colour is the starboard sidelight?', ['Green']],
  ]
  it.each(cases)('%s: %s…', (sec, start, typed) => {
    const q = find(sec, start) as Fill
    for (const t of typed) expect(gradeFill(q, t), t).toBe(true)
  })
  it('keeps the in-the-water and on-board terms apart', () => {
    expect(gradeFill(find('sailing', 'Name the position: on board, towards the bow') as Fill, 'ahead')).toBe(false)
    expect(gradeFill(find('sailing', 'Name the position: behind the boat') as Fill, 'aft')).toBe(false)
    expect(gradeFill(find('sailing', 'Name the position: on board, towards the stern') as Fill, 'astern')).toBe(false)
  })
})

describe('Section II deck quiz (#152)', () => {
  const kit = (key: string) => {
    const q = fixed('gear').find(i => i.key === key)
    if (!q || q.kind !== 'list') throw new Error(`no list item ${key} in gear`)
    return q
  }
  const keys = ['deck2:kit-personal', 'deck2:kit-vessel', 'deck2:kit-visual', 'deck2:kit-nav', 'deck2:kit-fire', 'deck2:kit-all', 'deck2:kit-large']
  it('has every deck2:kit-* list item once, in the tc lesson', () => {
    for (const k of keys) {
      expect(fixed('gear').filter(i => i.key === k), k).toHaveLength(1)
      expect(kit(k).lesson, k).toBe('tc')
    }
    expect(kit('deck2:kit-all').answers).toHaveLength(13)
  })
  it('grades the canonical answers correct', () => {
    for (const k of keys) {
      const q = kit(k)
      expect(gradeList(q, q.answers.map(a => a[0])).credit, k).toBe(1)
    }
  })
  it('accepts either half of every either/or item, and the usual names', () => {
    const cases: [string, string[]][] = [
      ['deck2:kit-personal', ['lifejacket', 'life ring', 're-boarding device']],
      ['deck2:kit-personal', ['PFDs', 'throw line', 'ladder']],
      ['deck2:kit-personal', ['life jacket', 'heaving line', 'reboarding device']],
      ['deck2:kit-vessel', ['paddle', 'bucket']],
      ['deck2:kit-vessel', ['anchor and rode', 'bilge pump']],
      ['deck2:kit-vessel', ['oar', 'bailer']],
      ['deck2:kit-visual', ['flashlight', 'flares']],
      ['deck2:kit-nav', ['whistle', 'navigation lights', 'compass', 'radar reflector']],
      ['deck2:kit-nav', ['horn', 'nav lights', 'magnetic compass', 'radar reflector']],
      ['deck2:kit-fire', ['5BC', 'second fire extinguisher']],
      ['deck2:kit-fire', ['fire extinguisher', 'another fire extinguisher']],
      ['deck2:kit-large', ['12 flares', '10BC', 'heaving line and lifebuoy', 'anchor with 30 m rode']],
      [
        'deck2:kit-all',
        ['lifejacket', 'lifebuoy', 'ladder', 'anchor', 'bucket', 'torch', 'flares', 'horn', 'navigation lights', 'compass', 'radar reflector', 'extinguisher', 'second extinguisher'],
      ],
    ]
    for (const [k, typed] of cases) expect(gradeList(kit(k), typed).credit, `${k}: ${typed.join(', ')}`).toBe(1)
  })
  it('does not accept items that are not on the list', () => {
    expect(gradeList(kit('deck2:kit-visual'), ['VHF radio', 'EPIRB']).got).toBe(0)
    expect(gradeList(kit('deck2:kit-vessel'), ['life raft', 'fenders']).got).toBe(0)
  })
  it('names any five recommended items (slides 8–13)', () => {
    const q = fixed('gear').find(i => i.key === 'deck2:recommended-five')
    if (!q || q.kind !== 'list') throw new Error('no deck2:recommended-five')
    expect(q.lesson).toBe('recommended')
    expect(q.answers).toHaveLength(12)
    expect(gradeList(q, ['headlamp', 'first aid kit', 'lead line', 'VHF', 'harness']).credit).toBe(1)
    expect(gradeList(q, ['compass', 'deviation card', 'charts', 'tools', 'spares']).credit).toBe(0.6)
    expect(gradeList(q, ['flares', 'bailer', 'PFD', 'anchor', 'horn']).got).toBe(0)
  })
  it('has typed recall for the flare facts', () => {
    expect(gradeFill(find('gear', 'Flares aren’t required on a river') as Fill, 'one nautical mile')).toBe(true)
    expect(gradeFill(find('distress', 'How many types of approved pyrotechnic') as Fill, '4')).toBe(true)
    expect(gradeFill(find('gear', 'Besides running water, what should you use to clean a PFD?') as Fill, 'mild soap')).toBe(true)
  })
})

describe('Section III Part B deck quiz (#171)', () => {
  const keyed = (sec: string, key: string) => {
    const q = fixed(sec).find(i => i.key === key)
    if (!q) throw new Error(`no ${key} in ${sec}`)
    return q
  }
  it('tricolour off: a fill in the arcs lesson that takes the usual wordings', () => {
    const q = keyed('lights', 'deck3B:tricolour-off')
    expect(q.lesson).toBe('arcs')
    if (q.kind !== 'fill') throw new Error('not a fill')
    for (const a of ['off', 'turned off', 'Switched off', 'shut off']) expect(gradeFill(q, a), a).toBe(true)
    expect(gradeFill(q, 'on')).toBe(false)
  })
  it('three circumstances: the deck’s answer in any order and wording', () => {
    const q = keyed('lights', 'deck3B:lights-when')
    expect(q.lesson).toBe('arcs')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.answers).toHaveLength(3)
    for (const typed of [
      ['sunset to sunrise', 'reduced visibility', 'at anchor'],
      ['night', 'fog', 'anchored'],
      ['when anchored', 'between sunset and sunrise', 'restricted visibility'],
      ['dark', 'poor visibility', 'at anchor'],
    ])
      expect(gradeList(q, typed).credit, typed.join(', ')).toBe(1)
    // the handout's two-part answer scores two of three
    expect(gradeList(q, ['sunset to sunrise', 'restricted visibility']).got).toBe(2)
  })
  it('recall: engine in gear makes you power-driven; four lights of a powerboat; red over green', () => {
    expect(gradeFill(find('lights', 'Sails up, engine running') as Fill, 'power driven')).toBe(true)
    const four = find('lights', 'Name the four navigation lights')
    if (four.kind !== 'list') throw new Error('not a list')
    expect(gradeList(four, ['steaming light', 'stern light', 'green sidelight', 'red sidelight']).credit).toBe(1)
    expect(gradeFill(find('lights', 'What may a sailing vessel show at the top of its mast') as Fill, 'red over green')).toBe(true)
  })
})

describe('Section III Part A deck quiz (#176)', () => {
  const byKey = (sec: string, key: string) => {
    const q = fixed(sec).find(i => i.key === key)
    if (!q) throw new Error(`no item ${key} in ${sec}`)
    return q
  }

  it('Q1: blower minutes, as a number and as a typed blank, in the refuel lesson', () => {
    const n = byKey('hazards', 'deck3A:blower-minutes') as Fill
    expect(n.lesson).toBe('refuel')
    for (const t of ['4', '4 minutes', 'at least 4']) expect(gradeFill(n, t), t).toBe(true)
    const f = byKey('hazards', 'deck3A:blower-fill') as Fill
    for (const t of ['4', 'four', 'at least 4', '4 min', 'Four minutes']) expect(gradeFill(f, t), t).toBe(true)
    expect(gradeFill(f, '10')).toBe(false)
  })

  it('Q2: the four explosion hazards, with the usual names', () => {
    const q = byKey('hazards', 'deck3A:explosion-four')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.lesson).toBe('fire')
    expect(q.answers).toHaveLength(4)
    expect(gradeList(q, ['Hydrogen', 'methane', 'propane', 'gasoline']).credit).toBe(1)
    expect(gradeList(q, ['battery charging', 'holding tank', 'LPG', 'diesel']).credit).toBe(1)
    expect(gradeList(q, ['hydrogen', 'hydrogen', 'propane', 'gas']).got).toBe(3)
  })

  it('Q3: the 13 refuelling steps as a list, and a select-all and an order item', () => {
    const q = byKey('hazards', 'deck3A:refuel-list')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.answers).toHaveLength(13)
    expect(gradeList(q, q.answers.map(a => a[0])).credit).toBe(1)
    const loose = ['tie up', 'engines off', 'everyone off', 'no flames', 'no smoking', 'battery switch off', 'close hatches', 'portable tanks ashore', 'nozzle against fill pipe', 'dont overfill', 'wipe spills', 'run the blower', 'sniff for fumes']
    expect(gradeList(q, loose).credit).toBe(1)
    const before = byKey('hazards', 'deck3A:refuel-order-before')
    const after = byKey('hazards', 'deck3A:refuel-order-after')
    // the eight parallel precautions are a select-all now (#370), the five after-filling steps keep their constraints
    expect(before.kind === 'multi' && before.answers).toHaveLength(4)
    expect(after.kind === 'order' && after.items).toHaveLength(5)
    expect(after.kind === 'order' && after.requires).toBeTruthy()
  })

  it('accepts both the handout’s and the deck’s answers where they differ', () => {
    const heat = byKey('cold', 'deck3A:heat-loss')
    if (heat.kind !== 'list') throw new Error('not a list')
    expect(gradeList(heat, ['groin', 'armpits']).credit).toBe(1)
    expect(gradeList(heat, ['head', 'sides of chest']).credit).toBe(1)
    const donts = byKey('cold', 'deck3A:mild-donts')
    if (donts.kind !== 'list') throw new Error('not a list')
    expect(gradeList(donts, ['warm the arms and legs', 'alcohol', 'massage']).credit).toBe(1)
    expect(gradeList(donts, ['jolt', 'rub the skin', 'coffee']).credit).toBe(1)
    const temp = byKey('cold', 'deck3A:rewarm-temp') as Fill
    for (const t of ['40', '42', '45', '40-45']) expect(gradeFill(temp, t), t).toBe(true)
    expect(gradeFill(byKey('cold', 'deck3A:afterdrop') as Fill, 'after drop')).toBe(true)
    expect(gradeFill(byKey('hazards', 'deck3A:alpha-regs') as Fill, 'Code flag A')).toBe(true)
    expect(gradeFill(byKey('cold', 'deck3A:co-incomplete') as Fill, 'incomplete')).toBe(true)
  })

  it('keys every deck3A item once, in a lesson of its own section', () => {
    const all = ['cold', 'hazards', 'distress'].flatMap(sec => fixed(sec).filter(i => i.key?.startsWith('deck3A:')).map(i => [sec, i] as const))
    expect(all.length).toBeGreaterThanOrEqual(30)
    const keys = all.map(([, i]) => i.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const [sec, i] of all) expect(sectionById(sec)!.lessons.some(l => l.id === i.lesson), `${sec} ${i.key}`).toBe(true)
  })
})

describe('Section III Part B: five hazards and the slide 14–25 recall (#171)', () => {
  const five = () => {
    const q = fixed('hazards').find(i => i.key === 'deck3B:hazards-five')
    if (!q || q.kind !== 'list') throw new Error('no deck3B:hazards-five')
    return q
  }
  it('is in the local lesson, takes any five, and every LOCAL_HAZARDS entry has typed answers', () => {
    expect(five().lesson).toBe('local')
    expect(five().pick).toBe(5)
    for (const [name] of LOCAL_HAZARDS) expect(LOCAL_HAZARD_ANSWERS[name], name).toBeTruthy()
    expect(five().answers.length).toBe(11)
  })
  it('accepts five in any order and spelling', () => {
    for (const typed of [
      ['power lines', 'low head dam', 'white water', 'tides', 'currents'],
      ['bridges', 'underwater cables', 'shoaling waves', 'outflow winds', 'swimmers'],
      ['too close to shore', 'weirs', 'rapids', 'overhead obstacles', 'sudden winds'],
    ])
      expect(gradeList(five(), typed).credit, typed.join(', ')).toBe(1)
    // Part A's hazards aren't counted (#166 item 8), and naming one hazard twice scores once
    expect(gradeList(five(), ['divers', 'fuel vapour', 'rapids', 'white water', 'dams']).got).toBe(2)
  })
  it('has the flare and radar numbers and facts', () => {
    expect(gradeFill(find('distress', 'About how high does a Type A') as Fill, '300')).toBe(true)
    expect(gradeFill(find('distress', 'A Type A (parachute) flare burns') as Fill, '40')).toBe(true)
    expect(gradeFill(find('distress', 'About how high do the stars of a Type B') as Fill, '100')).toBe(true)
    expect(gradeFill(find('distress', 'With a single-star Type B') as Fill, '15')).toBe(true)
    expect(gradeFill(find('distress', 'A Type C (hand-held) flare burns') as Fill, '1')).toBe(true)
    expect(gradeFill(find('distress', 'About how many minutes does a Type D') as Fill, '3')).toBe(true)
    expect(find('hazards', 'If a ship has radar, it has seen you.').kind).toBe('tf')
    expect(find('hazards', 'Which radar reflector does the course deck say').kind).toBe('mcq')
  })
})

describe('Section IV Part A: conformity label and capacity label (#198)', () => {
  const five = () => {
    const q = fixed('regs').find(i => i.key === 'deck4a:conformity')
    if (!q || q.kind !== 'list') throw new Error('no deck4a:conformity list')
    return q
  }
  it('Q1: the five items, in the definitions lesson', () => {
    expect(five().lesson).toBe('definitions')
    expect(five().answers).toHaveLength(5)
    expect(gradeList(five(), five().answers.map(a => a[0])).credit).toBe(1)
  })
  it('accepts the usual spellings in any order', () => {
    for (const typed of [
      ['statement of compliance', 'label number', 'model', 'MIC', 'manufacturer’s name'],
      ['builder', 'manufacturer identification code', 'model number', 'label no', 'compliance statement'],
      ['name of manufacturer', 'identification code', 'model type', 'label number', 'certification'],
    ])
      expect(gradeList(five(), typed).credit, typed.join(', ')).toBe(1)
    expect(gradeList(five(), ['maximum persons', 'gross load', 'engine power', 'HIN', 'licence number']).got).toBe(0)
  })
  it('has the foreign-plate, 6 m, 1999 and PWC items', () => {
    const us = find('regs', 'A capacity plate issued in the United States')
    expect(us.kind === 'tf' && us.answer).toBe(false)
    const old = find('regs', 'A 5.5 m boat’s capacity plate issued in 1998')
    expect(old.kind === 'tf' && old.answer).toBe(true)
    const pwc = find('regs', 'Personal watercraft built on or after')
    expect(pwc.kind === 'mcq' && pwc.options[pwc.answer]).toBe('1 January 1997')
    const which = find('regs', 'Which new pleasure craft must carry a capacity label?')
    expect(which.kind === 'mcq' && which.options[which.answer]).toMatch(/6 m.*7\.5 kW/)
  })
})

describe('Section IV Part A deck quiz', () => {
  const byKey = (key: string) => {
    const q = fixed('regs').find(i => i.key === key)
    if (!q) throw new Error(`no item ${key} in regs`)
    return q
  }

  it('Q2: every vessel documented, especially tenders: true, in the registration lesson (#196)', () => {
    const q = byKey('deck4a:documented')
    expect(q.kind === 'tf' && q.answer).toBe(true)
    expect(q.lesson).toBe('registration')
  })

  it('Q3: registered, and identified by a name, in the usual spellings (#196)', () => {
    const reg = byKey('deck4a:registered') as Fill
    const name = byKey('deck4a:name') as Fill
    expect(reg.lesson).toBe('registration')
    expect(name.lesson).toBe('registration')
    for (const t of ['registered', 'Register', 'registration', 'be registered']) expect(gradeFill(reg, t), t).toBe(true)
    expect(gradeFill(reg, 'licensed')).toBe(false)
    for (const t of ['name', 'its name', 'vessel name', 'registered name', 'the boat’s name']) expect(gradeFill(name, t), t).toBe(true)
    expect(gradeFill(name, 'number')).toBe(false)
  })

  it('teaches today’s licensing office and the 30-day transfer (#196)', () => {
    const who = find('regs', 'Who issues pleasure craft licences today?')
    expect(who.kind === 'mcq' && who.options[who.answer]).toBe('Transport Canada')
    expect(gradeFill(find('regs', 'After buying a licensed boat') as Fill, '30')).toBe(true)
    expect(find('regs', 'A dinghy with a 15 hp outboard').kind === 'tf').toBe(true)
  })
})

describe('Section IV Part B deck quiz (#192)', () => {
  const keyed = (key: string) => {
    const q = fixed('rules').find(i => i.key === key)
    if (!q) throw new Error(`no ${key} in rules`)
    return q
  }

  it('Q1: the slide 13 figure, B stands on and A gives way, with A on port tack and B on starboard', () => {
    const q = keyed('deck4B:quiz-tacks')
    expect(q.lesson).toBe('giveway')
    if (q.kind !== 'mcq') throw new Error('not an mcq')
    expect(q.options[q.answer]).toBe('B stands on, A gives way')
    if (q.visual?.type !== 'row') throw new Error('no row figure')
    const tacks = Object.fromEntries(q.visual.scenario.boats.map(b => [b.label, tackOf(b.heading)]))
    expect(tacks).toEqual({ A: 'port', B: 'starboard' })
    const letter = keyed('deck4B:quiz-tacks-letter') as Fill
    for (const a of ['a', 'A', 'Boat A']) expect(gradeFill(letter, a), a).toBe(true)
    expect(gradeFill(letter, 'b')).toBe(false)
  })

  it('Q2: the deck’s five safe-speed factors, and the lesson’s Rule 6 wording, both score full marks', () => {
    const q = keyed('deck4B:safe-speed-five')
    expect(q.lesson).toBe('conduct')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.pick).toBe(5)
    expect(gradeList(q, ['state of visibility', 'traffic density', 'state of wind', 'sea and current', 'proximity of navigational hazards']).credit).toBe(1)
    expect(gradeList(q, ['visibility', 'boat traffic', 'wind', 'waves', 'hazards']).credit).toBe(1)
    expect(gradeList(q, ['visibility', 'traffic density', 'stopping distance and turning ability', 'wind, waves and current', 'background lights at night']).credit).toBe(1)
    expect(gradeList(q, ['visibility', 'traffic', 'draft compared with depth', 'manoeuvrability', 'tide']).credit).toBe(1)
    // a repeat scores once; something off the list scores nothing
    expect(gradeList(q, ['fog', 'visibility', 'hull colour', 'wind', 'rocks']).got).toBe(3)
  })

  it('recall items for slides 5–11 take the usual spellings', () => {
    const checks: [string, string[], string][] = [
      ['deck4B:stand-on', ['stand-on', 'standon', 'Stand on'], 'give way'],
      ['deck4B:give-way', ['give-way', 'giveway', 'give way'], 'stand on'],
      ['deck4B:power-driven', ['machinery', 'an engine', 'a motor'], 'sails'],
      ['deck4B:headon-turn', ['starboard', 'right', 'to starboard'], 'port'],
      ['deck4B:pass-astern', ['astern', 'behind', 'aft'], 'ahead'],
    ]
    for (const [key, good, bad] of checks) {
      const q = keyed(key) as Fill
      for (const a of good) expect(gradeFill(q, a), `${key}: ${a}`).toBe(true)
      expect(gradeFill(q, bad), `${key}: ${bad}`).toBe(false)
    }
  })

  it('slide 5 and 8 items: Rule 17 wording, lookout, radar, don’t impede', () => {
    const r17 = keyed('deck4B:rule17')
    expect(r17.kind === 'mcq' && r17.options[r17.answer]).toBe('Hold course and speed, but act if the give-way vessel doesn’t')
    expect(r17.explain).toContain('slide 5')
    expect(keyed('deck4B:radar')).toMatchObject({ kind: 'tf', answer: true })
    expect(keyed('deck4B:lookout')).toMatchObject({ kind: 'tf', answer: false })
    expect(keyed('deck4B:no-impede')).toMatchObject({ kind: 'tf', answer: true })
    const acc = keyed('deck4B:accident')
    expect(acc.kind === 'mcq' && acc.options[acc.answer]).toMatch(/^Offer assistance/)
  })
})

describe('Section IV Part B: speed limits and your wake (#197)', () => {
  const byKey = (key: string) => {
    const q = fixed('regs').find(i => i.key === key)
    if (!q) throw new Error(`no item ${key} in regs`)
    return q
  }
  it('keys every deck4B item once, in the speed lesson', () => {
    for (const k of ['deck4B:shore-kmh', 'deck4B:shore-m', 'deck4B:canal', 'deck4B:wake', 'deck4B:vorr-three', 'deck4B:vorr-name']) {
      expect(fixed('regs').filter(i => i.key === k), k).toHaveLength(1)
      expect(byKey(k).lesson, k).toBe('speed')
    }
    expect(gradeFill(byKey('deck4B:shore-kmh') as Fill, '10 km/h')).toBe(true)
    expect(gradeFill(byKey('deck4B:shore-m') as Fill, '30')).toBe(true)
    const canal = byKey('deck4B:canal')
    expect(canal.kind === 'tf' && canal.answer).toBe(false)
  })
  it('accepts the VORR, its abbreviation and the deck’s old name', () => {
    const q = byKey('deck4B:vorr-name') as Fill
    for (const t of ['Vessel Operation Restriction Regulations', 'VORR', 'Boating Restriction Regulations']) expect(gradeFill(q, t), t).toBe(true)
    expect(gradeFill(q, 'Collision Regulations')).toBe(false)
  })
  it('names the three kinds of restriction in the usual words', () => {
    const q = byKey('deck4B:vorr-three')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(gradeList(q, ['prohibited vessel types', 'speed limits', 'maximum engine power']).credit).toBe(1)
    expect(gradeList(q, ['horsepower limits', 'no motorboats', 'speed restrictions']).credit).toBe(1)
  })
  it('the speed-zone picture question has its picture and a stable key', () => {
    const gen = sectionById('regs')!.bank.items.filter(i => typeof i === 'function').map(f => (f as () => Question)()).filter(q => q.key === 'deck4B:speedzone')
    expect(gen).toHaveLength(1)
    expect(gen[0].visual?.type).toBe('speedzone')
    expect(gen[0].lesson).toBe('speed')
  })
})

describe('Section V deck quiz Q1: local hazards, signs and warning times (#213)', () => {
  const byKey = (k: string) => {
    const q = fixed('weather').find(i => i.key === k)
    if (!q) throw new Error(`no ${k}`)
    return q
  }
  it('keys every Q1 item once, in the local hazards or thunderstorms lesson (#272 split them)', () => {
    for (const k of ['deck5:q1-warning', 'deck5:q1-signs', 'deck5:q1-three', 'deck5:q1-ts-time', 'deck5:q1-det-time', 'deck5:gust', 'deck5:squall', 'deck5:veering', 'deck5:ts-west', 'deck5:ts-sails', 'deck5:ts-afternoon']) {
      expect(fixed('weather').filter(i => i.key === k), k).toHaveLength(1)
      expect(byKey(k).lesson, k).toMatch(/^(local|thunderstorms)$/)
    }
  })
  it('gives the deck’s warning times', () => {
    const m = byKey('deck5:q1-warning')
    if (m.kind !== 'match') throw new Error('not a match')
    expect(Object.fromEntries(m.pairs)).toMatchObject({ 'Deteriorating weather': '6 to 24 hours', Thunderstorm: '15 to 30 minutes', 'Squall line': 'Minutes' })
    const ts = byKey('deck5:q1-ts-time')
    expect(ts.kind === 'mcq' && ts.options[ts.answer]).toBe('15 to 30 minutes')
    const det = byKey('deck5:q1-det-time')
    expect(det.kind === 'mcq' && det.options[det.answer]).toBe('6 to 24 hours')
    const veer = byKey('deck5:veering')
    expect(veer.kind === 'tf' && veer.answer).toBe(true)
    const sails = byKey('deck5:ts-sails')
    expect(sails.kind === 'mcq' && sails.options[sails.answer]).toBe('Get all sail down quickly')
  })
  it('tells a gust (seconds) from a squall (minutes)', () => {
    expect(gradeFill(byKey('deck5:gust') as Fill, 'seconds')).toBe(true)
    expect(gradeFill(byKey('deck5:gust') as Fill, 'minutes')).toBe(false)
    expect(gradeFill(byKey('deck5:squall') as Fill, 'minutes')).toBe(true)
    expect(gradeFill(byKey('deck5:squall') as Fill, 'seconds')).toBe(false)
  })
  it('accepts any three hazards in the usual words, each counted once', () => {
    const q = byKey('deck5:q1-three')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.pick).toBe(3)
    for (const typed of [
      ['deteriorating weather', 'thunderstorms', 'squalls'],
      ['line squall', 'waterspout', 'fog'],
      ['gusts', 'sea breeze', 'funnelling'],
    ])
      expect(gradeList(q, typed).credit, typed.join(', ')).toBe(1)
    expect(gradeList(q, ['thunderstorm', 'thunderstorms', 'fog']).got).toBe(2)
  })
  it('has the deck’s thunderstorm warning time in the hazard table, and no other', () => {
    const ts = WEATHER_HAZARDS.find(h => h.hazard === 'Thunderstorms')!
    expect(ts.warning).toBe('15 to 30 minutes')
    expect(ts.action).toMatch(/^Get all sail down/)
    expect(WEATHER_HAZARDS.find(h => h.hazard === 'Deteriorating weather')!.warning).toBe('6 to 24 hours')
    for (const h of WEATHER_HAZARDS) for (const v of Object.values(h)) expect(v).not.toMatch(/few hours|under an hour/)
  })
})

describe('Section V sources: Weatheradio is gone, the deck’s older sources still count (#217)', () => {
  it('accepts the deck’s slide 6 sources in the typed question', () => {
    const q = find('weather', 'Name one reliable source of marine weather') as Fill
    for (const t of ['Weather Network', 'TV', 'television', 'local radio station', 'telephone', 'weather fax', 'newspaper', 'airport weather office', 'VHF radio', 'WeatherCAN']) expect(gradeFill(q, t), t).toBe(true)
  })
  it('keeps the handout’s five as the select-all truths', () => {
    const gens = sectionById('weather')!.bank.items.filter(i => typeof i === 'function').map(f => (f as () => Question)())
    const q = gens.find(g => g.prompt.startsWith('Which are reliable sources of marine weather?'))
    expect(q?.kind).toBe('multi')
    expect(q?.explain).toMatch(/^Handout answer: VHF radio, commercial radio stations, the airport weather office, weather websites and the Environment Canada website/)
  })
  it('teaches the Coast Guard broadcast, not Weatheradio, on the radio items', () => {
    const a = find('radio', 'How do you get the marine weather forecast on a VHF?')
    expect(a.kind === 'mcq' && a.options[a.answer]).toMatch(/Continuous Marine Broadcast/)
    const b = find('radio', 'Which channel do you turn to for the continuous marine weather broadcast?')
    expect(b.kind === 'mcq' && b.options[b.answer]).not.toMatch(/WX/)
    const w = find('weather', 'Environment Canada’s Weatheradio service')
    expect(w.kind === 'mcq' && w.options[w.answer]).toMatch(/^Shut down/)
  })
})

describe('Section V fog and reduced visibility (#215)', () => {
  const byKey = (sec: string, key: string) => {
    const q = fixed(sec).find(i => i.key === key)
    if (!q) throw new Error(`no ${key} in ${sec}`)
    return q
  }

  it('Q2: five actions in reduced visibility, from the deck’s list or the handout’s', () => {
    const q = byKey('rules', 'deck5:q2-visibility')
    expect(q.lesson).toBe('sound')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.pick).toBe(5)
    expect(gradeList(q, ['reduce speed', 'update navigation', 'post a lookout', 'turn on navigation lights', 'make sound signals']).credit).toBe(1)
    expect(gradeList(q, ['hoist radar reflector', 'place crew in PFDs', 'turn on radar and post a radar watch', 'listen for sound signals and engine noise', 'anchor well clear of the channel']).credit).toBe(1)
    expect(gradeList(q, ['plot your position', 'depth sounder', 'avoid traffic and charted hazards', 'anchor if feasible', 'slow down']).credit).toBe(1)
    // a repeat scores once; something off the list scores nothing
    expect(gradeList(q, ['slow down', 'reduce speed', 'speed up', 'lookout', 'radar']).got).toBe(3)
  })

  it('handout exam Section C Q9: six actions', () => {
    const q = byKey('rules', 'handout:c9-visibility')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(q.pick).toBe(6)
    expect(gradeList(q, ['determine and plot your position', 'turn on navigation lights', 'turn on depth sounder', 'slow down', 'post a lookout', 'make sound signals']).credit).toBe(1)
    expect(gradeList(q, ['hoist radar reflector', 'avoid traffic and charted hazards', 'anchor if feasible', 'PFDs on', 'radar watch', 'listen']).credit).toBe(1)
  })

  it('Q4: advection fog in the deck’s words, in the fog lesson', () => {
    const q = byKey('weather', 'deck5:q4-advection') as Fill
    expect(q.lesson).toBe('fog')
    for (const t of ['Warm, moist air moving over a colder surface', 'warm moist air over cold water', 'Warm moist air blown over cold water and cooled below its dew point', 'warm air moving over cold water', 'moist air over cooler land']) expect(gradeFill(q, t), t).toBe(true)
    for (const t of ['cold air over warm water', 'clear calm night', 'radiation']) expect(gradeFill(q, t), t).toBe(false)
    expect(gradeFill(byKey('weather', 'deck5:q4-surface') as Fill, 'colder')).toBe(true)
    const mc = byKey('weather', 'deck5:q4-mc')
    expect(mc.kind === 'mcq' && mc.options[mc.answer]).toBe('Warm, moist air moving over a colder surface')
  })

  it('teaches the deck’s radiation-fog and dew-point facts, all in the fog lesson', () => {
    expect(byKey('weather', 'deck5:radiation-wind')).toMatchObject({ kind: 'tf', answer: false, lesson: 'fog' })
    expect(byKey('weather', 'deck5:advection-any')).toMatchObject({ kind: 'tf', answer: true, lesson: 'fog' })
    expect(byKey('weather', 'deck5:warm-air')).toMatchObject({ kind: 'tf', answer: true, lesson: 'fog' })
    expect(gradeFill(byKey('weather', 'deck5:dew-point-fill') as Fill, 'dewpoint')).toBe(true)
    expect(gradeFill(byKey('weather', 'deck5:radiation-name') as Fill, 'radiation fog')).toBe(true)
    expect(find('weather', 'Fog only forms in the early morning').lesson).toBe('fog')
  })

  it('keeps typed lists a minority of the rules and weather banks', () => {
    for (const id of ['rules', 'weather']) {
      const qs = sectionById(id)!.bank.items.map(i => (typeof i === 'function' ? i() : i))
      expect(qs.filter(q => q.kind === 'list').length / qs.length, id).toBeLessThanOrEqual(0.2)
    }
  })
})

describe('Section V wind ranges and sail selection (#216)', () => {
  const byKey = (key: string) => {
    const q = fixed('weather').find(i => i.key === key)
    if (!q) throw new Error(`no ${key}`)
    return q
  }
  it('Q3: a gale is 34 knots, and the handout’s range still counts', () => {
    const q = byKey('deck5:q3-gale') as Fill
    expect(q.lesson).toBe('wind')
    for (const t of ['34', '34 knots', 'over 34', '34+', '34-47', '34 to 47 knots']) expect(gradeFill(q, t), t).toBe(true)
    for (const t of ['22-33', '48', '20']) expect(gradeFill(q, t), t).toBe(false)
    const range = find('weather', 'Winds for a gale warning are expected to be') as Fill
    expect(gradeFill(range, '34-47')).toBe(true)
    expect(gradeFill(range, '34 and over')).toBe(true)
  })
  it('keeps the strong wind warning exam answer at 22–33 (#21)', () => {
    const q = find('weather', 'Winds for a strong wind warning are expected to be') as Fill
    expect(gradeFill(q, '22-33')).toBe(true)
    expect(gradeFill(q, '20')).toBe(false)
  })
  it('matches slide 23’s “expected to exceed” table, and names the small craft warning', () => {
    const m = byKey('deck5:q3-exceed')
    expect(m.kind === 'match' && m.pairs).toEqual([['Small craft warning', '20 knots'], ['Gale warning', '34 knots'], ['Storm warning', '47 knots'], ['Hurricane', '64 knots']])
    const sc = byKey('deck5:small-craft')
    expect(sc.kind === 'mcq' && sc.options[sc.answer]).toBe('A strong wind warning')
    expect(byKey('deck5:sails-one')).toMatchObject({ kind: 'tf', answer: true })
  })
  it('the sail-selection question always keys the course table’s row', () => {
    const gens = sectionById('weather')!.bank.items.filter(i => typeof i === 'function').map(f => f as () => Question)
    let seen = 0
    for (let n = 0; n < 200; n++)
      for (const g of gens) {
        const q = g()
        if (q.key !== 'deck5:sails-table' || q.kind !== 'mcq') continue
        seen++
        const kn = +q.prompt.match(/(\d+) knots/)![1]
        const want = kn <= 12 ? 'Genoa and full main' : kn <= 18 ? 'Jib and full main, or genoa and reefed main' : kn <= 26 ? 'Jib and reefed main' : 'Jib or reefed main'
        expect(q.options[q.answer], `${kn}`).toBe(want)
        expect(q.options).toHaveLength(4)
      }
    expect(seen).toBeGreaterThan(0)
  })
})

describe('Section VI deck quiz (#225)', () => {
  const crewList = (key: string) => {
    const q = fixed('crew').find(i => i.key === key)
    if (!q || q.kind !== 'list') throw new Error(`no list item ${key} in crew`)
    return q
  }
  const grade = (key: string, typed: string[]) => gradeList(crewList(key), typed)

  it('has all five slide 13 questions as typed lists in their lessons', () => {
    const want: [string, string, number][] = [
      ['deck6:q1-factors', 'statistic', 4],
      ['deck6:q2-before-dock', 'briefing', 4],
      ['deck6:q3-crew', 'duties', 3],
      ['deck6:q4-distress', 'duties', 2],
      ['deck6:q5-skipper', 'duties', 4],
    ]
    for (const [key, lesson, blanks] of want) {
      const q = crewList(key)
      expect(q.lesson, key).toBe(lesson)
      expect(q.pick ?? q.answers.length, key).toBe(blanks)
      expect(q.explain, key).toBeTruthy()
    }
  })

  it('Q1: the four incident factors, in their usual wordings', () => {
    expect(grade('deck6:q1-factors', ['Lack of judgement', 'Alcohol', 'Excessive speed', 'Lack of familiarity with the vessel']).credit).toBe(1)
    expect(grade('deck6:q1-factors', ['not wearing a PFD', 'drinking', 'speeding', 'inexperience']).credit).toBe(1)
    expect(grade('deck6:q1-factors', ['poor judgment', 'booze', 'going too fast', 'not knowing the boat']).credit).toBe(1)
    expect(grade('deck6:q1-factors', ['alcohol', 'drinking', 'booze', 'speed']).got).toBe(2)
    expect(grade('deck6:q1-factors', ['fog', 'rocks', 'wind', 'night']).got).toBe(0)
  })

  it('Q2: the skipper’s four jobs before leaving the dock', () => {
    expect(grade('deck6:q2-before-dock', ['check safety equipment', 'brief the crew', 'get a marine forecast and monitor it', 'pre-trip checkout']).credit).toBe(1)
    expect(grade('deck6:q2-before-dock', ['safety gear working and stowed', 'show crew where safety gear is', 'weather', 'check thru-hulls']).credit).toBe(1)
    expect(grade('deck6:q2-before-dock', ['forecast', 'assign jobs', 'file a float plan', 'review the charts']).credit).toBe(1)
    expect(grade('deck6:q2-before-dock', ['charts', 'tide table', 'itinerary', 'thru-hulls']).got).toBe(1)
  })

  it('Q3: three ways the crew can assist', () => {
    expect(grade('deck6:q3-crew', ['put away dock lines', 'take a turn at the helm', 'tend sheets']).credit).toBe(1)
    expect(grade('deck6:q3-crew', ['help with anchoring', 'share the cooking', 'assist with navigation']).credit).toBe(1)
    expect(grade('deck6:q3-crew', ['help in emergencies', 'steer', 'keep a lookout']).credit).toBe(1)
    expect(grade('deck6:q3-crew', ['obey the skipper', 'make the final decisions', 'assign duties']).got).toBe(0)
  })

  it('Q4: help, as far as you can without risking your life or your boat', () => {
    expect(grade('deck6:q4-distress', ['Go to their aid', 'without risking your life or your boat']).credit).toBe(1)
    expect(grade('deck6:q4-distress', ['render assistance', 'without serious danger to your boat or crew']).credit).toBe(1)
    expect(grade('deck6:q4-distress', ['help', 'if it’s safe']).credit).toBe(1)
    expect(grade('deck6:q4-distress', ['help', 'call the coast guard']).got).toBe(1)
  })

  it('Q5: four of the skipper’s responsibilities, from the standard or the slides', () => {
    expect(grade('deck6:q5-skipper', ['safety of crew and boat', 'assign duties', 'brief the crew on safety equipment', 'respect other boaters']).credit).toBe(1)
    expect(grade('deck6:q5-skipper', ['leadership', 'navigate', 'make all final decisions', 'warn the crew of dangers']).credit).toBe(1)
    expect(grade('deck6:q5-skipper', ['help a vessel in distress', 'teach the crew', 'safety', 'give orders']).credit).toBe(1)
    expect(grade('deck6:q5-skipper', ['tend sheets', 'share the cooking', 'take the helm', 'obey']).got).toBe(0)
  })

  it('keeps every Section VI item keyed and explained, generators included', () => {
    const items = sectionById('crew')!.bank.items.map(i => (typeof i === 'function' ? i() : i)).filter(q => q.key?.startsWith('deck6:'))
    expect(items.length).toBeGreaterThanOrEqual(14)
    for (const q of items) expect(q.explain, q.key).toBeTruthy()
  })
})

describe('Section VI duty lists (#226)', () => {
  it('every sound-alike pair is one skipper duty and one crew duty', () => {
    for (const [s, c] of DUTY_PAIRS) {
      expect(SKIPPER_DUTIES.find(d => d.id === s)?.who, s).toBe('skipper')
      expect(CREW_DUTIES.find(d => d.id === c)?.who, c).toBe('crew')
    }
  })
  it('ids are unique, and each list keeps its owner', () => {
    const all = [...SKIPPER_DUTIES, ...CREW_DUTIES]
    expect(new Set(all.map(d => d.id)).size).toBe(all.length)
    expect(SKIPPER_DUTIES.every(d => d.who === 'skipper')).toBe(true)
    expect(CREW_DUTIES.every(d => d.who === 'crew')).toBe(true)
  })
})

describe('Section VII Part D deck quiz Q2: the double sheet bend (#237)', () => {
  it('is answerable as asked, with the usual names', () => {
    const q = fixed('knots').find(i => i.key === 'deck7D:q2-sheet-bend')
    if (!q || q.kind !== 'fill') throw new Error('no Q2 item')
    expect(q.prompt).toMatch(/extend a line/)
    expect(q.lesson).toBe('knots')
    expect(gradeFill(q, 'double sheet bend')).toBe(true)
    expect(gradeFill(q, 'Sheet bend')).toBe(true)
    expect(gradeFill(q, 'reef knot')).toBe(false)
  })
})

describe('Section VII Part A deck quiz (#236)', () => {
  const byKey = (k: string) => {
    const q = fixed('charts').find(i => i.key === k)
    if (!q) throw new Error(`no item ${k}`)
    return q
  }

  it('Q1: identifies the three slide symbols (4₁, rock awash, submarine cable)', () => {
    const q = byKey('deck7a:q1-symbols')
    expect(q.kind).toBe('match')
    if (q.kind !== 'match') return
    expect(q.pairs.map(p => p[1])).toEqual(['A depth of 4.1 m at chart datum', 'Rock awash at chart datum', 'Submarine cable'])
    expect(q.lesson).toBe('symbols')
    // each symbol is also asked from its picture
    const pictured = fixed('charts').filter(i => i.visual?.type === 'symbol').map(i => i.visual?.type === 'symbol' && i.visual.sym)
    for (const s of ['decimetres', 'awash', 'cable']) expect(pictured).toContain(s)
  })

  it('Q2: grades the deck’s three blanks and common wordings, and rejects nonsense', () => {
    const q = byKey('deck7a:q2-chart-shows')
    expect(q.kind).toBe('list')
    if (q.kind !== 'list') return
    expect(q.lesson).toBe('chart')
    for (const typed of [
      ['depth', 'navigation', 'hazards'],
      ['Depths', 'navigate', 'dangers'],
      ['soundings', 'Navigation', 'obstructions'],
      ['hazards', 'depth', 'navigation'],
    ])
      expect(gradeList(q, typed).credit, typed.join(', ')).toBe(1)
    expect(gradeList(q, ['fish', 'boats', 'weather']).got).toBe(0)
    expect(gradeList(q, ['depth', 'depth', 'depth']).got).toBe(1)
  })
})

describe('Section VII Part D deck quiz Q3–Q4 and the emergency follow-ups (#235)', () => {
  const seaList = (key: string) => {
    const q = fixed('seamanship').find(i => i.key === key)
    if (!q || q.kind !== 'list') throw new Error(`no list item ${key} in seamanship`)
    return q
  }
  const grade = (key: string, typed: string[]) => gradeList(seaList(key), typed)

  it('Q3: run aground and can’t free the boat, as a typed list of four', () => {
    const q = seaList('deck7D:q3-cant-free')
    expect(q.lesson).toBe('aground')
    expect(q.pick).toBe(4)
    expect(grade('deck7D:q3-cant-free', ['Lower and stow the sails', 'Close port lights, hatches and seacocks', 'Heel the boat with its mast towards shore', 'Set an anchor to seaward']).credit).toBe(1)
    expect(grade('deck7D:q3-cant-free', ['pad the hull', 'check for leaks and damage', 'report it if chartered', 'call a commercial tow']).credit).toBe(1)
    expect(grade('deck7D:q3-cant-free', ['drop the sails', 'close the seacocks', 'mast toward shore', 'wait for the tide']).credit).toBe(1)
    expect(grade('deck7D:q3-cant-free', ['hoist more sail', 'motor hard ahead', 'abandon ship', 'open the seacocks']).got).toBe(0)
  })

  it('Q4: two ways to steer when the steering fails', () => {
    const q = seaList('deck7D:q4-steering')
    expect(q.lesson).toBe('aground')
    expect(q.pick).toBe(2)
    expect(grade('deck7D:q4-steering', ['emergency tiller', 'outboard']).credit).toBe(1)
    expect(grade('deck7D:q4-steering', ['use the sails', 'trail a weighted line']).credit).toBe(1)
    expect(grade('deck7D:q4-steering', ['balance the sails', 'drogue']).credit).toBe(1)
    expect(grade('deck7D:q4-steering', ['emergency tiller', 'spare tiller']).got).toBe(1)
    expect(grade('deck7D:q4-steering', ['move the crew', 'call a friend']).got).toBe(0)
  })

  it('the broken halyard and backstay are in the drill, with the slides’ first actions', async () => {
    const { emergency } = await import('./seamanship')
    expect(emergency('halyard').first).toBe('Ease the sheet')
    expect(emergency('backstay').first).toBe('Harden the mainsheet and turn into the wind')
    expect(gradeFill({ kind: 'fill', prompt: '', accept: emergency('halyard').typed! } as Fill, 'let the sheet out')).toBe(true)
  })

  it('the handout’s ten first actions are unchanged (Section C Q12)', async () => {
    const { emergency } = await import('./seamanship')
    const handout: [Parameters<typeof emergency>[0], string][] = [
      ['aground', 'Determine whether the crew and boat are in danger'],
      ['prop', 'Stop the engine'],
      ['shroud', 'Tack'],
      ['forestay', 'Turn downwind'],
      ['drag', 'Increase scope'],
      ['fire', 'Sound an alarm and ensure crew safety'],
      ['capsize', 'Confirm the presence and safety of the crew'],
      ['leak', 'Bail or pump to find the extent and source'],
      ['steering', 'Devise other ways to control the boat'],
      ['tide', 'Consult the chart and tide table'],
    ]
    for (const [id, first] of handout) expect(emergency(id).first, id).toBe(first)
  })

  it('no compass question marks an aluminium can as affecting the compass', () => {
    const items = sectionById('hazards')!.bank.items.flatMap(i => (typeof i === 'function' ? Array.from({ length: 30 }, () => i()) : [i]))
    expect(items.some(q => q.kind === 'multi' && /compass/i.test(q.prompt))).toBe(true)
    for (const q of items) {
      if (q.kind !== 'multi' || !/compass/i.test(q.prompt)) continue
      const right = q.options.filter((_, i) => q.answers.includes(i))
      expect(right.some(o => /can\b|aluminium|aluminum|brass|bronze/i.test(o)), q.prompt).toBe(false)
    }
  })
})


describe('Section VII Part C: special buoys, junction daybeacons and the slide 21 quiz (#239)', () => {
  const buoyList = (key: string) => {
    const q = fixed('buoys').find(i => i.key === key)
    if (!q || q.kind !== 'list') throw new Error(`no list item ${key} in buoys`)
    return q
  }
  const grade = (key: string, typed: string[]) => gradeList(buoyList(key), typed)

  it('has all four slide 21 aids as typed name + meaning/action items with their picture, in the special lesson', () => {
    const want: [string, BuoyKind][] = [
      ['deck7c:q21-diving', 'diving'],
      ['deck7c:q21-mooring', 'mooring'],
      ['deck7c:q21-hazard', 'hazard'],
      ['deck7c:q21-isolated', 'isolated'],
    ]
    for (const [key, buoy] of want) {
      const q = buoyList(key)
      expect(q.lesson, key).toBe('special')
      expect(q.answers, key).toHaveLength(2)
      expect(q.visual, key).toEqual({ type: 'buoy', buoy })
      expect(q.explain, key).toBeTruthy()
    }
  })

  it('grades the canonical answers and common wordings correct', () => {
    expect(grade('deck7c:q21-diving', ['Diving buoy', 'Divers below']).credit).toBe(1)
    expect(grade('deck7c:q21-diving', ['dive buoy', 'slow down and keep clear']).credit).toBe(1)
    expect(grade('deck7c:q21-diving', ['diver down flag', 'keep well clear']).credit).toBe(1)
    expect(grade('deck7c:q21-mooring', ['Mooring buoy', 'You can tie up to it']).credit).toBe(1)
    expect(grade('deck7c:q21-mooring', ['mooring ball', 'secure to it']).credit).toBe(1)
    expect(grade('deck7c:q21-hazard', ['Hazard buoy', 'hazard such as rocks or shoal']).credit).toBe(1)
    expect(grade('deck7c:q21-hazard', ['hazard', 'keep clear']).credit).toBe(1)
    expect(grade('deck7c:q21-isolated', ['Isolated danger buoy', 'danger beneath it']).credit).toBe(1)
    expect(grade('deck7c:q21-isolated', ['isolated danger', 'navigable water all round']).credit).toBe(1)
    expect(grade('deck7c:q21-isolated', ['isolated danger mark', 'give it a wide berth']).credit).toBe(1)
  })

  it('grades nonsense, swapped names and two names wrong', () => {
    expect(grade('deck7c:q21-diving', ['swimming buoy', 'swim here']).got).toBe(0)
    expect(grade('deck7c:q21-mooring', ['hazard buoy', 'keep clear']).got).toBe(0)
    expect(grade('deck7c:q21-hazard', ['keep out buoy', 'do not enter']).got).toBe(0)
    expect(grade('deck7c:q21-isolated', ['fairway buoy', 'safe water']).got).toBe(0)
    expect(grade('deck7c:q21-isolated', ['isolated danger buoy', 'isolated danger']).got).toBe(1)
  })

  it('every aid has a course of action, and the new aids are in the galleries’ groups', () => {
    for (const [k, b] of Object.entries(BUOYS)) expect(b.pass, k).toBeTruthy()
    expect(LATERAL).toEqual(expect.arrayContaining(['port-junction-day', 'starboard-junction-day']))
    expect(SPECIAL).toEqual(expect.arrayContaining(['diving', 'odas']))
    expect([...LATERAL, ...CARDINAL, ...SPECIAL].sort()).toEqual((Object.keys(BUOYS) as BuoyKind[]).sort())
  })

  it('names the junction daybeacon by TP 14541 and still accepts the handout’s “bifurcation daybeacon”', () => {
    expect(BUOYS['port-junction-day'].name).toMatch(/^Junction daybeacon/)
    expect(BUOYS['port-junction-day'].pass).toMatch(/port/)
    expect(BUOYS['starboard-junction-day'].pass).toMatch(/starboard/)
    const q = find('buoys', 'A white diamond with a red border') as Fill
    for (const t of ['junction daybeacon', 'Bifurcation daybeacon', 'junction day beacon']) expect(gradeFill(q, t), t).toBe(true)
    expect(gradeFill(q, 'isolated danger buoy')).toBe(false)
    expect(gradeFill(find('buoys', 'What colour and shape is in the middle of a port bifurcation') as Fill, 'green square')).toBe(true)
  })

  it('the course-of-action and junction generators key the right answer', () => {
    const items = sectionById('buoys')!.bank.items.filter((i): i is () => Question => typeof i === 'function')
    let action = 0
    let junction = 0
    for (let n = 0; n < 400; n++) {
      for (const g of items) {
        const q = g()
        if (q.kind !== 'mcq' || q.visual?.type !== 'buoy') continue
        const b = q.visual.buoy
        if (q.prompt.startsWith('What should you do')) {
          action++
          expect(q.options[q.answer]).toBe(BUOYS[b].pass)
          expect(new Set(q.options).size).toBe(q.options.length)
        }
        if (q.prompt.includes('You want the preferred channel')) {
          junction++
          expect(q.options[q.answer]).toBe(b === 'port-junction-day' ? 'On your port side' : 'On your starboard side')
        }
      }
    }
    expect(action).toBeGreaterThan(0)
    expect(junction).toBeGreaterThan(0)
  })
})

describe('Section VIII deck quiz and techniques (#258)', () => {
  const cob = () => sectionById('undersail')!.bank.items.map(i => (typeof i === 'function' ? i() : i))
  const byKey = (key: string) => {
    const q = cob().find(i => i.key === key)
    if (!q) throw new Error(`no item ${key} in undersail`)
    return q
  }

  it('has slide 16–17 quiz Q1–Q4 as true/false items with the deck’s answers, in the cob lesson', () => {
    const want: [string, boolean][] = [
      ['deck8:q1-close-hauled', false],
      ['deck8:q2-windward', true],
      ['deck8:q3-spotter', false],
      ['deck8:q4-helm-no-wait', true],
    ]
    for (const [key, answer] of want) {
      const q = byKey(key)
      expect(q.kind, key).toBe('tf')
      if (q.kind === 'tf') expect(q.answer, key).toBe(answer)
      expect(q.lesson, key).toMatch(/^cob/) // cob or cob-return since #272
      expect(q.explain, key).toMatch(/Section VIII quiz/)
    }
  })

  it('Q1’s answer, the close reach, is also typed', () => {
    const q = fixed('undersail').find(i => i.prompt.startsWith('In the triangle method, on what point of sail')) as Fill
    for (const t of ['close reach', 'Close-reach', 'a close reach']) expect(gradeFill(q, t), t).toBe(true)
    expect(gradeFill(q, 'close hauled')).toBe(false)
  })

  it('accepts spotter or lookout, and the spotter’s two duties in plain words', () => {
    const q = byKey('deck8:spotter-name') as Fill
    for (const t of ['spotter', 'the spotter', 'lookout', 'look-out']) expect(gradeFill(q, t), t).toBe(true)
    const d = byKey('deck8:spotter-duties')
    if (d.kind !== 'list') throw new Error('not a list')
    expect(gradeList(d, ['keep pointing at them', 'tell the helm where they are']).credit).toBe(1)
    expect(gradeList(d, ['watch them', 'inform the helm']).credit).toBe(1)
    expect(gradeList(d, ['trim the jib', 'steer']).got).toBe(0)
  })

  it('slide 8: under about 1 knot for the heaving line', () => {
    const q = byKey('deck8:one-knot') as Fill
    expect(gradeFill(q, '1 knot')).toBe(true)
    expect(gradeFill(q, '3')).toBe(false)
  })

  it('slide 4: the three factors that decide the method', () => {
    const q = byKey('deck8:factors')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(gradeList(q, ['competency of the crew', 'circumstances', 'manoeuvrability of the boat']).credit).toBe(1)
    expect(gradeList(q, ['crew experience', 'weather', 'maneuverability']).credit).toBe(1)
  })

  it('slide 12: lines are checked before the engine starts, and it is switched off at the person', () => {
    expect(COB_ENGINE.indexOf('Make sure no lines are trailing in the water')).toBeLessThan(COB_ENGINE.indexOf('Start the engine'))
    expect(COB_ENGINE[COB_ENGINE.length - 1]).toMatch(/off/)
    const order = fixed('undersail').find(i => i.prompt === 'Put the crew-overboard recovery under power in order.')
    if (!order || order.kind !== 'order') throw new Error('no under-power order item')
    expect(order.items.findIndex(x => /lines/.test(x))).toBeLessThan(order.items.indexOf('Start the engine'))
  })

  it('slide 13: the four re-boarding methods, typed in the usual words (#260)', () => {
    const q = byKey('deck8:reboard-four')
    if (q.kind !== 'list') throw new Error('not a list')
    expect(gradeList(q, ['boarding ladder', 'line draped over the hull', 'partially inflated dinghy', 'jib as a sling']).credit).toBe(1)
    expect(gradeList(q, ['swim ladder', 'rope loop', 'inflatable', 'parbuckle']).credit).toBe(1)
    const two = byKey('deck8:reboard-two')
    if (two.kind !== 'list') throw new Error('not a list')
    expect(gradeList(two, ['ladder', 'lifesling']).credit).toBe(1)
  })

  it('keeps every Section VIII item keyed and explained', () => {
    const items = cob().filter(q => q.key?.startsWith('deck8:'))
    expect(items.length).toBeGreaterThanOrEqual(18)
    for (const q of items) expect(q.explain, q.key).toBeTruthy()
  })
})

describe('Section IX deck quiz and procedure (#264, #266)', () => {
  const items = () => sectionById('anchoring')!.bank.items.map(i => (typeof i === 'function' ? i() : i))
  const byKey = (key: string) => {
    const q = items().find(i => i.key === key)
    if (!q) throw new Error(`no item ${key} in anchoring`)
    return q
  }

  it('has slide 15–16 quiz Q1–Q3 as true/false items with the deck’s answers, in the setting lesson', () => {
    const want: [string, boolean][] = [
      ['deck9:q1-throw', false],
      ['deck9:q2-windy-overnight', false],
      ['deck9:q3-nylon', true],
    ]
    for (const [key, answer] of want) {
      const q = byKey(key)
      expect(q.kind, key).toBe('tf')
      if (q.kind === 'tf') expect(q.answer, key).toBe(answer)
      expect(q.lesson, key).toBe('setting')
      expect(q.explain, key).toMatch(/Section IX quiz/)
    }
  })

  it('Q2’s answer, 7:1 for rough weather, is also typed, and matches SCOPE_RULES', () => {
    const q = byKey('deck9:rough-scope') as Fill
    for (const t of ['7:1', '7', 'seven to one', '7 to 1']) expect(gradeFill(q, t), t).toBe(true)
    for (const t of ['5:1', '10:1']) expect(gradeFill(q, t), t).toBe(false)
    expect(scopeRule('rough').course).toBe(7)
  })

  it('keys the set test, the depth call and the anchor light', () => {
    expect(gradeFill(byKey('deck9:set-30s') as Fill, '30')).toBe(true)
    for (const t of ['the depth', 'depth of the water', 'how deep it is']) expect(gradeFill(byKey('deck9:tell-depth') as Fill, t), t).toBe(true)
    for (const t of ['all-round white', 'anchor light', 'a white all-round light']) expect(gradeFill(byKey('deck9:anchor-light') as Fill, t), t).toBe(true)
    expect(gradeFill(byKey('deck9:anchor-light') as Fill, 'red over green')).toBe(false)
  })

  it('defines ground tackle and the rode', () => {
    expect(gradeFill(byKey('deck9:ground-tackle') as Fill, 'Ground tackle')).toBe(true)
    expect(gradeFill(byKey('deck9:rode') as Fill, 'anchor rode')).toBe(true)
    expect(gradeFill(byKey('deck9:breaking-strength') as Fill, 'strength')).toBe(true)
  })

  it('carries slide 5’s note on each of the deck’s anchors, and the grapnel’s extra uses', () => {
    for (const a of ANCHOR_TYPES.filter(a => a.deck)) expect(a.sec9, a.id).toBeTruthy()
    expect(anchorType('grapnel').use).toMatch(/lost gear/)
    expect(anchorType('kedge').use).toMatch(/secondary/)
  })

  it('the call list runs helm, crew, helm, … with the three spoken calls', () => {
    expect(ANCHOR_CALLS.map(c => c.who).slice(0, 3)).toEqual(['Helm', 'Crew', 'Helm'])
    expect(ANCHOR_CALLS.flatMap(c => (c.call ? [c.call] : []))).toEqual(['Ready to lower the anchor', 'Ready', 'Lower the anchor'])
  })
})
