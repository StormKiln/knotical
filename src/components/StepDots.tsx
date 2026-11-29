import type { ReactNode } from 'react'

export interface StepDot {
  key: string
  /** the number (or mark) on the dot */
  n: ReactNode
  /** visible title, shown by the `labelled` variant */
  title?: ReactNode
  /** accessible name when the dot shows only a number */
  label?: string
  /** this item's position in the whole sequence, when a sequence is split over several lists (refuelling groups) */
  at?: number
  /** an optional step outside the numbered sequence: drawn dashed */
  extra?: boolean
  disabled?: boolean
}

/**
 * The one step indicator (#283): sailing and undersail procedures, refuelling, the PFD check, jiffy reefing, reboarding
 * and the capacity-plate parts list all render through this, so "current", "done" and "to come" look the same everywhere.
 * `mode="step"` marks the current item `aria-current="step"` and earlier ones done; `mode="pick"` is a set of
 * pressed/unpressed items with no order (the capacity plate's parts).
 */
export function StepDots({
  items,
  current,
  onPick,
  label,
  labelledBy,
  variant = 'dots',
  mode = 'step',
}: {
  items: StepDot[]
  current: number
  onPick: (i: number) => void
  label?: string
  labelledBy?: string
  variant?: 'dots' | 'labelled'
  mode?: 'step' | 'pick'
}) {
  return (
    <ol className={`step-dots step-dots-${variant}`} aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy}>
      {items.map((it, j) => {
        const i = it.at ?? j
        const on = i === current
        const cls = `step-dot${on ? ' on' : mode === 'step' && i < current ? ' done' : ''}${it.extra ? ' extra' : ''}`
        return (
          <li key={it.key}>
            <button type="button" className={cls} aria-current={mode === 'step' && on ? 'step' : undefined} aria-pressed={mode === 'pick' ? on : undefined} aria-label={it.label} disabled={it.disabled} onClick={() => onPick(i)}>
              {variant === 'dots' ? (
                it.n
              ) : (
                <>
                  <span className="step-dot-n" aria-hidden={mode === 'pick' || undefined}>
                    {it.n}
                  </span>
                  <span className="step-dot-t">{it.title}</span>
                </>
              )}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
