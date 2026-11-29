import type { ReactNode } from 'react'

/**
 * Reserves the height of the tallest of `sizes` and shows `children` in that space, so text that changes with a
 * selection doesn't push the controls around it up and down (#279). The sizers are invisible and hidden from
 * assistive tech; each should be rendered with the same classes as the real content.
 */
export function StableSlot({ sizes, className, children }: { sizes: ReactNode[]; className?: string; children: ReactNode }) {
  return (
    <div className={`stable-slot${className ? ` ${className}` : ''}`}>
      {sizes.map((s, i) => (
        <div key={i} className="stable-sizer" aria-hidden="true">
          {s}
        </div>
      ))}
      {children}
    </div>
  )
}
