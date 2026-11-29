/**
 * The cloud atlas (#212): every cloud on the Section V deck's cloud chart (slide 11), with the fair-weather cumulus
 * life cycle of slides 7–10 and the deteriorating-weather signs of slide 12. Paraphrased, never copied.
 *
 * This is the single source: the atlas drawing, the explorer card, the flashcards, the glossary questions and the
 * label-the-sky question all read it, so a wording changed here changes everywhere.
 */

export type CloudId = 'cirrus' | 'cirrostratus' | 'cirrocumulus' | 'altostratus' | 'altocumulus' | 'nimbostratus' | 'stratus' | 'stratocumulus' | 'cumulus' | 'congestus' | 'cumulonimbus'

export type CloudBand = 'high' | 'middle' | 'low' | 'vertical'

/** What a cloud usually means for a day on the water, from settled to dangerous. */
export type Outlook = 'fair' | 'change' | 'rain' | 'storm'

export interface CloudBandInfo {
  name: string
  /** the deck figure's heights, metres first */
  height: string
}

/** The deck figure's bands: lines at about 2000 m (6500 ft) and 7000 m (23 000 ft). */
export const CLOUD_BANDS: Record<CloudBand, CloudBandInfo> = {
  high: { name: 'High clouds', height: 'above about 7000 m (23 000 ft)' },
  middle: { name: 'Middle clouds', height: 'about 2000 to 7000 m (6500 to 23 000 ft)' },
  low: { name: 'Low clouds', height: 'below about 2000 m (6500 ft)' },
  vertical: { name: 'Clouds with vertical development', height: 'a low base, with tops that can climb through all three bands' },
}

export const BAND_ORDER: CloudBand[] = ['high', 'middle', 'low', 'vertical']

export const OUTLOOKS: Record<Outlook, { label: string; short: string }> = {
  fair: { label: 'Fair weather', short: 'Fair' },
  change: { label: 'Change on the way', short: 'Change coming' },
  rain: { label: 'Rain', short: 'Rain' },
  storm: { label: 'Thunderstorm', short: 'Thunderstorm' },
}

export interface Cloud {
  id: CloudId
  /** the name the exam wants, as on the deck's chart */
  name: string
  /** other names and spellings a typed answer accepts */
  aka: string[]
  band: CloudBand
  /** what to look for */
  looks: string
  /** what it means for a sailor */
  signal: string
  outlook: Outlook
  /** one line for flashcards and glossary questions; never names the cloud */
  def: string
}

export const CLOUDS: Cloud[] = [
  {
    id: 'cirrus',
    name: 'Cirrus',
    aka: ['cirrus cloud', 'cirrus clouds', 'mares tails', 'mare’s tails', 'mares tail', 'ci'],
    band: 'high',
    looks: 'Thin, wispy streaks and hooks of ice crystals, very high up (“mares’ tails”).',
    signal: 'After a spell of fair weather, a thin veil of wisps that thickens and lowers is the first sign of deteriorating weather, about 6 to 24 hours ahead.',
    outlook: 'change',
    def: 'High, thin, wispy streaks of ice crystals (mares’ tails); after fair weather, the first sign of a change 6 to 24 hours away.',
  },
  {
    id: 'cirrostratus',
    name: 'Cirrostratus',
    aka: ['cirro stratus', 'cirrostratus cloud', 'cs'],
    band: 'high',
    looks: 'A thin, milky veil across the whole sky that puts a halo round the sun or moon.',
    signal: 'A halo followed by lower, thicker cloud: deteriorating weather within about 6 to 24 hours.',
    outlook: 'change',
    def: 'A thin, milky high veil that makes a halo round the sun or moon; with lower, thicker cloud following, weather worsening within a day.',
  },
  {
    id: 'cirrocumulus',
    name: 'Cirrocumulus',
    aka: ['cirro cumulus', 'mackerel sky', 'cirrocumulus cloud', 'cc'],
    band: 'high',
    looks: 'Rows of tiny white ripples high up, like the scales on a mackerel (“mackerel sky”).',
    signal: 'Fine for now. If it gives way to thickening, lowering cloud, change is on the way.',
    outlook: 'fair',
    def: 'Tiny white ripples in rows very high up, like fish scales (the “mackerel sky”).',
  },
  {
    id: 'altostratus',
    name: 'Altostratus',
    aka: ['alto stratus', 'altostratus cloud', 'as'],
    band: 'middle',
    looks: 'A grey or bluish sheet at middle height; the sun shows dimly, as if through frosted glass, with no halo.',
    signal: 'The cloud is thickening and lowering: rain is likely within hours.',
    outlook: 'change',
    def: 'A grey middle-level sheet with the sun only dimly visible, as through frosted glass; rain likely within hours.',
  },
  {
    id: 'altocumulus',
    name: 'Altocumulus',
    aka: ['alto cumulus', 'altocumulus cloud', 'ac'],
    band: 'middle',
    looks: 'Patches or rolls of white and grey puffs at middle height, bigger than the ripples of a mackerel sky.',
    signal: 'Usually fair. Puffs that sprout little turrets on a warm, humid morning can mean thunderstorms later in the day.',
    outlook: 'fair',
    def: 'Patches or rolls of white and grey puffs at middle height; usually fair.',
  },
  {
    id: 'nimbostratus',
    name: 'Nimbostratus',
    aka: ['nimbo stratus', 'nimbostratus cloud', 'ns'],
    band: 'low',
    looks: 'A thick, dark grey layer with a ragged base that hides the sun completely.',
    signal: 'Steady rain or snow for hours, with poor visibility.',
    outlook: 'rain',
    def: 'A thick, dark grey layer with a ragged base, hiding the sun: steady rain for hours.',
  },
  {
    id: 'stratus',
    name: 'Stratus',
    aka: ['stratus cloud', 'st'],
    band: 'low',
    looks: 'A flat, featureless grey layer, low over the water: like fog that has lifted off the surface.',
    signal: 'Dull and damp: drizzle at most, but poor visibility and hidden hilltops.',
    outlook: 'rain',
    def: 'A flat, featureless low grey layer, like lifted fog: drizzle and poor visibility.',
  },
  {
    id: 'stratocumulus',
    name: 'Stratocumulus',
    aka: ['strato cumulus', 'stratocumulus cloud', 'sc'],
    band: 'low',
    looks: 'Low lumps and rolls of grey and white cloud, packed together with gaps of blue between.',
    signal: 'Usually dry and settled, perhaps a light shower.',
    outlook: 'fair',
    def: 'Low, lumpy grey and white rolls with gaps of blue; usually dry and settled.',
  },
  {
    id: 'cumulus',
    name: 'Cumulus',
    aka: ['fair weather cumulus', 'fair-weather cumulus', 'cumulus humilis', 'humilis', 'cumulus cloud', 'cu'],
    band: 'vertical',
    looks: 'Small, white, fluffy heaps with flat, sometimes grey bases. They form late in the morning on warm days as the land heats and rising air cools.',
    signal: 'Fair weather: they usually shrink away in the late afternoon as the land cools. If they keep growing taller instead, watch them.',
    outlook: 'fair',
    def: 'Small, white, fluffy heaps with flat bases, formed late morning as the land heats; fair weather if they stay small.',
  },
  {
    id: 'congestus',
    name: 'Cumulus congestus',
    aka: ['congestus', 'towering cumulus', 'towering cumulus cloud', 'cumulus congestus cloud', 'tcu'],
    band: 'vertical',
    looks: 'A tall, bulging tower with a top like the head of a cauliflower. Several can grow into each other and make a line.',
    signal: 'Showers. It may keep growing into a thunderstorm cloud: watch it, and think about heading in.',
    outlook: 'rain',
    def: 'A tall, bulging heap cloud with a cauliflower top; showers, and it may grow into a thunderstorm.',
  },
  {
    id: 'cumulonimbus',
    name: 'Cumulonimbus',
    aka: ['cumulo nimbus', 'cumulonimbus cloud', 'cb', 'thunderhead', 'thunderstorm cloud', 'thunder cloud', 'thundercloud', 'anvil cloud'],
    band: 'vertical',
    looks: 'A huge tower with a very dark, flat base, rain falling beneath, and a flat, fuzzy top spreading into an anvil.',
    signal: 'A thunderstorm, often within 15 to 30 minutes: violent gusts, squalls, lightning, heavy showers and sometimes waterspouts. Get the sails down early.',
    outlook: 'storm',
    def: 'A huge, dark-based tower with an anvil top and heavy showers beneath: the thunderstorm cloud.',
  },
]

export const CLOUD = Object.fromEntries(CLOUDS.map(c => [c.id, c])) as Record<CloudId, Cloud>

/** [name, meaning] pairs for flashcards and glossary questions. */
export const CLOUD_TERMS: [string, string][] = CLOUDS.map(c => [c.name, c.def])

/** Clouds whose meanings overlap, so never each other's wrong answer in glossary questions. */
export const CLOUD_GROUPS: string[][] = [
  ['Cirrus', 'Cirrostratus'],
  ['Cumulus congestus', 'Cumulonimbus'],
]

/** Typed answers each cloud accepts, by name (for glossary fill questions). */
export const CLOUD_ALIASES: Record<string, string[]> = Object.fromEntries(CLOUDS.map(c => [c.name, c.aka]))

/** The cumulus life cycle on a summer day (slides 7–10), with the clock time each stage is typical of. */
export const LIFE_CYCLE: { id: 'cumulus' | 'congestus' | 'cumulonimbus'; time: string; caption: string }[] = [
  { id: 'cumulus', time: 'Late morning', caption: 'The sun heats the land, warm air rises and cools, and small fair-weather cumulus pop up with flat bases. On most days they fade away as the land cools in the late afternoon.' },
  { id: 'congestus', time: 'Early afternoon', caption: 'On a hot, humid day they keep growing instead: cauliflower towers of cumulus congestus, sometimes joining into a line, with showers beneath.' },
  { id: 'cumulonimbus', time: 'Mid-afternoon', caption: 'The tower hits the top of the weather and spreads into a flat anvil: a cumulonimbus. Dark base, heavy showers, gusts and lightning, often 15 to 30 minutes after you see it build. Sails down early.' },
]

/** The other ending (slide 8): on an ordinary summer day the cumulus never grow up, and fade as the land cools. */
export const FAIR_DAY: { time: string; name: string; caption: string }[] = [
  { time: 'Late morning', name: 'Fair-weather cumulus', caption: 'The sun heats the land, warm air rises and cools, and small fair-weather cumulus pop up with flat bases.' },
  { time: 'Early afternoon', name: 'Fair-weather cumulus', caption: 'They grow a little and drift with the wind, but stay wider than they are tall. A good sailing breeze, often a lake or sea breeze.' },
  { time: 'Late afternoon', name: 'Fading cumulus', caption: 'As the sun gets lower and the land cools, the rising air dies away and the cumulus shrink and fade. A fine evening.' },
]

/**
 * The deck's figure puts nimbostratus with the low clouds; the WMO classes it as a middle cloud whose base usually
 * sits low (see #218, item 12).
 */
export const NIMBOSTRATUS_NOTE = 'Your course’s chart shows nimbostratus with the low clouds, because its base sits low. The World Meteorological Organization files it as a middle cloud that often reaches down into the low band; the exam follows the course chart.'
