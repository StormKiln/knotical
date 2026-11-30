import { lazy, Suspense } from 'react'

const Lazy = lazy(() => import('./CrewCommands'))

/** Loads the call-and-response drill (#420) in its own chunk, holding its place while it arrives. */
export function CrewCommandsDrill() {
  return (
    <Suspense fallback={<div className="widget widget-loading" style={{ minHeight: 380 }} role="status" aria-label="Loading the call-and-response drill" />}>
      <Lazy />
    </Suspense>
  )
}
