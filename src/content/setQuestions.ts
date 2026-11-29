import type { BankItem, Question, SetQ } from '../quiz/types'
import { between, coin, pick } from '../lib/random'
import { ftM } from '../lib/units'
import { BANDS, NO_GO, POINTS, norm, type PointName } from '../visuals/sailing'
import { COMPASS_WORD, compass } from '../visuals/leeShore'
import { idealSheet, telltales } from '../visuals/telltales'
import { TIDE_TABLE, fmt, tideAt, toMin } from '../visuals/tides'
import { SCOPE_RULES, ratio, rodeNeeded } from './terms'

/**
 * "Set the figure" questions (#380, #384): the student turns the boat, the wind arrow, the jib sheet, the tide cursor or
 * the anchor rode, and the band they must land in comes from the same tables the multiple-choice items are keyed from
 * (the point-of-sail bands in sailing.ts, idealSheet in telltales.ts, the tide curve in tides.ts, SCOPE_RULES in terms.ts).
 */

type Point = (typeof POINTS)[number]
type Tack = 'port' | 'starboard'

const ORDER: readonly Point[] = POINTS
const lower = (p: string) => p.toLowerCase()
const aOrAn = (p: string) => (/^[aeiou]/i.test(p) ? 'an' : 'a')
const name = (p: Point) => BANDS.find(b => b.name === p)!.short
const bandOfPoint = (p: Point) => BANDS.find(b => b.name === (p as PointName))!
/** the deck's approximate band, for the answer text: "100° to 160°" */
const approx = (p: Point) => `${bandOfPoint(p).from}° to ${bandOfPoint(p).to}°`

/** The wind angles (off the bow, whole degrees) that count as a point of sail: the same test pointOfSail() makes. */
function twaRange(p: Point): [number, number] {
  const b = bandOfPoint(p)
  // a band ends just short of the next one's first degree, except the beam reach (which keeps its 100°) and the run; so a broad reach starts one past it
  return [p === 'Broad reach' ? b.from + 1 : b.from, p === 'Beam reach' || p === 'Running' ? b.to : b.to - 1]
}

/** Compass headings, as a band, that put the boat on point `p` on `tack` with the wind from `wind`; a run is on either side of dead astern. */
export function headingBand(p: Point, tack: Tack | 'either', wind = 0): { min: number; max: number } {
  const [lo, hi] = twaRange(p)
  if (p === 'Running' || tack === 'either') return { min: norm(wind + 180 - (180 - lo)), max: norm(wind + 180 + (180 - lo)) }
  return tack === 'port' ? { min: norm(wind + lo), max: norm(wind + hi) } : { min: norm(wind - hi), max: norm(wind - lo) }
}

/** A heading on `p` and `tack` somewhere inside its band, clear of the band's edges when it is wide enough. */
function headingIn(p: Point, tack: Tack, wind = 0) {
  const [lo, hi] = twaRange(p)
  const pad = hi - lo > 8 ? 4 : 0
  const a = between(lo + pad, hi - pad)
  return norm(wind + (tack === 'port' ? a : -a))
}

const outside = (min: number, max: number, v: number) => norm(v - min) > norm(max - min)
/** A start heading well away from the band, so the answer is never already set. */
function startAway(min: number, max: number, from: () => number) {
  for (let i = 0; i < 20; i++) {
    const v = from()
    if (outside(min, max, v) && Math.abs(norm(v - min + 180) - 180) > 12 && Math.abs(norm(v - max + 180) - 180) > 12) return v
  }
  return norm(max + 90)
}

const tackWord = (t: Tack) => `${t} tack`
const WHY: Record<Point, string> = {
  'Close-hauled': 'as close to the wind as it will sail, sails pulled in tight',
  'Close reach': 'between close-hauled and a beam reach',
  'Beam reach': 'the wind is coming from directly abeam',
  'Broad reach': 'the wind is coming from behind the beam, over the quarter',
  Running: 'the wind is coming from (nearly) dead astern',
}
const OVER = (t: Tack) => `On ${tackWord(t)} the wind comes over the ${t} side of the boat.`

const set = (q: Omit<SetQ, 'kind'>): SetQ => ({ kind: 'set', ...q })

/** "Turn the boat onto a broad reach on starboard tack": the dial, with the wind from the top (sailing items 58-61). */
const setPointQ = (): Question => {
  const p = pick(ORDER)
  const t: Tack = coin() ? 'port' : 'starboard'
  const run = p === 'Running'
  const { min, max } = headingBand(p, t)
  const other = pick(ORDER.filter(x => x !== p))
  const start = startAway(min, max, () => headingIn(other, coin() ? 'port' : 'starboard'))
  const b = bandOfPoint(p)
  return set({
    prompt: run ? 'Turn the boat onto a run, with the wind coming from dead astern.' : `Turn the boat onto ${aOrAn(name(p))} ${lower(name(p))}, on ${tackWord(t)}.`,
    figure: 'pos',
    start,
    target: { min, max, side: run ? undefined : t },
    answer: run ? 'A run, wind from astern (about 160° to 180° off the bow, either side)' : `${name(p)}, ${tackWord(t)} (wind about ${approx(p)} off the bow, on the ${t} side)`,
    explain: `${name(p)}: ${b.range}. ${run ? 'Dead downwind the tack is named opposite the boom, so either side of dead astern is a run.' : `${WHY[p]}. ${OVER(t)}`} Turning the boat to put the wind at the right angle is the skill: the name follows from the angle.`,
    key: 'set-point',
  })
}

/** "Put it on starboard tack, still on a close reach": the same point on the other side of the wind (sailing items 62-65). */
const setTackQ = (): Question => {
  const p = pick(ORDER.filter(x => x !== 'Running'))
  const from: Tack = coin() ? 'port' : 'starboard'
  const to: Tack = from === 'port' ? 'starboard' : 'port'
  const { min, max } = headingBand(p, to)
  const through = p === 'Broad reach' ? 'across the stern (gybing)' : p === 'Beam reach' ? 'either through the wind (tacking) or across the stern (gybing)' : 'through the wind (tacking)'
  return set({
    prompt: `The boat is on ${aOrAn(name(p))} ${lower(name(p))}, on ${tackWord(from)}. Turn it onto ${tackWord(to)}, keeping the same point of sail.`,
    figure: 'pos',
    start: headingIn(p, from),
    target: { min, max, side: to },
    answer: `${name(p)}, ${tackWord(to)} (the wind over the ${to} side, about ${approx(p)} off the bow)`,
    explain: `The tack is the side the wind comes over. To change from ${tackWord(from)} to ${tackWord(to)} the boat turns ${through}, so the wind ends up over the ${to} side at about the same angle (${bandOfPoint(p).range}).`,
    scene: { hideSide: true },
    key: 'set-tack',
  })
}

const WIND_POINTS = [0, 45, 90, 135, 180, 225, 270, 315]
const windWord = (b: number) => COMPASS_WORD[compass(b)]
const windBand = (from: number) => ({ min: norm(from - 22), max: norm(from + 22) })

/** "The wind is from the north-west. Set the wind arrow." (sailing items 23-24); the other way round names where it is blowing to. */
const setWindQ = (): Question => {
  const from = pick(WIND_POINTS)
  const to = norm(from + 180)
  const towards = coin()
  const { min, max } = windBand(from)
  return set({
    prompt: towards ? `The wind is blowing towards the ${windWord(to)}. Set the wind arrow where the wind comes from.` : `The wind is from the ${windWord(from)}. Set the wind arrow.`,
    figure: 'wind',
    start: startAway(min, max, () => pick(WIND_POINTS)),
    target: { min, max },
    answer: `The arrow starting at ${windWord(from)} (${from}°), pointing across to ${windWord(to)}`,
    explain: `A wind is named for where it blows from, so a ${windWord(from)} wind blows from the ${windWord(from)} towards the ${windWord(to)}: the arrow starts at ${windWord(from)}. Within about 22° counts, since the compass points are 45° apart.`,
    key: towards ? 'set-wind-to' : 'set-wind-from',
  })
}

/** "Head up from a broad reach onto a close reach" (sailing items 25-26): turn the boat the right way. */
const setTurnQ = (): Question => {
  const t: Tack = coin() ? 'port' : 'starboard'
  const pts = ORDER.filter(x => x !== 'Running')
  const up = coin()
  const from = pick(up ? pts.slice(1) : pts.slice(0, -1))
  const to = pick(up ? pts.slice(0, pts.indexOf(from)) : pts.slice(pts.indexOf(from) + 1))
  const { min, max } = headingBand(to, t)
  return set({
    prompt: `The boat is on ${aOrAn(name(from))} ${lower(name(from))}, ${tackWord(t)}. ${up ? 'Head up' : 'Bear away'} onto ${aOrAn(name(to))} ${lower(name(to))}.`,
    figure: 'pos',
    start: headingIn(from, t),
    target: { min, max, side: t },
    answer: `${name(to)}, ${tackWord(t)} (wind about ${approx(to)} off the bow)`,
    explain: up ? `Heading up turns the bow towards the wind, so the wind angle gets smaller: ${lower(name(to))} is ${bandOfPoint(to).range}. Harden the sheets as you go.` : `Bearing away turns the bow away from the wind, so the wind angle gets bigger: ${lower(name(to))} is ${bandOfPoint(to).range}. Ease the sheets as you go.`,
    key: 'set-turn',
  })
}

/** With the wind from somewhere other than the top of the picture: steer a compass heading for a point of sail. */
const setCompassQ = (): Question => {
  const w = pick(WIND_POINTS.filter(x => x !== 0))
  const p = pick(ORDER)
  const t: Tack = coin() ? 'port' : 'starboard'
  const { min, max } = headingBand(p, t, w)
  const other = pick(ORDER.filter(x => x !== p))
  return set({
    prompt: `The wind is from the ${windWord(w)} (${w}°). Steer a heading that puts the boat ${p === 'Running' ? 'on a run' : `on ${aOrAn(name(p))} ${lower(name(p))}, ${tackWord(t)}`}.`,
    figure: 'pos',
    start: startAway(min, max, () => headingIn(other, coin() ? 'port' : 'starboard', w)),
    target: { min, max, side: p === 'Running' ? undefined : t },
    answer: `A heading from ${Math.round(min)}° to ${Math.round(max)}° (${name(p)}${p === 'Running' ? '' : `, ${tackWord(t)}`})`,
    explain: `The angles do not change with the compass: ${name(p)} is ${bandOfPoint(p).range}${p === 'Running' ? '' : `, with the wind over the ${t} side`}. With the wind from ${windWord(w)} (${w}°), that puts the bow between ${Math.round(min)}° and ${Math.round(max)}°.`,
    scene: { wind: w },
    key: 'set-compass',
  })
}

/** Items to spread through the sailing bank, in the slots the recognition versions use (the recognition items stay). */
export const sailSetItems: BankItem[] = [...Array.from({ length: 4 }, () => setPointQ), ...Array.from({ length: 4 }, () => setTackQ), ...Array.from({ length: 2 }, () => setWindQ), ...Array.from({ length: 2 }, () => setTurnQ), setCompassQ, setCompassQ]

/* ---------- trim ---------- */

const TOL_BAND = (ideal: number) => ({ min: Math.ceil(ideal - 4), max: Math.floor(ideal + 4) })

/** Trim the jib until both telltales stream (undersail items 14-15): the sheet is the control, the boat holds its course. */
const setTrimQ = (): Question => {
  const angle = pick([50, 60, 70, 80, 90, 100, 110, 120])
  const ideal = idealSheet(angle)
  const { min, max } = TOL_BAND(ideal)
  const out = coin()
  const start = Math.max(0, Math.min(78, Math.round(ideal + (out ? 1 : -1) * between(14, 24))))
  const state = telltales(angle, start)
  return set({
    prompt: `The boat is holding its course, ${angle}° off the wind. Trim the jib until both telltales stream aft.`,
    figure: 'trim',
    start,
    target: { min, max },
    answer: `A sheet angle of about ${Math.round(ideal)}° (${min}° to ${max}°): both telltales streaming`,
    explain: state === 'windward' ? 'The windward (inside) telltale was lifting: the sail was too far out for the course. Trim in until both stream aft.' : 'The leeward (outside) telltale was fluttering: the sail was stalled, in too far for the course. Ease the sheet until both stream aft.',
    scene: { twa: angle },
    key: 'set-trim',
  })
}

/** The sheet is cleated: steer (head up or bear away) until both telltales stream. */
const setSteerQ = (): Question => {
  const sheet = pick([22, 28, 34, 40, 46, 52])
  const ok: number[] = []
  for (let a = NO_GO; a <= 150; a++) if (telltales(a, sheet) === 'both') ok.push(a)
  const min = ok[0]
  const max = ok[ok.length - 1]
  const centre = (min + max) / 2
  const up = coin() // start too close to the wind (windward telltale lifting) or too far off it
  const start = Math.max(30, Math.min(150, Math.round(centre + (up ? -1 : 1) * between(16, 26))))
  const state = telltales(start, sheet)
  return set({
    prompt: `Your jib sheet is cleated, ${sheet}° off the centreline. Steer, heading up or bearing away, until both telltales stream aft.`,
    figure: 'trim',
    start,
    target: { min, max },
    answer: `About ${Math.round(centre)}° off the wind (${min}° to ${max}°): both telltales streaming`,
    explain: state === 'windward' || state === 'irons' ? 'A lifting windward telltale means the wind is meeting the sail too fine: you are pinching. Bear away (or trim in) until it streams.' : 'A fluttering leeward telltale means the sail is stalled, trimmed in too far for the angle you are sailing. Head up (or ease) until it streams.',
    scene: { steer: true, sheet },
    key: 'set-steer',
  })
}

/** Items for the under-sail bank. */
export const trimSetItems: BankItem[] = [setTrimQ, setTrimQ, setSteerQ]

/* ---------- tides ---------- */

const TABLE = TIDE_TABLE[14]
/** the three rising or falling stretches of the 14 July table, each between two turning points */
const STRETCHES = [
  [TABLE[0], TABLE[1]],
  [TABLE[1], TABLE[2]],
  [TABLE[2], TABLE[3]],
] as const

/** The time in a stretch at which the curve reaches `h` feet (the curve is monotone between two turning points). */
function timeAtHeight(from: (typeof TABLE)[number], to: (typeof TABLE)[number], h: number) {
  let lo = toMin(from.t)
  let hi = toMin(to.t)
  const rising = to.h > from.h
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (tideAt(mid) < h === rising) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

const tideBand = (t: number) => ({ min: Math.max(0, Math.round(t) - 15), max: Math.min(1439, Math.round(t) + 15) })
const NEAR = 'The graph is a smooth curve through the table’s turning points, so the exam’s answers come from the table, but the arithmetic is the same: depth = charted depth + tide.'

/** Scrub the tide graph to the time the water reaches a depth (±15 minutes). */
const tideSetQ = (): Question => {
  const [a, b] = pick(STRETCHES)
  const c = between(4, 10)
  const f = pick([0.3, 0.4, 0.5, 0.6, 0.7])
  const h = +tideAt(toMin(a.t) + f * (toMin(b.t) - toMin(a.t))).toFixed(1)
  const depth = +(c + h).toFixed(1)
  const t = timeAtHeight(a, b, h)
  const { min, max } = tideBand(t)
  const rising = b.h > a.h
  return set({
    prompt: `14 July 2021, Point Perfection. The chart shows ${c} ft where you plan to anchor. As the tide ${rising ? 'rises' : 'falls'} between the ${a.when} (${fmt(toMin(a.t) + 60)} DST) and the ${b.when} (${fmt(toMin(b.t) + 60)} DST), drag the cursor to the time (DST) when the water is ${depth.toFixed(1)} ft deep.`,
    figure: 'tide',
    start: Math.abs(t - 720) > 120 ? 720 : 360,
    target: { min, max },
    answer: `About ${fmt(t + 60)} DST (${fmt(t)} PST), within 15 minutes`,
    explain: `The tide must be ${depth.toFixed(1)} − ${c} = ${h.toFixed(1)} ft. On the ${rising ? 'rising' : 'falling'} stretch from ${a.h} ft to ${b.h} ft that is reached at about ${fmt(t)} PST, ${fmt(t + 60)} DST. ${NEAR}`,
    scene: { charted: c },
    key: 'set-tide-time',
  })
}

/** The falling tide after the morning high: when does there stop being enough water under the keel? */
const tideKeelQ = (): Question => {
  const [a, b] = STRETCHES[1]
  let draft = 5
  let spare = 2
  let c = 1
  let h = 8
  // a tide height well inside the falling stretch, where the curve is steep enough to read a time off
  for (let i = 0; i < 60; i++) {
    draft = between(4, 6)
    spare = between(2, 3)
    c = between(1, 3)
    h = draft + spare - c
    if (h >= 6 && h <= 10.4) break
  }
  const need = draft + spare
  const t = timeAtHeight(a, b, h)
  const { min, max } = tideBand(t)
  return set({
    prompt: `14 July 2021, Point Perfection. You draw ${draft} ft and want ${spare} ft under the keel, so you need ${need} ft of water. The chart shows ${c} ft where you are anchored. After the morning high (${fmt(toMin(a.t) + 60)} DST) the tide falls: drag the cursor to the time (DST) when the water drops to ${need} ft.`,
    figure: 'tide',
    start: toMin(a.t) + 15,
    target: { min, max },
    answer: `About ${fmt(t + 60)} DST (${fmt(t)} PST), within 15 minutes`,
    explain: `The water is ${need} ft when the tide is ${need} − ${c} = ${h} ft. Falling from ${a.h} ft at ${fmt(toMin(a.t) + 60)} DST towards ${b.h} ft at ${fmt(toMin(b.t) + 60)} DST, that is about ${fmt(t + 60)} DST. ${NEAR}`,
    scene: { charted: c },
    key: 'set-tide-keel',
  })
}

/** Read the height off the graph at a marked time (the graph is shown, but the number is typed). */
const tideReadQ = (): Question => {
  const t = between(6, 40) * 30 // on the half hour, PST
  const h = +tideAt(t).toFixed(1)
  const q: Question = { kind: 'fill', prompt: `The cursor on the 14 July Point Perfection graph is at ${fmt(t + 60)} DST (${fmt(t)} PST). Read off the height of the tide there, in feet, to the nearest foot.`, numeric: { value: Math.round(h), tol: 1, unit: 'ft' }, explain: `The curve is at about ${h.toFixed(1)} ft at ${fmt(t)} PST. Within a foot counts. ${NEAR}`, visual: { type: 'tidegraph', mark: String(t) }, key: 'tide-read-graph' }
  return q
}

export const tideSetItems: BankItem[] = [tideSetQ, tideKeelQ, tideReadQ]

/* ---------- scope ---------- */

const to5 = (n: number) => Math.round(n / 5) * 5

/** Let out the rode you need: height (depth, tide, bow) times the course ratio, ±5 ft. */
const scopeSetQ = (): Question => {
  const r = pick(SCOPE_RULES)
  const withTide = coin()
  const c = withTide ? between(8, 22) : between(10, 25)
  const rise = withTide ? between(2, 8) : 0
  const bow = between(2, 5)
  const height = c + rise + bow
  const rode = rodeNeeded(c, rise, bow, r.course)
  return set({
    prompt: withTide ? `The chart shows ${ftM(c)}, the tide will rise ${rise} ft while you are there, and your bow chock is ${bow} ft above the water. Let out the rode you need for ${r.phrase}, using the course figure.` : `You are anchoring for ${r.phrase} in ${ftM(c)} of water (at high tide). Your bow is ${bow} ft above the water. Let out the rode you need, using the course figure.`,
    figure: 'scope',
    start: to5(height * 1.5),
    target: { min: rode - 5, max: rode + 5 },
    answer: `${rode} ft: (${c}${rise ? ` + ${rise}` : ''} + ${bow}) × ${r.course}, within 5 ft`,
    explain: `Height = ${c}${rise ? ` + ${rise}` : ''} + ${bow} = ${height} ft from the seabed to the bow chock. The course’s scope for ${r.phrase} is ${ratio(r.course)}: ${height} × ${r.course} = ${rode} ft. Many sailors use about ${ratio(r.common)} (${height * r.common} ft) when there is room.`,
    scene: { charted: c, rise, bow, ratio: r.course },
    key: 'set-scope',
  })
}

export const scopeSetItems: BankItem[] = [scopeSetQ, scopeSetQ]
