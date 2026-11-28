// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { WindScale } from './Safety'

afterEach(cleanup)

describe('wind scale sails (#216)', () => {
  it('draws and names the course table’s first choice at 5, 15, 22 and 30 knots, and none above 34', () => {
    render(
      <MemoryRouter>
        <WindScale />
      </MemoryRouter>,
    )
    const slider = screen.getByRole('slider')
    const cases: [string, RegExp, RegExp][] = [
      ['5', /genoa and full main$/, /Genoa and full main \(Section V course table, 0–12 knots/],
      ['15', /jib and full main$/, /Jib and full main, or genoa and reefed main \(Section V course table, 13–18 knots/],
      ['22', /jib and reefed main$/, /Jib and reefed main \(Section V course table, 19–26 knots/],
      ['30', /jib alone$/, /Jib or reefed main \(Section V course table, 27–34 knots/],
    ]
    for (const [kn, img, text] of cases) {
      fireEvent.change(slider, { target: { value: kn } })
      expect(screen.getByRole('img', { name: img }), kn).toBeTruthy()
      expect(screen.getByText(text), kn).toBeTruthy()
    }
    fireEvent.change(slider, { target: { value: '40' } })
    expect(screen.getByText(/beyond the course table/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Headsails and the wind' }).getAttribute('href')).toMatch(/sailtypes/)
  })
})
