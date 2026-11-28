import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'

/** Seconds since mount, ticking every frame while `on`; frozen at 0 otherwise (reduced motion, still pictures). */
export function usePhase(on: boolean) {
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    if (!on || typeof requestAnimationFrame === 'undefined') return
    let raf = 0
    const t0 = performance.now()
    const loop = (t: number) => {
      setPhase((t - t0) / 1000)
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
