// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { COBManoeuvre, COBStepsList, spreadMarks } from './COBManoeuvre'

afterEach(cleanup)

describe('COBManoeuvre (#259)', () => {
  it('steps through the triangle with the roles and calls in the caption', () => {
    render(<COBManoeuvre />)
    expect(screen.getByText(/Step 1 of 12/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step 6: Tack' }))
    expect(screen.getByText(/Step 6 of 12 · Tack/)).toBeTruthy()
    expect(screen.getByText(/Calls: Helm: “Ready about/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step 11: Almost stopped: throw the line' }))
    expect(screen.getByText(/almost stopped, under about 1 knot/)).toBeTruthy()
  })

  it('switches to the engine method, which checks lines before starting the engine', () => {
    render(<COBManoeuvre />)
    fireEvent.click(screen.getByRole('radio', { name: 'Using the engine' }))
    expect(screen.getByText(/Step 1 of 9/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 4: No lines in the water' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step 9: Engine off' }))
    expect(screen.getByText(/can’t be knocked into gear/)).toBeTruthy()
  })

  it('drill: type the next call to advance, or be shown it', () => {
    render(<COBManoeuvre />)
    fireEvent.click(screen.getByRole('button', { name: /Drill/ }))
    const input = screen.getByLabelText('What does the crew call next?')
    fireEvent.change(input, { target: { value: 'are you okay' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText(/Correct: “Are you OK\?”/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('What does the helm call next?'), { target: { value: 'gybe ho' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText(/Not quite/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show me' }))
    expect(screen.getByText(/The call was “Adjust sheets for a beam reach”/)).toBeTruthy()
  })

  it('writes the steps out from the same table', () => {
    render(<COBStepsList method="triangle" />)
    expect(screen.getByText(/Bearing away, ease sheets for a broad reach/)).toBeTruthy()
  })
})

describe('spreadMarks', () => {
  it('moves a step dot off an earlier one and leaves separate dots alone', () => {
    const out = spreadMarks([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 1, y: 0 }])
    expect(out[0]).toEqual({ x: 0, y: 0 })
    expect(out[1]).toEqual({ x: 50, y: 0 })
    for (const [a, b] of [[0, 2], [1, 2]]) expect(Math.hypot(out[a].x - out[b].x, out[a].y - out[b].y)).toBeGreaterThanOrEqual(16)
  })
})
