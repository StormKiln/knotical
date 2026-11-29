import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { animate, useReducedMotion as useOsReducedMotion } from 'framer-motion'

/* ---------- the site's "Pause animations" switch (#309) ---------- */

const PAUSE_KEY = 'knotical.motion'
const readPaused = () => {
  try {
    return localStorage.getItem(PAUSE_KEY) === 'paused'
  } catch {
    return false
  }
}
let paused = typeof window !== 'undefined' && readPaused()
const pauseListeners = new Set<() => void>()

/** Mirrors the switch onto <html class="no-motion">, which src/no-motion.css uses to stop the CSS loops. */
export function applyMotionClass() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('no-motion', paused)
}
applyMotionClass()

/** Turn the site-wide pause on or off; remembered on this device. */
export function setMotionPaused(on: boolean) {
  paused = on
  try {
    localStorage.setItem(PAUSE_KEY, on ? 'paused' : 'on')
  } catch {
    // private mode: the choice lasts until the page closes
  }
  applyMotionClass()
  for (const f of pauseListeners) f()
}

/** Whether the student has paused animations site-wide. */
export function useMotionPaused() {
  return useSyncExternalStore(
    cb => {
      pauseListeners.add(cb)
      return () => pauseListeners.delete(cb)
    },
    () => paused,
    () => false,
  )
}

/**
 * Reduced motion for the whole app: the OS "reduce motion" setting, or the site's Pause animations switch.
 * Use this instead of framer-motion's useReducedMotion, which only knows about the OS setting.
 */
export function useReducedMotion(): boolean {
  const os = useOsReducedMotion()
  const site = useMotionPaused()
  return !!os || site
}

/* ---------- on-screen detection (#297) ---------- */

/** How far outside the viewport an animation keeps running, so it is already moving as it scrolls in. */
const MARGIN = '200px 0px'

// One observer for every looping animation on the page; each element has its own listeners.
const listeners = new Map<Element, Set<(on: boolean) => void>>()
let observer: IntersectionObserver | undefined

function watch(el: Element, cb: (on: boolean) => void) {
  observer ??= new IntersectionObserver(
    entries => {
      for (const e of entries) for (const f of listeners.get(e.target) ?? []) f(e.isIntersecting)
    },
    { rootMargin: MARGIN },
  )
  let set = listeners.get(el)
  if (!set) {
    set = new Set()
    listeners.set(el, set)
    observer.observe(el)
  }
  set.add(cb)
  return () => {
    set.delete(cb)
    if (set.size === 0) {
      listeners.delete(el)
      observer?.unobserve(el)
    }
  }
}

const canObserve = () => typeof IntersectionObserver !== 'undefined'

function usePageVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden')
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

/**
 * `[ref, live]`: attach `ref` to the element that animates (or its widget's root); `live` is true only while it is
 * on or near the screen and the tab is visible. Looping animations run only while live, so a page left open
 * does no animation work for widgets scrolled out of view. Where IntersectionObserver is missing (tests), always live.
 */
export function useOnScreen<T extends Element = Element>(): [(el: T | null) => void, boolean] {
  const [el, setEl] = useState<T | null>(null)
  const [near, setNear] = useState(() => !canObserve())
  const visible = usePageVisible()
  useEffect(() => {
    if (!el || !canObserve()) return
    return watch(el, setNear)
  }, [el])
  return [setEl, near && visible]
}

/**
 * True inside a figure that is off-screen: a figure's root provides it from useOnScreen, and the looping parts
 * drawn inside it (flames, smoke, bubbles…) read it with useOffScreen() and show their still version instead.
 */
export const OffScreen = createContext(false)
export const useOffScreen = () => useContext(OffScreen)

/**
 * Seconds of animation while `on`, ticking every frame. When `on` turns false (reduced motion, off-screen, a still
 * picture) the value holds where it was, and it carries on from there when `on` returns.
 */
export function usePhase(on: boolean) {
  const [phase, setPhase] = useState(0)
  const elapsed = useRef(0)
  useEffect(() => {
    if (!on || typeof requestAnimationFrame === 'undefined') return
    let raf = 0
    let t0 = -1
    const loop = (t: number) => {
      if (t0 < 0) t0 = t - elapsed.current * 1000
      elapsed.current = (t - t0) / 1000
      setPhase(elapsed.current)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [on])
  return phase
}

/** A number that springs towards `target`, or jumps straight there under reduced motion. */
export function useTween(target: number, reduce: boolean, opts: { stiffness?: number; damping?: number } = {}) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  const { stiffness = 70, damping = 13 } = opts
  useEffect(() => {
    if (reduce) {
      cur.current = target
      return
    }
    const c = animate(cur.current, target, {
      type: 'spring',
      stiffness,
      damping,
      onUpdate: x => {
        cur.current = x
        setV(x)
      },
    })
    return () => c.stop()
  }, [target, reduce, stiffness, damping])
  return reduce ? target : v
}
