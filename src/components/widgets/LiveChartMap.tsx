// The MapLibre map itself. Loaded only when the student opens the panel (see LiveChart.tsx), so maplibre-gl and
// its CSS land in their own chunk.
import { useEffect, useRef } from 'react'
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl'
// the tile worker, as its own emitted file: without this the bundled map cannot find it
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useReducedMotion } from '../../lib/motion'
import { CENTRE, START_ZOOM, createTileHealth, liveChartStyle } from '../../lib/liveChart'

setWorkerUrl(workerUrl)

export type MapFailure = 'webgl' | 'tiles'

export default function LiveChartMap({ onFailed }: { onFailed?: (why: MapFailure) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const el = box.current
    if (!el) return
    const health = createTileHealth()
    let map: MapLibreMap
    try {
      map = new MapLibreMap({
        container: el,
        style: liveChartStyle(),
        center: CENTRE,
        zoom: START_ZOOM,
        minZoom: 8,
        maxZoom: 18,
        // our own attribution line is always visible below the map
        attributionControl: false,
        fadeDuration: reduce ? 0 : 300,
        cooperativeGestures: true,
      })
    } catch {
      // no WebGL: the map cannot draw at all, whatever the connection
      onFailed?.('webgl')
      return
    }
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    map.on('data', e => {
      if (e.dataType === 'source' && 'tile' in e && e.sourceId === 'osm') health.tileLoaded()
    })
    map.on('error', e => {
      if ((e as { sourceId?: string }).sourceId === 'osm' && health.baseFailed()) {
        onFailed?.('tiles')
      }
    })
    return () => map.remove()
  }, [reduce, onFailed])

  return <div ref={box} className="live-chart-map" role="region" aria-label="Interactive map of the Ottawa River with seamarks. Pinch or use the plus and minus buttons to zoom." />
}
