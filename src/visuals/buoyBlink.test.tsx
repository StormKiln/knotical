// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Buoy, LIGHT } from './Buoy'
import { blinkFor, primaryCharacter } from './buoyBlink'
import { parseCharacter, segments } from './lightRhythm'
import type { BuoyKind } from './spec'

afterEach(cleanup)

/** The lamp's animation as rendered, and the keyframes rule shipped with it. */
const lamp = (kind: BuoyKind) => {
  const { container } = render(<Buoy kind={kind} />)
  const c = container.querySelector<SVGCircleElement>('circle.buoy-light')
  return { circle: c, css: container.querySelector('style')?.textContent ?? '' }
}

describe('primaryCharacter', () => {
  it('takes the first character a label gives', () => {
    expect(primaryCharacter('Q(3) W 10s (or VQ(3) W 5s)')).toBe('Q(3) W 10s')
    expect(primaryCharacter('Fl(2) W 5s or 10s')).toBe('Fl(2) W 5s')
    expect(primaryCharacter('Fl(2+1) G 6s or 10s')).toBe('Fl(2+1) G 6s')
    expect(primaryCharacter('Q W (or VQ W)')).toBe('Q W')
    expect(primaryCharacter('Fl Y 4s')).toBe('Fl Y 4s')
  })
})

describe('buoy blink animations (#242)', () => {
  it('run for exactly the labelled period on every lit buoy', () => {
    const lit = (Object.keys(LIGHT) as BuoyKind[]).filter(k => lamp(k).circle)
    expect(lit.length).toBeGreaterThan(5)
    for (const k of lit) {
      cleanup()
      const { circle, css } = lamp(k)
      const char = parseCharacter(primaryCharacter(LIGHT[k]!.label))
      const period = char.period ?? 1 // only Q is printed without a period: about once a second
      expect(circle!.style.animationDuration, k).toBe(`${period}s`)
      expect(circle!.style.animationIterationCount, k).toBe('infinite')
      expect(css, k).toContain(`@keyframes ${circle!.style.animationName} `)
    }
  })

  it('give the cardinals their labelled periods (the old CSS ran 6 s and 10 s)', () => {
    expect(lamp('E').circle!.style.animationDuration).toBe('10s')
    cleanup()
    expect(lamp('S').circle!.style.animationDuration).toBe('15s')
    cleanup()
    expect(lamp('W').circle!.style.animationDuration).toBe('15s')
    cleanup()
    expect(lamp('N').circle!.style.animationDuration).toBe('1s')
  })

  it('flash the labelled number of times per period', () => {
    const flashes = (label: string) => {
      const css = blinkFor(label).css
      // each light spell starts with a frame at full opacity after a dim one (or at 0%)
      return segments(parseCharacter(primaryCharacter(label))).filter(s => s.on).length === (css.match(/\{opacity:1\}/g) ?? []).length / 2
    }
    for (const k of ['E', 'S', 'W', 'isolated', 'fairway', 'cautionary'] as BuoyKind[]) expect(flashes(LIGHT[k]!.label), k).toBe(true)
    expect(segments(parseCharacter('Q(9) W 15s')).filter(s => s.on).length).toBe(9)
  })
})
