import type { Section } from './types'
import { Callout, Legend, Recall, Steps } from '../components/ui'
import { CurrentExplorer, TideExplorer } from '../components/widgets/Navigation'
import { COBTriangle, DockLinesExplorer, EngineChecklist, KnotTimer, KNOTS, MaydayBuilder, ScopeCalculator } from '../components/widgets/Seamanship'
import { DOCK_LINES } from '../visuals/DockLines'
import { fill, inLesson, mc, multiFrom, num, tf } from '../quiz/helpers'
import { between, pick, sample } from '../lib/random'
import type { Question } from '../quiz/types'
import { CURRENT_TABLE, fmt, TIDE_TABLE, toMin } from '../visuals/tides'

/* ============ 15. Tides & currents ============ */

/** accept both “0715” and “715” */
const hhmm = (m: number) => [fmt(m), String(+fmt(m))]

const depthQ = (): Question => {
  const c = between(2, 15)
  const h = between(5, 120) / 10
  return num(`The chart shows ${c} ft at your spot, and the tide table gives a height of ${h.toFixed(1)} ft. How deep is the water?`, +(c + h).toFixed(1), 'ft', `Actual depth = charted depth + tide height = ${c} + ${h.toFixed(1)} = ${(c + h).toFixed(1)} ft.`, 0.05)
}

const dstQ = (): Question => {
  const m = between(0, 22) * 60 + between(0, 59)
  return fill(`A tide table printed in standard time gives ${fmt(m)}. What is that in daylight saving time? (24-hour, e.g. 1509)`, hhmm(m + 60), `Tables are printed in standard time; in summer add one hour: ${fmt(m)} + 1 h = ${fmt(m + 60)}.`, 'HHMM')
}

/** Daylight slack waters at Strong Water Pass in the handout’s table, PST. */
const DAY_SLACKS: [number, string][] = [
  [20, '0905'],
  [20, '1552'],
  [5, '0917'],
  [5, '1545'],
]

const slackQ = (): Question => {
  const [day, t] = pick(DAY_SLACKS)
  const pst = toMin(t)
  const slack = pst + 60
  const early = Math.random() < 0.5
  const ans = slack + (early ? -30 : 15)
  const given = Math.random() < 0.5
  const intro = given ? `The Strong Water Pass table shows a turn (slack water) at ${t} PST on ${day} July.` : `Slack water at Strong Water Pass on ${day} July is at ${fmt(slack)} DST.`
  return fill(
    `${intro} Using the course rule (start up to 30 minutes before slack and no later than 15 minutes after), what is the ${early ? 'earliest' : 'latest'} time (DST) to start through?`,
    hhmm(ans),
    `${given ? `${t} PST + 1 h = ${fmt(slack)} DST. ` : ''}${early ? 'Earliest' : 'Latest'}: ${fmt(slack)} ${early ? '− 30 min' : '+ 15 min'} = ${fmt(ans)} DST.`,
    'HHMM',
  )
}

const tideTableQ = (): Question => {
  const day = pick([14, 29] as const)
  const e = pick(TIDE_TABLE[day])
  const dst = toMin(e.t) + 60
  if (Math.random() < 0.5) {
    return fill(`Using the Point Perfection table, what time (DST) is the ${e.when} on ${day} July 2021?`, hhmm(dst), `The table gives ${e.t} PST; add an hour for daylight saving time: ${fmt(dst)} DST.`, 'HHMM')
  }
  return num(`Using the Point Perfection table (feet column), what is the height of the ${e.when} on ${day} July 2021?`, e.h, 'ft', `${e.h} ft above chart datum at ${e.t} PST (${fmt(dst)} DST).`, 0.05)
}

const tideDepthQ = (): Question => {
  const day = pick([14, 29] as const)
  const e = pick(TIDE_TABLE[day])
  const c = between(4, 14)
  const d = +(c + e.h).toFixed(1)
  return num(`On ${day} July 2021 the charted depth where you are is ${c} ft. Using the Point Perfection table, how deep is the water at the ${e.when} (${fmt(toMin(e.t) + 60)} DST)?`, d, 'ft', `Charted depth + tide height = ${c} + ${e.h} = ${d} ft.`, 0.05)
}

const riseQ = (): Question => {
  const day = pick([14, 29] as const)
  const [, , low, high] = TIDE_TABLE[day]
  const r = +(high.h - low.h).toFixed(1)
  return num(`You anchor at the afternoon low on ${day} July 2021 (${fmt(toMin(low.t) + 60)} DST). Using the Point Perfection table, how much will the water rise by the evening high?`, r, 'ft', `Evening high ${high.h} ft − afternoon low ${low.h} ft = ${r} ft more water by ${fmt(toMin(high.t) + 60)} DST.`, 0.05)
}

const currentRateQ = (): Question => {
  const day = pick([5, 20] as const)
  const m = pick(CURRENT_TABLE[day].max)
  const flood = m.rate > 0
  const kn = Math.abs(m.rate).toFixed(1)
  return mc(
    `The Strong Water Pass table for ${day} July shows ${m.rate > 0 ? '+' : '−'}${kn} at ${m.t} PST. What is the current doing then?`,
    `${flood ? 'Flooding' : 'Ebbing'} at its maximum, ${kn} knots, setting ${flood ? '090' : '270'}° true`,
    [`${flood ? 'Ebbing' : 'Flooding'} at its maximum, ${kn} knots, setting ${flood ? '270' : '090'}° true`, `${flood ? 'Flooding' : 'Ebbing'} at ${kn} knots, setting ${flood ? '270' : '090'}° true`, 'Slack water, turning'],
    `In the table “+” is flood (090° true) and “−” is ebb (270° true). The figure is the maximum rate in knots, reached at ${m.t} PST (${fmt(toMin(m.t) + 60)} DST${toMin(m.t) + 60 >= 1440 ? ' the next day' : ''}).`,
  )
}

const phaseQ = (): Question => {
  const day = pick([5, 20] as const)
  const { turns, max } = CURRENT_TABLE[day]
  // segments slack→max (speeding up) and max→slack (slowing), within the day
  const segs: [number, number, number, boolean][] = []
  for (let i = 0; i < turns.length; i++) {
    const mx = max[i]
    if (!mx) break
    const s = toMin(turns[i])
    const p = toMin(mx.t)
    if (p < s || p + 60 >= 1440) continue
    segs.push([s, p, mx.rate, true])
    if (turns[i + 1] && toMin(turns[i + 1]) + 60 < 1440) segs.push([p, toMin(turns[i + 1]), mx.rate, false])
  }
  const [a, b, rate, up] = pick(segs)
  const t = a + 20 + Math.floor(Math.random() * Math.max(1, b - a - 40))
  const flood = rate > 0
  const right = `${flood ? 'Flood' : 'Ebb'}, ${up ? 'speeding up' : 'slowing down'}`
  const all = ['Flood, speeding up', 'Flood, slowing down', 'Ebb, speeding up', 'Ebb, slowing down']
  return mc(
    `Strong Water Pass, ${day} July 2021, ${fmt(t + 60)} DST. Is the current flooding or ebbing, and is it speeding up or slowing down?`,
    right,
    all.filter(x => x !== right),
    `${fmt(t + 60)} DST is ${fmt(t)} PST, between the ${up ? 'turn' : 'maximum'} at ${fmt(a)} and the ${up ? 'maximum' : 'turn'} at ${fmt(b)} PST. The maximum there is ${rate > 0 ? '+' : '−'}${Math.abs(rate).toFixed(1)} kn, so it’s ${flood ? 'flood' : 'ebb'}, ${up ? 'building from slack towards the maximum' : 'easing from the maximum towards slack'}.`,
  )
}

export const tides: Section = {
  id: 'tides',
  title: 'Tides and currents',
  short: 'Tides & currents',
  summary: 'Reading tide and current tables, converting to daylight time, and working out real depth.',
  standard: 'Ashore knowledge, Section VII (item 30)',
  lessons: [
    {
      id: 'tides',
      title: 'Tide tables',
      body: (
        <>
          <p>Tide tables give the times and heights of high and low water at reference ports. In Canada they’re published by Fisheries and Oceans Canada. Heights are measured above <strong>chart datum</strong>, so:</p>
          <Callout tone="note" title="The one formula">
            <p>
              <strong>Actual depth = charted depth + height of tide.</strong> Chart shows 11 ft and the tide is 9.2 ft? You have 20.2 ft of water.
            </p>
          </Callout>
          <p>Tables are printed in <strong>standard time</strong>. In summer, add one hour for daylight saving time; in winter (like the handout’s February Arran Rapids example) use the times as printed. Scrub along the curve below: it’s the handout’s Point Perfection table for 14 July 2021, plotted in feet (the curve between highs and lows is a smooth approximation).</p>
          <Callout tone="exam" title="Use the feet column">
            <p>The handout’s practice table prints metres and feet side by side, but on 14 July they don’t agree (3.1 m is about 10.2 ft, not 9.2 ft; 3.7 m is about 12.1 ft, not 11.5 ft; 1.1 m is about 3.6 ft, not 4.9 ft). The 29 July columns do match. The handout’s worked answers use feet, so this guide does too.</p>
          </Callout>
          <TideExplorer />
          <Legend
            items={[
              ['Flood tide', 'The tide rising, between low and high water.'],
              ['Ebb tide', 'The tide falling, between high and low water.'],
              ['Range', 'The difference between a high and a low. On 14 July: 15.1 − 4.9 = 10.2 ft. That’s how much more water you’ll have by the evening high if you anchor at the afternoon low.'],
            ]}
          />
          <p>
            <strong>The handout’s anchoring example (14 July):</strong> anchor where the chart shows 10 ft at about 1400 PST (1500 DST) and you’re in 10 + 4.9 = 14.9 ft. By the evening high at 2127 PST (2227 DST) you’re in 10 + 15.1 = 25.1 ft. Staying overnight, you’d have 10 + 9.2 = 19.2 ft at the next low and 10 + 11.5 = 21.5 ft at the next high. (The handout’s working for that last figure says “10′ + 9.2′”, a typo; 21.5 ft is right.) Knowing the full range tells you whether you’ll stay afloat and whether you’ve let out enough rode.
          </p>
          <p>The table also prints 29 July: low 0350 (8.2 ft), high 0851 (11.2 ft), low 1452 (6.2 ft), high 2147 (14.8 ft), all PST. Practise on both days.</p>
        </>
      ),
    },
    {
      id: 'currents',
      title: 'Current tables',
      body: (
        <>
          <p>Current tables describe the horizontal movement of water at reference stations: its speed in knots and its direction.</p>
          <Legend
            items={[
              ['Flood current', 'As the tide rises, water moves towards the shore. Shown with a + sign.'],
              ['Ebb current', 'As the tide falls, water moves away from the shore. Shown with a − sign.'],
              ['Slack water (turn)', 'The moment the current stops and reverses. The safe time to go through a narrow pass.'],
            ]}
          />
          <p>This is the handout’s Strong Water Pass table for 20 July 2021. The current builds from slack to a maximum, then slows back to slack, then turns the other way. Flood sets 090° true and ebb 270° true.</p>
          <CurrentExplorer />
          <Callout tone="exam" title="Worked answers from the handout">
            <p>Maximum current on 20 July: 0619 PST, so <strong>0719 DST</strong>, +8.0 knots flood. Daylight slack water: <strong>1005</strong> and <strong>1652 DST</strong> (the 0347 and 2147 PST turns fall in the dark). Start through between 30 minutes before and 15 minutes after each.</p>
          </Callout>
          <Callout tone="note" title="Handout typos">
            <p>The handout’s notes say “between 1242 and 1552 PST the flood current is slowing”; it’s the <em>ebb</em> that is slowing then, as its next words say. Its Arran Rapids example is labelled Monday 1 February 2023, but the table shown is the 2021 table (1 February 2021 was the Monday).</p>
          </Callout>
          <p>The same table prints 5 July: turns at 0350, 0917, 1545 and 2131 PST, with maximums of +7.1 kn at 0623, −6.3 kn at 1217, +3.6 kn at 1859 and −5.7 kn at 2355.</p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('tides', [
        ...Array.from({ length: 3 }, () => depthQ),
        ...Array.from({ length: 2 }, () => dstQ),
        ...Array.from({ length: 2 }, () => slackQ),
        ...Array.from({ length: 2 }, () => tideTableQ),
        tideDepthQ,
        riseQ,
      ]),
      ...inLesson('currents', [
        currentRateQ,
        ...Array.from({ length: 2 }, () => phaseQ),
      ]),
      ...inLesson('tides', [
        fill('Using the Point Perfection table, what time (DST) is the lowest tide on 14 July 2021?', ['1509'], 'The low is at 1409 PST; add an hour for DST: 1509.', 'HHMM'),
        num('Using the Point Perfection table, what is the height of the lowest tide on 14 July 2021?', 4.9, 'ft', '4.9 ft above chart datum, the figure the answer key uses. (The practice table prints 1.1 m beside it, but its metre and foot columns don’t actually match.)'),
        num('At the 14 July low tide, the charted depth at your spot is 6 ft. How deep is the water?', 10.9, 'ft', '6.0 + 4.9 = 10.9 ft.'),
        num('What is the largest range between high and low tide on 14 July at Point Perfection?', 10.2, 'ft', '15.1 − 4.9 = 10.2 ft.'),
      ]),
      ...inLesson('currents', [
        fill('Using the Strong Water Pass table, what time (DST) is the maximum current on 20 July 2021?', ['0719', '719'], '0619 PST + 1 h = 0719 DST, +8.0 knots flood.', 'HHMM'),
      ]),
      ...inLesson('tides', [
        num('You anchor at about 1400 PST on 14 July where the chart shows 10 ft. Using the Point Perfection table, how deep will the water be at the evening high (2127 PST)?', 25.1, 'ft', 'The handout’s anchoring example: 10 ft charted + 15.1 ft tide = 25.1 ft at 2227 DST.'),
      ]),
      ...inLesson('currents', [
        fill('The Arran Rapids current table (in standard time) shows maximum flood at 0332 on 1 February. What time is that on your watch that day? (24-hour)', ['0332', '332'], 'Daylight saving time isn’t in effect in February, so the standard time in the table is the clock time: 0332.', 'HHMM'),
        mc('In a current table, what does a “+” rate mean?', 'Flood current', ['Ebb current', 'Slack water', 'A rising barometer'], '“+” is flood and “−” is ebb. At Strong Water Pass the flood sets 090° true and the ebb 270° true.'),
        mc('What is slack water?', 'When the current turns and there’s no horizontal movement', ['The highest tide of the month', 'Water too shallow to sail', 'Calm weather'], 'Slack water (“turn”, or “renverse” in the French column) is when the current stops before reversing.'),
      ]),
      ...inLesson('tides', [
        mc('Who publishes Canadian tide and current tables?', 'Fisheries and Oceans Canada', ['Environment Canada', 'Transport Canada', 'Sail Canada'], 'Fisheries and Oceans Canada (through the Canadian Hydrographic Service) publishes them.'),
        mc('Tide tables are usually printed in…', 'Standard time; add one hour in summer', ['Daylight time; subtract one hour in winter', 'UTC only', 'Whatever time zone you are in'], 'The handout’s tables are in Pacific Standard Time (UTC−8); in summer, add one hour for daylight saving time.'),
        mc('Tide heights in the table are measured from…', 'Chart datum', ['Mean sea level', 'The top of the dock', 'The previous high tide'], 'Tide heights are heights above chart datum, the same level charted depths are measured down from, so you can simply add them.'),
      ]),
      ...inLesson('currents', [
        tf('An ebb current flows towards the shore as the tide rises.', false, 'That’s a flood current. Ebb flows away from shore as the tide falls.'),
      ]),
      ...inLesson('tides', [
        { kind: 'match', prompt: 'Match the term to its meaning.', pairs: [['Flood', 'Rising tide, water towards shore'], ['Ebb', 'Falling tide, water away from shore'], ['Slack', 'No movement while turning'], ['Chart datum', 'Reference level for depths']], explain: 'Flood comes in, ebb goes out, slack is the pause between, and chart datum is the low reference level depths are measured from.' },
      ]),
    ],
  },
}

/* ============ 16. Anchoring ============ */

const ANCHORS: [string, string][] = [
  ['Fluke (Danforth)', 'Light, with great holding in sand and mud. Can struggle to dig into weed or rock and may not reset when the wind shifts.'],
  ['Plough (CQR, Delta)', 'Good general-purpose anchor in most bottoms, resets well.'],
  ['Claw (Bruce)', 'Sets quickly in many bottoms including some rock and resets well; less holding for its weight in soft mud.'],
  ['Mushroom', 'For permanent moorings in soft mud, where it gradually buries itself.'],
  ['Grapnel', 'Small folding anchor for dinghies and rocky bottoms.'],
]

const anchorTypeQ = (): Question => {
  const [name, desc] = pick(ANCHORS)
  return mc(`Which anchor is this? ${desc}`, name, sample(ANCHORS.filter(a => a[0] !== name), 3).map(a => a[0]), `${name}: ${desc.charAt(0).toLowerCase() + desc.slice(1)}`)
}

const scopeQ = (): Question => {
  const d = between(8, 25)
  const b = between(2, 5)
  const [r, label] = pick([
    [5, 'a lunch stop'],
    [7, 'an overnight stay'],
    [10, 'rough weather'],
  ] as [number, string][])
  return num(`You’re anchoring for ${label} in ${d} ft of water (at high tide). Your bow is ${b} ft above the water. How much rode should you let out?`, (d + b) * r, 'ft', `Scope for ${label} is ${r}:1, measured from the bow down to the seabed at high tide. (${d} + ${b}) × ${r} = ${(d + b) * r} ft.`, 0)
}

const scopeRatioQ = (): Question => {
  const d = between(6, 20)
  const b = between(2, 5)
  const r = pick([5, 7, 10])
  return num(`You’re anchored in ${d} ft of water (high tide) with your bow ${b} ft above the water and ${(d + b) * r} ft of rode out. What scope is that? (Answer the first number of the ratio, e.g. 5 for 5:1.)`, r, ':1', `Scope = rode ÷ (depth + bow height) = ${(d + b) * r} ÷ (${d} + ${b}) = ${r}, so ${r}:1.`, 0)
}

export const anchoring: Section = {
  id: 'anchoring',
  title: 'Anchoring',
  short: 'Anchoring',
  summary: 'Choosing a spot, types of anchors, rode, scope, and setting and weighing anchor under power.',
  standard: 'Ashore knowledge, Section VII (item 31) and afloat items 12–13',
  lessons: [
    {
      id: 'where',
      title: 'Choosing an anchorage',
      body: (
        <>
          <Recall title="A secure anchorage has…" items={['Shelter from the wind and waves, including any forecast shift', 'Good holding ground (sand or mud is best)', 'Enough depth at low tide, but not too deep for your rode', 'Room to swing all the way round without hitting anything', 'No cables, pipelines or channels', 'A clear way out if things change']} />
          <Legend items={ANCHORS.map(([a, b]) => [a, b])} />
        </>
      ),
    },
    {
      id: 'scope',
      title: 'Rode and scope',
      body: (
        <>
          <p>
            The <strong>rode</strong> is everything between the boat and the anchor. A good small-boat rode is a length of chain shackled to the anchor (roughly a boat length) and then nylon line. The chain keeps the pull low and resists chafe on the bottom; the nylon stretches to absorb shocks. Secure (mouse) the shackle pin with wire, tie the bitter end to the boat, and mark the rode every few metres so you know how much is out.
          </p>
          <p>
            <strong>Scope</strong> is the ratio of rode length to the height from the seabed to your bow (water depth at high tide plus bow height). The more scope, the flatter the pull and the better the hold.
          </p>
          <ScopeCalculator />
          <Callout tone="note" title="Rules of thumb">
            <p>Lunch stop 5:1, overnight 7:1, rough weather 10:1. Always use the depth at high tide. Some instructors teach slightly different ratios; use theirs on the exam.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'setting',
      title: 'Setting and raising the anchor',
      body: (
        <>
          <Steps
            items={['Pick your spot and approach slowly into the wind (or current).', 'Stop the boat. Lower the anchor to the bottom; don’t throw it.', 'Drift or reverse slowly back, paying out rode, until you have the scope you want.', 'Snub it (cleat it off) and let the boat pull it in.', 'Set it under power: back down gently, then to half throttle astern. It shouldn’t drag.', 'Take bearings or note transits on shore to check you aren’t dragging.']}
          />
          <p>
            <strong>Raising:</strong> make the boat ready to go (engine running, sails ready, crew briefed). Motor slowly up towards the anchor while the foredeck crew takes in rode, pointing to show where it lies. When the rode is straight up and down, break the anchor out, bring it aboard, clean it and secure it, and get underway.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('scope', [
        ...Array.from({ length: 3 }, () => scopeQ),
        scopeRatioQ,
      ]),
      ...inLesson('where', [
        ...Array.from({ length: 2 }, () => anchorTypeQ),
      ]),
      ...inLesson('scope', [
        { kind: 'match', prompt: 'Match the situation to the usual scope.', pairs: [['Lunch stop', '5:1'], ['Overnight', '7:1'], ['Rough weather', '10:1']], explain: 'The more time and wind, the more scope: about 5:1 for a lunch stop, 7:1 overnight and 10:1 in rough weather.' },
        mc('Scope is measured from which height?', 'Water depth at high tide plus bow height above water', ['Water depth at low tide only', 'Mast height', 'Length of the boat'], 'Scope is rode length divided by the height from the seabed to the bow fitting, using the deepest water you’ll see (high tide).'),
      ]),
      ...inLesson('where', [
        multiFrom('Features of a secure anchorage (Select all that apply.)', ['Shelter from wind and waves', 'Good holding ground', 'Room to swing', 'Enough depth at low tide'], ['A submarine cable nearby', 'In the middle of a shipping channel', 'A lee shore close astern'], 'Shelter (including from forecast shifts), good holding, room to swing, enough depth at low tide, and no cables or channels.'),
        mc('Which anchor holds very well in sand and mud but may not reset when the wind shifts?', 'Fluke (Danforth)', ['Mushroom', 'Grapnel', 'Claw (Bruce)'], 'The fluke (Danforth) is light with great holding in sand and mud, but can pull out and fail to reset if the boat swings round.'),
        mc('Which anchor is used for permanent moorings in soft mud?', 'Mushroom', ['Fluke (Danforth)', 'Grapnel', 'Plough (CQR)'], 'A mushroom anchor slowly buries itself in soft mud, which suits a permanent mooring, not a cruising boat’s working anchor.'),
      ]),
      ...inLesson('scope', [
        mc('Why use some chain next to the anchor?', 'It keeps the pull low on the anchor and resists chafe on the bottom', ['It floats', 'It’s lighter than rope', 'It stops the boat swinging'], 'Chain’s weight keeps the pull on the anchor nearly horizontal, and it won’t chafe through on rocks or the anchor itself.'),
        mc('Why is nylon used for the rest of the rode?', 'It stretches to absorb shock loads', ['It sinks fast', 'It never chafes', 'It doesn’t need tying'], 'Nylon’s stretch cushions the snatch loads as the boat surges, which helps the anchor stay set.'),
      ]),
      ...inLesson('setting', [
        mc('How do you test the anchor under power?', 'Back down gradually to half throttle astern; it shouldn’t drag', ['Full throttle forward', 'Rock the boat side to side', 'Pull the rode by hand'], 'Afloat item 12: set the anchor so it doesn’t drag when tested under engine power at half-throttle astern.'),
        tf('You should throw the anchor as far as you can off the bow.', false, 'Lower it to the bottom under control, then pay out rode as the boat drifts back.'),
      ]),
      ...inLesson('scope', [
        tf('When calculating scope, use the depth at high tide.', true, 'Use the deepest water you’ll be in. If you use the low-tide depth, your scope shrinks as the tide rises.'),
      ]),
      ...inLesson('setting', [
        num('In the afloat test, you set the anchor under power in water deeper than how many metres?', 3, 'm', 'Afloat item 12: set an anchor under power in water more than three metres deep, so it doesn’t drag at half-throttle astern.', 0),
        mc('When raising the anchor under power, when do you break it out of the bottom?', 'When the rode is straight up and down', ['As soon as the engine starts', 'While the rode is still at full scope', 'After motoring away at full speed'], 'Motor slowly up to the anchor while the foredeck crew takes in rode and points to where it lies. When it’s straight up and down, break it out and bring it aboard.'),
      ]),
      ...inLesson('scope', [
        mc('How do you stop the anchor shackle pin from working loose?', 'Mouse it: wire the pin so it can’t turn', ['Grease it well', 'Paint it red', 'Leave it finger-tight so it’s easy to undo'], 'Mousing the shackle (seizing the pin with wire or a cable tie) stops it unscrewing as the rode twists.'),
        tf('The bitter end of the anchor rode should be tied to the boat.', true, 'Secure the bitter end so you can’t lose the whole anchor and rode over the side.'),
        mc('Why should you know the day’s largest tidal range before anchoring?', 'So you know you’ll stay in deep enough water and have enough rode out', ['So you can predict the wind', 'To know when the marina closes', 'Because scope is measured at low tide'], 'The handout: the largest high–low difference tells you whether you’ll have enough water at low tide and enough rode at high tide.'),
      ]),
      ...inLesson('setting', [
        mc('Your anchor is dragging. What is the first action?', 'Increase scope (let out more rode)', ['Pull in rode to tighten it', 'Turn off the engine and go below', 'Raise the sails'], 'The handout’s first action is to increase scope. If it still drags, re-set or re-anchor, using the engine as needed.'),
      ]),
      ...inLesson('where', [
        mc('Which bottom usually gives the best holding?', 'Sand or mud', ['Smooth rock', 'Thick weed', 'Loose shingle on rock'], 'Most anchors dig in best in sand or mud. Weed and rock make it hard for them to set.'),
      ]),
      ...inLesson('setting', [
        mc('Which is a good way to check you aren’t dragging once anchored?', 'Take bearings or note transits on shore and recheck them', ['Watch the boat next to you swing', 'Check the wind instrument', 'Listen to the chain'], 'Fixed bearings or a pair of objects lined up on shore (a transit) will show if the boat is moving.'),
      ]),
    ],
  },
}

/* ============ 17. Knots, lines & docking ============ */

export const knots: Section = {
  id: 'knots',
  title: 'Knots, lines and docking',
  short: 'Knots & lines',
  summary: 'The seven knots, coiling and stowing lines, winch safety, and securing the boat to a dock.',
  standard: 'Ashore knowledge, Section VII (item 33) and afloat items 5–7, 21, 23',
  lessons: [
    {
      id: 'knots',
      title: 'The knots',
      body: (
        <>
          <p>
            For the exam you describe one use for each; on the water you tie each within 30 seconds. For step-by-step animations of every knot, the handout recommends{' '}
            <a href="https://www.animatedknots.com" target="_blank" rel="noreferrer">
              animatedknots.com
            </a>
            .
          </p>
          <KnotTimer />
        </>
      ),
    },
    {
      id: 'lines',
      title: 'Coiling and winches',
      body: (
        <>
          <Legend
            items={[
              ['Perfect coil', 'Loops laid the same way round, each the same size.'],
              ['Figure-eight coil', 'Loops laid in a figure eight, which keeps twists from building up in the line.'],
              ['Securing a coil', 'The standard asks for three ways: temporary, sea-coil and pull-through. They range from a quick hold to a coil wrapped and finished so it can’t shake loose at sea; your instructor will demonstrate each one.'],
            ]}
          />
          <p>Stow lines coiled and out of the way, and bring fenders aboard once you leave the dock. Dangling fenders look sloppy and fall off.</p>
          <Callout tone="warn" title="Winch safety">
            <p>Winches handle loads strong enough to hurt you. Wrap clockwise (the way almost all winches turn), usually three or four turns, from the bottom up. Keep your hands flat and fingers well away from the drum, and never wrap the line around your hand. Keep tension on the tail to avoid an override (a turn trapped under another); to clear one, take the load off with another line (a rolling hitch to a second winch). Fit the handle after the line is loaded and take it out when you’re done so it can’t spin or fly off.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'docking',
      title: 'Securing to a dock',
      body: (
        <>
          <p>Use enough lines to stop the boat moving forward, back and away from the dock, and put fenders out at the widest part of the hull. Tap a line to see what it does.</p>
          <DockLinesExplorer />
          <p>
            <strong>Leaving the boat for the night:</strong> stop the engine (neutral, idle, kill switch), close the fuel vent, disconnect the fuel line on an outboard and tilt it up, switch off electrics, coil and stow lines, furl or cover sails, close hatches, and double-check the dock lines and fenders.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('knots', [
        ...KNOTS.map(k => (): Question => {
          const others = sample(KNOTS.filter(x => x.id !== k.id), 3)
          const why = `${k.name}: ${k.use.charAt(0).toLowerCase() + k.use.slice(1)}`
          return Math.random() < 0.5 ? mc(`Which knot or hitch would you use for this? ${k.use}`, k.name, others.map(o => o.name), why) : mc(`What is a common use for the ${k.name.toLowerCase()}?`, k.use, others.map(o => o.use), why)
        }),
      ]),
      ...inLesson('docking', [
        ...DOCK_LINES.map(l => (): Question => mc('Which dock line is highlighted?', l.name, sample(DOCK_LINES.filter(x => x.id !== l.id), 3).map(x => x.name), `${l.def} (${l.note}.)`, { type: 'docklines', highlight: l.id })),
      ]),
      ...inLesson('knots', [
        { kind: 'match', prompt: 'Match each knot to its use.', pairs: [['Figure eight', 'Stopper knot'], ['Bowline', 'Temporary loop'], ['Double sheet bend', 'Join lines of different size'], ['Reef knot', 'Tie in a reef']], explain: 'From the handout’s Knots to Know page: figure eight stops a line running out, bowline makes a loop that won’t slip, sheet bend joins different diameters, reef knot ties two ends of the same line when reefing.' },
      ]),
      ...inLesson('lines', [
        mc('Which way do you wrap a line around a winch?', 'Clockwise', ['Anticlockwise', 'Either way', 'It depends on the tack'], 'Almost all winches turn clockwise, so the line goes on clockwise, from the bottom up.'),
        mc('How do you clear an override on a winch?', 'Take the load off with another line, then unwrap', ['Pull harder on the tail', 'Hit it with the winch handle', 'Cut the line'], 'An override traps a turn under load. Take the strain with another line (a rolling hitch led to another winch), then free the turns.'),
        multiFrom('Safe winch technique includes… (Select all that apply.)', ['Keeping fingers away from the drum', 'Keeping tension on the tail', 'Removing the handle when finished'], ['Wrapping the tail around your hand for grip', 'Leaving the handle in at all times', 'Loading the winch with the handle already spinning'], 'Winch loads can injure: hands flat and clear of the drum, tension on the tail to prevent overrides, and fit and remove the handle deliberately.'),
      ]),
      ...inLesson('docking', [
        mc('Which hitch does the handout say to use for tying fenders on, or a dock line to a ring?', 'Round turn and two half hitches', ['Reef knot', 'Figure eight', 'Sheet bend'], 'The handout’s dock diagram says to tie fenders with a round turn and two half hitches, and its knots page uses the same hitch for a dock line to a ring or rail.'),
      ]),
      ...inLesson('knots', [
        num('Each knot must be tied within how many seconds in the afloat test?', 30, 'seconds', 'Afloat item 23: tie each knot, bend and hitch within 30 seconds.', 0),
      ]),
      ...inLesson('docking', [
        tf('In the handout’s dock diagram, the spring line runs from near the shrouds aft to the dock and stops the boat moving forward.', true, 'A line led aft from forward on the boat stops it surging ahead. The stern and bow lines hold the ends in; together they stop the boat moving forward, back and away.'),
        tf('The secondary bow line goes with the boat when you leave.', false, 'The secondary bow line stays on the dock, ready for your return. The primary bow, spring, stern and travelling stern lines come with you.'),
      ]),
    ],
  },
}

/* ============ 18. VHF radio ============ */

export const radio: Section = {
  id: 'radio',
  title: 'VHF radio',
  short: 'VHF radio',
  summary: 'Getting weather on the radio, channel 16, and making Mayday, Pan-Pan and Sécurité calls.',
  standard: 'Ashore knowledge, Section VII (item 34)',
  lessons: [
    {
      id: 'basics',
      title: 'Using the VHF',
      body: (
        <>
          <Legend
            items={[
              ['Channel 16', 'The international distress, safety and calling channel. Monitor it whenever you’re underway.'],
              ['Weather channels', 'The Canadian Coast Guard’s continuous marine broadcast on the WX channels, where available: forecasts, warnings and conditions, repeating around the clock.'],
              ['Licence', 'In Canada you need a Restricted Operator Certificate (Maritime), the ROC(M), to operate a marine VHF.'],
              ['DSC', 'Digital Selective Calling. A radio programmed with your MMSI number can send a distress alert at the press of its red button, including your position if it’s connected to GPS.'],
            ]}
          />
          <Legend
            items={[
              ['MAYDAY', 'Grave and imminent danger to a vessel or person; immediate help needed.'],
              ['PAN-PAN', 'Urgent, but no immediate danger to life: for example a medical problem, or a disabled engine drifting towards hazards.'],
              ['SÉCURITÉ', 'Safety information for others, such as a navigation hazard or a weather warning.'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'mayday',
      title: 'Making a Mayday call',
      body: (
        <>
          <p>Fill in your details and read the script out loud. Practising it now is how you’ll remember it when you’re scared.</p>
          <MaydayBuilder />
          <Callout tone="warn" title="Then">
            <p>Release the button and listen. If nobody answers, repeat. Make sure everyone is in a PFD and get the grab bag ready.</p>
          </Callout>
          <p>
            <strong>With DSC:</strong> lift the cover and hold the red DISTRESS button (about 5 seconds) to send a digital alert on channel 70, then make the voice Mayday on channel 16. If the radio isn’t connected to a GPS, the alert can’t include your position, so say it clearly by voice.
          </p>
          <Legend
            items={[
              ['Pan-Pan call', '“PAN-PAN, PAN-PAN, PAN-PAN. All stations, all stations, all stations. This is (boat name ×3)”, then position, the problem, the help you need, and “Over”.'],
              ['Sécurité call', '“SÉCURITÉ ×3. All stations ×3. This is (boat name ×3)”, then the hazard or warning. Long messages are announced on 16 and read on a working channel.'],
              ['Who answers', 'In Canada, Canadian Coast Guard Marine Communications and Traffic Services (MCTS) stations keep watch on channel 16 and DSC channel 70, and pass distress traffic to the Joint Rescue Coordination Centre.'],
            ]}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('basics', [
        mc('Which VHF channel is for distress, safety and calling?', 'Channel 16', ['Channel 9', 'Channel 68', 'Channel 72'], 'Channel 16 is the international distress, safety and calling channel. Monitor it whenever you’re underway.'),
        mc('Which call is for grave and imminent danger?', 'Mayday', ['Pan-Pan', 'Sécurité', 'Roger'], 'Mayday is for grave and imminent danger to a vessel or person, when immediate help is needed.'),
        mc('Which call is for an urgent situation without immediate danger to life?', 'Pan-Pan', ['Mayday', 'Sécurité', 'Over'], 'Pan-Pan is the urgency signal: serious, but not grave and imminent danger.'),
        mc('Which call is for safety information such as a navigation hazard?', 'Sécurité', ['Mayday', 'Pan-Pan', 'Seelonce'], 'Sécurité (say-cure-ee-tay) warns others about hazards to navigation or weather.'),
        { kind: 'match', prompt: 'Match each call to its meaning.', pairs: [['Mayday', 'Grave and imminent danger'], ['Pan-Pan', 'Urgency'], ['Sécurité', 'Safety message']], explain: 'Distress, urgency and safety, in that order of priority.' },
      ]),
      ...inLesson('mayday', [
        { kind: 'order', prompt: 'Put the start of a Mayday call in order.', items: ['MAYDAY, MAYDAY, MAYDAY', 'This is (boat name ×3)', 'MAYDAY (boat name)', 'Position', 'Nature of the distress'], explain: 'Then add the assistance you need, the number of people aboard, a description of the boat and any other useful information, and end with “Over”.' },
      ]),
      ...inLesson('basics', [
        mc('What certificate do you need to operate a marine VHF in Canada?', 'ROC(M)', ['PCOC', 'Basic Cruising', 'A driver’s licence'], 'The Restricted Operator Certificate (Maritime), ROC(M), from ISED Canada. The PCOC is for operating the boat, not the radio.'),
        mc('How do you get the marine weather forecast on a VHF?', 'Tune to a weather (WX) channel for the continuous broadcast', ['Call the Coast Guard on 16 and ask', 'Press the DSC button', 'You can’t; use a phone'], 'The Canadian Coast Guard’s Continuous Marine Broadcast runs on the WX channels where available, with forecasts, warnings and conditions.'),
        mc('What does the red DSC button do on a radio programmed with an MMSI?', 'Sends a digital distress alert (with your position, if connected to GPS)', ['Turns on the weather channel', 'Switches to high power', 'Calls the marina'], 'A DSC distress alert identifies your boat by its MMSI and, with a GPS connection, sends your position too.'),
        tf('Channel 16 should be monitored whenever you are underway.', true, 'Listening on 16 means you’ll hear distress calls you may be obliged to answer, plus safety broadcasts.'),
      ]),
      ...inLesson('mayday', [
        multiFrom('What goes in a Mayday call? (Select all that apply.)', ['Your boat’s name', 'Your position', 'The nature of the distress', 'Number of people aboard'], ['Your home address', 'Your licence expiry date', 'The weather forecast'], 'Name, position, what’s wrong, the help you need, people aboard, a description of the boat, then “Over”.'),
        mc('In a Mayday call, how many times do you say “Mayday” at the start?', 'Three', ['Once', 'Twice', 'Five'], '“MAYDAY, MAYDAY, MAYDAY”, then “This is” and the boat name three times, then “MAYDAY” and the name once more.'),
        mc('After sending a Mayday, what should you do?', 'Release the button and listen for a reply, then repeat if needed', ['Turn the radio off to save power', 'Switch to channel 72', 'Keep transmitting without stopping'], 'You can’t hear anyone while the button is pressed. Listen, and repeat the call if there’s no answer.'),
      ]),
      ...inLesson('basics', [
        mc('Which channel do you turn to for the continuous marine weather broadcast?', 'A WX weather channel', ['Channel 16', 'Channel 70', 'Any channel; the forecast plays on all of them'], 'Weather plays on the WX channels. 16 is for distress and calling; 70 is reserved for DSC data and never used for voice.'),
        () => {
          const cases: [string, string, string][] = [
            ['Your boat is on fire and the crew can’t put it out.', 'Mayday', 'Fire you can’t control is grave and imminent danger: Mayday.'],
            ['You’re sinking and preparing to abandon ship.', 'Mayday', 'Sinking is grave and imminent danger: Mayday.'],
            ['A crew member has a broken arm; they’re stable but need medical help.', 'Pan-Pan', 'Urgent, but no immediate danger to life: Pan-Pan.'],
            ['Your engine has failed and you’re slowly drifting towards rocks, still some distance off.', 'Pan-Pan', 'Urgent and could become dangerous, but not yet grave and imminent: Pan-Pan. Upgrade to Mayday if that changes.'],
            ['You spot a large floating log in the main channel.', 'Sécurité', 'A hazard to other boats is a safety message: Sécurité.'],
            ['A navigation light on a buoy you passed isn’t working.', 'Sécurité', 'Information for other boaters’ safety: Sécurité.'],
          ]
          const [what, call, why] = pick(cases)
          return mc(`${what} Which call do you make?`, call, ['Mayday', 'Pan-Pan', 'Sécurité', 'No call; use a cell phone'].filter(c => c !== call), why)
        },
      ]),
      ...inLesson('mayday', [
        mc('Which channel does DSC use for digital alerts?', 'Channel 70', ['Channel 16', 'Channel 9', 'WX1'], 'DSC uses channel 70 for digital alerts only. Follow the alert with a voice call on 16.'),
      ]),
      ...inLesson('basics', [
        mc('What number identifies your boat in a DSC alert?', 'Its MMSI (Maritime Mobile Service Identity)', ['The hull serial number', 'The pleasure craft licence number', 'Your ROC(M) number'], 'A DSC radio must be programmed with the boat’s nine-digit MMSI before it can send an alert that identifies you.'),
      ]),
      ...inLesson('mayday', [
        mc('How do you start a Pan-Pan call?', '“PAN-PAN” three times, then “All stations” three times', ['“MAYDAY” three times', '“SÉCURITÉ” once', '“Hello Coast Guard”'], 'PAN-PAN ×3, ALL STATIONS ×3, THIS IS (boat name ×3), then position, problem and help needed.'),
      ]),
      ...inLesson('basics', [
        mc('In the handout’s sample exam, which of these is listed as a source of weather information?', 'VHF radio', ['A depth sounder', 'The tide table', 'The ship’s log'], 'The handout lists VHF radio, commercial radio stations, airport weather offices, and weather websites including Environment Canada’s.'),
        tf('Sécurité is the call for a person in grave and imminent danger.', false, 'That’s Mayday. Sécurité is for safety information such as hazards and weather warnings.'),
      ]),
      ...inLesson('mayday', [
        mc('Who keeps watch on channel 16 and answers distress calls in Canadian waters?', 'Canadian Coast Guard MCTS stations', ['Environment Canada', 'Transport Canada inspectors', 'The nearest marina'], 'Canadian Coast Guard Marine Communications and Traffic Services (MCTS) stations monitor 16 and DSC 70 and coordinate with the rescue centres.'),
      ]),
    ],
  },
}

/* ============ 19. Under power ============ */

export const power: Section = {
  id: 'power',
  title: 'Engine and handling under power',
  short: 'Under power',
  summary: 'Starting and troubleshooting the outboard, leaving and returning to the dock, stopping, and steering in reverse.',
  standard: 'Afloat skills, Section IX (items 8–13)',
  lessons: [
    {
      id: 'engine',
      title: 'Starting the outboard',
      body: (
        <>
          <p>These are the school’s steps for the small outboards on its training boats. Tick them off as you go.</p>
          <EngineChecklist />
          <Callout tone="note" title="Why it won’t start">
            <p>Kill cord not attached? Fuel line not clicked in, kinked, or squashed under the lazarette lid? Bulb not firm? Tank empty or vent closed? Most often, the engine is flooded: too much fuel from pulling with the choke out more than about three times, or pressure built up in the tank on a hot day.</p>
          </Callout>
          <Callout tone="local" title="School rule">
            <p>Never swap engines or fuel tanks between boats.</p>
          </Callout>
        </>
      ),
    },
    {
      id: 'manoeuvres',
      title: 'Manoeuvring under power',
      body: (
        <>
          <Legend
            items={[
              ['Steerage', 'The rudder only works with water flowing past it. Slow is good; dead stopped means no steering.'],
              ['Prop walk', 'In reverse, the propeller pulls the stern sideways (to port with a typical right-handed prop). Learn which way your boat kicks and use it.'],
              ['Stopping', 'There are no brakes: stop with reverse. The afloat test asks you to stop with the bow half a boat length from a buoy, keeping a straight course, to learn your stopping distance.'],
              ['Wind and current', 'Approach into whichever is stronger. It slows you down and gives you more control.'],
            ]}
          />
          <p>
            <strong>Leaving the dock:</strong> brief the crew, start and check the engine, look around, take off lines in the order the skipper calls (usually the lines holding you against the wind last), push off or spring off, and bring lines and fenders aboard once clear.
          </p>
          <p>
            <strong>Coming alongside:</strong> fenders and lines ready on the correct side; approach slowly at a shallow angle (about 20–30°); use reverse to stop parallel to the dock, no more than two feet off; crew <em>step</em> (never jump) ashore with lines and make the boat fast. Don’t fend off with hands or feet between hull and dock.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('engine', [
        { kind: 'order', prompt: 'Put the pre-start checks in order.', items: ['Check the fuel tank is at least ⅓ full', 'Open the tank vent', 'Connect the fuel line', 'Squeeze the bulb until firm', 'Attach the kill cord'], explain: 'The school’s pre-start checklist: fuel at least ⅓, vent open, fuel line clicked in, 2–3 squeezes of the bulb until firm, red kill cord on the kill switch.' },
        mc('The engine won’t start. What is the cause about 99% of the time, according to the handout?', 'It’s flooded', ['The propeller is fouled', 'The battery is flat', 'The oil is low'], 'The handout’s engine tips: 99% of the time it won’t start because it’s flooded, with too much fuel in the engine to ignite.'),
        multiFrom('Which can flood an outboard? (Select all that apply.)', ['Pulling the cord more than about three times with the choke out', 'Pressure building in the tank on a hot day', 'Pulling the cord too many times'], ['Leaving the kill cord attached', 'Running at idle', 'Closing the fuel tank vent at the end of the day'], 'The handout lists three causes: more than three pulls with the choke open, pressure in the tank on hot days forcing fuel through, and too many pulls.'),
        { kind: 'order', prompt: 'Put the steps for clearing a flooded engine in order.', items: ['Make sure the tank vent is open', 'Disconnect the fuel line', 'Close the choke', 'Throttle to maximum', 'Pull the cord a few times', 'If it starts, throttle down immediately', 'Reconnect the fuel line'], explain: 'With the fuel line off, choke closed and throttle wide open, a few pulls clear the extra fuel. Throttle down at once if it fires so it doesn’t over-rev, then plug the line back in.' },
        mc('When starting an outboard for the first time, what gear should it be in?', 'Neutral', ['Forward', 'Reverse', 'It doesn’t matter'], 'Always start in neutral so the boat doesn’t lurch off the dock when the engine catches.'),
        mc('After the engine starts and you’re still tied to the dock, what should you check?', 'That forward and reverse both work', ['The VHF', 'The depth sounder', 'The anchor light'], 'Once it’s running: push the choke in, throttle to minimum, then try forward and reverse while still tied up.'),
        multiFrom('Before pulling the cord, which should be true? (Select all that apply.)', ['Kill cord attached', 'Tank vent open', 'Fuel bulb firm', 'Engine in neutral'], ['Choke pushed in for a cold start', 'Throttle at maximum', 'Crew standing on the transom'], 'Kill cord on, vent open, bulb firm, neutral. For a first (cold) start the choke is pulled out, not pushed in, and the throttle is at “start”.'),
      ]),
      ...inLesson('manoeuvres', [
        mc('What is prop walk?', 'The stern being pulled sideways when in reverse', ['The propeller falling off', 'Walking the boat along the dock', 'Steering with the engine tilted up'], 'In reverse the propeller kicks the stern to one side (to port with a typical right-handed prop). Learn your boat’s and use it.'),
        mc('Why approach a dock into the wind or current?', 'It slows the boat and gives better control', ['It saves fuel', 'It’s required by law', 'So the sails fill'], 'Heading into whichever is stronger lets you keep steerage at a slow speed over the ground.'),
        mc('How should crew get from the boat to the dock?', 'Step off when the boat is close and stopped', ['Jump while still moving', 'Swim', 'Climb the mast'], 'Bring the boat alongside and stopped, then crew step (never jump) ashore with their lines.'),
        tf('A boat has no brakes; you stop with reverse.', true, 'You stop by going astern. The afloat test has you stop half a boat length from a buoy using reverse.'),
      ]),
      ...inLesson('engine', [
        tf('It’s fine to swap fuel tanks between the school’s boats.', false, 'The school rule is never to swap engines or tanks between boats.'),
        { kind: 'order', prompt: 'Put the first-start steps in order (after the pre-start checks).', items: ['Throttle to the start position', 'Pull the choke all the way out', 'Make sure the engine is in neutral', 'Slowly pull the cord out an arm’s length and check it for fraying', 'Start with a short, quick pull', 'Throttle to minimum'], explain: 'From the handout’s engine tips: throttle to start, choke out, neutral, inspect the cord with a slow pull and let it recoil, then a short quick pull and throttle back.' },
        mc('The engine has just started for the first time. What do you do with the choke?', 'Push it in', ['Leave it out until you get home', 'Pull it out further', 'Disconnect it'], 'Once the engine is running: push in the choke, throttle down to minimum, then test forward and reverse at the dock.'),
        mc('Restarting a warm engine, where do you set the throttle?', 'At the “restart” position', ['At maximum', 'At “start” with the choke out', 'In reverse'], 'For a second or later start: throttle at restart, kill switch attached, vent open, bulb firm, pull to start, then throttle to minimum.'),
        multiFrom('The engine won’t start. What should you check? (Select all that apply.)', ['Is the kill switch connected?', 'Is the fuel line connected and not kinked?', 'Is the fuel line squashed under the lazarette lid?', 'Is the bulb firm?', 'Is there fuel in the tank?'], ['Is the VHF on channel 16?', 'Is the mainsail hoisted?', 'Is the anchor light on?'], 'The handout’s troubleshooting list: kill switch, fuel line connected, bulb firm, line not kinked or squashed by the lazarette cover, fuel in the tank, and whether it’s flooded.'),
      ]),
      ...inLesson('manoeuvres', [
        num('In the afloat test, you stop with the bow how far from a buoy, using reverse? (in boat lengths)', 0.5, 'boat lengths', 'Afloat item 9: stop with the bow one half boat length from a buoy using reverse, keeping a straight course, to learn your stopping distance.', 0.01),
        num('Coming alongside a dock in the afloat test, the boat must stop parallel and no more than how many feet off?', 2, 'ft', 'Afloat item 10: alongside and parallel, port and starboard side to, no more than two feet off, without using lines and without the stern passing a given mark.', 0),
        mc('Why must the boat keep moving slowly rather than stop dead when manoeuvring near the dock?', 'The rudder only steers when water flows past it', ['The engine overheats at idle', 'It’s the law', 'So the crew can jump off'], 'No water flow, no steering. Slow is good; stopped means you’re at the mercy of wind and current.'),
        mc('At roughly what angle do you approach a dock when coming alongside?', 'A shallow angle, about 20–30°', ['Straight in at 90°', 'Parallel from the start, at speed', 'Stern first at 45°'], 'A shallow approach lets you turn parallel and use reverse to stop alongside without hitting the dock bow first.'),
        tf('Fend off with your feet between the hull and the dock if you’re coming in too fast.', false, 'Never put hands or feet between the boat and the dock. Use fenders, reverse, and go round again if needed.'),
      ]),
    ],
  },
}

/* ============ 20. Under sail & COB ============ */

export const undersail: Section = {
  id: 'undersail',
  title: 'Handling under sail and crew overboard',
  short: 'Under sail & COB',
  summary: 'Hoisting and dousing sails, reefing on the water, heaving to, and getting a person back aboard.',
  standard: 'Afloat skills, Section X (items 14–20)',
  lessons: [
    {
      id: 'sails',
      title: 'Hoisting, trimming and dousing',
      body: (
        <>
          <Steps items={['Point head to wind (under power, at anchor or on a mooring).', 'Hoist the mainsail first, then the headsail.', 'Set luff tension with the halyard and cunningham: just enough to remove wrinkles along the luff.', 'Flake or coil the halyard tails so they run free.', 'Bear away and trim the sails for your point of sail.']} />
          <p>
            <strong>Trim:</strong> ease the sheet until the sail just starts to luff, then bring it back in a little. Heading up means harden; bearing away means ease. Telltales streaming aft evenly on both sides of the sail mean the air is flowing smoothly.
          </p>
          <p>
            <strong>Heaving to:</strong> tack without releasing the jib sheet, so the jib is backed, then put the tiller to leeward and lash it. The boat sits almost stopped, drifting slowly. It’s a good way to pause, reef or deal with a problem.
          </p>
          <p>
            <strong>Dousing:</strong> head to wind under power or at anchor, lower or furl the headsail, then the main, flake it on the boom and tie it with sail ties.
          </p>
        </>
      ),
    },
    {
      id: 'cob',
      title: 'Crew overboard',
      body: (
        <>
          <p>The aim is to get back to the person fast without ever losing sight of them. Step through the triangle method:</p>
          <COBTriangle />
          <Recall title="Minimum actions" items={['Sound the alarm: “Crew overboard!”', 'Deploy a marker and buoyant objects', 'Appoint a lookout who points at the person and never looks away', 'Return using the triangle method (under sail)', 'Get the person back aboard']} />
          <Legend
            items={[
              ['Getting them aboard', 'A swim or boarding ladder; a rescue sling (such as a Lifesling) hauled up with a halyard on a winch; or parbuckling, rolling them up the side in a lowered sail.'],
              ['Recovery under power', 'Bring the boat into irons, start the engine, lower or furl the sails, and make sure every line is aboard so nothing fouls the prop. Approach slowly and put the engine in neutral before you reach them.'],
              ['Two-person crew', 'The person left aboard must keep sight of the victim, throw buoyancy, stop the boat (heave to or tack immediately), send a Mayday or DSC alert, and return under power or sail.'],
            ]}
          />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('cob', [
        { kind: 'order', prompt: 'Put the triangle-method commands in order.', items: ['“Crew overboard!”', '“Are you OK?”', '“Adjust sheets for a beam reach”', '“Ready about… Helm’s a-lee”', '“Bearing away, ease sheets for a broad reach”', '“Adjusting course to a close reach”'], explain: 'The handout’s triangle: alarm, check on them, sail off on a beam reach, tack, bear away on a broad reach to get downwind of them, then come up to a close reach to make the pick-up.' },
        mc('In the triangle method, what point of sail do you use to approach the person in the water?', 'Close reach', ['Run', 'Broad reach', 'Close-hauled'], 'The handout: the person is approached on a close reach, and the sails are luffed to slow and stop the boat.'),
        mc('Why approach a crew overboard on a close reach?', 'You can ease the sails to slow down and stop under control', ['It’s the fastest point of sail', 'The boom is out of the way', 'It keeps the engine cool'], 'On a close reach you can let the sails luff to spill wind and stop, then trim in to get going again.'),
      ]),
      ...inLesson('sails', [
        mc('Which sail do you hoist first?', 'The mainsail', ['The jib', 'The spinnaker', 'Either'], 'Afloat item 14: head to wind, hoist the mainsail first, then the headsail.'),
        mc('Which way should the boat point when you hoist sails?', 'Head to wind', ['Downwind', 'Beam on to the wind', 'Towards the dock'], 'Head to wind the sails can go up without filling and the battens won’t catch on the shrouds.'),
      ]),
      ...inLesson('cob', [
        multiFrom('Minimum actions in a crew-overboard situation (Select all that apply.)', ['Sound the alarm', 'Deploy a marker and buoyant objects', 'Appoint a lookout', 'Return to the person'], ['Lower the anchor', 'Call the marina', 'Go below to find a camera'], 'Afloat item 18: sound the alarm, deploy a marker and buoyant objects, appoint and keep a lookout, return by the triangle method, and get them back aboard.'),
        mc('Before using the engine for a crew-overboard recovery, what must you check?', 'That no lines are in the water to foul the propeller', ['That the anchor light is on', 'That the fuel tank is full', 'That the sails are fully up'], 'Afloat item 19 stresses on-board control of all lines: a sheet round the prop leaves you with no engine at the worst moment.'),
        multiFrom('Methods of getting a person back aboard (Select all that apply.)', ['Boarding ladder', 'Rescue sling hoisted with a halyard', 'Parbuckling with a sail'], ['Towing them to shore', 'Pulling them up by the PFD shoulder straps alone, single-handed'], 'The standard asks for at least two: a swim or boarding ladder, a rescue sling hauled with a halyard and winch, or parbuckling in a lowered sail.'),
      ]),
      ...inLesson('sails', [
        mc('What does heaving to do?', 'Parks the boat almost stopped with the jib backed and tiller to leeward', ['Raises the anchor', 'Tacks the boat quickly', 'Takes the sails down'], 'Tack without releasing the jib sheet, then put the tiller to leeward and lash it. The backed jib and main balance and the boat drifts slowly.'),
        mc('How much luff tension is right when hoisting?', 'Just enough to remove the wrinkles along the luff', ['As tight as the winch allows', 'None at all', 'Enough to bend the mast'], 'Tension the halyard (and cunningham) until the horizontal wrinkles along the luff just disappear.'),
      ]),
      ...inLesson('cob', [
        tf('The lookout in a crew-overboard situation should help trim the sails too.', false, 'The lookout does one job only: keep pointing at the person.'),
      ]),
      ...inLesson('sails', [
        mc('After hoisting, what do you do with the halyard tails?', 'Flake or coil them so they run free', ['Throw them overboard to trail', 'Tie them round the mast in a knot', 'Leave them in a pile in the cockpit'], 'Afloat item 14 includes flaking halyards, so they can run out cleanly when you need to drop a sail in a hurry.'),
        mc('How do you find the right sheet trim?', 'Ease until the sail just starts to luff, then pull it back in a little', ['Pull it in as tight as possible', 'Let it out until it flogs', 'Set it once and never touch it'], 'Ease to the luff, then trim in slightly. Telltales streaming aft evenly on both sides show smooth airflow.'),
        { kind: 'match', prompt: 'Match each change of course to the sail adjustment.', pairs: [['Heading up', 'Harden sheets'], ['Bearing away', 'Ease sheets'], ['Sails luffing', 'Trim in a little'], ['Leeward telltale stalling', 'Ease a little']], explain: 'Turning towards the wind needs the sails in; turning away needs them out. A luffing sail wants trimming in; a stalled leeward telltale means the sail is in too far, so ease it.' },
        mc('Where can you lower or furl the sails, according to the standard?', 'Under power, at anchor or on a mooring', ['Only at the dock', 'Only while sailing downwind', 'Only in a marina berth'], 'Afloat item 20: lower or furl sails while under power, at anchor or on a mooring, usually head to wind.'),
      ]),
      ...inLesson('cob', [
        { kind: 'order', prompt: 'Put the crew-overboard recovery under power in order.', items: ['Bring the boat into irons', 'Start the engine', 'Lower or furl the sails', 'Make sure every line is aboard', 'Approach slowly, in neutral before reaching the person'], explain: 'Afloat item 19: stop the boat head to wind, start the engine, get the sails under control, check no lines can foul the prop, then manoeuvre gently to the person.' },
        mc('With a two-person crew, one falls overboard. What must the person left aboard do?', 'Keep sight of them, throw buoyancy, stop the boat, call for help and return', ['Sail home to get help', 'Jump in after them', 'Go below and radio before doing anything else'], 'The person aboard must not lose sight of the victim: throw buoyancy, stop the boat (heave to or tack), send a Mayday or DSC alert, and return.'),
        tf('The standard assumes the crew overboard is wearing a PFD and able to help themselves.', true, 'Afloat item 18 says to consider the crew overboard wearing a PFD and able to assist themselves. Both drills must be done without losing sight of the victim or marker.'),
        mc('In the triangle method, why bear away onto a broad reach after tacking?', 'To get downwind of the person, so you can come up to them on a close reach', ['Because it’s the fastest way home', 'To drop the sails', 'To get upwind of the person'], 'The broad reach takes you below (downwind of) the person, which sets up the final close-reach approach where you can stop.'),
      ]),
      ...inLesson('sails', [
        multiFrom('Which sail-plan skills does the standard ask you to demonstrate on the water? (Select all that apply.)', ['Reefing and shaking out the reef in the mainsail', 'Reefing or changing the headsail', 'Easing or hardening sheets for the point of sail'], ['Hoisting a spinnaker single-handed', 'Climbing the mast to fix a halyard', 'Sailing with no rudder'], 'Afloat item 17: reef and shake out the main, reef or change the headsail, and ease or harden sheets for the point of sail and conditions.'),
      ]),
    ],
  },
}
