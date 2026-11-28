// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { BoatProfile } from './BoatProfile'
import { PARTS } from '../content/parts'

afterEach(cleanup)

const part = (id: string) => PARTS.find(p => p.id === id)!

/** jsdom has no SVG geometry: map client pixels 1:1 onto SVG units. */
function identityGeometry(svg: SVGSVGElement) {
  const m = { inverse: () => m }
  Object.assign(svg, {
    getScreenCTM: () => m,
    createSVGPoint: () => ({ x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y } } }),
  })
}

describe('boat diagram taps (#82)', () => {
  it('resolves a tap in overlapping hit areas to the nearest dot, whichever area is clicked', () => {
    const onPick = vi.fn()
    const { container } = render(<BoatProfile anonymous onPick={onPick} />)
    identityGeometry(container.querySelector('svg')!)
    const tack = part('tack')
    const goose = part('gooseneck')
    // a point close to the tack, but also inside the gooseneck's hit circle
    const x = tack.x + (goose.x - tack.x) * 0.2
    const y = tack.y + (goose.y - tack.y) * 0.2
    const hits = [...container.querySelectorAll<SVGGElement>('.hotspot')]
    // the click lands on the gooseneck's area (the one on top)...
    fireEvent.click(hits[PARTS.indexOf(goose)], { clientX: x, clientY: y, detail: 1 })
    // ...and on the tack's own area
    fireEvent.click(hits[PARTS.indexOf(tack)], { clientX: x, clientY: y, detail: 1 })
    expect(onPick.mock.calls).toEqual([['tack'], ['tack']])
  })

  it('keeps keyboard activation on the focused hotspot', () => {
    const onPick = vi.fn()
    const { getByRole } = render(<BoatProfile onPick={onPick} />)
    fireEvent.keyDown(getByRole('button', { name: 'Gooseneck' }), { key: 'Enter' })
    expect(onPick).toHaveBeenCalledWith('gooseneck')
  })
})
