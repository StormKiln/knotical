// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ReadinessCard } from './ReadinessCard'
import { resetProgress, recordScore, recordExam, getProgress } from '../lib/progress'

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  cleanup()
  resetProgress()
})

const renderCard = () =>
  render(
    <MemoryRouter>
      <ReadinessCard />
    </MemoryRouter>,
  )

describe('ReadinessCard', () => {
  it('starts at the first buoy for a new student, with its parts listed', () => {
    renderCard()
    expect(screen.getByRole('meter', { name: 'Exam readiness' }).getAttribute('aria-valuenow')).toBe('0')
    expect(screen.getByText('Not started')).toBeTruthy()
    for (const l of ['Sections passed', 'Recall', 'Mock exams', 'Freshness']) expect(screen.getByText(l)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Set sail.*Start with Parts of the boat/ }).getAttribute('href')).toBe('/s/parts')
  })

  it('says what blocks Ready until two mock exams are passed', () => {
    recordScore('parts', 100)
    recordExam(95)
    renderCard()
    expect(screen.getByText(/one more mock exam/i)).toBeTruthy()
  })

  it('saves and clears the optional exam date', async () => {
    const user = userEvent.setup()
    renderCard()
    const input = screen.getByLabelText('Exam date (optional)')
    await user.type(input, '2099-06-01')
    expect(getProgress().examDate).toBe('2099-06-01')
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(getProgress().examDate).toBeUndefined()
  })
})
