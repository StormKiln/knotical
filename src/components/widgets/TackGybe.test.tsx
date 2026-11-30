// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ManoeuvreSteps, TackGybe } from './TackGybe'
import { GYBE, TACK } from '../../visuals/tackGybe'

afterEach(cleanup)

const next = () => screen.getByRole('button', { name: 'Next' })

describe('step-through tack and gybe', () => {
  it('steps through the tack with Next and the numbered steps', async () => {
    const u = userEvent.setup()
    render(<TackGybe />)
    expect(screen.getByText(/Step 1 of 7 · Close-hauled on port tack/)).toBeTruthy()
    await u.click(next())
    expect(screen.getByText(/Step 2 of 7 · Prepare to tack/)).toBeTruthy()
    expect(screen.getByText(/Calls: Helm: “Prepare to tack!” or “Ready about!”; Jib trimmer: “Ready!”/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Step 7: Trim for close-hauled' }))
    expect(screen.getByText(/Step 7 of 7/)).toBeTruthy()
    expect(next().getAttribute('aria-disabled')).toBe('true')
  })

  it('flags centring the boom as the gybe’s safety step', async () => {
    const u = userEvent.setup()
    render(<TackGybe />)
    await u.click(screen.getByRole('radio', { name: 'Gybe' }))
    await u.click(next())
    expect(screen.getByText(/Main trimmer hauls the boom to the centreline/)).toBeTruthy()
    expect(screen.getByText(/Safety: The boom is far out on a broad reach/)).toBeTruthy()
  })

  it('drills the next call: accepts “Ready about”, offers Show me for the rest', async () => {
    const u = userEvent.setup()
    render(<TackGybe />)
    await u.click(screen.getByRole('button', { name: 'Drill: call the next command' }))
    expect(next().getAttribute('aria-disabled')).toBe('true')
    await u.type(screen.getByLabelText('What does the helm call next?'), 'ready about')
    await u.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText(/Step 2 of 7/)).toBeTruthy()
    expect(screen.getByText(/Correct: “Prepare to tack!”/)).toBeTruthy()
    await u.type(screen.getByLabelText('What does the helm call next?'), 'gybe-ho')
    await u.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText(/Not quite/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Show me' }))
    expect(screen.getByText(/The call was “Helm’s a-lee!”/)).toBeTruthy()
  })
})

describe('written procedure', () => {
  it('lists every step after the start, helm and crew, from the same table', () => {
    render(<ManoeuvreSteps mode="gybe" />)
    expect(screen.getAllByRole('listitem')).toHaveLength(GYBE.length - 1)
    expect(screen.getByText(GYBE[1].crew)).toBeTruthy()
    cleanup()
    render(<ManoeuvreSteps mode="tack" />)
    expect(screen.getByText(TACK[2].helm)).toBeTruthy()
  })
})
