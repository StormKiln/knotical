import { describe, expect, it } from 'vitest'
import { SECTIONS, sectionById } from '../content'
import { SAIL_ALIASES } from '../content/terms'
import { MORE_TERMS, PART_TERM_ALIASES } from '../content/parts'
import { SAIL_PART_GROUPS, SAIL_PART_TERMS } from '../content/sails'
import { earnedMarks, gradeFill, gradeKeywords, gradeMulti, gradeNumeric, gradeOrder, gradeText, multiCredit, orderRowsOk, parseNumber } from './grade'
import { pickDistractors } from './helpers'
import type { Fill, Order, Question } from './types'

const fixed = (id: string) => sectionById(id)!.bank.items.filter((i): i is Question => typeof i !== 'function')
const find = (id: string, start: string) => {
  const q = fixed(id).find(i => i.prompt.startsWith(start))
  if (!q) throw new Error(`no item “${start}” in ${id}`)
  return q
}
const fillOf = (id: string, start: string) => {
  const q = find(id, start)
  if (q.kind !== 'fill') throw new Error('not a fill')
  return q as Fill
}
/** What the glossary's typed question accepts for a term (see glossary() in helpers.ts). */
const acceptFor = (term: string, aliases: Record<string, string[]>) => [term, ...(aliases[term] ?? [])]

describe('headword variants (#351)', () => {
  const sail = (t: string) => acceptFor(t, SAIL_ALIASES)
  it('accepts the short form the course itself uses', () => {
    expect(gradeText(sail('Running'), 'run')).toBe(true)
    expect(gradeText(sail('Reaching'), 'reach')).toBe(true)
    expect(gradeText(sail('Tacking'), 'tack')).toBe(true)
    expect(gradeText(sail('Luffing'), 'luff')).toBe(true)
    expect(gradeText(sail('Close-hauled'), 'beating')).toBe(true)
    expect(gradeText(sail('In irons'), 'irons')).toBe(true)
    expect(gradeText(sail('Heading'), 'course')).toBe(true)
  })
  it('accepts the everyday name of a part', () => {
    expect(gradeText(['Forestay'], 'headstay')).toBe(true)
    expect(gradeText(['Genoa'], 'genny')).toBe(true)
    expect(gradeText(['Pushpit'], 'stern pulpit')).toBe(true)
    expect(gradeText(['Spreader'], 'crosstrees')).toBe(true)
    expect(gradeText(['Jiffy (slab) reefing', 'Jiffy reefing'], 'slab reefing')).toBe(true)
    expect(gradeText(['Sole'], 'cockpit sole')).toBe(true)
    expect(gradeText(['Roller furling'], 'furler')).toBe(true)
    expect(gradeText(['Roller furling'], 'roller furler')).toBe(true)
  })
  it('handles -es plurals', () => {
    for (const [a, t] of [['Winch', 'winches'], ['Hatch', 'hatches'], ['Leech', 'leeches'], ['Clove hitch', 'clove hitches'], ['sheets', 'sheet']]) expect(gradeText([a], t), t).toBe(true)
    expect(gradeText(['glass'], 'glasses')).toBe(true)
  })
  it('is one-directional, so a different term is not let in', () => {
    // the corner of a sail is not the manoeuvre
    expect(gradeText(['Tack'], 'tacking')).toBe(false)
    expect(gradeText(['Luff'], 'luffing')).toBe(false)
    expect(gradeText(sail('Running'), 'running rigging')).toBe(false)
    expect(gradeText(sail('Running'), 'reach')).toBe(false)
    expect(gradeText(['Forestay'], 'backstay')).toBe(false)
    expect(gradeText(['Genoa'], 'jib')).toBe(false)
    expect(gradeText(['Spreader'], 'shroud')).toBe(false)
    expect(gradeText(sail('Close-hauled'), 'running')).toBe(false)
  })
})

describe('sibling terms (#368)', () => {
  const entry = (t: string) => SAIL_PART_TERMS.find(e => e[0] === t)!
  it('a definition that fits a family accepts its members', () => {
    const jib = ['Jib', ...(PART_TERM_ALIASES.Jib ?? [])]
    expect(gradeText(jib, 'working jib')).toBe(true)
    expect(gradeText(jib, 'storm jib')).toBe(true)
    expect(gradeText(['Reefing'], 'roller reefing')).toBe(true)
    expect(gradeText(['Roller reefing'], 'roller furling')).toBe(true)
  })
  it('a narrow definition does not accept the broad term', () => {
    expect(gradeText(['Storm jib'], 'jib')).toBe(false)
    expect(gradeText(['Jiffy (slab) reefing'], 'roller reefing')).toBe(false)
    expect(gradeText(['Jib'], 'genoa')).toBe(false)
  })
  it('Hanked-on headsail is never offered next to the headsail family as the key (200 seeded draws)', () => {
    const entries = [...SAIL_PART_TERMS, ...MORE_TERMS]
    const related = (a: string, b: string) => SAIL_PART_GROUPS.some(g => g.includes(a) && g.includes(b))
    const others = entries.filter(e => e[0] !== 'Hanked-on headsail' && !related(e[0], 'Hanked-on headsail'))
    for (let r = 0; r < 200; r++) for (const d of pickDistractors(entry('Hanked-on headsail'), others, 3, 0)) expect(['Jib', 'Headsail (foresail)', 'Genoa', 'Working jib', 'Storm jib']).not.toContain(d)
  })
})

describe('keyword grading of open items (#350)', () => {
  const accepts = (id: string, start: string, good: string[], bad: string[]) => {
    const q = fillOf(id, start)
    for (const t of good) expect(gradeFill(q, t), `${start} should accept “${t}”`).toBe(true)
    for (const t of bad) expect(gradeFill(q, t), `${start} should reject “${t}”`).toBe(false)
  }
  it('cold-water shock, clothes, hypothermia', () => {
    accepts('cold', 'Name one sign or symptom of cold-water shock', ['shortness of breath', 'increased heart rate', 'fast breathing', 'panic'], ['shivering', 'hunger', 'sunburn'])
    accepts('cold', 'Why keep your clothes on in cold water', ['it keeps you warm', 'to stay warm', 'clothes trap warmth', 'they help you float'], ['they look nicer', 'so nobody sees you', 'to dry faster'])
    accepts('cold', 'Name one thing NOT to do when treating mild hypothermia', ['rub', 'rubbing', 'rub the limbs'], ['wrap them in a blanket', 'give a warm sweet drink', 'put them in dry clothes'])
    accepts('cold', 'Name one sign of mild hypothermia', ['shaking', 'numb fingers'], ['sweating', 'fever'])
  })
  it('hazards and distress', () => {
    accepts('hazards', 'Name the FIRST action you should take if the boat catches fire', ['raise alarm', 'alert everyone', 'warn crew'], ['use the extinguisher', 'jump overboard', 'call the coast guard'])
    accepts('hazards', 'The compass should have a current deviation card', ['when equipment changes', 'when you add new gear'], ['every day', 'when it rains'])
    accepts('hazards', 'What action should you take when you see a flag denoting divers', ['slow down', 'keep clear', 'slow down and keep well clear'], ['speed up', 'ignore it', 'anchor beside it'])
    accepts('distress', 'Balance the load: where should heavy items', ['low and in the middle', 'in the centre low'], ['high up', 'low and forward', 'in the bow'])
    accepts('distress', 'Your boat capsizes. Name the FIRST thing you do', ['check the crew is ok', 'count everyone', 'make sure everyone is accounted for'], ['swim for shore', 'right the boat', 'bail'])
  })
  it('weather, anchoring, seamanship', () => {
    accepts('weather', 'Name one hazard associated with thunderstorms', ['high winds', 'strong winds'], ['sunshine', 'fog'])
    accepts('weather', 'Name one sign of deteriorating weather', ['barometer dropping', 'low pressure', 'falling barometer'], ['rising barometer', 'clear sky'])
    accepts('weather', 'What is advection fog and how is it caused', ['warm air passing over a cold surface', 'warm moist air moving over cold water'], ['cold air over warm water', 'fog that forms at night from clear skies'])
    accepts('anchoring', 'You’re staying at anchor overnight', ['white light', 'a white light', 'white'], ['red light', 'green light', 'no light'])
    accepts('seamanship', 'In a word or two: what is the main danger of a lee shore', ['run aground', 'being driven ashore', 'running aground'], ['getting cold', 'sunburn'])
    accepts('seamanship', 'When the wind is increasing, name one of the two signs', ['heeling', 'heel'], ['flat water', 'slow speed'])
  })
  it('the remaining open “name one” items (#350)', () => {
    accepts('distress', 'Name one of the rules for keeping safe', ['no drinking', 'dont drink and drive', 'wear a life vest', 'always stay with the boat', 'keep your hands inside the boat', 'check the weather forecast', 'learn the distress signals', 'write a float plan'], ['go fast', 'sail at night', 'anchor often'])
    accepts('distress', 'Name one item of information that belongs in a float plan', ['the route', 'time of departure', 'time of return', 'number of people on board', 'who to call if we are overdue', 'colour and length of the boat', 'safety gear on board', 'the car and trailer'], ['favourite snack', 'the weather', 'sunscreen', 'nothing'])
    accepts('hazards', 'Name one local hazard to plan around', ['low bridges', 'power lines overhead', 'strong currents', 'sudden gusts', 'swimmers', 'a weir', 'rapids'], ['sunshine', 'a nice view', 'calm water'])
    accepts('anchoring', 'Name one feature of a secure anchorage', ['shelter from the wind', 'a sandy bottom', 'room to swing', 'enough depth', 'no cables nearby', 'an easy way out'], ['a nice view', 'lots of boats nearby', 'a busy channel'])
    accepts('weather', 'Name one reliable source of marine weather information', ['marine radio', 'the environment canada website', 'a weather app', 'airport weather office', 'the weather network on tv', 'phoning environment canada'], ['my uncle', 'a hunch', 'the colour of the sea'])
    accepts('charts', 'Name one thing you’ll find in a chart’s title block', ['the scale', 'projection', 'units for depths', 'the chart number', 'chart datum'], ['buoys', 'the tide table', 'a photograph'])
    accepts('rules', 'Name one action to take in reduced visibility', ['plot your position', 'put on the nav lights', 'slow down', 'post a lookout', 'sound the horn', 'avoid shipping lanes', 'anchor if you can'], ['speed up', 'turn off the lights', 'ignore it'])
  })
  it('rejects adversarial wrong answers (negations, opposites, the item’s own distractors) on every keyword item', () => {
    const wrong: Record<string, string[]> = {
      'Name one sign or symptom of cold-water shock': ['slow heartbeat', 'no panic', 'breathing slowly', 'feeling warm', 'low blood pressure'],
      'Why keep your clothes on in cold water': ['they make you cold', 'to stay dry', 'they sink you', 'no warmth', 'they do not float'],
      'Name one thing NOT to do when treating mild hypothermia': ['give a warm drink', 'wrap them in a blanket', 'put on dry clothes', 'wrap their arms in a warm blanket'],
      'Name one sign of mild hypothermia': ['no shivering', 'stopped shivering', 'sweating', 'high fever', 'not numb'],
      'Name the FIRST action you should take if the boat catches fire': ['ignore the alarm', 'turn off the alarm', 'no alarm', 'use the extinguisher', 'jump overboard', 'leave the crew behind'],
      'Name one local hazard to plan around': ['calm wind', 'currently none', 'no bridges', 'away from shore', 'calm waves', 'deep water'],
      'The compass should have a current deviation card': ['never', 'when no new equipment is added', 'when you remove the radio', 'every year on your birthday'],
      'What action should you take when you see a flag denoting divers': ['speed up', 'do not slow down', 'ignore the flag', 'go closer to look', 'never keep clear'],
      'Name one of the rules for keeping safe': ['fend off with your arms', 'drink alcohol', 'take off your pfd', 'ignore the weather', 'no float plan', 'dangle your hands outside'],
      'Balance the load: where should heavy items': ['high and in the middle', 'not low but central', 'low at the side', 'high up in the centre'],
      'Your boat capsizes. Name the FIRST thing you do': ['leave the crew there', 'swim to shore without the crew', 'ignore everyone', 'check the boat'],
      'Name one item of information that belongs in a float plan': ['where', 'card number', 'no route', 'the weather forecast', 'favourite snack', 'nobody aboard'],
      'When the wind is increasing, name one of the two signs': ['no heel', 'less heel', 'lee helm', 'light weather helm', 'flat boat'],
      'In a word or two: what is the main danger of a lee shore': ['not aground', 'run away from the shore', 'sunburn', 'the wind is too light', 'sail away from the rocks'],
      'Name one thing you’ll find in a chart’s title block': ['number of buoys', 'phone number', 'my name', 'the compass rose', 'a tide table', 'buoy names'],
      'You’re staying at anchor overnight': ['red light', 'no anchor light', 'anchor light off', 'flashing white light', 'steaming light', 'green light'],
      'Name one feature of a secure anchorage': ['on a lee shore', 'next to a cable', 'no shelter', 'no room to swing', 'too shallow', 'out in the channel', 'poor holding', 'exposed to the wind'],
      'Name one action to take in reduced visibility': ['turn off the radar', 'dim the lights', 'raise anchor', 'switch off the depth sounder', 'take off your lifejacket', 'speed up', 'ignore the horn', 'no lookout'],
      'Name one reliable source of marine weather information': ['a phone call to a friend', 'my uncle', 'the colour of the sea', 'turn off the radio', 'a cooking website', 'a tv show about cooking'],
      'Name one hazard associated with thunderstorms': ['no wind', 'calm winds', 'no lightning', 'light rain', 'good visibility'],
      'Name one sign of deteriorating weather': ['rising barometer', 'high pressure', 'veering wind', 'no halo', 'barometer not falling', 'clear blue sky'],
      'What is advection fog and how is it caused': ['cold air over warm water', 'warm air over warm land', 'clear skies cooling the ground at night', 'cool air over cold water'],
    }
    const seen = new Set<string>()
    for (const s of SECTIONS)
      for (const item of s.bank.items) {
        if (typeof item === 'function' || item.kind !== 'fill' || !item.keywords) continue
        const start = Object.keys(wrong).find(k => item.prompt.startsWith(k))
        expect(start, `${s.id}: “${item.prompt}” has no adversarial answers`).toBeDefined()
        seen.add(start!)
        for (const t of wrong[start!]) expect(gradeFill(item, t), `${s.id}: “${item.prompt}” must reject “${t}”`).toBe(false)
      }
    expect(seen.size).toBe(Object.keys(wrong).length)
  })
  it('keyword rules in isolation', () => {
    expect(gradeKeywords([['alarm|alert'], ['rais|sound', 'siren']], 'Sound the siren')).toBe(true)
    expect(gradeKeywords([['alarm|alert'], ['rais|sound', 'siren']], 'raise')).toBe(false)
    expect(gradeKeywords([['warm>cold']], 'warm over cold')).toBe(true)
    expect(gradeKeywords([['warm>cold']], 'cold over warm')).toBe(false)
    expect(gradeKeywords([['alarm']], '')).toBe(false)
    expect(gradeKeywords([['a.b']], 'axb')).toBe(false)
  })
})

describe('numeric answers (#373)', () => {
  it('parses number words and unicode fractions', () => {
    expect(parseNumber('three')).toBe(3)
    expect(parseNumber('Four minutes')).toBe(4)
    expect(parseNumber('half')).toBe(0.5)
    expect(parseNumber('a quarter')).toBe(0.25)
    expect(parseNumber('½')).toBe(0.5)
    expect(parseNumber('1½')).toBe(1.5)
    expect(parseNumber('12')).toBe(12)
    expect(parseNumber('twenty')).toBe(20)
    expect(parseNumber('lots')).toBeNull()
    // digits win over words
    expect(parseNumber('3 or four')).toBe(3)
  })
  it('accepts number words for whole-number answers', () => {
    expect(gradeNumeric({ value: 3, tol: 0 }, 'three')).toBe(true)
    expect(gradeNumeric({ value: 3, tol: 0 }, 'four')).toBe(false)
    expect(gradeNumeric({ value: 0.5, tol: 0.01 }, '½')).toBe(true)
    expect(gradeNumeric({ value: 0.5, tol: 0.01 }, 'half')).toBe(true)
  })
  it('"about" stems have a tolerance', () => {
    const type = (start: string) => fillOf('distress', start)
    expect(gradeFill(type('About how high does a Type A'), '290')).toBe(true)
    expect(gradeFill(type('About how high does a Type A'), '300 m')).toBe(true)
    expect(gradeFill(type('About how high does a Type A'), '200')).toBe(false)
    expect(gradeFill(type('About how high do the stars of a Type B'), '95')).toBe(true)
    expect(gradeFill(type('About how high do the stars of a Type B'), '150')).toBe(false)
    expect(gradeFill(type('About how many minutes does a Type D'), '3')).toBe(true)
    expect(gradeFill(type('About how many minutes does a Type D'), '10')).toBe(false)
    const cold = fillOf('cold', 'The 1-10-1 principle: about how many minutes')
    expect(gradeFill(cold, '10')).toBe(true)
    expect(gradeFill(cold, '9')).toBe(true)
    expect(gradeFill(cold, '1')).toBe(false)
    const faster = fillOf('cold', 'Without a PFD you tread water')
    expect(gradeFill(faster, '34%')).toBe(true)
    expect(gradeFill(faster, '50')).toBe(false)
    expect(gradeFill(fillOf('anchoring', 'Once the rode is taut'), '25 seconds')).toBe(true)
    expect(gradeFill(fillOf('undersail', 'Over about what speed'), '0.9')).toBe(true)
    expect(gradeFill(fillOf('undersail', 'Over about what speed'), '2')).toBe(false)
  })
  it('sailing 42 asks for degrees', () => {
    const q = fillOf('sailing', 'How wide is the no-sail zone')
    expect(gradeFill(q, '90')).toBe(true)
    expect(gradeFill(q, '80°')).toBe(true)
    expect(gradeFill(q, '60')).toBe(false)
    expect(fixed('sailing').some(i => /what fraction of the sailing circle, in degrees/.test(i.prompt))).toBe(false)
  })
  it('sidelights accept 112 and 113', () => {
    const q = fillOf('lights', 'Through how many degrees does each sidelight shine')
    for (const t of ['112', '112.5', '113']) expect(gradeFill(q, t), t).toBe(true)
    expect(gradeFill(q, '135')).toBe(false)
    expect(gradeFill(q, '110')).toBe(false)
  })
})

describe('review fixes', () => {
  const fillOf2 = fillOf
  it('keyword rules reject near misses', () => {
    const no = (id: string, start: string, bad: string[], good: string[]) => {
      const q = fillOf2(id, start)
      for (const t of bad) expect(gradeFill(q, t), `reject ${t}`).toBe(false)
      for (const t of good) expect(gradeFill(q, t), `accept ${t}`).toBe(true)
    }
    no('cold', 'Name one thing NOT to do when treating mild hypothermia', ['put heat packs in the armpits'], ['warm the arms', 'rub the legs'])
    no('seamanship', 'When the wind is increasing, name one of the two signs', ['heavy lee helm'], ['strong weather helm'])
    no('anchoring', 'You’re staying at anchor overnight', ['white masthead light'], ['white all round light', 'white 360 light', 'white anchor light'])
    no('weather', 'What is advection fog and how is it caused', ['warm ground cools on a clear night'], ['warm moist air moving over a cold surface', 'warm air passing over cold water'])
    no('cold', 'Name one sign or symptom of cold-water shock', ['holding your breath'], ['shortness of breath', 'fast breathing', 'gasping'])
  })
  it('parses compound number words and keeps the sign', () => {
    expect(parseNumber('one and a half')).toBe(1.5)
    expect(parseNumber('twenty-five')).toBe(25)
    expect(parseNumber('two and a half')).toBe(2.5)
    expect(parseNumber('-½')).toBe(-0.5)
    expect(parseNumber('−1½')).toBe(-1.5)
    expect(parseNumber('three')).toBe(3)
    expect(gradeNumeric({ value: 1, tol: 0.1 }, 'one and a half')).toBe(false)
  })
  it('order constraints: vent before bulb, tiller centred after the jib crosses', () => {
    const o = (id: string, start: string) => find(id, start) as Order
    const pre = o('power', 'Put the pre-start checks in order.')
    const bad = [pre.items[0], pre.items[2], pre.items[3], pre.items[1], pre.items[4]]
    expect(gradeOrder(pre.items, bad, pre.requires)).toBe(false)
    const tack = o('sailing', 'Put the steps of a tack in order.')
    const t = tack.items
    expect(gradeOrder(t, [t[0], t[1], t[2], t[5], t[3], t[4], t[6]], tack.requires)).toBe(false)
    expect(gradeOrder(t, [t[0], t[1], t[2], t[3], t[5], t[4], t[6]], tack.requires)).toBe(true)
  })
  it('aliases: storm jib is not a working jib; in irons is not head to wind', () => {
    expect(gradeText(['Working jib'], 'storm jib')).toBe(false)
    expect(gradeText(['Jib'], 'storm jib')).toBe(true)
    expect(gradeText(['In irons'], 'head to wind')).toBe(true)
    expect(gradeFill(fillOf('undersail', 'Which way should the boat point when you hoist sails'), 'in irons')).toBe(false)
    expect(gradeFill(fillOf('undersail', 'Which way should the boat point when you hoist sails'), 'head to wind')).toBe(true)
  })
})

describe('select-all (#371)', () => {
  it('credit is right picks minus wrong picks, over the right answers, never below 0', () => {
    expect(multiCredit([0, 1, 2], [0, 1, 2])).toBe(1)
    expect(multiCredit([0, 1, 2], [0, 1])).toBeCloseTo(2 / 3)
    expect(multiCredit([0, 1, 2], [0, 1, 2, 3])).toBeCloseTo(2 / 3)
    expect(multiCredit([0, 1, 2], [0, 3])).toBe(0)
    expect(multiCredit([0, 1, 2], [3, 4])).toBe(0)
    expect(multiCredit([0, 1], [])).toBe(0)
  })
  it('stays all-or-nothing for "correct", and the marks add up from the credit', () => {
    const q: Question = { kind: 'multi', prompt: 'x', options: ['a', 'b', 'c', 'd', 'e'], answers: [0, 1, 2] }
    expect(gradeMulti(q.answers, [0, 1])).toBe(false)
    expect(earnedMarks(q, { correct: false, credit: multiCredit(q.answers, [0, 1]) })).toBeCloseTo(2 / 3)
    expect(earnedMarks(q, { correct: true, credit: 1 })).toBe(1)
    expect(earnedMarks(q, { correct: false })).toBe(0)
  })
  it('the tides item says to select all that apply', () => {
    expect(find('tides', 'Which of the 20 July 2021 slack waters').prompt).toMatch(/Select all that apply/)
  })
})

describe('order items with independent steps (#370)', () => {
  const steps = ['a', 'b', 'c', 'd']
  it('without constraints only the listed order is right', () => {
    expect(gradeOrder(steps, ['a', 'b', 'c', 'd'])).toBe(true)
    expect(gradeOrder(steps, ['b', 'a', 'c', 'd'])).toBe(false)
  })
  it('with constraints, any order that keeps them is right', () => {
    const requires: [number, number][] = [[0, 2], [1, 2], [2, 3]]
    expect(gradeOrder(steps, ['a', 'b', 'c', 'd'], requires)).toBe(true)
    expect(gradeOrder(steps, ['b', 'a', 'c', 'd'], requires)).toBe(true)
    expect(gradeOrder(steps, ['a', 'c', 'b', 'd'], requires)).toBe(false)
    expect(gradeOrder(steps, ['d', 'c', 'b', 'a'], requires)).toBe(false)
    expect(gradeOrder(steps, ['a', 'a', 'c', 'd'], requires)).toBe(false)
    expect(gradeOrder(steps, ['a', 'b', 'c'], requires)).toBe(false)
    expect(orderRowsOk(steps, ['b', 'a', 'c', 'd'], requires)).toEqual([true, true, true, true])
    expect(orderRowsOk(steps, ['a', 'c', 'b', 'd'], requires)).toEqual([true, false, false, true])
  })
  it('the checklist items in the bank accept their valid alternative orders only', () => {
    const o = (id: string, start: string) => {
      const q = find(id, start)
      if (q.kind !== 'order') throw new Error('not an order')
      return q as Order
    }
    const pre = o('power', 'Put the pre-start checks in order.')
    const swapped = [...pre.items]
    ;[swapped[0], swapped[4]] = [swapped[4], swapped[0]]
    expect(gradeOrder(pre.items, swapped, pre.requires)).toBe(true)
    // the bulb cannot be squeezed before the line is connected
    const bad = [...pre.items]
    ;[bad[2], bad[3]] = [bad[3], bad[2]]
    expect(gradeOrder(pre.items, bad, pre.requires)).toBe(false)
    const flooded = o('power', 'Put the steps for clearing a flooded engine')
    expect(gradeOrder(flooded.items, [flooded.items[3], flooded.items[2], flooded.items[1], flooded.items[0], ...flooded.items.slice(4)], flooded.requires)).toBe(true)
    expect(gradeOrder(flooded.items, [...flooded.items.slice(1, 5), flooded.items[0], ...flooded.items.slice(5)], flooded.requires)).toBe(false)
    const reduce = o('seamanship', 'The wind keeps building')
    expect(gradeOrder(reduce.items, [reduce.items[0], reduce.items[2], reduce.items[1], ...reduce.items.slice(3)], reduce.requires)).toBe(true)
    expect(gradeOrder(reduce.items, [reduce.items[1], reduce.items[0], ...reduce.items.slice(2)], reduce.requires)).toBe(false)
  })
})

describe('match undersail 17 (#365)', () => {
  it('no right-hand answer reads as another pair’s', () => {
    const q = find('undersail', 'Match each change of course to the sail adjustment')
    if (q.kind !== 'match') throw new Error('not a match')
    const rights = q.pairs.map(p => p[1])
    expect(rights.filter(r => /^Harden/.test(r))).toHaveLength(1)
    expect(rights.filter(r => /^Ease the sheets/.test(r))).toHaveLength(1)
    expect(rights.filter(r => /^Trim in a little/.test(r))).toHaveLength(1)
    expect(rights.filter(r => /^Ease a little/.test(r))).toHaveLength(1)
    // each right says how far, so the heavy and light adjustments cannot be swapped by reading it
    expect(q.pairs[0][1]).toMatch(/right in/)
    expect(q.pairs[2][1]).toMatch(/bit too far out/)
  })
})
