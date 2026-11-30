// @vitest-environment jsdom
import { useEffect, useRef, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

// jsdom can't run three.js: stand in a plain <canvas> for the r3f Canvas, handing onCreated its element as gl.domElement
vi.mock('@react-three/fiber', () => ({
  Canvas: ({ onCreated }: { onCreated?: (s: { gl: { domElement: HTMLCanvasElement } }) => void; children?: ReactNode }) => {
    const ref = useRef<HTMLCanvasElement>(null)
    useEffect(() => onCreated?.({ gl: { domElement: ref.current! } }), [onCreated])
    return <canvas ref={ref} data-testid="gl" />
  },
}))
vi.mock('@react-three/drei', () => ({ OrbitControls: () => null }))

const { Stage } = await import('./Stage')
const { lazy3d } = await import('./lazy3d')

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Stage', () => {
  it('falls back to the 2D figure, and reports it, when the browser takes the WebGL context away', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Scene = lazy3d(() => Promise.resolve({ default: () => <Stage label="3D picture" box={{ w: 1, h: 1 }} aspect={1}>{null}</Stage> }))
    const onError = vi.fn()
    render(<Scene fallback={<p>2D figure</p>} onError={onError} />)
    const gl = await screen.findByTestId('gl', undefined, { timeout: 5000 })
    expect(screen.queryByText('2D figure')).toBeNull()
    act(() => {
      gl.dispatchEvent(new Event('webglcontextlost'))
    })
    await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1), { timeout: 5000 })
    expect(screen.getByText('2D figure')).toBeTruthy()
    expect(screen.queryByTestId('gl')).toBeNull()
  })
})
