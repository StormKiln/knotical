import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { answerText, gradeFill } from '../quiz/grade'
import { resolve } from '../quiz/helpers'
import type { Question } from '../quiz/types'
import { avoidingAction, CLEAR, closest } from '../visuals/avoid'
import { TopBoat } from '../visuals/TopBoat'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DOCK_LINES } from '../visuals/DockLines'
import { visible } from '../visuals/NavLights'
import { norm, tackOf, twa } from '../visuals/sailing'
import { VARIANT_KINDS, nightCase, rotateScenario, variantCase, windyCase, type WindSide } from '../visuals/rowVariants'
import { chartScaleQ, coldPhaseQ, dockLineQ, flareQ, fogSignalQ, lengthBandQ, lightArcQ, propWalkQ, runTackQ, soundingQ, telltaleFollowQ, telltaleQ, tideChangeQ } from './generatorsQ'
import { afloatQ, fireClassQ, pointActionQ } from './extraDepth'
import { byTheLeeQ, cardinalQ, forecastPlanQ, incidentFactorQ, maydayNextQ, prelimNextQ, radioCallQ, reboardQ, safetyRuleQ, winchFaultQ } from './extraThin'
import { extraItems } from './extras'
import { rowNightQ, rowRuleQ, rowTypesQ, rowWhoQ } from './rowQ'

/** what a student sees of one draw: the prompt, the keyed answer and the picture (not the option order) */
const shape = (q: Question) => JSON.stringify([q.prompt, answerText(q), q.visual])
const distinct = (gen: () => Question, n = 300) => new Set(Array.from({ length: n }, () => shape(resolve(gen)))).size

describe('generators give a student more than a coin flip (#366)', () => {
  it('every generator in the bank has at least 2 distinct outputs, and none is registered twice with a tiny output set', () => {
    for (const s of SECTIONS) {
      const idSets: string[] = []
      s.bank.items.forEach((it, i) => {
        if (typeof it !== 'function') return
        const qs = Array.from({ length: 40 }, () => resolve(it))
        expect(new Set(qs.map(shape)).size, `${s.id}#${i}: ${qs[0].prompt.slice(0, 60)}`).toBeGreaterThanOrEqual(s.id === 'knots' ? 1 : 2) // a knot whose use names the knot can only be asked with the name hidden: one wording
        // two registrations of one generator that can only ask 2 or 3 distinct questions is the same item twice
        const shapes = [...new Set(qs.map(shape))].sort()
        if (shapes.length <= 3) idSets.push(shapes.join('|'))
      })
      expect(new Set(idSets).size, `${s.id}: a small generator is registered more than once`).toBe(idSets.length)
    }
  }, 120_000)

  const floors: [string, () => Question, number][] = [
    ['runTackQ', runTackQ, 12],
    ['telltaleQ', telltaleQ, 6],
    ['telltaleFollowQ', telltaleFollowQ, 4],
    ['propWalkQ', propWalkQ, 6],
    ['tideChangeQ', tideChangeQ, 10],
    ['lengthBandQ', lengthBandQ, 12],
    ['flareQ', flareQ, 10],
    ['lightArcQ', lightArcQ, 8],
    ['chartScaleQ', chartScaleQ, 30],
    ['soundingQ', soundingQ, 30],
    ['coldPhaseQ', coldPhaseQ, 12],
    ['fogSignalQ', fogSignalQ, 12],
    ['rowRuleQ', rowRuleQ, 40],
    ['rowTypesQ', rowTypesQ, 40],
    ['rowNightQ', rowNightQ, 8],
    ['incidentFactorQ', incidentFactorQ, 10],
    ['prelimNextQ', prelimNextQ, 8],
    ['winchFaultQ', winchFaultQ, 5],
    ['reboardQ', reboardQ, 4],
    ['byTheLeeQ', byTheLeeQ, 6],
    ['cardinalQ', cardinalQ, 12],
    ['radioCallQ', radioCallQ, 8],
    ['maydayNextQ', maydayNextQ, 8],
    ['safetyRuleQ', safetyRuleQ, 10],
    ['forecastPlanQ', forecastPlanQ, 6],
    ['afloatQ', afloatQ, 12],
    ['pointActionQ', pointActionQ, 8],
    ['fireClassQ', fireClassQ, 8],
    ['head-on', rowWhoQ('headonMix', 'named'), 40],
    ...DOCK_LINES.map((l): [string, () => Question, number] => [`dock line ${l.id}`, dockLineQ(l.id), 3]),
  ]
  for (const [name, gen, floor] of floors) it(`${name} yields at least ${floor} distinct outputs`, () => expect(distinct(gen)).toBeGreaterThanOrEqual(floor))

  it('head-on varies the key: both to starboard, the power boat, or the port-tack boat', () => {
    const answers = new Set(Array.from({ length: 300 }, () => answerText(resolve(rowWhoQ('headonMix', 'named')))))
    expect(answers.has('Both alter course to starboard')).toBe(true)
    expect(answers.size).toBeGreaterThanOrEqual(3)
  })
})

describe('right-of-way scenes follow the Collision Regulations (#372)', () => {
  const unrotated = (c: ReturnType<typeof windyCase>) => c.scenario.boats.map(b => ({ ...b, heading: norm(b.heading - (c.scenario.wind ?? 0)) }))

  it('draws the wind from all four sides and states the side in the prompt', () => {
    const sides = new Set<number>()
    for (let i = 0; i < 300; i++) {
      const c = windyCase('opposite')
      sides.add(c.side)
      expect(c.scenario.wind ?? 0).toBe(c.side)
      const q = rowWhoQ('opposite', 'named')()
      expect(q.prompt).toMatch(/wind blows from the (top|right|bottom|left) of the picture/)
    }
    expect([...sides].sort((a, b) => a - b)).toEqual([0, 90, 180, 270])
  })

  it('rotating a scene turns every boat and keeps the tacks', () => {
    for (const side of [90, 180, 270] as WindSide[]) {
      const c = variantCase('opposite')
      const r = rotateScenario(c.scenario, side)
      r.boats.forEach((b, i) => {
        expect(norm(b.heading - c.scenario.boats[i].heading)).toBeCloseTo(side % 360)
        expect(tackOf(norm(b.heading - side))).toBe(tackOf(c.scenario.boats[i].heading))
      })
    }
  })

  it('keeps every boat inside the picture', () => {
    for (let i = 0; i < 400; i++)
      for (const b of windyCase().scenario.boats) {
        expect(b.x).toBeGreaterThan(5)
        expect(b.x).toBeLessThan(395)
        expect(b.y).toBeGreaterThan(5)
        expect(b.y).toBeLessThan(305)
      }
  })

  it('every sailboat is on a heading it can sail, and each answer matches the rule', () => {
    for (let i = 0; i < 600; i++) {
      const kind = VARIANT_KINDS[i % VARIANT_KINDS.length]
      const c = windyCase(kind)
      const boats = unrotated(c)
      for (const b of boats.filter(x => x.type === 'sail')) expect(twa(b.heading), `${kind} ${b.label}`).toBeGreaterThanOrEqual(45)
      const [a, b] = boats
      const gw = c.answer === 'both' ? null : boats.find(x => x.label === c.answer)!
      const so = gw ? boats.find(x => x !== gw)! : null
      if (c.rule === 12 && gw && so && gw.type === 'sail' && so.type === 'sail' && kind !== 'same') expect(tackOf(gw.heading), `${kind}: port tack gives way`).toBe('port')
      if (kind === 'headonMix' && c.rule === 18) {
        expect(gw!.type).toBe('power')
        expect(so!.type).toBe('sail')
      }
      if (kind === 'fishing' || kind === 'nuc' || kind === 'ram') {
        expect(so!.tag, kind).toBeTruthy()
        expect(gw!.tag).toBeUndefined()
        expect(c.rule).toBe(18)
      }
      if (kind === 'motoring') expect([a, b].some(x => x.tag === 'Sailboat, motoring')).toBe(true)
      if (kind === 'headonMix' && c.answer === 'both') expect(c.rule).toBe(14)
    }
  })

  it('the plain stem names no encounter', () => {
    for (const k of VARIANT_KINDS) expect(variantCase(k).plain, k).not.toMatch(/head-on|crossing|overtak|same tack|opposite|fishing|not under command|motoring/i)
    let plain = 0
    for (let i = 0; i < 200; i++) if (!/head-on|crossing|overtak|same tack|opposite tack|fishing|not under command|restricted|motoring/i.test(rowWhoQ(undefined, 'either')().prompt.replace(/ The wind.*$/, ''))) plain++
    expect(plain).toBeGreaterThan(40)
  })

  it('the avoiding action plays for every drawn scene, with the wind from any side (#379)', () => {
    for (let i = 0; i < 200; i++) {
      const q = rowWhoQ(VARIANT_KINDS[i % VARIANT_KINDS.length])()
      expect(q.visual?.type).toBe('row')
      const v = q.visual as Extract<NonNullable<Question['visual']>, { type: 'row' }>
      expect(v.avoid).toBeTruthy()
      const a = avoidingAction({ kind: v.avoid!.kind, answer: v.avoid!.answer, scenario: v.scenario })
      expect(a.movers.length).toBeGreaterThan(0)
      // every boat's track starts where the boat is drawn
      for (const b of v.scenario.boats) expect(Math.hypot(a.tracks[b.label][0].x - b.x, a.tracks[b.label][0].y - b.y), `${v.avoid!.kind} ${b.label}`).toBeLessThan(1)
    }
  })

  it('the drawn boom is on the leeward side for every kind and every wind side (#372)', () => {
    const boomOf = (h: number, wind: number) => {
      const html = renderToStaticMarkup(createElement('svg', null, createElement(TopBoat, { heading: h, wind })))
      return html.match(/<g transform="translate\(0 -6\) rotate\((-?[\d.]+)\)"/)?.[1]
    }
    for (let i = 0; i < 600; i++) {
      const c = windyCase(VARIANT_KINDS[i % VARIANT_KINDS.length])
      const wind = c.scenario.wind ?? 0
      for (const b of c.scenario.boats.filter(x => x.type === 'sail')) {
        // the same boat in the wind-from-the-top frame, drawn with no wind turn
        expect(boomOf(b.heading, wind), `${c.kind} wind ${wind}`).toBe(boomOf(norm(b.heading - wind), 0))
        // and that frame's boom is to leeward: rotate(-boomRot) with boomRot = side * angle, side -1 on starboard tack
        const up = norm(b.heading - wind)
        const rot = +boomOf(b.heading, wind)!
        if (tackOf(up) === 'starboard') expect(rot, 'starboard tack: boom to port').toBeGreaterThan(0)
        if (tackOf(up) === 'port') expect(rot, 'port tack: boom to starboard').toBeLessThan(0)
      }
    }
  })

  it('the avoiding action keeps the boats at least CLEAR apart for every kind (#372)', () => {
    for (let i = 0; i < 600; i++) {
      const q = rowWhoQ(VARIANT_KINDS[i % VARIANT_KINDS.length])()
      const v = q.visual as Extract<NonNullable<Question['visual']>, { type: 'row' }>
      const a = avoidingAction({ kind: v.avoid!.kind, answer: v.avoid!.answer, scenario: v.scenario })
      const [x, y] = Object.values(a.tracks)
      expect(closest(x, y).d, `${VARIANT_KINDS[i % VARIANT_KINDS.length]}`).toBeGreaterThanOrEqual(/^(headon|headonMix)$/.test(VARIANT_KINDS[i % VARIANT_KINDS.length]) ? CLEAR - 1 : 60)
    }
  })

  it('two power-driven vessels meeting head-on has its own slot in the lesson (#372)', () => {
    const items = SECTIONS.find(s => s.id === 'rules')!.bank.items.filter(i => typeof i === 'function')
    const heads = items.filter(i => Array.from({ length: 12 }, () => resolve(i)).every(q => q.prompt.startsWith('Two power-driven vessels are meeting head-on')))
    expect(heads.length).toBeGreaterThanOrEqual(1)
  })

  it('the night cases show lights that match the answer', () => {
    const keys = new Set<string>()
    for (let i = 0; i < 600; i++) {
      const n = nightCase()
      keys.add(n.key)
      expect(n.explain).toBeTruthy()
      expect(new Set([n.answer, ...n.wrong]).size).toBe(n.wrong.length + 1)
      if (n.key === 'night:cross-red') {
        expect(visible('red', n.aspect!) && !visible('green', n.aspect!) && visible('masthead', n.aspect!)).toBe(true)
        expect(n.answer).toMatch(/^Give way/)
      }
      if (n.key === 'night:cross-green') {
        expect(visible('green', n.aspect!) && !visible('red', n.aspect!)).toBe(true)
        expect(n.answer).toMatch(/^Stand on/)
      }
      if (n.key === 'night:power-gives-way') {
        expect(n.vessel).toBe('sail')
        expect(n.you).toBe('power')
        expect(n.answer).toMatch(/^Give way/)
      }
      if (n.key === 'night:sail-stands-on') {
        expect(n.vessel).toBe('power')
        expect(n.you).toBe('sail')
        expect(n.answer).toMatch(/^Stand on/)
      }
      if (n.key.startsWith('night:head-on')) expect(visible('red', n.aspect!) && visible('green', n.aspect!)).toBe(true)
      if (n.key === 'night:overtaking') {
        expect(visible('stern', n.aspect!) && !visible('red', n.aspect!) && !visible('green', n.aspect!) && !visible('masthead', n.aspect!)).toBe(true)
        expect(n.answer).toMatch(/^Give way/)
      }
    }
    expect(keys.size).toBeGreaterThanOrEqual(6)
    expect(new Set(Array.from({ length: 200 }, () => nightCase('specials').answer)).size).toBeGreaterThanOrEqual(4)
  })
})

describe('numeric generators key the right numbers (#377)', () => {
  const draws = <T extends Question>(gen: () => T, n = 300) => Array.from({ length: n }, () => resolve(gen))

  it('equipment by length changes at 9 m', () => {
    for (const q of draws(lengthBandQ)) {
      const m = +(q.prompt.match(/A ([\d.]+) m sailboat/)?.[1] ?? NaN)
      expect(m).toBeGreaterThan(0)
      const big = m > 9
      if (q.kind === 'fill' && /least number of flares/.test(q.prompt)) expect(q.numeric!.value).toBe(big ? 12 : 6)
      if (q.kind === 'fill' && /At most how many/.test(q.prompt)) expect(q.numeric!.value).toBe(big ? 6 : 2)
      if (q.kind === 'fill' && /rode/.test(q.prompt)) expect(q.numeric!.value).toBe(big ? 30 : 15)
      if (q.kind === 'mcq' && /fire extinguisher/.test(q.prompt)) expect(answerText(q)).toBe(big ? 'One 10BC' : 'One 5BC')
      if (q.kind === 'mcq' && /rescue gear/.test(q.prompt)) {
        const both = /carries both/.test(q.prompt)
        expect(answerText(q).startsWith('Yes')).toBe(big ? both : true)
      }
    }
  })

  it('chart scale and soundings do the arithmetic', () => {
    for (const q of draws(chartScaleQ)) {
      const [, sc, cm] = q.prompt.match(/1:([\d ]+) chart, (\d+) cm/) ?? []
      if (sc && q.kind === 'fill') expect(q.numeric!.value).toBe((+cm * +sc.replace(/ /g, '')) / 100)
    }
    for (const q of draws(soundingQ)) {
      if (q.kind !== 'fill') continue
      const SUB = '₀₁₂₃₄₅₆₇₈₉'
      const m = q.prompt.match(/printed (\d)([₀-₉])/)!
      const small = SUB.indexOf(m[2])
      expect(q.numeric!.value).toBeCloseTo(/fathoms/.test(q.prompt) ? +m[1] * 6 + small : +m[1] + small / 10)
    }
    expect(gradeFill({ kind: 'fill', prompt: '', numeric: { value: 22, tol: 0 } }, '22 ft')).toBe(true)
  })

  it('cold-water stages follow 1-10-1', () => {
    for (const q of draws(coldPhaseQ)) {
      const t = q.prompt.match(/(\d+) (seconds|minutes)/)!
      const min = t[2] === 'seconds' ? +t[1] / 60 : +t[1]
      const a = answerText(q)
      if (min < 1) expect(a).toMatch(/shock|breathing/i)
      else if (min < 10) expect(a).toMatch(/window|Use it now/)
      else if (min < 60) expect(a).toMatch(/incapacitation has set in|Don’t swim/)
      else expect(a).toMatch(/Severe hypothermia|past the hour mark/)
    }
  })

  it('fog signals follow Rule 35', () => {
    for (const q of draws(fogSignalQ)) {
      if (/making way through the water/.test(q.prompt) && q.kind === 'mcq') expect(answerText(q)).toBe('One prolonged blast')
      if (/underway but stopped/.test(q.prompt) && q.kind === 'mcq') expect(answerText(q)).toBe('Two prolonged blasts in succession')
      if (/sailing vessel underway/.test(q.prompt) && q.kind === 'mcq') expect(answerText(q)).toBe('One prolonged blast followed by two short')
      if (/at anchor/.test(q.prompt) && q.kind === 'fill') expect(q.numeric!.value).toBe(1)
      if (q.kind === 'fill' && !/at anchor/.test(q.prompt)) expect(q.numeric!.value).toBe(2)
    }
  })

  it('light arcs add up to the full circle', () => {
    for (const q of draws(lightArcQ)) if (q.kind === 'fill' && /together cover/.test(q.prompt)) expect(q.numeric!.value).toBe(112.5 + 112.5 + 135)
  })

  it('run, tack and boom agree', () => {
    for (const q of draws(runTackQ)) {
      if (q.kind !== 'mcq') continue
      const boom = q.prompt.match(/boom out to (\w+)/)?.[1]
      if (boom) expect(answerText(q)).toBe(boom === 'port' ? 'Starboard tack' : 'Port tack')
      const tack = q.prompt.match(/on (port|starboard) tack/)?.[1]
      if (tack) expect(answerText(q)).toBe(`The ${tack === 'port' ? 'starboard' : 'port'} side`)
    }
  })
})

describe('the course’s disagreements are not asked about (#391)', () => {
  it('no new item depends on the claw in weed or the plough in sand', () => {
    const bad = (q: Question) => {
      const t = JSON.stringify([q.prompt, q.kind === 'mcq' ? q.options[q.answer] : answerText(q)])
      return (/claw|bruce/i.test(t) && /weed/i.test(t)) || (/plough|cqr|delta/i.test(t) && /\bsand\b/i.test(t))
    }
    for (const it of extraItems()) for (let i = 0; i < (typeof it === 'function' ? 80 : 1); i++) expect(bad(resolve(it)), resolve(it).prompt).toBe(false)
  })
})
