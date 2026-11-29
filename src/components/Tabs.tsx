import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'

export interface TabItem {
  id: string
  /** what the tab shows; can be rich (a picture and a name) */
  label: ReactNode
}

/**
 * The one tab pattern (#283, #308): a segmented track whose selected tab is the raised white pill. One Tab stop for
 * the group (roving tabindex), ←/→ and Home/End move and select, and the content is a `tabpanel` named by its tab.
 * `variant="cards"` lays out tabs with pictures (the buoy gallery) in the same track.
 */
export function Tabs({ items, value, onChange, label, variant, children, panelClassName }: { items: TabItem[]; value: number; onChange: (i: number) => void; label: string; variant?: 'cards'; children: ReactNode; panelClassName?: string }) {
  const base = useId().replace(/:/g, '')
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? value + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? value - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null
    if (n === null) return
    e.preventDefault()
    const next = (n + items.length) % items.length
    onChange(next)
    refs.current[next]?.focus()
  }
  return (
    <>
      <div className={`segmented tabs${variant ? ` tabs-${variant}` : ''}`} role="tablist" aria-label={label} onKeyDown={key}>
        {items.map((t, i) => (
          <button
            key={t.id}
            ref={el => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={value === i}
            aria-controls={`${base}-panel`}
            tabIndex={value === i ? 0 : -1}
            className={value === i ? 'on' : ''}
            onClick={() => onChange(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${value}`} className={panelClassName}>
        {children}
      </div>
    </>
  )
}
