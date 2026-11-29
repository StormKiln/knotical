/**
 * "Pick the anchorage" (#241): a small original chart of a cove (chart units, y down, north up; FT feet per unit),
 * and the checks the course teaches for a spot (Section VII Part B, slides 9–12): water depth, bottom type,
 * obstructions and swing room, plus shelter from the wind. Pure logic, unit-tested in anchorage.test.ts.
 */
import { anchorType, scopeRule, type AnchorBottom, type ScopeRule } from '../content/terms'
import { compass, dir, inside, norm, type Pt } from './leeShore'

export type { Pt }
export const VIEW = { w: 800, h: 560 } as const
/** feet per chart unit: the cove is about 1,200 ft across */
export const FT = 2

/** The boat: a 30 ft cruiser. */
export const BOAT = { loa: 30, draft: 5, bow: 4, rode: 200 } as const
/** Least water under the keel at low water. */
const CLEARANCE = 1

/** Land: the cove's north, west and east shores (land inside); the cove opens to the south. */
export const LAND: Pt[] = [
  { x: 0, y: 0 },
  { x: 800, y: 0 },
  { x: 800, y: 320 },
  { x: 770, y: 352 },
  { x: 738, y: 356 },
  { x: 712, y: 318 },
  { x: 700, y: 250 },
  { x: 668, y: 178 },
  { x: 610, y: 128 },
  { x: 530, y: 100 },
  { x: 440, y: 92 },
  { x: 360, y: 100 },
  { x: 285, y: 88 },
  { x: 210, y: 112 },
  { x: 150, y: 160 },
  { x: 118, y: 230 },
  { x: 116, y: 312 },
  { x: 96, y: 380 },
  { x: 60, y: 440 },
  { x: 20, y: 500 },
  { x: 0, y: 520 },
]

/** A rock awash, with a shoal round it. */
export const ROCK: Pt = { x: 604, y: 330 }
export const WRECK: Pt = { x: 300, y: 300 }
/** A submarine cable across the mouth of the cove. */
export const CABLE: Pt[] = [
  { x: 40, y: 486 },
  { x: 300, y: 500 },
  { x: 560, y: 490 },
  { x: 800, y: 508 },
]

/** Bottom-quality areas (checked in order; elsewhere sand). Clay holds like mud on slide 9. */
export type BottomCode = 'M' | 'S' | 'Cy' | 'Wd' | 'R'
export const BOTTOM_AREAS: { code: BottomCode; c: Pt; rx: number; ry: number }[] = [
  { code: 'R', c: ROCK, rx: 50, ry: 42 },
  { code: 'R', c: { x: 724, y: 332 }, rx: 56, ry: 46 },
  { code: 'Wd', c: { x: 476, y: 350 }, rx: 44, ry: 34 },
  { code: 'M', c: { x: 380, y: 210 }, rx: 170, ry: 82 },
  { code: 'Cy', c: { x: 220, y: 392 }, rx: 96, ry: 62 },
]
export const BOTTOM_NAME: Record<BottomCode, string> = { M: 'mud', S: 'sand', Cy: 'clay', Wd: 'weed', R: 'rock' }
const HOLDING_COLUMN: Record<BottomCode, AnchorBottom> = { M: 'mud', Cy: 'mud', S: 'sand', Wd: 'weed', R: 'rock' }

/** Boats already at anchor, with the swing circles they need (r in feet). */
export const ANCHORED: { id: string; at: Pt; r: number }[] = [
  { id: 'west', at: { x: 214, y: 262 }, r: 110 },
  { id: 'east', at: { x: 560, y: 426 }, r: 110 },
]

/** Candidate spots, lettered on the chart and listed for the keyboard path. */
export const SPOTS: { id: string; at: Pt }[] = [
  { id: 'A', at: { x: 400, y: 252 } },
  { id: 'B', at: { x: 326, y: 326 } },
  { id: 'C', at: { x: 520, y: 270 } },
  { id: 'D', at: { x: 474, y: 350 } },
  { id: 'E', at: { x: 250, y: 400 } },
  { id: 'F', at: { x: 380, y: 452 } },
  { id: 'G', at: { x: 640, y: 250 } },
]

/* ---------- geometry ---------- */

function segDist(p: Pt, a: Pt, b: Pt) {
  const ex = b.x - a.x
  const ey = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ex + (p.y - a.y) * ey) / (ex * ex + ey * ey)))
  return Math.hypot(p.x - (a.x + t * ex), p.y - (a.y + t * ey))
}
const polyDist = (p: Pt, poly: Pt[], closed: boolean) => {
  let d = Infinity
  const n = closed ? poly.length : poly.length - 1
  for (let i = 0; i < n; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length]))
  return d
}

export const onLand = (p: Pt) => inside(LAND, p) || p.x < 0 || p.x > VIEW.w || p.y < 0
/** in feet */
export const distToShore = (p: Pt) => (onLand(p) ? 0 : polyDist(p, LAND, true) * FT)

/** Charted depth (feet below chart datum, i.e. at low water): shelving off the shore, with a shoal round the rock. */
export function chartedDepth(p: Pt): number {
  if (onLand(p)) return 0
  const shelf = 0.5 + distToShore(p) * 0.03
  const shoal = 0.5 + Math.hypot(p.x - ROCK.x, p.y - ROCK.y) * FT * 0.05
  return Math.min(shelf, shoal, 34)
}

/** Charted depth to a tenth of a foot, as the checks use it. */
export const depthAt = (p: Pt) => Math.round(chartedDepth(p) * 10) / 10

export function bottomAt(p: Pt): BottomCode {
  for (const a of BOTTOM_AREAS) if (((p.x - a.c.x) / a.rx) ** 2 + ((p.y - a.c.y) / a.ry) ** 2 <= 1) return a.code
  return 'S'
}

/* ---------- the checks ---------- */

export type Situation = ScopeRule['id']
export type PickerAnchor = 'fluke' | 'plough' | 'claw' | 'kedge'
export const PICKER_ANCHORS: PickerAnchor[] = ['fluke', 'plough', 'claw', 'kedge']
/** Tide (water-level) range over the stay: none on a lake or the Ottawa River, a few feet on the coast. */
export type Level = 'none' | 'tidal'
export const TIDE_RANGE: Record<Level, number> = { none: 0, tidal: 5 }

export type Consideration = 'depth' | 'bottom' | 'obstructions' | 'swing' | 'shelter'
export const CONSIDERATIONS: Consideration[] = ['depth', 'bottom', 'obstructions', 'swing', 'shelter']
export const CONSIDERATION_NAME: Record<Consideration, string> = { depth: 'Water depth', bottom: 'Bottom type', obstructions: 'Obstructions', swing: 'Swing room', shelter: 'Shelter' }
export type Status = 'pass' | 'warn' | 'fail'
export interface Verdict {
  id: Consideration
  status: Status
  text: string
}
export interface SpotCheck {
  depth: number
  bottom: BottomCode
  rode: number
  radius: number
  verdicts: Verdict[]
  ok: boolean
}
export interface Conditions {
  situation: Situation
  anchor: PickerAnchor
  /** where the wind blows from, degrees */
  wind: number
  level: Level
}

/** Rode for the situation's course scope, measured from the high-water depth plus the bow. */
export const rodeFor = (depth: number, c: Pick<Conditions, 'situation' | 'level'>) => Math.round((depth + TIDE_RANGE[c.level] + BOAT.bow) * scopeRule(c.situation).course)
/** The swing circle: the rode laid out (the horizontal run is close to its length) plus the boat. */
export const swingRadius = (depth: number, c: Pick<Conditions, 'situation' | 'level'>) => rodeFor(depth, c) + BOAT.loa

const ring = (c: Pt, r: number, n = 48) => Array.from({ length: n }, (_, i) => ({ x: c.x + r * Math.sin((i / n) * 2 * Math.PI), y: c.y - r * Math.cos((i / n) * 2 * Math.PI) }))
/** Distance in feet along `bearing` from `p` to the shore, or Infinity if it reaches open water first. */
export function fetchTo(p: Pt, bearing: number, max = 900): number {
  const d = dir(bearing)
  for (let s = 0; s <= max; s += 4) {
    const q = { x: p.x + d.x * s, y: p.y + d.y * s }
    if (q.x < 0 || q.x > VIEW.w || q.y > VIEW.h) return Infinity
    if (onLand(q)) return s * FT
  }
  return Infinity
}

const ft = (n: number) => `${Math.round(n)} ft`

export function checkSpot(p: Pt, c: Conditions): SpotCheck {
  const depth = depthAt(p)
  const bottom = bottomAt(p)
  const rode = rodeFor(depth, c)
  const radius = rode + BOAT.loa
  const rule = scopeRule(c.situation)
  const v: Verdict[] = []

  // depth: enough at low water, not so deep you can't let out the scope
  if (depth < BOAT.draft + CLEARANCE) v.push({ id: 'depth', status: 'fail', text: `Too shallow: ${ft(depth)} at low water, and you draw ${ft(BOAT.draft)}.` })
  else if (rode > BOAT.rode) v.push({ id: 'depth', status: 'fail', text: `Too deep for your rode: ${rule.label.toLowerCase()} at ${rule.course}:1 needs ${ft(rode)}, and you carry ${ft(BOAT.rode)}.` })
  else v.push({ id: 'depth', status: 'pass', text: `${ft(depth)} at low water${TIDE_RANGE[c.level] ? ` (${ft(depth + TIDE_RANGE[c.level])} at high)` : ''}: enough under the keel; ${ft(rode)} of rode at ${rule.course}:1.` })

  // bottom: slide 9's table for the anchor aboard
  const a = anchorType(c.anchor)
  const hold = a.bottoms[HOLDING_COLUMN[bottom]]
  const anchorName = a.name.replace(/ \(.*/, '').toLowerCase()
  v.push(
    hold === 'yes'
      ? { id: 'bottom', status: 'pass', text: `${BOTTOM_NAME[bottom][0].toUpperCase()}${BOTTOM_NAME[bottom].slice(1)}: good holding for a ${anchorName}.` }
      : hold === 'fair'
        ? { id: 'bottom', status: 'warn', text: `Rock: only fair holding for a ${anchorName}. Set it carefully and keep watch.` }
        : { id: 'bottom', status: 'fail', text: `${BOTTOM_NAME[bottom][0].toUpperCase()}${BOTTOM_NAME[bottom].slice(1)}: poor holding for a ${anchorName}.` },
  )

  // obstructions inside the swing circle
  const hits: string[] = []
  const ru = radius / FT
  if (Math.hypot(p.x - WRECK.x, p.y - WRECK.y) < ru) hits.push('the wreck')
  if (Math.hypot(p.x - ROCK.x, p.y - ROCK.y) < ru) hits.push('the rock awash')
  if (polyDist(p, CABLE, false) < ru) hits.push('the submarine cable')
  v.push(hits.length ? { id: 'obstructions', status: 'fail', text: `${hits.join(' and ')[0].toUpperCase()}${hits.join(' and ').slice(1)} ${hits.length > 1 ? 'are' : 'is'} inside your swing circle: the anchor or rode can foul ${hits.length > 1 ? 'them' : 'it'}.` } : { id: 'obstructions', status: 'pass', text: 'No wreck, rock or cable inside your swing circle.' })

  // swing room: clear of the shore, shoal water and the other boats' circles
  const pts = ring(p, ru)
  const aground = pts.some(q => onLand(q) || chartedDepth(q) < BOAT.draft)
  const boats = ANCHORED.filter(b => Math.hypot(p.x - b.at.x, p.y - b.at.y) * FT < radius + b.r)
  v.push(
    aground
      ? { id: 'swing', status: 'fail', text: `Your ${ft(radius)} swing circle reaches the shore or shoal water: swing round and you could ground.` }
      : boats.length
        ? { id: 'swing', status: 'fail', text: `Your ${ft(radius)} swing circle overlaps ${boats.length > 1 ? 'two anchored boats’ circles' : 'an anchored boat’s circle'}.` }
        : { id: 'swing', status: 'pass', text: `Room to swing all the way round (${ft(radius)} radius).` },
  )

  // shelter: land close to windward; a lee shore close downwind
  const upwind = fetchTo(p, c.wind)
  const lee = fetchTo(p, norm(c.wind + 180))
  const from = compass(c.wind)
  if (lee < radius + 300) v.push({ id: 'shelter', status: 'fail', text: `Lee shore: the ${from} wind blows you towards land ${ft(lee)} downwind. If the anchor drags, you’re on it.` })
  else if (upwind === Infinity || upwind > 1000) v.push({ id: 'shelter', status: 'warn', text: `Exposed: the ${from} wind and its waves come in across open water.` })
  else v.push({ id: 'shelter', status: 'pass', text: `Sheltered: land ${ft(upwind)} to windward breaks the ${from} wind and waves.` })

  return { depth, bottom, rode, radius, verdicts: v, ok: v.every(x => x.status === 'pass') }
}

/** Where the boat lies on its circle: straight downwind of the anchor. */
export const boatPosition = (p: Pt, radius: number, wind: number): Pt => {
  const d = dir(norm(wind + 180))
  const r = Math.max(radius - BOAT.loa / 2, 0) / FT
  return { x: p.x + d.x * r, y: p.y + d.y * r }
}

export const spotById = (id: string) => SPOTS.find(s => s.id === id)!

/* ---------- question cases (#241) ---------- */

const SITUATIONS: Situation[] = ['lunch', 'overnight', 'rough']
const LEVELS: Level[] = ['none', 'tidal']
const WIND_DIRS = [0, 45, 90, 135, 180, 225, 270, 315]

export interface SpotResult {
  id: string
  check: SpotCheck
  fails: Consideration[]
}
export interface Case {
  c: Conditions
  spots: SpotResult[]
}

/** Every combination of conditions, with each lettered spot checked. Built on first use, not at import (#293). */
const buildCases = (): Case[] => SITUATIONS.flatMap(situation =>
  LEVELS.flatMap(level =>
    PICKER_ANCHORS.flatMap(anchor =>
      WIND_DIRS.map(wind => {
        const c = { situation, level, anchor, wind }
        return {
          c,
          spots: SPOTS.map(s => {
            const check = checkSpot(s.at, c)
            return { id: s.id, check, fails: check.verdicts.filter(v => v.status === 'fail').map(v => v.id) }
          }),
        }
      }),
    ),
  ),
)

const once = <T>(make: () => T) => {
  let v: T | undefined
  return () => (v ??= make())
}

export const cases = once(buildCases)

/** Cases for "which spot is best?": one spot passes every check and at least three others fail something. */
export const bestCases = once(() =>
  cases().flatMap(k => {
    const ok = k.spots.filter(s => s.check.ok)
    const bad = k.spots.filter(s => s.fails.length > 0)
    return bad.length >= 3 ? ok.map(best => ({ c: k.c, best, bad })) : []
  }),
)

/** Cases for "which consideration does it fail?": a spot that fails exactly one and passes the rest. */
export const singleFailCases = once(() =>
  cases().flatMap(k => k.spots.filter(s => s.fails.length === 1 && s.check.verdicts.every(v => v.status !== 'warn')).map(s => ({ c: k.c, spot: s }))),
)
