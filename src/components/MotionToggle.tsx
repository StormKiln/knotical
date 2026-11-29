import { setMotionPaused, useMotionPaused } from '../lib/motion'

/**
 * The site-wide "Pause animations" switch (#309, WCAG 2.2.2): stops every looping animation, the same as the
 * OS reduce-motion setting, and is remembered on this device.
 */
export function MotionToggle() {
  const paused = useMotionPaused()
  return (
    <button type="button" className="motion-toggle" aria-pressed={paused} onClick={() => setMotionPaused(!paused)}>
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        {paused ? <path d="M6 4 L16 10 L6 16 Z" fill="currentColor" /> : <path d="M5 4 h3.5 v12 H5 Z M11.5 4 H15 v12 h-3.5 Z" fill="currentColor" />}
      </svg>
      {paused ? 'Play animations' : 'Pause animations'}
    </button>
  )
}
