// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ByTheLee } from './ByTheLee'

afterEach(cleanup)

describe('sailing by the lee explainer', () => {
  it('starts on a safe run and moves the tiller with buttons and arrow keys', async () => {
    const u = userEvent.setup()
    render(<ByTheLee />)
    expect(screen.getByText(/Safe run: the wind is on the side opposite the boom/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Tiller to starboard ▶' }))
    expect(screen.getByRole('group', { name: /Tiller, now to starboard \(towards the boom\)/ })).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Tiller to starboard ▶' }))
    expect(screen.getByRole('group', { name: /hard to starboard/ })).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Centre' }))
    expect(screen.getByRole('group', { name: /Tiller, now centred/ })).toBeTruthy()
    screen.getByRole('button', { name: '◀ Tiller to port' }).focus()
    await u.keyboard('{ArrowLeft}')
    expect(screen.getByRole('group', { name: /to port \(away from the boom\)/ })).toBeTruthy()
    await u.keyboard('{ArrowDown}')
    expect(screen.getByRole('group', { name: /Tiller, now centred/ })).toBeTruthy()
  })

  it('explains the fix in the hint', async () => {
    const u = userEvent.setup()
    render(<ByTheLee />)
    await u.click(screen.getByRole('button', { name: 'Hint' }))
    expect(screen.getByText(/Move the tiller towards the boom/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start the waves' })).toBeTruthy()
  })
})
