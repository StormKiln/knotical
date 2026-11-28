import type { BuoyKind } from '../visuals/spec'

export const BUOYS: Record<BuoyKind, { name: string; desc: string; pass?: string }> = {
  port: { name: 'Port hand buoy', desc: 'Green with odd numbers. If unlit, it’s a can with a flat top (as drawn here). If lit, it’s a pillar or spar shape with a green light, Fl 4s or Q 1s.', pass: 'Keep it on your port (left) side when heading upstream.' },
  starboard: { name: 'Starboard hand buoy', desc: 'Red with even numbers. If unlit, it’s a nun with a pointed (conical) top (as drawn here). If lit, it’s a pillar or spar shape with a red light, Fl 4s or Q 1s.', pass: 'Keep it on your starboard (right) side when heading upstream: red, right, returning.' },
  'port-bif': { name: 'Port bifurcation buoy', desc: 'Green with one broad red horizontal band; green Fl(2+1) light if lit. Marks where a channel splits going upstream. You may pass on either side; the top colour (green) tells you to treat it as a port hand buoy for the main channel.', pass: 'Treat it like a port hand buoy to stay in the preferred channel: leave it to port going upstream.' },
  'starboard-bif': { name: 'Starboard bifurcation buoy', desc: 'Red with one broad green horizontal band; red Fl(2+1) light if lit. Marks where a channel splits going upstream. You may pass on either side; the top colour (red) tells you to treat it as a starboard hand buoy for the main channel.', pass: 'Treat it like a starboard hand buoy to stay in the preferred channel: leave it to starboard going upstream.' },
  'port-day': { name: 'Port hand daybeacon', desc: 'A square sign fixed on a post or structure: white with a green border and a black square in the centre. It may carry an odd number. Daybeacons don’t float; they’re fixed to the bottom or the shore.', pass: 'Treat it like a port hand buoy: keep it on your port (left) side when heading upstream.' },
  'starboard-day': { name: 'Starboard hand daybeacon', desc: 'A triangular sign fixed on a post or structure: white with a red border and a red triangle in the centre. It may carry an even number. Daybeacons don’t float; they’re fixed to the bottom or the shore.', pass: 'Treat it like a starboard hand buoy: keep it on your starboard (right) side when heading upstream.' },
  fairway: { name: 'Fairway buoy', desc: 'Red and white vertical stripes. If unlit, a spherical top; it may carry a single red sphere topmark. If lit, a white light, Morse “A” or a long flash. Marks safe water at landfalls, channel entrances or channel centres.', pass: 'It may be passed on either side, but keep it to port (on your left) whichever direction you’re going.' },
  isolated: { name: 'Isolated danger buoy', desc: 'Black with one broad red horizontal band and two black sphere topmarks; if lit, a white light flashing in groups of 2. Moored on or above a small danger, such as a shoal or wreck, with navigable water all around it.', pass: 'Check the chart for the size and depth of the danger, and give it a good berth.' },
  N: { name: 'North cardinal buoy', desc: 'Black over yellow. Topmark cones both point up. Light: continuous quick or very quick flashes.', pass: 'Safe water is to the north of it.' },
  E: { name: 'East cardinal buoy', desc: 'Black, yellow, black. Topmark cones point away from each other. Light: 3 flashes (like 3 o’clock).', pass: 'Safe water is to the east of it.' },
  S: { name: 'South cardinal buoy', desc: 'Yellow over black. Topmark cones both point down. Light: 6 flashes then a long flash (6 o’clock).', pass: 'Safe water is to the south of it.' },
  W: { name: 'West cardinal buoy', desc: 'Yellow, black, yellow. Topmark cones point towards each other. Light: 9 flashes (9 o’clock).', pass: 'Safe water is to the west of it.' },
  cautionary: { name: 'Cautionary buoy', desc: 'Yellow, sometimes with a yellow X topmark. Marks hazards such as firing ranges, underwater pipelines and other structures, race courses, seaplane bases, or areas with no safe through channel.' },
  anchorage: { name: 'Anchorage buoy', desc: 'Yellow with a black anchor symbol. Marks the outer limits of a designated anchorage. Check the chart for water depth.' },
  swimming: { name: 'Swimming buoy', desc: 'White. Marks the outer limits of a swimming area. It may not be charted.' },
  mooring: { name: 'Mooring buoy', desc: 'White, with the top third (above the waterline) orange. Used for mooring or securing vessels, so a boat may be tied to it.' },
  hazard: { name: 'Hazard buoy', desc: 'White with an orange diamond and two orange bands. Marks random hazards such as rocks and shoals; the hazard is shown inside the diamond.' },
  keepout: { name: 'Keep out buoy', desc: 'White with an orange diamond containing an orange cross, and two orange bands. Marks an area boats must not enter.' },
  control: { name: 'Control buoy', desc: 'White with an orange circle and two orange bands. Obey the restriction shown inside the circle, such as a speed limit or wash restriction.' },
  information: { name: 'Information buoy', desc: 'White with an orange square and two orange bands. Shows information such as a place name, marina or campsite.' },
}

export const LATERAL: BuoyKind[] = ['port', 'starboard', 'port-day', 'starboard-day', 'port-bif', 'starboard-bif', 'fairway', 'isolated']
export const CARDINAL: BuoyKind[] = ['N', 'E', 'S', 'W']
export const SPECIAL: BuoyKind[] = ['cautionary', 'anchorage', 'information', 'control', 'hazard', 'keepout', 'mooring', 'swimming']
