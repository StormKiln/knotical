/**
 * Fog (Section V deck slides 17–19, #215): one idea explains every kind. Air holds invisible water vapour, and warm
 * air can hold more than cold. Cool the air (or add vapour to it) until its temperature meets its dew point and it is
 * saturated: the vapour condenses into droplets, and droplets floating at the surface are fog.
 *
 * The numbers are a teaching model, not a forecast: round temperatures and simple cooling rates chosen so the
 * explainer shows the deck's conditions (radiation fog only on calm, clear nights; advection fog only where warm,
 * moist air crosses colder water).
 */

/** Saturation vapour pressure (hPa) at a temperature in °C: the Magnus formula (WMO coefficients). */
export function saturation(t: number) {
  return 6.112 * Math.exp((17.62 * t) / (243.12 + t))
}

/** Relative humidity (0–1) of air at `t` °C with dew point `td` °C. 1 means saturated. */
export function humidity(t: number, td: number) {
  return Math.min(1, saturation(td) / saturation(t))
}

/** Air at or below its dew point is saturated: the vapour condenses. A small margin so "just touching" counts. */
export const saturated = (t: number, td: number) => t - td <= 0.05

/** How thick a fog cooling past the dew point makes, 0 (none) to 1 (as thick as the scene shows). */
export function fogDensity(t: number, td: number) {
  return Math.max(0, Math.min(1, (td - t + 0.25) / 1.25))
}

/* ---------- radiation fog: a river valley through one night ---------- */

/** The radiation scene's clock: hours after 20:00, from 0 (20:00) to 13 (09:00). Sunrise is at 06:00. */
export const NIGHT_HOURS = 13
export const SUNRISE = 10
export const EVENING_TEMP = 20
/** The valley air's dew point, held fixed overnight (a humid late-summer evening). */
export const NIGHT_DEW_POINT = 12

export type Sky = 'clear' | 'cloudy'

export interface NightConditions {
  /** wind in knots, 0–15 */
  wind: number
  sky: Sky
}

/** Clock label for hours after 20:00, e.g. 6.5 → "02:30". */
export function clock(h: number) {
  const mins = Math.round((20 + h) * 60) % (24 * 60)
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
}

/** Degrees per hour the air just above the ground cools, before wind mixing: a clear sky lets the heat escape. */
const SKY_COOLING: Record<Sky, number> = { clear: 1.2, cloudy: 0.35 }

/**
 * How much of that cooling stays in the bottom layer: in a calm (to 3 knots) all of it; wind stirs warmer air down
 * from above, so above about 5 knots the layer never cools to its dew point.
 */
export function mixing(wind: number) {
  return wind <= 3 ? 1 : Math.max(0.15, 1 - (wind - 3) * 0.12)
}

/** Cooling rate (°C per hour) of the air at the ground on this night. */
export const coolingRate = (c: NightConditions) => SKY_COOLING[c.sky] * mixing(c.wind)

/** Air at the dew point stops cooling much (condensation releases heat), so the scene holds it a degree below. */
const FLOOR = NIGHT_DEW_POINT - 1

/** Air temperature (°C) just above the land at `h` hours after 20:00. */
export function landTemp(h: number, c: NightConditions) {
  const night = Math.max(FLOOR, EVENING_TEMP - coolingRate(c) * Math.min(h, SUNRISE))
  return h <= SUNRISE ? night : night + 2 * (h - SUNRISE) // the sun warms the land quickly
}

/**
 * Air temperature over the river. Overnight the fog layer drifts out over the cool water with the land air; after
 * sunrise the cold water keeps the air over it cool, so it warms far more slowly than over the land.
 */
export function waterTemp(h: number, c: NightConditions) {
  const night = landTemp(Math.min(h, SUNRISE), c)
  return h <= SUNRISE ? night : night + 0.55 * (h - SUNRISE)
}

/** When (hours after 20:00) the air at the ground first reaches its dew point tonight, or null if it never does. */
export function fogForms(c: NightConditions): number | null {
  const r = coolingRate(c)
  const h = (EVENING_TEMP - NIGHT_DEW_POINT) / r
  return h <= SUNRISE ? h : null
}

export interface NightFog {
  land: number
  water: number
}

/** Fog density over the land and over the river at `h` hours after 20:00. */
export function radiationFog(h: number, c: NightConditions): NightFog {
  const formed = fogForms(c)
  if (formed === null || h < formed) return { land: 0, water: 0 }
  const land = fogDensity(landTemp(h, c), NIGHT_DEW_POINT)
  // it forms on the land first and takes about an hour to spread out over the water
  const spread = Math.min(1, (h - formed) / 1)
  const water = fogDensity(waterTemp(h, c), NIGHT_DEW_POINT) * spread
  return { land, water }
}

/** One sentence for the radiation scene at this moment. */
export function radiationStatus(h: number, c: NightConditions) {
  const f = radiationFog(h, c)
  const formed = fogForms(c)
  if (f.land > 0.02 && f.water > 0.02) return 'Fog fills the valley floor: the ground has chilled the air touching it below its dew point. The air higher up is warmer and clear.'
  if (f.land > 0.02) return 'Fog has formed over the land, in the cold layer next to the ground. It is starting to drift out over the river.'
  if (f.water > 0.02) return 'The sun has burned the fog off the land, but the cold river keeps the air over it below its dew point, so the fog lingers on the water.'
  if (formed !== null && h > formed) return 'The fog has burned off: the sun has warmed the air above its dew point again.'
  if (c.sky === 'cloudy') return 'Cloud cover acts like a blanket, sending heat back down. The ground cools only slowly and the air stays above its dew point: no fog.'
  if (mixing(c.wind) < 0.8) return 'The wind stirs warmer air down from above, so no cold layer forms next to the ground: no radiation fog.'
  return 'On a clear, calm night the ground radiates its heat to the sky and cools the air just above it.'
}

/* ---------- advection fog: warm, moist air blown over cold water ---------- */

/** The air arriving from the warm shore: warm, and humid enough that its dew point is close behind. */
export const ADVECTION_AIR = 20
export const ADVECTION_DEW_POINT = 15
/** Distance scale (km) over which the air's temperature closes on the water's: the air takes time to cool. */
export const COOL_KM = 3

/**
 * Temperature of the moving air `km` kilometres out over water at `water` °C. It starts at the shore air's
 * temperature and closes exponentially on the water's. Its dew point stays put: cooling doesn't remove vapour.
 */
export function advectedTemp(km: number, water: number, air = ADVECTION_AIR) {
  return water + (air - water) * Math.exp(-Math.max(0, km) / COOL_KM)
}

/**
 * Where the fog bank starts (km out over the water), or null if there is none: the water must be colder than the
 * air's dew point, and there must be a wind to carry the warm air out over it.
 */
export function fogBankStart(water: number, wind: number, air = ADVECTION_AIR, td = ADVECTION_DEW_POINT): number | null {
  if (wind < 2 || water >= td - 0.05) return null
  return COOL_KM * Math.log((air - water) / (td - water))
}

/** One sentence for the advection scene. */
export function advectionStatus(water: number, wind: number) {
  if (wind < 2) return 'With no wind, the warm air stays over the land. Advection means moved by the wind: no wind, no advection fog.'
  const start = fogBankStart(water, wind)
  if (start === null) {
    return water >= ADVECTION_AIR
      ? 'The water is as warm as the air, so it can’t cool it: no fog.'
      : `The water cools the air, but not to its dew point (${ADVECTION_DEW_POINT} °C): the air stays clear. Colder water would do it.`
  }
  return `Over water colder than the air’s dew point, the air cools as it goes and reaches ${ADVECTION_DEW_POINT} °C about ${Math.max(1, Math.round(start))} km out: a fog bank forms there and keeps rolling downwind as long as the wind blows.`
}
