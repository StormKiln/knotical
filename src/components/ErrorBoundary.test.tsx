// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { ErrorBoundary } from './ErrorBoundary'

afterEach(cleanup)

function Boom({ fail }: { fail: boolean }) {
  if (fail) throw new Error('chunk failed')
  return <p>fine</p>
}

describe('ErrorBoundary', () => {
  it('shows a message with a Reload button instead of a blank page, and recovers when resetKey changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { rerender } = render(
      <ErrorBoundary resetKey="/a">
        <Boom fail />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Couldn’t load this page')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
    rerender(
      <ErrorBoundary resetKey="/b">
        <Boom fail={false} />
      </ErrorBoundary>,
    )
    expect(screen.getByText('fine')).toBeTruthy()
  })
})
