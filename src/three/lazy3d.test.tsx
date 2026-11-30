// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, renderHook, screen } from '@testing-library/react'
import { lazy3d, useView3D } from './lazy3d'
import { hasWebGL } from './webgl'

afterEach(cleanup)

describe('lazy3d', () => {
  it('shows the fallback while the scene loads, then the scene', async () => {
    let done!: (m: { default: (p: { n: number }) => React.ReactElement }) => void
    const Scene = lazy3d<{ n: number }>(() => new Promise(r => (done = r)))
    render(<Scene n={3} fallback={<p>2D figure</p>} />)
    expect(screen.getByText('2D figure')).toBeTruthy()
    done({ default: ({ n }) => <p>scene {n}</p> })
    expect(await screen.findByText('scene 3')).toBeTruthy()
  })

  it('falls back to the 2D figure for good if the scene fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Boom = () => {
      throw new Error('no WebGL context')
    }
    const Scene = lazy3d(() => Promise.resolve({ default: Boom }))
    render(<Scene fallback={<p>2D figure</p>} />)
    await new Promise(r => setTimeout(r, 0))
    expect(await screen.findByText('2D figure')).toBeTruthy()
    vi.restoreAllMocks()
  })
})

describe('webgl and useView3D', () => {
  it('jsdom has no WebGL, so the view is the 2D figure', () => {
    expect(hasWebGL()).toBe(false)
    const { result } = renderHook(() => useView3D())
    expect(result.current[0]).toBe('flat')
    expect(result.current[2]).toBe(false)
  })
})
