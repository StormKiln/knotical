// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { REBOARD_STEPS, ReboardExplainer } from './Reboard'
import { REBOARD_METHODS } from '../../content/terms'

afterEach(cleanup)

describe('Back aboard explainer (#260)', () => {
  it('draws every one of the slide 13 methods, and ends each with the person on deck', () => {
    for (const m of REBOARD_METHODS) {
      const steps = REBOARD_STEPS[m.id].steps
      expect(steps.length, m.id).toBeGreaterThanOrEqual(3)
      const end = steps[steps.length - 1].person
      expect(end.y, m.id).toBeLessThan(100) // above the deck line, not in the water
      expect(steps[0].person.y, m.id).toBeGreaterThanOrEqual(140) // starts in the water
    }
  })

  it('heaving line: thrown past, pulled in, then secured alongside before anything else', () => {
    const s = REBOARD_STEPS.heave.steps
    expect(s.map(x => x.line)).toEqual(['thrown', 'held', 'tied'])
    expect(s[0].person.x).toBeLessThan(s[1].person.x)
  })

  it('steps through a method with a live caption, and switching method starts it again', () => {
    render(<ReboardExplainer />)
    expect(screen.getByText(/1\. Throw past them/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/2\. Pull them in/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Jib sling' }))
    expect(screen.getByText(/1\. Lower the jib over the side/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step 3: Haul the halyard' }))
    expect(screen.getByText(/winches the halyard in/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step 4: Over the rail' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(screen.getByText(/1\. Lower the jib over the side/)).toBeTruthy()
  })
})
