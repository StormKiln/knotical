import type { MouseEvent, RefObject } from 'react'
import { nearestPart, type Part } from '../content/parts'

/** What a dot needs: the boat-part diagrams pass full `Part`s, the chart excerpt its own spots. */
export type Spot = Pick<Part, 'id' | 'name' | 'x' | 'y'>

export interface HotspotProps {
  active?: string | null
  onPick?: (id: string) => void
  /** show hotspots without names (quiz mode) */
  anonymous?: boolean
  reveal?: { correct: string; picked?: string | null }
  /** only draw hotspots for these part ids (the active one is always drawn); default is all */
  show?: ReadonlySet<string>
}

/**
 * The tappable dots of a parts diagram (the deck plan and the bow-on rig view; the side view draws its own).
 * A pointer tap resolves to the nearest dot, as on the side view, because the tap areas overlap.
 */
export function Hotspots({ parts, svg, active, onPick, anonymous, reveal, show }: HotspotProps & { parts: readonly Spot[]; svg: RefObject<SVGSVGElement | null> }) {
  const drawn = parts.filter(p => !show || show.has(p.id) || p.id === active)
  const pickAt = (e: MouseEvent, own: string) => {
    const el = svg.current
    const m = el?.getScreenCTM?.()
    // keyboard/assistive-technology clicks have no position; they act on the focused spot
    if (!el || !m || e.detail === 0) return onPick?.(own)
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const u = pt.matrixTransform(m.inverse())
    onPick?.((nearestPart(drawn, u.x, u.y) ?? { id: own }).id)
  }
  return (
    <>
      {drawn.map(p => {
        const isActive = active === p.id
        const isCorrect = reveal?.correct === p.id
        const isWrong = reveal?.picked === p.id && !isCorrect
        return (
          <g
            key={p.id}
            className={`hotspot${isActive ? ' active' : ''}${isCorrect ? ' correct' : ''}${isWrong ? ' wrong' : ''}`}
            transform={`translate(${p.x} ${p.y})`}
            {...(anonymous ? { 'aria-hidden': true } : { role: 'button', tabIndex: onPick ? 0 : -1, 'aria-label': p.name })}
            onClick={e => pickAt(e, p.id)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onPick?.(p.id)
              }
            }}
          >
            <circle r="36" className="hs-hit" />
            <circle r="8" className="hs-dot" />
            <circle r="19" className="hs-focus" />
            {((isActive && !anonymous) || isCorrect) && <circle r="13" className="hs-ring" />}
          </g>
        )
      })}
    </>
  )
}
