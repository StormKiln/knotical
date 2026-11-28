// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SquallApproach } from './Squall'
import { Visual } from '../../visuals/Visual'

vi.mock('framer-motion', async orig => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }))
afterEach(cleanup)

const next = () => screen.getByRole('button', { name: 'Next' })

describe('SquallApproach (#214)', () => {
  it('steps through six stages by keyboard, with no Play button under reduced motion', async () => {
    const user = userEvent.setup()
    render(<SquallApproach />)
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull()
    expect(screen.getByRole('radiogroup', { name: /gust front/ }).querySelectorAll('[role=radio]')).toHaveLength(6)
    expect(screen.getByText(/Stage 1 of 6/)).toBeTruthy()
    next().focus()
    for (let i = 0; i < 5; i++) await user.keyboard('{Enter}')
    expect(screen.getByText(/Stage 6 of 6/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start over' })).toBeTruthy()
  })
  it('sails down at the anvil: upright at the gust front, with the warning time used', async () => {
    const user = userEvent.setup()
    render(<SquallApproach />)
    await user.click(next())
    await user.click(screen.getByRole('button', { name: /Sails down/ }))
    expect(screen.getByRole('button', { name: /Sails down/ }).getAttribute('aria-pressed')).toBe('true')
    await user.click(next())
    await user.click(next())
    expect(screen.getAllByText(/Sails down 20 minutes before the gust front/).length).toBeGreaterThan(0)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/sails down, heeled \d degrees\.$/)
  })
  it('full sail at the gust front: knocked down', async () => {
    const user = userEvent.setup()
    render(<SquallApproach />)
    for (let i = 0; i < 3; i++) await user.click(next())
    expect(screen.getAllByText(/knocked down/).length).toBeGreaterThan(0)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/full sail.*knocked down/)
    expect(screen.queryByRole('group', { name: 'What do you do?' })).toBeNull()
  })
  it('draws a still quiz picture of a stage', () => {
    render(<Visual spec={{ type: 'squall', step: 2 }} />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/dark, ruffled water/)
  })
})
