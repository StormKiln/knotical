import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'

/** How long a slider has to rest before its readout is announced. */
export const SETTLE_MS = 600
/** How long an announcement stays in the live region before it is emptied (so browse mode doesn't read it twice). */
export const CLEAR_MS = 7000

type Props = HTMLAttributes<HTMLElement> & { as?: 'div' | 'p'; children: ReactNode; delay?: number }

/**
 * A slider readout that screen readers hear once, after the slider stops moving, instead of on every step.
 *
 * The visible text renders straight away and is not itself live. A hidden polite region inside it gets a copy
 * of the text once it has been unchanged for `delay` ms (the slider already speaks its own value through
 * `aria-valuetext`), and is emptied again a few seconds later. Nothing is announced on first render.
 */
export function LiveReadout({ as: Tag = 'div', children, delay = SETTLE_MS, ...rest }: Props) {
  const root = useRef<HTMLElement>(null)
  const live = useRef<HTMLSpanElement>(null)
  const seen = useRef<string | null>(null)
  const timers = useRef<number[]>([])
  const stop = () => {
    for (const t of timers.current) window.clearTimeout(t)
    timers.current = []
  }
  useLayoutEffect(() => {
    const el = root.current
    const out = live.current
    if (!el || !out) return
    const text = [...el.childNodes]
      .filter(n => n !== out)
      .map(n => n.textContent ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (text === seen.current) return
    const first = seen.current === null
    seen.current = text
    if (first) return
    stop()
    out.textContent = ''
    timers.current.push(
      window.setTimeout(() => {
        out.textContent = text
        timers.current.push(window.setTimeout(() => (out.textContent = ''), CLEAR_MS))
      }, delay),
    )
  })
  useEffect(() => stop, [])
  return (
    <Tag ref={root as never} {...rest}>
      {children}
      <span ref={live} className="sr-only" aria-live="polite" />
    </Tag>
  )
}
