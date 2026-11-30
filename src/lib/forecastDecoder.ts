/**
 * The marine forecast decoder (#422): a made-up forecast in Environment Canada's format, split into tappable phrases.
 * Every explanation restates the "Reading a marine forecast" lesson (weather:reading) or the wind scale in
 * "Wind categories and warnings" (weather:wind). Nothing here is a new fact.
 */

export interface Phrase {
  id: string
  /** Exactly as it appears in the forecast. */
  text: string
  /** What kind of phrase it is, shown as the heading of the explanation. */
  kind: string
  /** What it means, in the lesson's words. */
  means: string
  /** What it means for this day, using only the lesson's guidance. */
  today: string
}

/** The Basic Cruising scope the lesson uses: winds under 15 knots. */
export const SCOPE_KNOTS = 15

export const PHRASES: Phrase[] = [
  {
    id: 'area',
    text: 'Harbour Reach and Cedar Bay',
    kind: 'Area',
    means: 'Check it is your area.',
    today: 'Nothing to decode here, but a forecast for the wrong area is no use to you.',
  },
  {
    id: 'issued',
    text: 'Issued 6:00 a.m. EDT Sunday 7 September.',
    kind: 'Issue time',
    means: 'Check it is the latest issue. Forecasts are updated through the day.',
    today: 'It was issued at 6:00 a.m. Look again before you cast off, and keep watching it while you are out.',
  },
  {
    id: 'warning',
    text: 'Strong wind warning in effect.',
    kind: 'Warning line',
    means: 'Any warning in effect is listed first, and it covers the whole forecast period, even if the morning is light.',
    today: 'It sits at the top and applies to the whole period, so the light morning below does not cancel it. The speeds are on the wind scale in “Wind categories and warnings”.',
  },
  {
    id: 'wind-now',
    text: 'Wind southwest 5 to 10 knots',
    kind: 'Wind',
    means: 'The direction it blows from, then the speed in knots. A range (15 to 20) means expect the top of it, and gusts above that.',
    today: 'It blows from the southwest. Expect the top of the range, 10 knots: light winds (under 12 knots) and inside the Basic Cruising scope of under 15 knots.',
  },
  {
    id: 'increasing',
    text: 'increasing to 20 to 25 knots',
    kind: 'Change word',
    means: '“Increasing” and “diminishing” are speed changes. A range means expect the top of it, and gusts above that.',
    today: 'The wind builds. Expect the top of the range, 25 knots, and gusts above that. That is well beyond the Basic Cruising scope of under 15 knots.',
  },
  {
    id: 'early-afternoon',
    text: 'early this afternoon',
    kind: 'Timing word',
    means: '“Early this afternoon” is about noon to 3. (“This morning” is until noon, “late this afternoon” about 3 to 6, and “this evening” 6 to midnight.)',
    today: 'The wind builds from about noon. If the forecast says it will be 20 knots this afternoon, plan to be home before then.',
  },
  {
    id: 'diminishing',
    text: 'then diminishing to west 10 knots',
    kind: 'Change word',
    means: '“Diminishing” is a speed change. “Veering” is a clockwise shift (south to west); “backing” is anticlockwise.',
    today: 'The wind eases to 10 knots and turns from southwest to west, a clockwise shift. The lesson on local weather hazards says a veering wind usually means the weather is improving.',
  },
  {
    id: 'evening',
    text: 'this evening.',
    kind: 'Timing word',
    means: '“This evening” is 6 to midnight.',
    today: 'The easing comes in the evening, after the afternoon’s strong wind.',
  },
  {
    id: 'waves',
    text: 'Waves building to 1 to 2 metres.',
    kind: 'Waves',
    means: 'Wave height in metres.',
    today: 'Waves grow to 1 to 2 metres along with the wind.',
  },
  {
    id: 'visibility',
    text: 'Visibility fair in showers.',
    kind: 'Visibility',
    means: 'Visibility (good, fair, poor) with its cause, such as showers or fog.',
    today: 'Visibility is fair, because of showers.',
  },
]

/** The forecast, line by line, as phrase ids in reading order. Joining each line's phrase texts with a space gives the printed line. */
export const FORECAST_LINES: string[][] = [
  ['area'],
  ['issued'],
  ['warning'],
  ['wind-now', 'increasing', 'early-afternoon', 'diminishing', 'evening'],
  ['waves', 'visibility'],
]

export const phraseById = (id: string): Phrase => {
  const p = PHRASES.find(x => x.id === id)
  if (!p) throw new Error(`unknown forecast phrase: ${id}`)
  return p
}

/** The forecast as plain text, one printed line per row. */
export const forecastText = (): string => FORECAST_LINES.map(line => line.map(id => phraseById(id).text).join(' ')).join('\n')

/** The highest speed (in knots) any "N to M knots" or "M knots" in the wind phrases gives: what the lesson says to expect. */
export const topWindKnots = (): number => {
  let top = 0
  for (const id of FORECAST_LINES[3]) {
    for (const m of phraseById(id).text.matchAll(/(?:(\d+) to )?(\d+) knots/g)) top = Math.max(top, Number(m[2]))
  }
  return top
}

export interface Option {
  id: string
  label: string
  ok: boolean
  /** Why it is right or wrong, from the lesson's guidance for this forecast. */
  why: string
}

export const QUESTION = 'Would you go for a day sail on a small keelboat with a Basic Cruising crew (winds under 15 knots)?'

export const OPTIONS: Option[] = [
  {
    id: 'all-day',
    label: 'Yes, all day: the morning wind is light',
    ok: false,
    why: 'The morning is light, but the warning covers the whole forecast period, and the wind builds to the top of 20 to 25 knots from about noon.',
  },
  {
    id: 'morning',
    label: 'Only in the morning: be back in before the wind builds, or stay in',
    ok: true,
    why: 'The morning is light (5 to 10 knots) and inside the Basic Cruising scope. The wind builds early this afternoon, about noon to 3, to 20 to 25 knots with a strong wind warning in effect. Sail in the morning and be back in before noon, or stay in.',
  },
  {
    id: 'reef',
    label: 'Yes, all day, and put a reef in when it builds',
    ok: false,
    why: 'A reef does not bring 20 to 25 knots inside the Basic Cruising scope of under 15 knots.',
  },
]
