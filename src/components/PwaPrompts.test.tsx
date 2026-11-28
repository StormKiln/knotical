// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { markUpdateReady, resetPwaState } from '../lib/pwa'
import { PwaPrompts } from './PwaPrompts'

afterEach(() => {
  cleanup()
  resetPwaState()
})

it('announces an update in a polite live region and reloads on request', async () => {
  const apply = vi.fn().mockResolvedValue(undefined)
  render(<PwaPrompts />)
  expect(screen.queryByText(/Update available/)).toBeNull()
  act(() => markUpdateReady(apply))
  const toast = screen.getByText(/Update available/)
  expect(toast.closest('[role="status"]')?.getAttribute('aria-live')).toBe('polite')
  await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
  expect(apply).toHaveBeenCalledWith(true)
})

it('hides the toast on "Later"', async () => {
  render(<PwaPrompts />)
  act(() => markUpdateReady(vi.fn().mockResolvedValue(undefined)))
  await userEvent.click(screen.getByRole('button', { name: 'Later' }))
  expect(screen.queryByText(/Update available/)).toBeNull()
})
