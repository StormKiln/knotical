// @vitest-environment jsdom
// No import of ./index here: sections load through the real dynamic imports, so the hooks suspend first.
import { Suspense } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { useSection, useSections } from './load'

afterEach(cleanup)

function One({ id }: { id: string }) {
  const s = useSection(id)
  return <p>{s ? s.title : 'none'}</p>
}
function All() {
  return <p>{useSections().length} sections</p>
}

describe('section hooks suspend and resume cleanly (#295)', () => {
  it('a section that is not loaded yet suspends, then renders, with no React errors', async () => {
    const err = vi.spyOn(console, 'error')
    await act(async () => {
      render(
        <Suspense fallback={<p>loading</p>}>
          <One id="radio" />
          <All />
        </Suspense>,
      )
    })
    expect(await screen.findByText('20 sections', {}, { timeout: 20_000 })).toBeTruthy()
    expect(screen.getByText(/VHF/)).toBeTruthy()
    // already loaded: renders straight away, without suspending
    cleanup()
    render(
      <Suspense fallback={<p>loading</p>}>
        <One id="radio" />
        <One id="no-such-section" />
      </Suspense>,
    )
    expect(screen.queryByText('loading')).toBeNull()
    expect(screen.getByText('none')).toBeTruthy()
    expect(err.mock.calls.map(c => String(c[0])).filter(m => /use\(\)|hook/i.test(m))).toEqual([])
    err.mockRestore()
  })
})
