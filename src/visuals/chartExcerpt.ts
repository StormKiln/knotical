import type { Part } from "../content/parts";

/**
 * The parts of a chart the excerpt explains (#423). Every explanation is the lesson's own wording: the chart lesson
 * (charts:chart), the distance and position lesson (charts:position) and the publications lesson (the Navigation
 * Safety Regulations, 2020, in the Acts, regulations and publications lesson). Nothing here rests on an open
 * instructor question, so the scale entry gives the ratio rule and leaves the large-versus-small label out.
 *
 * Positions are in the excerpt's own viewBox (0 0 600 420).
 */
export interface ExcerptPart extends Part {
  /** the lesson the wording comes from, for the reader */
  from: string;
}

const P = (
  id: string,
  name: string,
  def: string,
  x: number,
  y: number,
  from: string,
): ExcerptPart => ({ id, name, def, x, y, group: "deck", from });

export const EXCERPT_PARTS: readonly ExcerptPart[] = [
  P(
    "title",
    "Title block",
    "Chart name and number, scale, projection, and the units used for depths, heights and clearances (feet, fathoms or metres). Metric charts also say “Metric” in magenta on the border.",
    452,
    70,
    "What a chart tells you",
  ),
  P(
    "scale",
    "Scale",
    "A ratio such as 1:40 000: one unit on the chart is 40 000 of the same unit on the water (1 cm is 400 m; 1 ft is 40 000 ft). The bigger the second number, the smaller the scale: more area, less detail. Use the largest-scale chart you have for close work near hazards and harbours.",
    452,
    118,
    "What a chart tells you",
  ),
  P(
    "datum",
    "Chart datum",
    "The reference level for depths: a low water level that the water seldom falls below. Depths are measured down from it. In tidal waters Canadian charts use Lower Low Water, Large Tide (LLWLT); older charts may call it Lowest Normal Tide (LNT).",
    452,
    166,
    "What a chart tells you",
  ),
  P(
    "soundings",
    "Soundings and units",
    "The title block tells you the units. On a metric chart the small figure is decimetres: 4₁ is 4.1 m. On an older imperial chart, a sounding that seems to show a fraction is really fathoms and feet: 3₄ means 3 fathoms 4 feet, which is 22 ft (1 fathom = 6 ft). A chart never shows fractions of a foot.",
    214,
    214,
    "What a chart tells you",
  ),
  P(
    "colours",
    "Colours",
    "Buff/yellow is land. Blue is shallow water. White is deeper water. Green is the drying area between high and low water that covers and uncovers.",
    300,
    112,
    "What a chart tells you",
  ),
  P(
    "latscale",
    "Latitude scale",
    "Measure distance on the latitude scale on the left and right edges: 1 minute of latitude = 1 nautical mile, 1 degree = 60 nm. Never use the longitude scale along the top and bottom; it shrinks as you go north.",
    58,
    300,
    "Distance and position",
  ),
  P(
    "rose",
    "Compass rose",
    "Charts print one or more compass roses in magenta. The outer ring is in degrees true, with 000 pointing to true north. The inner ring is in degrees magnetic, turned by the local variation, which is printed in the middle with the year and its yearly change. Use the rose nearest your position.",
    396,
    270,
    "Distance and position",
  ),
  P(
    "edition",
    "Edition date",
    "A boat in unfamiliar waters needs the most recent charts for the area, at their largest scale, and the annual edition of Notices to Mariners (the Navigation Safety Regulations, 2020). The edition date printed on the chart is where you see how recent your copy is.",
    452,
    318,
    "Acts, regulations and publications",
  ),
];

export const EXCERPT_IDS = EXCERPT_PARTS.map((p) => p.id);

export const excerptPart = (id: string) =>
  EXCERPT_PARTS.find((p) => p.id === id);

/** The part after (or before) `id` in list order, wrapping round; the first one when nothing is picked. */
export function stepPart(id: string | null, dir: 1 | -1): string {
  const i = id ? EXCERPT_IDS.indexOf(id) : -1;
  if (i < 0) return EXCERPT_IDS[dir === 1 ? 0 : EXCERPT_IDS.length - 1];
  return EXCERPT_IDS[(i + dir + EXCERPT_IDS.length) % EXCERPT_IDS.length];
}
