import { lazy, Suspense, type ComponentType } from 'react'

/**
 * The four interactive explainers (#44) load on demand, each in its own chunk, so the lesson content stays
 * small. The placeholder keeps roughly the widget's height so the page doesn't jump when it arrives.
 */
function deferred(load: () => Promise<{ default: ComponentType }>, minHeight: number, label: string) {
  const Lazy = lazy(load)
  return function Deferred() {
    return (
      <Suspense fallback={<div className="widget widget-loading" style={{ minHeight }} role="status" aria-label={`Loading ${label}`} />}>
        <Lazy />
      </Suspense>
    )
  }
}

export const ChartMeasure = deferred(() => import('./ChartMeasure'), 560, 'the chart measuring tool')
export const UnderPower = deferred(() => import('./UnderPower'), 620, 'the under-power sandbox')
export const AnchorSequence = deferred(() => import('./AnchorSequence'), 520, 'the anchoring sequence')
export const TelltaleTrim = deferred(() => import('./TelltaleTrim'), 480, 'the telltale trim tool')
