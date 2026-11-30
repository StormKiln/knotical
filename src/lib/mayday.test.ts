import { describe, expect, it } from 'vitest'
import { maydaySpoken } from './mayday'

describe('maydaySpoken', () => {
  it('follows the on-screen script order, with the lesson\'s example description, and ends with Over', () => {
    const t = maydaySpoken('Knotty Buoy', 'off the point', 'sinking', 4)
    expect(t).toBe('Mayday, Mayday, Mayday. This is Knotty Buoy, Knotty Buoy, Knotty Buoy. Mayday Knotty Buoy. My position is off the point. We are sinking. We require immediate assistance. 4 people on board. 8 metre white sailboat. Over.')
  })
  it('copes with blank fields and one person', () => {
    const t = maydaySpoken(' ', '', '', 1)
    expect(t).toContain('This is your boat, your boat, your boat.')
    expect(t).not.toContain('My position')
    expect(t).not.toContain('We are')
    expect(t).toContain('1 person on board.')
    expect(maydaySpoken('A', 'b', 'c', NaN)).toContain('1 person on board.')
  })

  it('speaks the student\'s boat description, or none when it is blank', () => {
    expect(maydaySpoken('A', 'b', 'c', 2, 'Blue 6 m powerboat.')).toContain('2 people on board. Blue 6 m powerboat. Over.')
    expect(maydaySpoken('A', 'b', 'c', 2, '  ')).toContain('2 people on board. Over.')
    expect(maydaySpoken('A', 'b', 'c', 2)).toContain('8 metre white sailboat. Over.')
  })
})
