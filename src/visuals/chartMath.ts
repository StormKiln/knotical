/**
 * Geometry for the practice chart in the distance-and-position explainer: a small Mercator chart excerpt
 * near Ottawa's latitude. Latitude is in decimal degrees north; longitude in decimal degrees WEST (positive),
 * so it reads the way it is printed on a Canadian chart.
 *
 * On a Mercator chart a minute of longitude is drawn the same width everywhere, but a minute of latitude is
 * drawn 1 / cos(latitude) times taller. One minute of latitude is one nautical mile; one minute of longitude is
 * only cos(latitude) nautical miles (about 0.70 nm here). That is why distance is measured on the latitude scale.
 */

const RAD = Math.PI / 180

export interface ChartFrame {
  /** south and north edges, decimal degrees N */
  south: number
  north: number
  /** west and east edges, decimal degrees W (west > east) */
  west: number
  east: number
  /** pixels per minute of longitude */
  k: number
  /** pixel position of the chart's top-left corner inside the drawing */
  x0: number
  y0: number
}

/** The practice chart: 45°20′N to 45°28′N, 075°54′W to 075°40′W (fictional water, real latitude). */
export const PRACTICE_CHART: ChartFrame = { south: 45 + 20 / 60, north: 45 + 28 / 60, west: 75 + 54 / 60, east: 75 + 40 / 60, k: 34, x0: 68, y0: 44 }

/** Mercator ordinate (dimensionless) of a latitude in degrees. */
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2))
const unmerc = (m: number) => (2 * Math.atan(Math.exp(m)) - Math.PI / 2) / RAD

/** Earth radius in chart pixels, so that one minute of longitude is `k` pixels wide. */
const radiusPx = (f: ChartFrame) => (f.k * 60) / RAD

export const chartWidth = (f: ChartFrame) => (f.west - f.east) * 60 * f.k
export const chartHeight = (f: ChartFrame) => (merc(f.north) - merc(f.south)) * radiusPx(f)

export function lonToX(f: ChartFrame, lonW: number) {
  return f.x0 + (f.west - lonW) * 60 * f.k
}
export function xToLon(f: ChartFrame, x: number) {
  return f.west - (x - f.x0) / (60 * f.k)
}
export function latToY(f: ChartFrame, lat: number) {
  return f.y0 + (merc(f.north) - merc(lat)) * radiusPx(f)
}
export function yToLat(f: ChartFrame, y: number) {
  return unmerc(merc(f.north) - (y - f.y0) / radiusPx(f))
}

/** Pixels per minute of latitude on the side scale, at a given latitude. */
export function latMinutePx(f: ChartFrame, lat: number) {
  return f.k / Math.cos(lat * RAD)
}

export interface Pt {
  x: number
  y: number
}

const spreadPx = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)
const midLat = (f: ChartFrame, a: Pt, b: Pt) => yToLat(f, (a.y + b.y) / 2)

/**
 * What the dividers read when you lay their spread on the latitude scale beside the two points (the correct
 * method): the number of minutes of latitude they span, which is the distance in nautical miles.
 */
export function measureOnLatScale(f: ChartFrame, a: Pt, b: Pt) {
  const spread = spreadPx(a, b)
  // level with the middle of the span, slid up or down only as far as needed to stay on the printed scale
  const top0 = f.y0
  const bottom0 = f.y0 + chartHeight(f)
  const mid = Math.max(top0 + spread / 2, Math.min(bottom0 - spread / 2, latToY(f, midLat(f, a, b))))
  const top = mid - spread / 2
  const bottom = mid + spread / 2
  return {
    nm: (yToLat(f, top) - yToLat(f, bottom)) * 60,
    /** where to draw the dividers on the side scale */
    top,
    bottom,
    lat: yToLat(f, mid),
  }
}

/** The (wrong) reading if you lay the same spread on the longitude scale: minutes of longitude, not nautical miles. */
export function readOnLonScale(f: ChartFrame, a: Pt, b: Pt) {
  return spreadPx(a, b) / f.k
}

/** True rhumb-line distance in nautical miles between two positions (lat N, lon W, degrees): the reference answer. */
export function rhumbNm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const dLat = (lat2 - lat1) * 60
  // Mercator-correct mean latitude for the departure
  const q = Math.abs(dLat) > 1e-9 ? (lat2 - lat1) * RAD / (merc(lat2) - merc(lat1)) : Math.cos(lat1 * RAD)
  const dep = (lon2 - lon1) * 60 * q
  return Math.hypot(dLat, dep)
}

/** Degrees and minutes to one decimal, as printed beside a position: 45°24.3′N, 075°47.1′W. */
export function fmtLat(lat: number) {
  return fmtDM(lat, 2) + 'N'
}
export function fmtLon(lonW: number) {
  return fmtDM(lonW, 3) + 'W'
}
function fmtDM(v: number, degDigits: number) {
  let d = Math.floor(v)
  let m = Math.round((v - d) * 600) / 10
  if (m >= 60) {
    d += 1
    m -= 60
  }
  return `${String(d).padStart(degDigits, '0')}°${m.toFixed(1).padStart(4, '0')}′`
}

/** Minutes past the whole degree, e.g. 45.4 → 24 (used to label scale ticks). */
export const minutesOf = (v: number) => Math.round((v - Math.floor(v)) * 60 * 10) / 10
