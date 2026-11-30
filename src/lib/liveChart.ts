// Live chart (#435): the map style and tile-health logic for the optional "real chart" panel.
// Kept free of maplibre imports so it stays in the main bundle's tests and the map library stays in its own lazy chunk.
import type { StyleSpecification } from 'maplibre-gl'

export const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const SEAMARK_TILES = 'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'
/** Both hosts are fetched live by the map and must never be cached by the service worker (see vite.config.ts). */
export const TILE_HOSTS = ['tile.openstreetmap.org', 'tiles.openseamap.org'] as const

/**
 * Shown beside the map. The map's own control is switched off so this text is always visible. Each credit links to
 * its source, as OpenStreetMap's attribution guidelines ask (a link to its copyright page).
 */
export const ATTRIBUTION_PARTS: { before: string; text: string; href: string; after?: string }[] = [
  { before: '© ', text: 'OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
  { before: ', © ', text: 'OpenSeaMap contributors', href: 'https://openseamap.org/' },
  { before: ' (', text: 'ODbL', href: 'https://opendatacommons.org/licenses/odbl/', after: ')' },
]

/** The Ottawa River at Britannia Bay, west of downtown Ottawa: [longitude, latitude]. */
export const CENTRE: [number, number] = [-75.805, 45.365]
export const START_ZOOM = 12

export function liveChartStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      osm: { type: 'raster', tiles: [OSM_TILES], tileSize: 256, maxzoom: 19 },
      seamark: { type: 'raster', tiles: [SEAMARK_TILES], tileSize: 256, maxzoom: 18 },
    },
    layers: [
      { id: 'osm', type: 'raster', source: 'osm' },
      { id: 'seamark', type: 'raster', source: 'seamark' },
    ],
  }
}

/**
 * Decides when the base map is "not loading". Only the base layer counts: the seamark host may answer an empty
 * tile with an error where no marks are mapped, which is not a fault.
 */
export function createTileHealth(limit = 3) {
  let loaded = 0
  let failed = 0
  return {
    tileLoaded() {
      loaded += 1
    },
    /** Returns true once the base layer has failed `limit` times without ever loading a tile. */
    baseFailed() {
      failed += 1
      return loaded === 0 && failed >= limit
    },
  }
}
