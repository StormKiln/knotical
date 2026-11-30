import type { Spot } from './Hotspots'

/**
 * The parts of a chart the excerpt explains (#423). Every explanation is the lesson's own wording: the chart lesson
 * (charts:chart), the distance and position lesson (charts:position) and the Acts, regulations and publications
 * lesson (the Navigation Safety Regulations, 2020). Nothing here rests on an open instructor question, so the scale
 * entry gives the ratio rule and leaves the large-versus-small label for 1:40 000 out (vii-a-chart-scale).
 *
 * Positions are in the excerpt's own viewBox (0 0 600 420).
 */
export interface ExcerptPart extends Spot {
  def: string
}

export const EXCERPT_PARTS: readonly ExcerptPart[] = [
  {
    id: 'title',
    name: 'Title block',
    def: 'Chart name and number, scale, projection, and the units used for depths, heights and clearances (feet, fathoms or metres). Metric charts also say “Metric” in magenta on the border.',
    x: 452,
    y: 70,
  },
  {
    id: 'scale',
    name: 'Scale',
    def: 'A ratio such as 1:40 000: one unit on the chart is 40 000 of the same unit on the water (1 cm is 400 m; 1 ft is 40 000 ft). The bigger the second number, the smaller the scale: more area, less detail. Use the largest-scale chart you have for close work near hazards and harbours.',
    x: 452,
    y: 118,
  },
  {
    id: 'datum',
    name: 'Chart datum',
    def: 'The reference level for depths: a low water level that the water seldom falls below. Depths are measured down from it. In tidal waters Canadian charts use Lower Low Water, Large Tide (LLWLT); older charts may call it Lowest Normal Tide (LNT).',
    x: 452,
    y: 166,
  },
  {
    id: 'soundings',
    name: 'Soundings and units',
    def: 'The title block tells you the units. On a metric chart the small figure is decimetres: 4₁ is 4.1 m. On an older imperial chart, a sounding that seems to show a fraction is really fathoms and feet: 3₄ means 3 fathoms 4 feet, which is 22 ft (1 fathom = 6 ft). A chart never shows fractions of a foot.',
    // beside the 4₁ sounding, the lesson's own example, without covering it
    x: 150,
    y: 196,
  },
  {
    id: 'colours',
    name: 'Colours',
    def: 'Buff/yellow is land. Blue is shallow water. White is deeper water. Green is the drying area between high and low water that covers and uncovers.',
    x: 300,
    y: 112,
  },
  {
    id: 'latscale',
    name: 'Latitude scale',
    def: 'Measure distance on the latitude scale on the left and right edges: 1 minute of latitude = 1 nautical mile, 1 degree = 60 nm. Never use the longitude scale along the top and bottom; it shrinks as you go north.',
    x: 58,
    y: 300,
  },
  {
    id: 'rose',
    name: 'Compass rose',
    def: 'Charts print one or more compass roses in magenta. The outer ring is in degrees true, with 000 pointing to true north. The inner ring is in degrees magnetic, turned by the local variation, which is printed in the middle with the year and its yearly change. Use the rose nearest your position.',
    x: 396,
    y: 270,
  },
  {
    id: 'edition',
    name: 'Edition date',
    def: 'Which edition of the chart this is. In unfamiliar waters the Navigation Safety Regulations, 2020 have a 10 m boat carry the most recent charts for the area, at their largest scale, and the annual edition of Notices to Mariners.',
    x: 452,
    y: 318,
  },
]

/**
 * The excerpt's chart frame in the viewBox, and the minutes past 45° N and 75° W its edges show. Five minutes of
 * latitude and eight of longitude: near 45°22′ N a minute of longitude is cos(latitude), about 0.70, of a minute of
 * latitude, so the longitude scale is drawn narrower, as on a real Mercator chart (the lesson: it shrinks going north).
 */
export const EXCERPT_CHART = { x0: 65, x1: 420, y0: 44, y1: 360, lat: [20, 25], lon: [44, 52] } as const
const { x0, x1, y0, y1, lat, lon } = EXCERPT_CHART
/** Where a minute of latitude (past 45° N) sits up the side scale. */
export const excerptY = (m: number) => y1 - (m - lat[0]) * ((y1 - y0) / (lat[1] - lat[0]))
/** Where a minute of longitude (past 75° W) sits along the top scale: west is to the left. */
export const excerptX = (m: number) => x1 - (m - lon[0]) * ((x1 - x0) / (lon[1] - lon[0]))

export const EXCERPT_IDS = EXCERPT_PARTS.map(p => p.id)

export const excerptPart = (id: string) => EXCERPT_PARTS.find(p => p.id === id)

/** The part after (or before) `id` in list order, wrapping round; the first one when nothing is picked. */
export function stepPart(id: string | null, dir: 1 | -1): string {
  const i = id ? EXCERPT_IDS.indexOf(id) : -1
  if (i < 0) return EXCERPT_IDS[dir === 1 ? 0 : EXCERPT_IDS.length - 1]
  return EXCERPT_IDS[(i + dir + EXCERPT_IDS.length) % EXCERPT_IDS.length]
}
