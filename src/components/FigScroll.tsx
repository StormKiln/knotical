import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * On phones, keeps a dense figure at least `min` px wide and lets it scroll sideways instead of shrinking its labels
 * to a few pixels (#286). Wider screens see the figure as before. While it actually overflows, the scroller is a
 * keyboard stop (arrow keys scroll it) with a name, as scrollable regions need to be.
 */
export function FigScroll({ min, label, children }: { min: number; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [overflows, setOverflows] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const check = () => setOverflows(el.scrollWidth > el.clientWidth + 1)
    const ro = new ResizeObserver(check)
    ro.observe(el)
    check()
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="fig-scroll" style={{ '--fig-min': `${min}px` } as CSSProperties} {...(overflows ? { tabIndex: 0, role: 'group', 'aria-label': `${label} (scroll sideways)` } : {})}>
      {children}
    </div>
  )
}
