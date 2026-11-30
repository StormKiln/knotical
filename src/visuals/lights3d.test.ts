import { describe, expect, it } from 'vitest'
import { ARCS, arcSpan, lampsFor, seenFrom, visible, type Lamp } from './NavLights'
import { lampKeys, lampWords } from './nightScene'
import { arcTheta, aspectName, dragAspect, fansFor, lamps3d, lightsReadout, litKeys, vesselYaw } from './lights3d'
import { norm } from './sailing'
import type { LightVessel } from './spec'

const VESSELS: LightVessel[] = ['sail', 'tricolour', 'redgreen', 'power', 'anchor', 'small']
/** every whole degree, every arc edge, and a few fractions either side of them */
const BEARINGS = [...Array(360).keys(), 22.5, 67.5, 112.4, 112.5, 112.6, 247.4, 247.5, 247.6, 359.9, 360, -90, 450]

/** NavLights' visible() as it was written before the arcs became data (#432), kept here to pin the refactor */
function visibleBefore(id: Lamp['id'], b: number) {
  b = norm(b)
  if (id === 'green') return b <= 112.5
  if (id === 'red') return b >= 247.5 || b === 0
  if (id === 'stern') return b >= 112.5 && b <= 247.5
  if (id === 'masthead') return b <= 112.5 || b >= 247.5
  return true
}

describe('the arcs (lights › arcs Legend, Rule 21)', () => {
  it('sidelights 112.5° each, sternlight 135°, masthead 225°; the sidelights and sternlight add up to 360°', () => {
    expect(arcSpan(ARCS.green)).toBe(112.5)
    expect(arcSpan(ARCS.red)).toBe(112.5)
    expect(arcSpan(ARCS.stern)).toBe(135)
    expect(arcSpan(ARCS.masthead)).toBe(225)
    expect(arcSpan(ARCS.green) + arcSpan(ARCS.red) + arcSpan(ARCS.stern)).toBe(360)
  })
  it('each sidelight runs from dead ahead to 22.5° abaft the beam', () => {
    expect(ARCS.green).toEqual({ from: 0, to: 90 + 22.5 })
    expect(ARCS.red).toEqual({ from: 270 - 22.5, to: 360 })
  })
  it('visible() reads the same from the arc data as the old hand-written tests did', () => {
    for (const id of ['green', 'red', 'stern', 'masthead', 'anchor', 'torch', 'allred', 'allgreen'] as const) for (const b of BEARINGS) expect(visible(id, b), `${id} at ${b}`).toBe(visibleBefore(id, b))
  })
})

describe('the 3D scene agrees with the 2D logic', () => {
  it('lights exactly the lamps NightView shows, from every bearing, for every vessel', () => {
    for (const v of VESSELS) for (const b of BEARINGS) expect(litKeys(v, b).join('|'), `${v} at ${b}`).toBe(lampKeys(v, b))
  })
  it('its readout names the lamps nightScene names, from every bearing', () => {
    for (const v of VESSELS)
      for (let b = 0; b < 360; b++) {
        expect(lightsReadout(v, b).endsWith(`you see: ${lampWords(v, b)}.`)).toBe(true)
        expect(seenFrom(v, b).length).toBe(litKeys(v, b).length)
      }
  })
  it('reads naturally', () => {
    expect(lightsReadout('sail', 0)).toBe('From ahead (0°) you see: red sidelight and green sidelight.')
    expect(lightsReadout('power', 180)).toBe('From astern (180°) you see: white sternlight.')
    expect(lightsReadout('power', 45)).toBe('From the starboard bow (45°) you see: green sidelight and white masthead light.')
    expect(lightsReadout('tricolour', 270)).toBe('From the port beam (270°) you see: red light at the masthead.')
    expect(aspectName(359)).toBe('Ahead')
  })
  it('places each lamp where NavLights puts it: x to starboard, up, and the bow along -z', () => {
    for (const v of VESSELS) {
      const flat = lampsFor(v)
      lamps3d(v).forEach((l, i) => expect(l.pos).toEqual([flat[i].px, flat[i].h, -flat[i].py]))
    }
  })
  it('turns the vessel so the observer is in front of the camera, as NightView projects it', () => {
    for (const b of [0, 30, 90, 135, 200, 270, 333]) {
      const t = vesselYaw(b)
      const r = (b * Math.PI) / 180
      // a lamp's screen x after the turn (three.js y rotation) equals NightView's px·(-cos b) + py·sin b
      for (const [px, py] of [
        [2.2, 3],
        [0, -4.5],
        [-1, 1],
      ]) {
        const x = px * Math.cos(t) + -py * Math.sin(t)
        expect(x).toBeCloseTo(px * -Math.cos(r) + py * Math.sin(r))
      }
    }
  })
})

describe('arcs on the water', () => {
  it('draws one arc per kind of lamp, from the same arc data', () => {
    expect(fansFor('power').map(f => f.id)).toEqual(['red', 'green', 'stern', 'masthead'])
    expect(fansFor('sail').map(f => f.id)).toEqual(['red', 'green', 'stern'])
    expect(fansFor('tricolour').map(f => f.id)).toEqual(['red', 'green', 'stern'])
    expect(fansFor('redgreen').map(f => f.id)).toEqual(['red', 'green', 'stern', 'allred', 'allgreen'])
    expect(fansFor('anchor').map(f => f.kind)).toEqual(['round'])
    for (const v of VESSELS) for (const f of fansFor(v)) if (f.kind === 'sector') expect({ from: f.from, to: f.to }).toEqual(ARCS[f.id])
  })
  it('lays a sector so its middle points along its middle bearing', () => {
    for (const id of ['green', 'red', 'stern', 'masthead'] as const) {
      const { start, length } = arcTheta(ARCS[id])
      const mid = start + length / 2
      // a laid-flat circle's θ points along (cos θ, 0, -sin θ); bearing β points along (sin β, 0, -cos β)
      const beta = ((ARCS[id].from + arcSpan(ARCS[id]) / 2) * Math.PI) / 180
      expect(Math.cos(mid)).toBeCloseTo(Math.sin(beta))
      expect(Math.sin(mid)).toBeCloseTo(Math.cos(beta))
    }
  })
})

describe('dragging', () => {
  it('a full-width drag is half a circle, right is clockwise, and it wraps', () => {
    expect(dragAspect(30, 300, 300)).toBe(210)
    expect(dragAspect(30, -150, 300)).toBe(300)
    expect(dragAspect(350, 30, 300)).toBe(8)
    expect(dragAspect(10, 0, 0)).toBe(10)
  })
})
