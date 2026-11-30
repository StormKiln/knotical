import { Fragment, useCallback, useEffect, useState, type ComponentType } from 'react'
import { ATTRIBUTION_PARTS } from '../../lib/liveChart'
import '../../liveChart.css'
// type only, so the map chunk is not pulled in
import type { MapFailure } from './LiveChartMap'

type MapComponent = ComponentType<{ onFailed?: (why: MapFailure) => void }>

const useOnline = () => {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

/** "Find it" prompts. Both are answered by rules already in the lessons (lateral system; chart light characters). */
const PROMPTS: { q: string; a: string }[] = [
  {
    q: 'Find an all-red buoy or beacon. Going upstream, which side do you leave it on?',
    a: 'Starboard: red is starboard going upstream (“red, right, returning”), and green is port.',
  },
  {
    q: 'Find a lit mark and zoom in to read its label. Is the light flashing, occulting or isophase?',
    a: 'Compare light with dark over one period. Flashing has less light than dark, occulting has more, isophase is exactly equal. The label gives the rhythm, then the colour, then the period.',
  },
]

export function LiveChart() {
  const [open, setOpen] = useState(false)
  const [MapView, setMapView] = useState<MapComponent | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [mapFailed, setMapFailed] = useState<MapFailure | null>(null)
  const online = useOnline()
  const onFailed = useCallback((why: MapFailure) => setMapFailed(why), [])

  useEffect(() => {
    if (!open || !online || MapView) return
    let live = true
    // the map library and its CSS are fetched here, on the first open
    import('./LiveChartMap').then(
      m => live && setMapView(() => m.default),
      () => live && setLoadFailed(true),
    )
    return () => {
      live = false
    }
  }, [open, online, MapView])

  const toggle = () => {
    setOpen(o => !o)
    setMapFailed(null)
    setLoadFailed(false)
  }

  return (
    <div className="widget live-chart">
      <p className="widget-sub">Optional, online only: look at a real chart of the Ottawa River.</p>
      <div className="callout callout-warn live-chart-warn">
        <p className="callout-title box-title">Not for navigation</p>
        <p>
          This is a map to look at and recognise marks on, not a chart to navigate by. It is built by volunteers, so marks may be missing or out of date. Navigate with the official charts published by the Canadian Hydrographic Service.
        </p>
      </div>
      <button type="button" className="live-chart-toggle" aria-expanded={open} aria-controls="live-chart-panel" onClick={toggle}>
        {open ? 'Close the real chart' : 'Open the real chart (online)'}
      </button>
      {open && (
        <div id="live-chart-panel" className="live-chart-panel">
          {!online ? (
            <p className="live-chart-msg" role="status">
              You are offline, so the real chart cannot load. Everything else in the lesson works without a connection. Come back when you are online.
            </p>
          ) : loadFailed ? (
            <p className="live-chart-msg" role="status">
              The map could not be loaded. Check your connection, then close and reopen the panel.
            </p>
          ) : !MapView ? (
            <p className="widget-note" role="status">
              Loading the map…
            </p>
          ) : mapFailed === 'webgl' ? (
            <p className="live-chart-msg" role="status">
              This browser or device cannot draw the map (it needs WebGL, which may be switched off). Everything else in the lesson works without it.
            </p>
          ) : mapFailed ? (
            <p className="live-chart-msg" role="status">
              The map tiles are not loading. Check your connection, then close and reopen the panel.
            </p>
          ) : (
            <>
              <MapView onFailed={onFailed} />
              <p className="live-chart-attr">
                {ATTRIBUTION_PARTS.map(p => (
                  <Fragment key={p.text}>
                    {p.before}
                    <a href={p.href} target="_blank" rel="noopener noreferrer">
                      {p.text}
                    </a>
                    {p.after}
                  </Fragment>
                ))}
              </p>
              <p className="widget-sub">Find it on the map. Coverage is mapped by volunteers, so pan along the river if you see no marks.</p>
              <ul className="live-chart-prompts">
                {PROMPTS.map(p => (
                  <li key={p.q}>
                    <details>
                      <summary>{p.q}</summary>
                      <p>{p.a}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
