import { beforeEach, describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { bodyPinsPlaced, directionPinsFit, labelBody, labelBoat, labelDeck, labelDirections, labelAnchors, labelDock, labelFlares, labelKit, labelPfds, labelLights, labelNotice, labelPlate, labelPoints, labelRig, labelRigFront, labelSail, labelSky, labelSymbols, labelWind } from './labels'
import { SCENE } from '../visuals/windGeometry'
import { EXAM_LABEL_MARKS, buildExam, buildLessonCheck, isLabelItem, resolve, pickExamLabel } from './helpers'
import { LABEL_PASS, answerText, earnedMarks, gradeLabel, isPerfect, labelPassed, marksOf } from './grade'
import { questionIdIn } from './itemId'
import { problems } from '../test/validate'
import { BOAT_BOUNDS, BODY_BOUNDS, DECK_BOUNDS, LIGHTS_LABEL_BOUNDS, RIG_FRONT_BOUNDS, choosePins, clash, fits, headOf } from '../visuals/labelPins'
import { DECK_PARTS, PARTS, RIG_FRONT_PARTS } from '../content/parts'
import { seedRandom } from '../test/seed'
import type { Label } from './types'
import { NOTICE_PARTS } from '../visuals/CapacityPlate'
import { SKY_BOUNDS } from '../visuals/labelPins'
import { SKY_LAYOUT } from '../visuals/CloudAtlas'
import { CLOUDS, type CloudId } from '../content/clouds'

beforeEach(() => {
  seedRandom()
})

const gens = { boat: labelBoat, sail: labelSail, rig: labelRig, symbols: labelSymbols, points: labelPoints, dock: labelDock, directions: labelDirections, wind: labelWind, deck: labelDeck, rigfront: labelRigFront, kit: labelKit, plate: labelPlate, notice: labelNotice, lights: labelLights, body: labelBody, sky: labelSky, flares: labelFlares, anchors: labelAnchors, pfds: labelPfds }

/** The fewest pins a draw may ask (#369); the diagrams not listed ask 8 or more (rig and rigfront always ask their whole set). */
const MIN_PINS: Record<string, number> = { lights: 3, wind: 3, notice: 3, points: 4, directions: 4, plate: 4, body: 4, dock: 4, kit: 5, sky: 5, flares: 3, anchors: 4, pfds: 3 }

describe('label generators', () => {
  for (const [name, gen] of Object.entries(gens)) {
    it(`${name}: pins, word bank and answers are sound across many draws`, () => {
      for (let i = 0; i < 150; i++) {
        const q = (gen as () => Label)()
        expect(problems(q), name).toEqual([])
        expect(q.pins.length).toBeGreaterThanOrEqual(MIN_PINS[name] ?? 8)
        expect(q.pins.length).toBeLessThanOrEqual(12)
        const extras = q.bank.length - q.pins.length
        expect(extras).toBeGreaterThanOrEqual(3)
        expect(extras).toBeLessThanOrEqual(4)
      }
    })
  }

  it('boat and sail pins never overlap each other and stay inside the diagram', () => {
    for (let i = 0; i < 150; i++) {
      for (const q of [labelBoat(), labelSail()]) {
        const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
        placed.forEach((a, j) => {
          expect(fits(a, a.dir, BOAT_BOUNDS)).toBe(true)
          for (const b of placed.slice(j + 1)) expect(clash(a, b), `${q.diagram}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false)
        })
      }
    }
  })

  it('wind pins never overlap each other and stay inside the picture', () => {
    const bounds = { x0: 0, y0: 0, x1: SCENE.w, y1: SCENE.h }
    const placed = labelWind(true).pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
    placed.forEach((a, j) => {
      expect(fits(a, a.dir, bounds), JSON.stringify(a)).toBe(true)
      for (const b of placed.slice(j + 1)) expect(clash(a, b), `${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false)
    })
  })

  it('boat pins sit where the part is, and sail pins are only sail parts', () => {
    for (let i = 0; i < 40; i++) {
      for (const p of labelBoat().pins) {
        const part = PARTS.find(x => x.id === p.id)!
        expect([p.x, p.y]).toEqual([part.x, part.y])
      }
      for (const p of labelSail().pins) expect(PARTS.find(x => x.id === p.id)!.group).toBe('sail')
    }
  })

  it('rig: always the deck’s eight structures, all placed, on the parts they name', () => {
    for (let i = 0; i < 150; i++) {
      const q = labelRig()
      expect(q.pins.map(p => p.id).sort()).toEqual(['boom', 'chainplate', 'gooseneck', 'mast', 'outhaul', 'standingrigging', 'toppinglift', 'vang'])
      const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
      placed.forEach((a, j) => {
        expect(fits(a, a.dir, BOAT_BOUNDS)).toBe(true)
        for (const b of placed.slice(j + 1)) expect(clash(a, b)).toBe(false)
      })
      const stay = q.pins.find(p => p.id === 'standingrigging')!
      const fore = PARTS.find(p => p.id === 'forestay')!
      expect([stay.x, stay.y]).toEqual([fore.x, fore.y])
      expect(gradeLabel(q, q.pins.map(p => (p.id === 'standingrigging' ? 'standing rigging' : p.accept[0]))).credit).toBe(1)
    }
  })

  it('directions: the deck’s six positions, pins inside the picture and apart, in-water and on-board names never swapped (#101)', () => {
    expect(directionPinsFit()).toBe(true)
    const q = labelDirections(true)
    expect(q.pins.map(p => p.id).sort()).toEqual(['abeam', 'aft', 'ahead', 'amidships', 'astern', 'forward'])
    const pin = (id: string) => q.pins.findIndex(p => p.id === id)
    const typed = q.pins.map(p => p.accept[0])
    expect(gradeLabel(q, typed).credit).toBe(1)
    const swapped = [...typed]
    swapped[pin('ahead')] = 'forward'
    swapped[pin('forward')] = 'ahead'
    expect(gradeLabel(q, swapped).got).toBe(4)
  })

  it('deck and bow-on rig pins stay inside their own diagrams, apart, on their parts, and the deck always has the six areas', () => {
    for (let i = 0; i < 150; i++) {
      for (const [q, parts, bounds] of [
        [labelDeck(), DECK_PARTS, DECK_BOUNDS],
        [labelRigFront(), RIG_FRONT_PARTS, RIG_FRONT_BOUNDS],
      ] as const) {
        const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
        placed.forEach((a, j) => {
          expect(fits(a, a.dir, bounds), q.diagram).toBe(true)
          for (const b of placed.slice(j + 1)) expect(clash(a, b), q.diagram).toBe(false)
        })
        for (const p of q.pins) expect([p.x, p.y]).toEqual((({ x, y }) => [x, y])(parts.find(x => x.id === p.id)!))
        if (q.diagram === 'deck') for (const id of ['foredeck', 'cabin', 'hatch', 'cockpit', 'lazarette', 'transom']) expect(q.pins.some(p => p.id === id), id).toBe(true)
        else expect(q.pins).toHaveLength(RIG_FRONT_PARTS.length)
      }
    }
  })

  it('a pin head hangs clear of its own tip, above or below', () => {
    const p = labelBoat().pins[0]
    expect(Math.abs(headOf({ x: p.x!, y: p.y!, dir: p.dir! }).y - p.y!)).toBeGreaterThan(20)
  })

  it('choosePins returns fewer pins only when the diagram cannot hold them', () => {
    const crowded = Array.from({ length: 10 }, (_, i) => ({ x: 400 + i, y: 300 }))
    expect(choosePins(crowded, 5, BOAT_BOUNDS).length).toBe(1)
  })

  it('word-bank extras are never an accepted answer and are not repeated', () => {
    for (const gen of Object.values(gens))
      for (let i = 0; i < 60; i++) {
        const q = gen()
        expect(new Set(q.bank.map(w => w.toLowerCase())).size).toBe(q.bank.length)
        for (const w of q.bank.filter(w => !q.pins.some(p => p.accept[0] === w))) expect(gradeLabel(q, q.pins.map(() => w)).got).toBe(0)
      }
  })

  it('numbers the pins in a different order each time', () => {
    const orders = new Set(Array.from({ length: 12 }, () => labelPoints(true).pins.map(p => p.id).join()))
    expect(orders.size).toBeGreaterThan(3)
  })

  it('gives each diagram one stable history key', () => {
    for (const [name, gen] of Object.entries(gens)) {
      const ids = new Set(Array.from({ length: 30 }, () => questionIdIn('parts', resolve(gen))))
      expect(ids.size, name).toBe(1)
    }
  })
})

describe('gradeLabel', () => {
  const q: Pick<Label, 'pins'> = {
    pins: [
      { id: 'a', accept: ['Boom vang', 'vang'] },
      { id: 'b', accept: ['Sheets', 'sheet'] },
      { id: 'c', accept: ['Tack'] },
      { id: 'd', accept: ['Jiffy (slab) reefing', 'jiffy', 'slab reefing'] },
      { id: 'e', accept: ['Sécurité'] },
    ],
  }
  it('marks each pin on its own and reports per-pin feedback', () => {
    const g = gradeLabel(q, ['vang', 'sheet', 'clew', '', 'securite'])
    expect(g.right).toEqual([true, true, false, false, true])
    expect(g.got).toBe(3)
    expect(g.credit).toBeCloseTo(0.6)
  })
  it('accepts aliases, plurals, case, spacing, hyphens and diacritics', () => {
    expect(gradeLabel(q, ['BOOM  VANG', 'Sheets', 'the tack', 'slab reefing', 'Sécurité']).credit).toBe(1)
    expect(gradeLabel(q, ['boomvang', 'sheet.', 'Tack', 'jiffy', 'securite']).credit).toBe(1)
  })
  it('counts a missing answer as wrong, never as an error', () => {
    expect(gradeLabel(q, []).credit).toBe(0)
  })
  it('does not accept another pin’s name', () => {
    expect(gradeLabel(q, ['sheets', 'vang', 'tack', 'tack', 'tack']).right).toEqual([false, false, true, false, false])
  })
  it('maps partial credit to a pass, marks and review', () => {
    expect(labelPassed(LABEL_PASS)).toBe(true)
    expect(labelPassed(0.79)).toBe(false)
    const lq: Label = { ...labelPoints(true), marks: 5 }
    expect(marksOf(lq)).toBe(5)
    expect(earnedMarks(lq, { correct: false, credit: 0.5 })).toBe(2.5)
    expect(earnedMarks({ ...lq, marks: undefined }, { correct: true, credit: 1 })).toBe(1)
    expect(earnedMarks({ kind: 'tf', prompt: 'p', answer: true }, { correct: true })).toBe(1)
    expect(isPerfect({ correct: true, credit: 0.9 })).toBe(false)
    expect(isPerfect({ correct: true, credit: 1 })).toBe(true)
  })
  it('describes the answer pin by pin', () => {
    expect(answerText({ kind: 'label', prompt: 'p', diagram: 'boat', pins: q.pins, bank: [] })).toBe('1. Boom vang\n2. Sheets\n3. Tack\n4. Jiffy (slab) reefing\n5. Sécurité')
  })
})

describe('label questions in the course', () => {
  const labelItems = SECTIONS.flatMap(s => s.bank.items.filter(isLabelItem).map(item => ({ s, item })))
  it('every diagram is in a bank, tagged with a lesson that exists', () => {
    expect(labelItems.map(x => (resolve(x.item) as Label).diagram).sort()).toEqual(['anchors', 'boat', 'body', 'deck', 'directions', 'dock', 'flares', 'furler', 'kit', 'lights', 'notice', 'pfds', 'plate', 'points', 'reef', 'rig', 'rigfront', 'sail', 'sailparts', 'sailplan', 'sheetlead', 'sky', 'symbols', 'wind'])
    for (const { s, item } of labelItems) {
      const q = resolve(item)
      expect(s.lessons.some(l => l.id === q.lesson), `${s.id}/${q.lesson}`).toBe(true)
      expect(q.explain).toBeTruthy()
    }
  })
  it('the lesson check leaves them out', () => {
    for (const { s, item } of labelItems) expect(buildLessonCheck(s.bank, resolve(item).lesson!, 10).some(q => q.kind === 'label')).toBe(false)
  })
  const banks = SECTIONS.map(s => s.bank)
  it.each([40, 60])('a %i-question exam has exactly one, worth a mark a pin', { timeout: 60_000 }, n => {
    for (let i = 0; i < 6; i++) {
      const labels = buildExam(banks, n).filter((q): q is Label => q.kind === 'label')
      expect(labels).toHaveLength(1)
      // a mark a pin, and at least EXAM_LABEL_MARKS pins unless the diagram asks fewer (the wind and lights diagrams can ask 3, #369)
      expect(labels[0].marks).toBe(labels[0].pins.length)
      expect(labels[0].pins.length).toBeGreaterThanOrEqual(Math.min(EXAM_LABEL_MARKS, 3))
    }
  })
  it.each([20, 25, 33])('a %i-question exam has none', n => {
    for (let i = 0; i < 6; i++) expect(buildExam(banks, n).some(q => q.kind === 'label')).toBe(false)
  })
  it('every variant turns up in exams', () => {
    const seen = new Set<string>()
    // the picker decides which diagram an exam gets; full exams are too slow to build 300 of on CI
    for (let i = 0; i < 2000; i++) seen.add(pickExamLabel(banks)?.diagram ?? '')
    expect(seen).toEqual(new Set(['boat', 'sail', 'rig', 'symbols', 'points', 'dock', 'directions', 'wind', 'deck', 'rigfront', 'sailplan', 'furler', 'sheetlead', 'reef', 'sailparts', 'kit', 'flares', 'anchors', 'pfds', 'plate', 'notice', 'lights', 'body', 'sky']))
  })
})

describe('dock label', () => {
  it('accepts the deck spelling and the names with or without "line"', () => {
    const q = labelDock(true)
    const typed = (...w: string[]) => q.pins.map(p => (p.id.startsWith('breast') ? w[0] : p.id.endsWith('spring') ? w[1] : w[2]) ?? '')
    for (const w of [['breast line', 'spring line', 'fender'], ['Brest', 'Spring', 'Fenders'], ['brest line', 'spring lines', 'fender']]) expect(gradeLabel(q, typed(...w)).credit).toBe(1)
  })
})

describe('required kit and capacity plate labels (#155)', () => {
  it('kit: always the deck’s ten pictures, numbered afresh each time', () => {
    const orders = new Set<string>()
    for (let i = 0; i < 40; i++) {
      const q = labelKit(true)
      expect(q.key).toBe('label:kit')
      expect(q.pins.map(p => p.id).sort()).toEqual(['anchor', 'bailer', 'extinguisher', 'flares', 'flashlight', 'heaving', 'navlights', 'pfd', 'reboard', 'sound'])
      orders.add(q.pins.map(p => p.id).join())
    }
    expect(orders.size).toBeGreaterThan(1)
  })

  it('kit: accepts the issue’s aliases for each picture', () => {
    const q = labelKit(true)
    const say: Record<string, string[]> = {
      heaving: ['heaving line', 'throw line', 'lifebuoy', 'life ring'],
      reboard: ['reboarding device', 'boarding ladder', 're-boarding device'],
      anchor: ['manual propelling device', 'paddle', 'oar', 'anchor'],
      bailer: ['bailer', 'bucket', 'manual bilge pump'],
      sound: ['sound-signalling device', 'horn', 'whistle', 'sound signaling device'],
      pfd: ['PFD', 'lifejacket', 'life jacket'],
      navlights: ['navigation lights', 'nav lights'],
      flares: ['flares', 'flare'],
      flashlight: ['watertight flashlight', 'flashlight'],
      extinguisher: ['fire extinguisher', '5BC extinguisher'],
    }
    for (let k = 0; k < 4; k++) {
      const typed = q.pins.map(p => say[p.id][k % say[p.id].length])
      expect(gradeLabel(q, typed).credit, typed.join(' | ')).toBe(1)
    }
    // a word from one picture never scores on another
    const swapped = q.pins.map((_, i) => q.pins[(i + 1) % q.pins.length].accept[0])
    expect(gradeLabel(q, swapped).credit).toBe(0)
  })

  it('plate: six fixed pins, inside the drawing and clear of each other', () => {
    const bounds = { x0: 0, y0: 0, x1: 640, y1: 560 }
    const q = labelPlate(true)
    expect(q.key).toBe('label:plate')
    expect(q.pins.map(p => p.id).sort()).toEqual(['hin', 'load', 'notice', 'persons', 'plate', 'power'])
    const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
    placed.forEach((a, j) => {
      expect(fits(a, a.dir, bounds), JSON.stringify(a)).toBe(true)
      for (const b of placed.slice(j + 1)) expect(clash(a, b), `${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false)
    })
  })

  it('plate: the four regulation terms and the deck’s older wording are accepted', () => {
    const q = labelPlate(true)
    const say: Record<string, string> = { plate: 'capacity plate', persons: 'maximum number of persons', load: 'recommended gross load capacity', power: 'recommended safe limit of engine power', notice: 'conformity label', hin: 'HIN' }
    expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
    const short: Record<string, string> = { plate: 'capacity label', persons: 'number of persons', load: 'gross load', power: 'maximum engine power', notice: 'compliance notice', hin: 'hull identification number' }
    expect(gradeLabel(q, q.pins.map(p => short[p.id])).credit).toBe(1)
  })
})

describe('compliance notice (conformity label) label (#199)', () => {
  it('notice: the deck’s five items, pinned inside the drawing and clear of each other', () => {
    const bounds = { x0: 0, y0: 0, x1: 640, y1: 560 }
    const q = labelNotice(true)
    expect(q.key).toBe('label:notice')
    expect(q.diagram).toBe('notice')
    expect(q.pins.map(p => p.id).sort()).toEqual(['builder', 'mic', 'model', 'number', 'statement'])
    const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
    placed.forEach((a, j) => {
      expect(fits(a, a.dir, bounds), JSON.stringify(a)).toBe(true)
      for (const b of placed.slice(j + 1)) expect(clash(a, b), `${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false)
    })
  })

  it('notice: each pin tip sits inside the field it names', () => {
    for (const p of labelNotice(true).pins) {
      const [x, y, w, h] = NOTICE_PARTS.find(n => n.id === p.id)!.box
      expect(p.x! > x && p.x! < x + w && p.y! > y && p.y! < y + h, p.id).toBe(true)
    }
  })

  it('notice: the deck’s wording and today’s regulation wording are both accepted', () => {
    const q = labelNotice(true)
    for (const say of [
      { builder: 'name of manufacturer', mic: "manufacturer's identification code", model: 'model type or number', number: 'label number', statement: 'statement of compliance' },
      { builder: 'builder’s name', mic: 'MIC', model: 'model', number: 'label no.', statement: 'compliance statement' },
    ] as Record<string, string>[]) {
      expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit, JSON.stringify(say)).toBe(1)
    }
    // the hull serial number is a different number: never the label number
    expect(gradeLabel(q, q.pins.map(p => (p.id === 'number' ? 'hull serial number' : p.accept[0]))).got).toBe(4)
  })

  it('notice: the word bank never offers a near-miss that could be argued right', () => {
    for (let i = 0; i < 60; i++) {
      const q = labelNotice(true)
      const extras = q.bank.filter(w => !q.pins.some(p => p.accept[0] === w))
      expect(extras.length).toBeGreaterThanOrEqual(3)
      for (const w of extras) expect(['Pleasure craft licence number', 'Maximum number of persons', 'Hull serial number', 'Fuel tank capacity', 'Owner’s name']).toContain(w)
    }
  })
})

describe('navigation lights label (#171)', () => {
  it('four fixed pins, one per arc, inside the drawing and clear of each other', () => {
    const q = labelLights(true)
    expect(q.key).toBe('label:lights')
    expect(q.diagram).toBe('lights')
    expect(q.pins.map(p => p.id).sort()).toEqual(['masthead', 'port', 'starboard', 'stern'])
    const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
    placed.forEach((a, j) => {
      expect(fits(a, a.dir, LIGHTS_LABEL_BOUNDS), JSON.stringify(a)).toBe(true)
      for (const b of placed.slice(j + 1)) expect(clash(a, b)).toBe(false)
    })
  })
  it('each pin tip sits inside the arc it names', () => {
    const bearing = (x: number, y: number) => ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360
    const arc: Record<string, (b: number, r: number) => boolean> = {
      starboard: (b, r) => b > 0 && b < 112.5 && r < 122,
      port: (b, r) => b > 247.5 && r < 122,
      stern: (b, r) => b > 112.5 && b < 247.5 && r < 122,
      masthead: (b, r) => (b <= 112.5 || b >= 247.5) && r > 122 && r < 158,
    }
    for (const p of labelLights(true).pins) expect(arc[p.id](bearing(p.x!, p.y!), Math.hypot(p.x!, p.y!)), p.id).toBe(true)
  })
  it('accepts the usual names', () => {
    const q = labelLights(true)
    const say: Record<string, string> = { port: 'red sidelight', starboard: 'green side light', stern: 'stern light', masthead: 'steaming light' }
    expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
  })
})

describe('heat-loss body label (#176)', () => {
  it('body: six fixed pins, on the stage and clear of each other', () => {
    const q = labelBody(true)
    expect(q.key).toBe('label:body')
    expect(q.pins.map(p => p.id).sort()).toEqual(['armpits', 'arms', 'chest', 'groin', 'head', 'legs'])
    const placed = bodyPinsPlaced()
    placed.forEach((a, j) => {
      expect(fits(a, a.dir, BODY_BOUNDS), JSON.stringify(a)).toBe(true)
      for (const b of placed.slice(j + 1)) expect(clash(a, b), `${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false)
    })
  })

  it('body: the handout’s and the deck’s names for the heat-loss areas are accepted', () => {
    const q = labelBody(true)
    for (const say of [
      { head: 'head', armpits: 'armpits', chest: 'chest', groin: 'groin', arms: 'arms', legs: 'legs' },
      { head: 'head and neck', armpits: 'sides of the chest', chest: 'core', groin: 'crotch', arms: 'hands', legs: 'feet' },
      { head: 'Head', armpits: 'underarms', chest: 'torso', groin: 'groin area', arms: 'arms and hands', legs: 'legs and feet' },
    ] as Record<string, string>[]) {
      expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
    }
    // the chest is not the armpits, and the arms are not the armpits
    const mixed = q.pins.map(p => (p.id === 'armpits' ? 'chest' : p.id === 'chest' ? 'armpits' : p.accept[0]))
    expect(gradeLabel(q, mixed).got).toBe(4)
  })
})

describe('label the sky (#212)', () => {
  it('sky: pins sit on clouds, never overlap and stay inside the picture', () => {
    for (let i = 0; i < 150; i++) {
      const q = labelSky()
      expect(q.key).toBe('label:sky')
      expect(q.diagram).toBe('sky')
      const placed = q.pins.map(p => ({ x: p.x!, y: p.y!, dir: p.dir! }))
      placed.forEach((a, j) => {
        expect(fits(a, a.dir, SKY_BOUNDS), JSON.stringify(a)).toBe(true)
        for (const b of placed.slice(j + 1)) expect(clash(a, b), `${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false)
      })
      for (const p of q.pins) {
        const [x, y, w, h] = SKY_LAYOUT[p.id as CloudId].box
        expect(p.x! >= x && p.x! <= x + w && p.y! >= y && p.y! <= y + h, p.id).toBe(true)
      }
    }
  })
  it('sky: every cloud on the chart can be drawn as a pin', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 300; i++) for (const p of labelSky().pins) seen.add(p.id)
    expect([...seen].sort()).toEqual(CLOUDS.map(c => c.id).sort())
  })
  it('sky: accepts the usual other names and spellings', () => {
    const say: Record<string, string> = { cumulonimbus: 'thunderhead', congestus: 'towering cumulus', cirrocumulus: 'mackerel sky', cirrus: 'mares’ tails', cumulus: 'fair-weather cumulus', nimbostratus: 'nimbo-stratus', altostratus: 'Alto stratus', altocumulus: 'altocumulus', stratus: 'Stratus', stratocumulus: 'strato-cumulus', cirrostratus: 'cirro-stratus' }
    for (let i = 0; i < 40; i++) {
      const q = labelSky()
      expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
    }
  })
  it('sky: a near-miss name is marked wrong', () => {
    for (let i = 0; i < 40; i++) {
      const q = labelSky()
      const swap: Record<string, string> = { cirrus: 'cirrostratus', cirrostratus: 'cirrus', cirrocumulus: 'altocumulus', altocumulus: 'cirrocumulus', altostratus: 'nimbostratus', nimbostratus: 'altostratus', stratus: 'stratocumulus', stratocumulus: 'stratus', cumulus: 'cumulonimbus', congestus: 'cumulus', cumulonimbus: 'cumulus' }
      expect(gradeLabel(q, q.pins.map(p => swap[p.id])).got).toBe(0)
    }
  })
})

describe('flare, anchor and PFD tile labels (#343)', () => {
  it('flares: the four types, each accepted by name or by type letter', () => {
    const q = labelFlares(true)
    expect(q.key).toBe('label:flares')
    expect(q.pins.map(p => p.id).sort()).toEqual(['A', 'B', 'C', 'D'])
    const say: Record<string, string> = { A: 'type A', B: 'multi star', C: 'handheld', D: 'smoke' }
    expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
  })
  it('anchors: all six types, each accepted by the course’s other names', () => {
    const q = labelAnchors(true)
    expect(q.pins.map(p => p.id).sort()).toEqual(['claw', 'fluke', 'grapnel', 'kedge', 'mushroom', 'plough'])
    const say: Record<string, string> = { fluke: 'danforth', plough: 'CQR', claw: 'bruce', kedge: 'fisherman', grapnel: 'grapnel', mushroom: 'mushroom' }
    expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
  })
  it('pfds: lifejacket, PFD and inflatable PFD, none accepted for another', () => {
    const q = labelPfds(true)
    expect(q.pins.map(p => p.id).sort()).toEqual(['inflatable', 'lifejacket', 'pfd'])
    const say: Record<string, string> = { lifejacket: 'life jacket', pfd: 'PFD', inflatable: 'inflatable PFD' }
    expect(gradeLabel(q, q.pins.map(p => say[p.id])).credit).toBe(1)
    expect(gradeLabel(q, q.pins.map(() => 'PFD')).credit).toBeLessThan(1)
  })
  it('each is in a lesson’s bank', () => {
    const keys = new Set(SECTIONS.flatMap(s => s.bank.items).map(i => (typeof i === 'function' ? (i as () => { key?: string })().key : undefined)))
    for (const k of ['label:flares', 'label:anchors', 'label:pfds']) expect(keys.has(k), k).toBe(true)
  })
})

describe('a different subset of pins each draw (#369)', () => {
  const subsetGens = { points: labelPoints, dock: labelDock, directions: labelDirections, wind: labelWind, kit: labelKit, plate: labelPlate, notice: labelNotice, lights: labelLights, body: labelBody }
  for (const [name, gen] of Object.entries(subsetGens)) {
    it(`${name}: asks several different pin sets, a subset most of the time`, () => {
      const sets = new Set<string>()
      let subsets = 0
      const whole = gen(true).pins.length
      for (let i = 0; i < 80; i++) {
        const q = gen()
        sets.add(
          q.pins
            .map(p => p.id)
            .sort()
            .join(),
        )
        if (q.pins.length < whole) subsets++
      }
      expect(sets.size, name).toBeGreaterThanOrEqual(3)
      expect(subsets, name).toBeGreaterThan(40)
    })
  }

  it('the course deck’s rig diagrams still ask their whole set every time', () => {
    for (let i = 0; i < 20; i++) {
      expect(labelRig().pins).toHaveLength(8)
      expect(labelRigFront().pins).toHaveLength(RIG_FRONT_PARTS.length)
    }
  })

  it('every pin of a subset is still gradeable and keeps the diagram’s question key', () => {
    for (let i = 0; i < 30; i++) {
      const q = labelKit()
      expect(q.key).toBe('label:kit')
      expect(gradeLabel(q, q.pins.map(p => p.accept[0])).credit).toBe(1)
    }
  })
})
