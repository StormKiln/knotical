import type { BuoyKind } from '../visuals/spec'

export const BUOYS: Record<BuoyKind, { name: string; desc: string; pass?: string }> = {
  port: { name: 'Port hand buoy', desc: 'Green, flat top (a “can”), odd numbers, green light if lit.', pass: 'Keep it on your port (left) side when heading upstream.' },
  starboard: { name: 'Starboard hand buoy', desc: 'Red, pointed top (a “nun”), even numbers, red light if lit.', pass: 'Keep it on your starboard (right) side when heading upstream: red, right, returning.' },
  'port-bif': { name: 'Port bifurcation buoy', desc: 'Green with a red band, flat top. Marks where a channel splits; the main (preferred) channel is to its right going upstream.', pass: 'Treat it like a port hand buoy to stay in the preferred channel: leave it to port going upstream.' },
  'starboard-bif': { name: 'Starboard bifurcation buoy', desc: 'Red with a green band, pointed top. Marks where a channel splits; the preferred channel is to its left going upstream.', pass: 'Treat it like a starboard hand buoy to stay in the preferred channel: leave it to starboard going upstream.' },
  fairway: { name: 'Fairway buoy', desc: 'Red and white vertical stripes, red ball topmark, white Morse “A” light. Marks safe water at a channel entrance or mid-channel.', pass: 'Safe water all round; usually pass close to it, leaving it to port.' },
  isolated: { name: 'Isolated danger buoy', desc: 'Black with a red horizontal band and two black ball topmarks; white light flashing in groups of 2. Sits right on a small danger with safe water around it.', pass: 'Give it a wide berth; don’t pass close.' },
  N: { name: 'North cardinal buoy', desc: 'Black over yellow. Topmark cones both point up. Light: continuous quick or very quick flashes.', pass: 'Safe water is to the north of it.' },
  E: { name: 'East cardinal buoy', desc: 'Black, yellow, black. Topmark cones point away from each other. Light: 3 flashes (like 3 o’clock).', pass: 'Safe water is to the east of it.' },
  S: { name: 'South cardinal buoy', desc: 'Yellow over black. Topmark cones both point down. Light: 6 flashes then a long flash (6 o’clock).', pass: 'Safe water is to the south of it.' },
  W: { name: 'West cardinal buoy', desc: 'Yellow, black, yellow. Topmark cones point towards each other. Light: 9 flashes (9 o’clock).', pass: 'Safe water is to the west of it.' },
  cautionary: { name: 'Cautionary buoy', desc: 'Yellow. Marks things like firing ranges, underwater pipelines, race courses, seaplane bases, or areas with no through channel.' },
  anchorage: { name: 'Anchorage buoy', desc: 'Yellow with an anchor symbol. Marks the outer limits of a designated anchorage. Check the chart for depth.' },
  swimming: { name: 'Swimming buoy', desc: 'White. Marks the outer limit of a swimming area.' },
  mooring: { name: 'Mooring buoy', desc: 'White with an orange top. Used to moor or secure vessels.' },
  hazard: { name: 'Hazard buoy', desc: 'White with an orange diamond. Marks random hazards such as rocks and shoals, described inside the diamond.' },
  keepout: { name: 'Keep out buoy', desc: 'White with an orange diamond containing a cross. Marks an area boats may not enter.' },
  control: { name: 'Control buoy', desc: 'White with an orange circle. Obey the restriction shown inside, such as a speed limit or no wash.' },
  information: { name: 'Information buoy', desc: 'White with an orange square. Displays information such as place names or marinas.' },
}

export const LATERAL: BuoyKind[] = ['port', 'starboard', 'port-bif', 'starboard-bif', 'fairway', 'isolated']
export const CARDINAL: BuoyKind[] = ['N', 'E', 'S', 'W']
export const SPECIAL: BuoyKind[] = ['cautionary', 'anchorage', 'information', 'control', 'hazard', 'keepout', 'mooring', 'swimming']
