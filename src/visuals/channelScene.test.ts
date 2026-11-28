import { describe, expect, it } from 'vitest'
import { NO_GO, twa } from './sailing'
import { CHANNEL, CHANNEL_MID, CHANNEL_STEPS, CROSS_AT, SHIP_HALF, channelAt, stepAt } from './channelScene'

const at = (t: number) => Object.fromEntries(channelAt(t).map(b => [b.id, b]))
const ts = Array.from({ length: 201 }, (_, i) => i / 200)

describe('narrow channel scene (Rules 9 and 13)', () => {
  it('the ship and A keep to their own starboard sides and pass port to port', () => {
    for (const t of ts) {
      const { ship, slow } = at(t)
      expect(ship.heading).toBe(180) // going down the picture: its starboard side is the left (west) half
      expect(ship.x).toBeLessThan(CHANNEL_MID)
      expect(ship.x).toBeGreaterThan(CHANNEL.left)
      expect(slow.heading).toBe(0) // going up: its starboard side is the right (east) half
      expect(slow.x).toBeGreaterThan(CHANNEL_MID)
      expect(slow.x).toBeLessThan(CHANNEL.right)
    }
  })

  it('the sailboat stays outside the channel until the ship’s stern is past, then crosses astern of it at right angles', () => {
    for (const t of ts) {
      const { ship, sail } = at(t)
      const sternY = ship.y - SHIP_HALF
      if (t < CROSS_AT) expect(sail.x).toBeGreaterThan(CHANNEL.right + 20)
      if (sail.x < CHANNEL.right + 20) {
        expect(sternY).toBeGreaterThan(sail.y + 40)
        expect(sail.heading).toBe(270) // straight across a channel that runs up the picture
      }
    }
    expect(at(1).sail.x).toBeLessThan(CHANNEL.left)
    for (const t of ts) expect(twa(at(t).sail.heading)).toBeGreaterThanOrEqual(NO_GO)
  })

  it('B overtakes A, keeps clear, and ends ahead of it', () => {
    let min = Infinity
    for (const t of ts) {
      const { slow, fast } = at(t)
      if (fast.y > -40 && slow.y > -40) min = Math.min(min, Math.hypot(fast.x - slow.x, fast.y - slow.y))
    }
    expect(min).toBeGreaterThan(28)
    expect(at(0).fast.y).toBeGreaterThan(at(0).slow.y)
    expect(at(0.5).fast.y).toBeLessThan(at(0.5).slow.y - 60)
  })

  it('no two boats come too close', () => {
    for (const t of ts) {
      const bs = channelAt(t)
      for (const a of bs)
        for (const b of bs) {
          if (a === b || a.y < -40 || b.y < -40 || a.y > 340 || b.y > 340) continue
          const reach = (a.type === 'ship' || b.type === 'ship' ? SHIP_HALF : 0) + 18
          if (Math.abs(a.x - b.x) < 30) expect(Math.abs(a.y - b.y), `${a.id}/${b.id} at ${t}`).toBeGreaterThan(Math.min(reach, 28))
        }
    }
  })

  it('steps are in order', () => {
    expect(CHANNEL_STEPS.map(s => s.from)).toEqual([...CHANNEL_STEPS.map(s => s.from)].sort((a, b) => a - b))
    expect(stepAt(0)).toBe(0)
    expect(stepAt(0.99)).toBe(CHANNEL_STEPS.length - 1)
  })
})
