/** Times are minutes after midnight, Pacific Standard Time, as printed in the tables. */
export const toMin = (hhmm: string) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(2)
export const fmt = (m: number) => {
  m = ((Math.round(m) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`
}

/** Point Perfection, 14 July 2021 (from the course handout), heights in feet above chart datum */
export const TIDES = [
  { t: '0249', h: 9.2, type: 'Low' },
  { t: '0712', h: 11.5, type: 'High' },
  { t: '1409', h: 4.9, type: 'Low' },
  { t: '2127', h: 15.1, type: 'High' },
] as const

/** Strong Water Pass, 20 July 2021: turns (slack) and maximum rates in knots (+ flood 090°T, − ebb 270°T) */
export const CURRENT = [
  { t: '0347', rate: 0, type: 'Turn' },
  { t: '0619', rate: 8.0, type: 'Max' },
  { t: '0905', rate: 0, type: 'Turn' },
  { t: '1242', rate: -7.0, type: 'Max' },
  { t: '1552', rate: 0, type: 'Turn' },
  { t: '1911', rate: 4.3, type: 'Max' },
  { t: '2147', rate: 0, type: 'Turn' },
] as const

/** Cosine interpolation between successive extremes. */
export function tideAt(min: number) {
  const pts = TIDES.map(p => ({ m: toMin(p.t), h: p.h }))
  // extend before first and after last with mirrored extremes so the curve is defined all day
  const ext = [{ m: pts[0].m - (pts[1].m - pts[0].m), h: pts[1].h }, ...pts, { m: pts[3].m + (pts[3].m - pts[2].m), h: pts[2].h }]
  for (let i = 0; i < ext.length - 1; i++) {
    const a = ext[i]
    const b = ext[i + 1]
    if (min >= a.m && min <= b.m) {
      const f = (min - a.m) / (b.m - a.m)
      return a.h + (b.h - a.h) * (1 - Math.cos(Math.PI * f)) / 2
    }
  }
  return pts[0].h
}

/** The 20 July table only gives the day’s turns from 0347 to 2147 PST. Outside them an ebb is running, but its rate isn’t in the table. */
export const CURRENT_SPAN = [toMin(CURRENT[0].t), toMin(CURRENT[CURRENT.length - 1].t)] as const
export const inCurrentTable = (min: number) => min >= CURRENT_SPAN[0] && min <= CURRENT_SPAN[1]

/** Rate in knots between the table’s first and last turns; 0 outside them (see inCurrentTable). */
export function currentAt(min: number) {
  const pts = CURRENT.map(p => ({ m: toMin(p.t), r: p.rate }))
  if (min <= pts[0].m || min >= pts[pts.length - 1].m) return 0
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (min >= a.m && min <= b.m) {
      const f = (min - a.m) / (b.m - a.m)
      // slack→max is a quarter sine rising, max→slack falling
      const peak = a.r !== 0 ? a.r : b.r
      return a.r === 0 ? peak * Math.sin((Math.PI / 2) * f) : peak * Math.cos((Math.PI / 2) * f)
    }
  }
  return 0
}

/** Both days printed in the handout's Point Perfection tide table (July 2021, PST, heights in feet). */
export const TIDE_TABLE: Record<14 | 29, { t: string; h: number; type: 'Low' | 'High'; when: string }[]> = {
  14: [
    { t: '0249', h: 9.2, type: 'Low', when: 'early-morning low' },
    { t: '0712', h: 11.5, type: 'High', when: 'morning high' },
    { t: '1409', h: 4.9, type: 'Low', when: 'afternoon low' },
    { t: '2127', h: 15.1, type: 'High', when: 'evening high' },
  ],
  29: [
    { t: '0350', h: 8.2, type: 'Low', when: 'early-morning low' },
    { t: '0851', h: 11.2, type: 'High', when: 'morning high' },
    { t: '1452', h: 6.2, type: 'Low', when: 'afternoon low' },
    { t: '2147', h: 14.8, type: 'High', when: 'evening high' },
  ],
}

/** Both days printed in the handout's Strong Water Pass current table (July 2021, PST; + flood 090°T, − ebb 270°T). */
export const CURRENT_TABLE: Record<5 | 20, { turns: string[]; max: { t: string; rate: number }[] }> = {
  5: {
    turns: ['0350', '0917', '1545', '2131'],
    max: [
      { t: '0623', rate: 7.1 },
      { t: '1217', rate: -6.3 },
      { t: '1859', rate: 3.6 },
      { t: '2355', rate: -5.7 },
    ],
  },
  20: {
    turns: ['0347', '0905', '1552', '2147'],
    max: [
      { t: '0619', rate: 8.0 },
      { t: '1242', rate: -7.0 },
      { t: '1911', rate: 4.3 },
    ],
  },
}

/** The scrubber's play speed: minutes of the tide-table day per second of real time (the whole day in 16 s). */
export const PLAY_MIN_PER_SEC = 90
export const DAY_END = 1439

/** Move the scrubber on by `dtSec` seconds of play. `done` is true once it reaches the end of the day. */
export function advanceTime(min: number, dtSec: number, rate = PLAY_MIN_PER_SEC) {
  const next = Math.min(DAY_END, Math.max(0, min + dtSec * rate))
  return { time: next, done: next >= DAY_END }
}

/** Move by whole hours, staying inside the day. */
export const stepHours = (min: number, hours: number) => Math.min(DAY_END, Math.max(0, Math.round(min) + hours * 60))

/**
 * The tide at this time, from the table's curve: at one of the table's high or low waters (within 2 minutes), or
 * else rising (flooding) or falling (ebbing).
 */
export function tideTrend(min: number): 'high water' | 'low water' | 'rising' | 'falling' {
  const at = TIDES.find(p => Math.abs(min - toMin(p.t)) <= 2)
  if (at) return at.type === 'High' ? 'high water' : 'low water'
  return tideAt(min + 5) >= tideAt(min) ? 'rising' : 'falling'
}
/** The trend as a phrase after "tide": "rising", or "at low water". */
export const tideTrendText = (min: number) => {
  const t = tideTrend(min)
  return t.endsWith('water') ? `at ${t}` : t
}

/**
 * Within the table's span: slack; at one of the table's maximums (within 2 minutes); or the current building
 * towards the next maximum or easing towards the next slack.
 */
export function currentPhase(min: number): 'slack' | 'max' | 'building' | 'easing' {
  if (Math.abs(currentAt(min)) < 0.3) return 'slack'
  if (CURRENT.some(p => p.type === 'Max' && Math.abs(min - toMin(p.t)) <= 2)) return 'max'
  return CURRENT.find(p => toMin(p.t) > min)?.type === 'Max' ? 'building' : 'easing'
}
