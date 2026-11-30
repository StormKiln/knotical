import { describe, expect, it } from 'vitest'
import { ANCHORS, DEFAULT_WEARER, JACKLINES, STRONG_POINT, canStand, clipPoint, judge, onDeck, settle, step, type Setup } from './tether'

const base: Setup = { anchor: 'windward-jackline', tether: 'short', wind: 'port' }

describe('tether geometry', () => {
  it('knows the deck from the water', () => {
    expect(onDeck({ x: 150, y: 100 })).toBe(true)
    expect(onDeck({ x: 150, y: 20 })).toBe(false)
    expect(onDeck({ x: 395, y: 100 })).toBe(false)
  })

  it('slides the clip along the jackline on the wind side', () => {
    const c = clipPoint(base, { x: 200, y: 60 })
    expect(c).toEqual({ x: 200, y: JACKLINES.port[0].y })
    const lee = clipPoint({ ...base, anchor: 'leeward-jackline' }, { x: 200, y: 140 })
    expect(lee.y).toBe(JACKLINES.starboard[0].y)
    expect(clipPoint({ ...base, wind: 'starboard' }, { x: 200, y: 140 }).y).toBe(JACKLINES.starboard[0].y)
  })

  it('stops the wearer where the tether goes taut', () => {
    expect(canStand(base, DEFAULT_WEARER)).toBe(true)
    expect(canStand(base, { x: 170, y: 135 })).toBe(false)
    expect(canStand({ ...base, tether: 'long' }, { x: 170, y: 135 })).toBe(true)
    expect(step(base, DEFAULT_WEARER, 'down').blocked).toBe(null)
    let p = DEFAULT_WEARER
    for (let i = 0; i < 20; i++) p = step(base, p, 'down').to
    expect(step(base, p, 'down').blocked).toBe('tether')
  })

  it('does not step off the deck', () => {
    const s: Setup = { anchor: 'pulpit', tether: 'long', wind: 'port' }
    const r = step(s, { x: 378, y: 100 }, 'right')
    expect(r.blocked).toBe('deck')
  })

  it('settles the wearer back on the deck when the setup changes', () => {
    const far = { x: 170, y: 140 }
    const q = settle(base, far)
    expect(canStand(base, q)).toBe(true)
  })
})

describe('tether verdicts', () => {
  it('a short tether on the windward jackline keeps you aboard', () => {
    for (const x of [112, 150, 200, 248]) {
      const v = judge(base, { x, y: 66 })
      expect(v.status).toBe('good')
      expect(v.overboard).toBe(false)
    }
  })

  it('a long tether reaches the water from the jackline and from the strong point', () => {
    expect(judge({ ...base, tether: 'long' }, DEFAULT_WEARER).status).toBe('bad')
    const sp = judge({ anchor: 'strong-point', tether: 'long', wind: 'port' }, STRONG_POINT)
    expect(sp.overboard).toBe(true)
    expect(sp.headline).toMatch(/over the side/)
  })

  it('a short tether on the strong point keeps you aboard', () => {
    expect(judge({ anchor: 'strong-point', tether: 'short', wind: 'port' }, { x: 195, y: 100 }).status).toBe('good')
  })

  it('lifelines and the pulpit are never an anchor, however short the tether', () => {
    for (const anchor of ['lifeline', 'pulpit'] as const) {
      const s: Setup = { anchor, tether: 'short', wind: 'port' }
      const w = settle(s, { x: 360, y: 100 })
      const v = judge(s, w)
      expect(v.status).toBe('bad')
      expect(v.anchorOk).toBe(false)
      expect(v.notes.join(' ')).toMatch(/aren’t strong enough/)
    }
  })

  it('the leeward jackline is aboard but flagged; the windward side is the preferred one', () => {
    const lee = judge({ ...base, anchor: 'leeward-jackline' }, { x: 170, y: 134 })
    expect(lee.status).toBe('warn')
    expect(lee.notes).toContain('Prefer the windward side.')
    expect(judge(base, DEFAULT_WEARER).notes.join(' ')).toMatch(/Windward side/)
  })

  it('flipping the wind swaps which jackline is the windward one', () => {
    const v = judge({ ...base, wind: 'starboard' }, { x: 170, y: 134 })
    expect(v.status).toBe('good')
  })

  it('only a short tether on a jackline or strong point ever says it keeps you aboard, wherever you stand', () => {
    for (const { id: anchor } of ANCHORS)
      for (const tether of ['short', 'long'] as const)
        for (const wind of ['port', 'starboard'] as const) {
          const s: Setup = { anchor, tether, wind }
          const allowed = tether === 'short' && anchor !== 'lifeline' && anchor !== 'pulpit'
          for (let x = 0; x <= 400; x += 4)
            for (let y = 0; y <= 200; y += 4) {
              const p = { x, y }
              if (!canStand(s, p)) continue
              const v = judge(s, p)
              expect(v.status === 'bad', `${anchor}/${tether}/${wind} at ${x},${y}`).toBe(!allowed)
              if (allowed) expect(v.status).toBe(anchor === 'leeward-jackline' ? 'warn' : 'good')
            }
        }
  })
})
