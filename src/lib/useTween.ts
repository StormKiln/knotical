import { useEffect, useState } from 'react'

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * Animate an array of numbers towards `target` (easing in and out over `ms`), returning the current values.
 * With `instant` (while dragging) or reduced motion it follows the target directly. `wrap` marks indexes that
 * are angles in degrees, which turn the short way round.
 */
export function useTween(target: number[], { ms = 650, instant = false, reduce = false, wrap = [] as number[] } = {}) {
  const animate = !(instant || reduce) && typeof requestAnimationFrame !== 'undefined'
  const [shown, setShown] = useState(target)
  const key = target.join(',')
  const wrapKey = wrap.join(',')
  // following directly: keep the animation's starting point in step with the target
  if (!animate && shown.join(',') !== key) setShown(target)
  useEffect(() => {
    if (!animate) return
    const to = key.split(',').map(Number)
    const turns = wrapKey ? wrapKey.split(',').map(Number) : []
    let from: number[] | null = null
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const e = ease(Math.min(1, (now - start) / ms))
      setShown(prev => {
        from ??= prev
        const f = from
        return to.map((v, i) => {
          const a = f[i] ?? v
          let d = v - a
          if (turns.includes(i)) d = ((((d + 180) % 360) + 360) % 360) - 180
          return a + d * e
        })
      })
      if (now - start < ms) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key, wrapKey, animate, ms])
  return animate ? shown : target
}
