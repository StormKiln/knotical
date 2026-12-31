// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router-dom'
import CrewPage from './pages-crew'
import { encodeSummary } from './lib/crew'
import { getBoard, removeMember } from './lib/crewBoard'
import { resetProgress, getProgress } from './lib/progress'

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
beforeEach(() => {
  resetProgress()
  getBoard().members.forEach(m => removeMember(m.id))
})
afterEach(cleanup)

const at = (search: string) =>
  render(
    <MemoryRouter initialEntries={[`/crew${search}`]}>
      <CrewPage />
    </MemoryRouter>,
  )

describe('crew page', () => {
  it('a corrupt crew link shows a friendly error and changes nothing', async () => {
    at('?p=garbage')
    expect(screen.getByRole('alert').textContent).toMatch(/couldn’t read that link/i)
    expect(screen.getByText(/nothing on this device was changed/i)).toBeTruthy()
    expect(getBoard().members).toEqual([])
  })

  it('a valid crew link is previewed, then saved only when asked', async () => {
    const param = encodeSummary({ name: 'Sam', best: { parts: 85 }, ready: 12, day: '2026-11-28' })
    at(`?p=${param}`)
    expect(screen.getByRole('heading', { name: 'Sam', level: 2 })).toBeTruthy()
    expect(getBoard().members).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Add to my crew board' }))
    expect(getBoard().members.map(m => m.name)).toEqual(['Sam'])
    expect(screen.getByRole('heading', { name: 'Sam', level: 3 })).toBeTruthy()
    // the incoming card is gone with its button: focus lands on the new board entry, not <body>
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Sam', level: 3 }))
  })

  it('"Not now" returns focus to the page heading', async () => {
    at(`?p=${encodeSummary({ name: 'Sam', best: {}, ready: 0, day: '2026-11-28' })}`)
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Crew', level: 1 }))
  })

  it('a corrupt move link never touches progress', async () => {
    at('?m=AAAA')
    expect((await screen.findByRole('alert')).textContent).toMatch(/move link/i)
    expect(getProgress().best).toEqual({})
  })

  it('?to=move brings the move card into view and focuses its heading', async () => {
    render(
      <MemoryRouter initialEntries={['/crew']}>
        <Link to="/crew?to=move">go</Link>
        <CrewPage />
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('link', { name: 'go' }))
    const h = screen.getByRole('heading', { name: 'Move to another device' })
    expect(document.activeElement).toBe(h)
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(h)
  })

  it('offers a QR code and a copy button for your own link', () => {
    at('')
    expect(screen.getByRole('img', { name: /QR code for your crew link/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy()
  })
})
