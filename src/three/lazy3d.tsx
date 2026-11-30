import { Component, lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react'
import { useReducedMotion } from '../lib/motion'
import { hasWebGL } from './webgl'

/**
 * src/three: the shared 3D layer (#431; the night-lights and points-of-sail scenes, #432 and #433, reuse it).
 *
 * - `lazy3d(() => import('./MyScene'))` wraps a scene module as a lazy component that also takes a `fallback`. Only
 *   scene modules and `Stage.tsx` import three.js, @react-three/fiber and drei, so those libraries land in lazy
 *   chunks fetched the first time a scene renders: never on the home page, never on lessons without 3D. This file
 *   and `webgl.ts` import none of them.
 * - `fallback` is the existing 2D figure. It shows while the chunk loads, and for good if the chunk fails or WebGL
 *   breaks once the scene runs (an error boundary catches it).
 * - `useView3D()` picks 3D or the 2D figure: 3D needs WebGL, and starts off under reduced motion or the site's
 *   Pause switch (the student may still turn it on; scenes then jump instead of animating). jsdom has no WebGL,
 *   so tests get the 2D figure unless they mock `./webgl` (and the scene module).
 * - A scene module default-exports a component that renders `<Stage>` from `Stage.tsx`: the Canvas with the shared
 *   lights, camera framing (`fitDistance`), drag-to-orbit controls and render-on-demand.
 */
export function lazy3d<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  const Lazy = lazy(load) as unknown as ComponentType<P>
  return function Scene3D({ fallback, ...props }: P & { fallback: ReactNode }) {
    return (
      <Fallback3D fallback={fallback}>
        <Suspense fallback={fallback}>
          <Lazy {...(props as P)} />
        </Suspense>
      </Fallback3D>
    )
  }
}

class Fallback3D extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export type View = '3d' | 'flat'

/** `[view, setView, available]`: 3D only where WebGL works; off to start with under reduced motion. */
export function useView3D(): [View, (v: View) => void, boolean] {
  const reduce = useReducedMotion()
  const available = hasWebGL()
  const [view, setView] = useState<View>(() => (available && !reduce ? '3d' : 'flat'))
  return [available ? view : 'flat', setView, available]
}
