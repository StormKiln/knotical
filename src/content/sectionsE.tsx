import { Link } from 'react-router-dom'
import type { Section } from './types'
import { meta } from './meta'
import { ANCHOR_TYPES, ANCHORAGE_EXTRAS, ANCHORAGE_FOUR, BOTTOM_LABEL, anchorType, type AnchorType, CHAIN_ADVANTAGES, COB_ENGINE, COB_FACTORS, COB_RECOVERY, COB_ROLES, COB_TECHNIQUES, REBOARD_METHODS, AFTER_ANCHORING, ANCHOR_CALLS, BEFORE_ANCHORING, reboard, COIL_SECURING, COIL_STYLES, CURRENT_TERMS, HEAVING_LINE, POWER_HANDLING, TIDE_TERMS, VHF_BASICS, VHF_CALLS, VHF_WORDS, SCOPE_EXAMPLE, SCOPE_RULES, ratio, rodeNeeded, scopeRule, scopeSummary } from './terms'
import { Callout, Legend, Recall, Steps, ExamVsToday } from '../components/ui'
import { COBManoeuvre, COBStepsList } from '../components/widgets/COBManoeuvre'
import { WHO, cobSteps, type CobCall } from '../visuals/cobManoeuvre'
import { ReboardExplainer } from '../components/widgets/Reboard'
import { CurrentExplorer, TideExplorer } from '../components/widgets/Navigation'
import { AnchoragePicker, AnchorSequence, KnotPractice, TelltaleTrim, UnderPower } from '../components/widgets/Explainers'
import { BOAT, CONSIDERATIONS, CONSIDERATION_NAME, TIDE_RANGE, bestCases, singleFailCases, type Conditions, type SpotResult } from '../visuals/anchorage'
import { compass, COMPASS_WORD } from '../visuals/leeShore'
import { DockLinesExplorer, EngineChecklist, MaydayBuilder, ScopeCalculator } from '../components/widgets/Seamanship'
import { KNOTS, KNOT_NAMES, knot } from './knots'
import { KNOT_DRAWINGS, type KnotId } from '../visuals/knotShapes'
import type { VisualSpec } from '../visuals/spec'
import { DOCK_LINES, FENDER_DEF } from '../visuals/DockLines'
import { AnchorTypeCards, HoldingTable } from '../visuals/AnchorTypes'
import { labelDock } from '../quiz/labels'
import { fill, inLesson, list, maskTerm, mc, multi, multiFrom, num, tf } from '../quiz/helpers'
import { between, pick, sample } from '../lib/random'
import type { Question } from '../quiz/types'
import { CURRENT_TABLE, fmt, TIDE_TABLE, toMin } from '../visuals/tides'
import { scopeSetItems, tideSetItems, trimSetItems } from './setQuestions'
import type { TideReveal } from '../visuals/spec'

/** the anchoring side-view frame for each row of an order question, row by row (#387) */
const anchorFrames = (phase: 'set' | 'weigh', rows: number[]): VisualSpec[] => rows.map(frame => ({ type: 'anchorseq', phase, frame }))

/** one drawing per step of tying a knot, for the order question's step-through (#387) */
const knotFrames = (id: KnotId): VisualSpec[] => KNOT_DRAWINGS[id].steps.map((_, step) => ({ type: 'knot', id, step }))

/* ============ 15. Tides & currents ============ */

/** the answered picture of a tide item (#384): the 14 July graph and boat at the time asked about */
const tideShow = (q: Question, reveal: TideReveal): Question => ({ ...q, visual: { type: 'tidegraph', reveal } })

/** accept both “0715” and “715” */
const hhmm = (m: number) => [fmt(m), String(+fmt(m))]

const depthQ = (): Question => {
  const c = between(2, 15)
  const h = between(5, 120) / 10
  return tideShow(num(`The chart shows ${c} ft at your spot, and the tide table gives a height of ${h.toFixed(1)} ft. How deep is the water?`, +(c + h).toFixed(1), 'ft', `Actual depth = charted depth + tide height = ${c} + ${h.toFixed(1)} = ${(c + h).toFixed(1)} ft.`, 0.05), { charted: c, height: h })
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

/** Daylight slack waters (#27): the student has to pick the turns that fall in daylight and convert them. */
const daylightSlackQ = (): Question => {
  const day = pick([5, 20] as const)
  const turns = CURRENT_TABLE[day].turns
  const which = pick(['morning', 'afternoon'] as const)
  const t = which === 'morning' ? turns[1] : turns[2]
  const dst = toMin(t) + 60
  return fill(
    `Using the Strong Water Pass table, what time (DST) is the ${which === 'morning' ? 'first' : 'second'} slack water in daylight on ${day} July 2021?`,
    hhmm(dst),
    `The ${day} July turns are ${turns.join(', ')} PST, so ${turns.map(x => fmt(toMin(x) + 60)).join(', ')} DST. The first and last are in the dark, leaving ${fmt(toMin(turns[1]) + 60)} and ${fmt(toMin(turns[2]) + 60)} DST in daylight.`,
    'HHMM',
  )
}

const tideTableQ = (): Question => {
  const day = pick([14, 29] as const)
  const e = pick(TIDE_TABLE[day])
  const dst = toMin(e.t) + 60
  if (Math.random() < 0.5) {
    return day === 14 ? tideShow(fill(`Using the Point Perfection table, what time (DST) is the ${e.when} on ${day} July 2021?`, hhmm(dst), `The table gives ${e.t} PST; add an hour for daylight saving time: ${fmt(dst)} DST.`, 'HHMM'), { at: toMin(e.t) }) : fill(`Using the Point Perfection table, what time (DST) is the ${e.when} on ${day} July 2021?`, hhmm(dst), `The table gives ${e.t} PST; add an hour for daylight saving time: ${fmt(dst)} DST.`, 'HHMM')
  }
  const height = num(`Using the Point Perfection table (feet column), what is the height of the ${e.when} on ${day} July 2021?`, e.h, 'ft', `${e.h} ft above chart datum at ${e.t} PST (${fmt(dst)} DST).`, 0.05)
  return day === 14 ? tideShow(height, { at: toMin(e.t) }) : height
}

const tideDepthQ = (): Question => {
  const day = pick([14, 29] as const)
  const e = pick(TIDE_TABLE[day])
  const c = between(4, 14)
  const d = +(c + e.h).toFixed(1)
  const depth = num(`On ${day} July 2021 the charted depth where you are is ${c} ft. Using the Point Perfection table, how deep is the water at the ${e.when} (${fmt(toMin(e.t) + 60)} DST)?`, d, 'ft', `Charted depth + tide height = ${c} + ${e.h} = ${d} ft.`, 0.05)
  return day === 14 ? tideShow(depth, { at: toMin(e.t), charted: c }) : depth
}

const riseQ = (): Question => {
  const day = pick([14, 29] as const)
  const [, , low, high] = TIDE_TABLE[day]
  const r = +(high.h - low.h).toFixed(1)
  const rise = num(`You anchor at the afternoon low on ${day} July 2021 (${fmt(toMin(low.t) + 60)} DST). Using the Point Perfection table, how much will the water rise by the evening high?`, r, 'ft', `Evening high ${high.h} ft − afternoon low ${low.h} ft = ${r} ft more water by ${fmt(toMin(high.t) + 60)} DST.`, 0.05)
  return day === 14 ? tideShow(rise, { at: toMin(low.t), also: toMin(high.t) }) : rise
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
  ...meta('tides'),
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
          <Legend items={TIDE_TERMS} />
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
          <Legend items={CURRENT_TERMS} />
          <p>This is the handout’s Strong Water Pass table for 20 July 2021. The current builds from slack to a maximum, then slows back to slack, then turns the other way. Flood sets 090° true and ebb 270° true: every station’s flood and ebb directions (in degrees true) are printed with its table, usually along the foot of the page.</p>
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
      // picture items (#341): read the tide and current graphs
      ...inLesson('tides', [
        mc('Read the tide graph. What is the height of the highest high water of the day?', '15.1 ft', ['11.5 ft', '9.2 ft', '4.9 ft'], 'The evening high, at 2127, is the highest point on the curve: 15.1 ft above chart datum. The morning high at 0712 is 11.5 ft.', { type: 'tidegraph' }),
        mc('Read the tide graph. What is the lowest low water of the day, and when?', '4.9 ft at 1409', ['9.2 ft at 0249', '4.9 ft at 0712', '11.5 ft at 0712'], 'The afternoon low, at 1409, is the lowest point on the curve: 4.9 ft. The morning low at 0249 is 9.2 ft.', { type: 'tidegraph' }),
        mc('On the tide graph, is the tide flooding or ebbing between the 0249 low and the 0712 high?', 'Flooding: the tide is rising', ['Ebbing: the tide is falling', 'Slack: the tide is not moving', 'It cannot be told from the graph'], 'From a low to the next high the curve climbs: the tide is rising, which is the flood. From a high to the next low it falls: the ebb.', { type: 'tidegraph' }),
        { ...num('Read the tide graph. What is the range between the 1409 low and the 2127 high?', 10.2, 'ft', '15.1 ft − 4.9 ft = 10.2 ft: that much more water at the evening high than at the afternoon low.', 0.05), visual: { type: 'tidegraph' } },
      ]),
      ...inLesson('currents', [
        mc('Read the current graph. Which is the strongest current of the day?', '8.0 knots flood, at 0619', ['7.0 knots ebb, at 1242', '4.3 knots flood, at 1911', '8.0 knots ebb, at 0619'], 'Above the zero line is flood (+), below it ebb (−). The strongest is the +8.0 kn flood at 0619; the strongest ebb is −7.0 kn at 1242.', { type: 'currentgraph' }),
        mc('On the current graph, what is happening at 0905, where the line crosses zero?', 'Slack water: the current turns from flood to ebb', ['The strongest flood', 'The strongest ebb', 'The current is running at 4 knots'], 'Where the line crosses zero the current stops and reverses: slack water, the turn. Here the +8.0 kn flood ends and the ebb begins.', { type: 'currentgraph' }),
      ]),
      ...inLesson('tides', [
        ...Array.from({ length: 3 }, () => depthQ),
        ...Array.from({ length: 2 }, () => dstQ),
        ...Array.from({ length: 2 }, () => tideTableQ),
        tideDepthQ,
        riseQ,
        ...tideSetItems,
      ]),
      ...inLesson('currents', [
        currentRateQ,
        ...Array.from({ length: 2 }, () => phaseQ),
        ...Array.from({ length: 2 }, () => slackQ),
        daylightSlackQ,
        num('Using the Strong Water Pass table, what is the rate of the maximum current on 20 July 2021? (knots)', 8.0, 'kn', 'The handout’s answer: +8.0 knots, a flood, at 0619 PST (0719 DST).', 0.05),
        mc('On 20 July 2021, what is the strongest current at Strong Water Pass?', 'Flood, 8.0 knots, setting 090° true', ['Ebb, 7.0 knots, setting 270° true', 'Flood, 4.3 knots, setting 090° true', 'Ebb, 8.0 knots, setting 270° true'], 'The biggest figure in the 20 July column is +8.0 at 0619 PST (0719 DST). “+” is flood, setting 090° true.'),
        mc('Between two turns (slack waters), when does the current usually reach its maximum?', 'About midway between the two turns', ['Right after the first turn', 'Just before the next turn', 'At high or low tide'], 'The current builds from slack to its maximum, usually about midway, then eases to the next slack. The table prints the time and rate of each maximum.'),
        mc('Where do you find which way a station’s flood and ebb currents set?', 'Printed with that station’s current table, usually at the foot of the page', ['On the chart’s compass rose, beside the magnetic variation note', 'In the tide table for the nearest port, in the column beside the heights', 'They always set north for flood and south for ebb, wherever you are'], 'Each station’s table gives its flood and ebb directions in degrees true, usually along the bottom of the page (the deck’s example: flood 335° true, ebb 155° true).'),
        multi('Which of the 20 July 2021 slack waters at Strong Water Pass fall in daylight? (Times in DST. Select all that apply.)', ['1005', '1652'], ['0447', '2247'], 'The turns are 0347, 0905, 1552 and 2147 PST: 0447, 1005, 1652 and 2247 DST. Only 1005 and 1652 are in daylight, the handout’s answer.'),
      ]),
      ...inLesson('tides', [
tideShow(        fill('Using the Point Perfection table, what time (DST) is the lowest tide on 14 July 2021?', ['1509'], 'The low is at 1409 PST; add an hour for DST: 1509.', 'HHMM'), { at: 849 }),
tideShow(        num('Using the Point Perfection table, what is the height of the lowest tide on 14 July 2021?', 4.9, 'ft', '4.9 ft above chart datum, the figure the answer key uses. (The practice table prints 1.1 m beside it, but its metre and foot columns don’t actually match.)'), { at: 849 }),
tideShow(        num('At the 14 July low tide, the charted depth at your spot is 6 ft. How deep is the water?', 10.9, 'ft', '6.0 + 4.9 = 10.9 ft.'), { at: 849, charted: 6 }),
tideShow(        num('What is the largest range between high and low tide on 14 July at Point Perfection?', 10.2, 'ft', '15.1 − 4.9 = 10.2 ft.'), { at: 849, also: 1287 }),
      ]),
      ...inLesson('currents', [
        fill('Using the Strong Water Pass table, what time (DST) is the maximum current on 20 July 2021?', ['0719', '719'], '0619 PST + 1 h = 0719 DST, +8.0 knots flood.', 'HHMM'),
      ]),
      ...inLesson('tides', [
tideShow(        num('You anchor at about 1400 PST on 14 July where the chart shows 10 ft. Using the Point Perfection table, how deep will the water be at the evening high (2127 PST)?', 25.1, 'ft', 'The handout’s anchoring example: 10 ft charted + 15.1 ft tide = 25.1 ft at 2227 DST.'), { at: 840, also: 1287, charted: 10 }),
      ]),
      ...inLesson('currents', [
        fill('The Arran Rapids current table (in standard time) shows maximum flood at 0332 on 1 February. What time is that on your watch that day? (24-hour)', ['0332', '332'], 'Daylight saving time isn’t in effect in February, so the standard time in the table is the clock time: 0332.', 'HHMM'),
        mc('In a current table, what does a “+” rate mean?', 'Flood current', ['Ebb current', 'Slack water', 'A rising barometer'], '“+” is flood and “−” is ebb. At Strong Water Pass the flood sets 090° true and the ebb 270° true.'),
        mc('What is slack water?', 'When the current turns and there’s no horizontal movement', ['The highest high tide of the month, near full moon', 'The pause at high water before the level starts to fall', 'Water too shallow for any current to run through'], 'Slack water (“turn”, or “renverse” in the French column) is when the current stops before reversing.'),
      ]),
      ...inLesson('tides', [
        mc('Who publishes Canadian tide and current tables?', 'Fisheries and Oceans Canada', ['Environment and Climate Change Canada', 'Transport Canada', 'Natural Resources Canada'], 'Fisheries and Oceans Canada (through the Canadian Hydrographic Service) publishes them.'),
        mc('Tide tables are usually printed in…', 'Standard time; add one hour in summer', ['Daylight time; subtract one hour in winter', 'UTC only', 'Whatever time zone you are in'], 'The handout’s tables are in Pacific Standard Time (UTC−8); in summer, add one hour for daylight saving time.'),
        mc('Tide heights in the table are measured from…', 'Chart datum', ['Mean sea level', 'The top of the dock', 'The previous high tide'], 'Tide heights are heights above chart datum, the same level charted depths are measured down from, so you can simply add them.'),
      ]),
      ...inLesson('currents', [
        tf('An ebb current flows away from the shore as the tide falls.', true, 'True. Ebb flows away from shore as the tide falls; a flood current flows towards it as the tide rises.'),
      ]),
      ...inLesson('tides', [
        { kind: 'match', prompt: 'Match the term to its meaning.', pairs: [['Flood', 'Rising tide, water towards shore'], ['Ebb', 'Falling tide, water away from shore'], ['Slack', 'No movement while turning'], ['Chart datum', 'Reference level for depths']], explain: 'Flood comes in, ebb goes out, slack is the pause between, and chart datum is the low reference level depths are measured from.' },
      ]),
    ],
  },
}

/* ============ 16. Anchoring ============ */


const anchorTypeQ = (): Question => {
  const a = pick(ANCHOR_TYPES)
  return mc(`Which anchor is this?\n“${maskTerm(a.desc, [a.name], true)}”`, a.name, sample(ANCHOR_TYPES.filter(o => o !== a), 3).map(o => o.name), `${a.name}: ${a.desc.charAt(0).toLowerCase() + a.desc.slice(1)}`)
}

/** “Which anchor is this?” from the drawing (#232). */
const anchorPictureQ = (): Question => {
  const a = pick(ANCHOR_TYPES)
  return { ...mc('Which anchor is this?', a.name, sample(ANCHOR_TYPES.filter(o => o !== a), 3).map(o => o.name), `${a.name}. ${a.good} ${a.use}`, { type: 'anchor', id: a.id }), key: `anchor-pic:${a.id}` }
}

/** Slide 9's table, read as questions; each test picks out exactly one of the deck's five (checked in anchors.test.ts). */
export const HOLDING_QS: { prompt: string; test: (a: AnchorType) => boolean }[] = [
  { prompt: 'On the course’s holding table, which anchor is marked “yes” for both weed and rock?', test: a => a.bottoms.weed === 'yes' && a.bottoms.rock === 'yes' },
  { prompt: 'On the course’s holding table, which anchor holds in mud and sand but isn’t marked for weed or rock?', test: a => a.bottoms.mud === 'yes' && a.bottoms.sand === 'yes' && a.bottoms.weed === 'no' && a.bottoms.rock === 'no' },
  { prompt: 'On the course’s holding table, which anchor is the only one marked “fair” on rock?', test: a => a.bottoms.rock === 'fair' },
  { prompt: 'On the course’s holding table, which anchor holds in mud, sand and weed but has no mark at all for rock?', test: a => a.bottoms.mud === 'yes' && a.bottoms.weed === 'yes' && a.bottoms.rock === 'no' },
  { prompt: 'On the course’s holding table, which anchor is mainly for dinghies but marked “yes” for rock?', test: a => a.id === 'grapnel' },
]
const holdingRow = (a: AnchorType) => (['mud', 'sand', 'weed', 'rock'] as const).map(b => `${BOTTOM_LABEL[b].toLowerCase()} ${a.bottoms[b] === 'no' ? '–' : a.bottoms[b]}`).join(', ')

/* “Pick the anchorage” questions (#241): the cove chart with lettered spots */
const setting = (c: Conditions) => `The wind is from the ${COMPASS_WORD[compass(c.wind)]}${c.level === 'tidal' ? ` and the tide range is ${TIDE_RANGE.tidal} ft` : ', with no tide'}. Your boat draws ${BOAT.draft} ft and carries ${BOAT.rode} ft of rode; use the course scope (${ratio(scopeRule(c.situation).course)} for ${scopeRule(c.situation).phrase}).`
const whyNot = (s: SpotResult) => `Spot ${s.id}: ${s.check.verdicts.filter(v => v.status === 'fail').map(v => v.text).join(' ')}`

export const anchorageBestQ = (): Question => {
  const k = pick(bestCases())
  const single = k.bad.filter(b => b.fails.length === 1)
  const others = sample(single.length >= 3 ? single : k.bad, 3)
  const anchorName = anchorType(k.c.anchor).name
  const letters = [k.best.id, ...others.map(o => o.id)].sort()
  return {
    ...mc(`${setting(k.c)} Which spot is best for ${scopeRule(k.c.situation).phrase} with a ${anchorName} anchor?`, `Spot ${k.best.id}`, others.map(o => `Spot ${o.id}`), `Spot ${k.best.id} passes all four of the course’s checks (depth, bottom, obstructions, swing room) and is sheltered. ${others.map(whyNot).join(' ')}`, { type: 'anchorage', letters, wind: k.c.wind, keyed: { spot: k.best.id, situation: k.c.situation, level: k.c.level } }),
    key: 'anchorage:best',
  }
}

export const anchorageFailQ = (): Question => {
  const k = pick(singleFailCases())
  const fail = k.spot.fails[0]
  const wrong = sample(CONSIDERATIONS.filter(x => x !== fail), 3).map(x => CONSIDERATION_NAME[x])
  const anchorName = anchorType(k.c.anchor).name
  return {
    ...mc(`${setting(k.c)} You plan to anchor at spot ${k.spot.id} with a ${anchorName} anchor; its swing circle is drawn. Which consideration does it fail?`, CONSIDERATION_NAME[fail], wrong, k.spot.check.verdicts.find(v => v.id === fail)!.text + ' The rest check out.', { type: 'anchorage', letters: [k.spot.id], wind: k.c.wind, circle: { spot: k.spot.id, situation: k.c.situation, level: k.c.level } }),
    key: 'anchorage:fails',
  }
}

const holdingQ = (): Question => {
  const deck = ANCHOR_TYPES.filter(a => a.deck)
  const h = pick(HOLDING_QS)
  const a = deck.find(h.test)!
  return mc(h.prompt, a.name, sample(deck.filter(d => d !== a), 3).map(d => d.name), `${a.name}: ${holdingRow(a)}${a.id === 'grapnel' ? ' (mainly dinghy use)' : ''}. ${a.good}`)
}

/** The explanation's tail: the conservative alternative to the course figure (#233, #240 item B1). */
const moreScope = (r: (typeof SCOPE_RULES)[number], height: number) => ` Many sailors use more, about ${ratio(r.common)} (${height * r.common} ft), when there’s room.`

export const scopeQ = (): Question => {
  const d = between(8, 25)
  const b = between(2, 5)
  const r = pick(SCOPE_RULES)
  return { ...num(`You’re anchoring for ${r.phrase} in ${d} ft of water (at high tide). Your bow is ${b} ft above the water. How much rode should you let out?`, (d + b) * r.course, 'ft', `The course’s scope for ${r.phrase} is ${ratio(r.course)}, measured from the bow down to the seabed at high tide. (${d} + ${b}) × ${r.course} = ${(d + b) * r.course} ft.${moreScope(r, d + b)}`, 0), visual: { type: 'scope', charted: d, rise: 0, bow: b, ratio: r.course } }
}

/** Slide 10's method: charted depth + tide rise + bow chock height, times the ratio. */
export const scopeTideQ = (): Question => {
  const c = between(6, 25)
  const t = between(1, 8)
  const b = between(2, 6)
  const r = pick(SCOPE_RULES)
  const rode = rodeNeeded(c, t, b, r.course)
  return { visual: { type: 'scope', charted: c, rise: t, bow: b, ratio: r.course }, ...num(`The chart shows ${c} ft, the tide will rise ${t} ft while you’re there, and your bow chock is ${b} ft above the water. Using the course figure for ${r.phrase}, how much rode do you let out?`, rode, 'ft', `Height = charted depth + tide + bow height = ${c} + ${t} + ${b} = ${c + t + b} ft. ${r.label}: × ${r.course} = ${rode} ft.${moreScope(r, c + t + b)}`, 0), key: 'scope:tide-height' }
}

const scopeRatioQ = (): Question => {
  const d = between(6, 20)
  const b = between(2, 5)
  const r = pick(SCOPE_RULES).course
  return { ...num(`You’re anchored in ${d} ft of water (high tide) with your bow ${b} ft above the water and ${(d + b) * r} ft of rode out. What scope is that? (Answer the first number of the ratio, e.g. 4 for 4:1.)`, r, ':1', `Scope = rode ÷ (depth + bow height) = ${(d + b) * r} ÷ (${d} + ${b}) = ${r}, so ${ratio(r)}.`, 0), visual: { type: 'scope', charted: d, rise: 0, bow: b, ratio: r } }
}

const EX = SCOPE_EXAMPLE
const EX_H = EX.charted + EX.tide + EX.bow
const OVERNIGHT = scopeRule('overnight')

export const anchoring: Section = {
  ...meta('anchoring'),
  lessons: [
    {
      id: 'where',
      title: 'Choosing an anchorage',
      body: (
        <>
          <p>The course names four things to weigh when you pick a spot to anchor. Look for them on the chart before you go in, then check them as you arrive.</p>
          <Recall title="Four considerations when picking an anchorage" items={['Water depth: enough at low water, but not so deep you can’t let out the scope you need', 'Bottom type: mud and clay hold best, sand is good; weed, rock and shale are poor for most anchors', 'Obstructions: underwater reefs, rocks, wrecks, and cables or pipelines', 'Swing room: room to swing all the way round on your rode, clear of the shore, shoals and other boats']} />
          <p>Also think about:</p>
          <ul>
            <li>
              <strong>Shelter</strong> from the wind, waves and current for as long as you plan to stay, including any forecast shift.
            </li>
            <li>
              <strong>How the boats already there are anchored</strong> (one anchor or two, short or long scope), so you swing the way they do.
            </li>
            <li>
              <strong>The tide or water-level range</strong>, so you stay afloat at low water and have scope enough at high.
            </li>
            <li>
              <strong>Channels</strong> and <strong>a clear way out</strong> if things change.
            </li>
          </ul>
          <h3>Pick the anchorage</h3>
          <p>Try it on a chart. Set the situation, the anchor you carry, the wind and the tide, then drop the anchor on a lettered spot or anywhere on the water. The swing circle uses the course scope; each consideration gets a verdict.</p>
          <AnchoragePicker />
        </>
      ),
    },
    {
      id: 'types',
      title: 'Types of anchor',
      body: (
        <>
          <p>
            The course describes five anchor types: the <strong>fluke</strong> (Danforth), the <strong>plough</strong> (CQR, Delta), the <strong>claw</strong> (Bruce), the <strong>kedge</strong> (Fisherman) and the <strong>grapnel</strong>. Burying anchors (fluke, plough, claw) dig into soft bottoms; hooking anchors (kedge, grapnel) catch on weed and rock. The mushroom, for permanent moorings, is a sixth worth knowing.
          </p>
          <AnchorTypeCards />
          <h3>Which anchor holds where</h3>
          <HoldingTable />
          <Callout tone="note" title="Two notes on the course slides">
            <p>
              One course slide ranks mud and clay above sand, while its table marks both “yes”: treat mud and clay as best and sand as good. And one slide says a plough can be hard to set in weed while another says ploughs do well in grass; the table marks it “yes”, so take that, but expect it to be slow to set in thick weed.
            </p>
          </Callout>
          <Callout tone="note" title="Section IX sums them up a little differently">
            <p>
              Your Section IX slides (slide 5) agree on most of this: the fluke for soft bottoms, the kedge and grapnel for rock (both carried as secondary anchors; the grapnel is also handy for fishing up lost gear), the plough best in mud and clay, the claw good in silt. Two cells differ from the Section VII table: Section IX says the plough is <strong>not great in sand</strong> and the claw is <strong>not good in weed</strong>. The table above stays as the Section VII slides have it until your instructor says which to learn; questions here don’t hinge on either cell.
            </p>
          </Callout>
        </>
      ),
    },
    {
      id: 'scope',
      title: 'Rode and scope',
      body: (
        <>
          <p>
            <strong>Ground tackle</strong> is all your anchoring gear: anchor, chain and line, sized to the boat (a heavier anchor and lines of greater breaking strength for a bigger, heavier boat). The <strong>rode</strong> is everything between the boat and the anchor: the chain, cable or rope (usually nylon) fastened to it. A good small-boat rode is a length of chain shackled to the anchor and then a long nylon line; on most small cruising boats that chain is short, about 3–15 m (10–50 ft), or roughly a boat length. The chain keeps the pull low and resists chafe on the bottom; the nylon stretches to absorb shocks. Secure (mouse) the shackle pin with wire, tie the bitter end to the boat, and mark the rode every few metres so you know how much is out.
          </p>
          <p>
            <strong>Chain next to the anchor</strong> earns its weight three ways: {CHAIN_ADVANTAGES.map(a => a.charAt(0).toLowerCase() + a.slice(1)).join('; ')}. The whole of the <strong>ground tackle</strong> (anchor, chain and line) has to suit the size and weight of your boat.
          </p>
          <p>
            <strong>Scope</strong> is the ratio of rode length to the height from the seabed to your bow. Work the height out as the course does: <strong>charted depth + the tide (or water-level) rise + the height of the bow chock above the water</strong>, which is the deepest water you’ll see plus the bow. The more scope, the flatter the pull and the better the hold. A fluke (Danforth) anchor needs more scope than a plough or a claw.
          </p>
          <p>
            <strong>The course’s worked example:</strong> {EX.charted} ft charted + {EX.tide} ft of tide + {EX.bow} ft to the chock = {EX_H} ft. {SCOPE_RULES.map(r => `${r.label}: × ${r.course} = ${EX_H * r.course} ft`).join('; ')}.
          </p>
          <p>
            <strong>Check the day’s tidal range first.</strong> The biggest difference between high and low water tells you two things: whether you’ll still be afloat at low tide, and whether the rode you let out will still give enough scope at high tide.
          </p>
          <ScopeCalculator />
          <ExamVsToday
            topic="How much scope"
            exam={<>{scopeSummary('course').replace(/^./, c => c.toUpperCase())}. Always use the depth at high tide plus the bow height. Give the course figures unless your instructor says otherwise.</>}
            today={<>Plenty of references and skippers use more: about {SCOPE_RULES.map(r => `${ratio(r.common)} for ${r.phrase}`).join(', ')}, especially with a mostly rope rode. When in doubt and there’s room to swing, let out more.</>}
          />
        </>
      ),
    },
    {
      id: 'setting',
      title: 'Setting and raising the anchor',
      body: (
        <>
          <p>Step through it with the helm’s and crew’s calls, see what to do if the anchor drags, then weigh it (raise it) and get underway.</p>
          <p>
            Setting and weighing anchor uses the boat handling from <em>Engine and handling under power</em>: reversing, stopping and prop walk are in{' '}
            <Link to={{ pathname: '/s/power', search: '?lesson=manoeuvres' }}>manoeuvring under power</Link>.
          </p>
          <AnchorSequence />
          <Steps
            items={['Pick your spot and approach slowly into the wind (or current).', 'Stop the boat. Lower the anchor to the bottom; don’t throw it.', 'Drift or reverse slowly back, paying out rode, until you have the scope you want.', 'Snub it (cleat it off) and let the boat pull it in.', 'Set it under power: back down gently, then to half throttle astern. It shouldn’t drag.', 'Take bearings or note transits on shore to check you aren’t dragging.']}
          />
          <h3>Helm and crew, call by call</h3>
          <p>Your Section IX slides split the job between the helm and the foredeck crew, with set calls so each knows what the other is doing. Anchoring takes a lot of practice; the method changes with the place and the conditions, but this is the pattern.</p>
          <Recall title="Before you anchor" items={[...BEFORE_ANCHORING]} />
          <Legend
            items={ANCHOR_CALLS.map(c => [
              c.who,
              <>
                {c.does}
                {c.call && (
                  <>
                    {' '}
                    <strong className="anchor-call">“{c.call}”</strong>
                  </>
                )}
              </>,
            ])}
          />
          <p>
            <strong>The set test.</strong> If, after about 30 seconds at half throttle astern, the anchor still hasn’t set (the boat keeps creeping back, the rode bumps), raise it and anchor again.
          </p>
          <Recall title="Once she’s settled to her anchor" items={[...AFTER_ANCHORING]} />
          <p>
            <strong>If it drags:</strong> the first action is to <strong>increase scope</strong> (let out more rode). If it still drags, re-set it or re-anchor, using the engine, and consider a second anchor.
          </p>
          <p>
            <strong>Weighing anchor</strong> means raising it. Your Section IX slides do it like this:
          </p>
          <Steps
            items={[
              <>
                <strong>Helm:</strong> hoist the main if you want it, but keep the mainsheet <strong>fully eased</strong> until the anchor is up, or the boat sails over her anchor. Start the engine and call <strong>“Ready to weigh anchor.”</strong>
              </>,
              <>
                <strong>Crew:</strong> take the half hitch and figure-eight off the cleat, keeping a full turn on it, and answer <strong>“Ready.”</strong>
              </>,
              <>
                <strong>Helm:</strong> <strong>“Raise the anchor.”</strong> The crew hauls the rode in, <strong>flaking</strong> it neatly as it comes.
              </>,
              'If the wind is strong or the crew needs help, the helm motors gently towards the anchor, guided by the crew pointing, to take the strain off the rode. When the rode is straight up and down, stop the boat.',
              'As the anchor breaks free of the bottom, the crew tells the helm, who now steers clear of other boats and shallow water.',
              'Finish raising it. Wash off any mud or clay, then stow and secure it.',
            ]}
          />
          <Callout tone="note" title="Haul by hand, or motor up?">
            <p>Section IX has the crew haul the rode in by hand, with the engine helping only when it’s windy or the crew needs it. Earlier material (and many skippers) motor slowly up to the anchor as a matter of course while the crew takes in the slack. Both end the same way: rode straight up and down, then break it out. Your instructor will say which they want (#267).</p>
          </Callout>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('scope', [
        ...Array.from({ length: 3 }, () => scopeQ),
        scopeTideQ,
        scopeRatioQ,
        ...scopeSetItems,
      ]),
      ...inLesson('types', [
        ...Array.from({ length: 2 }, () => anchorTypeQ),
        anchorPictureQ,
        anchorPictureQ,
        holdingQ,
      ]),
      ...inLesson('scope', [
        { kind: 'match', prompt: 'Match the situation to the scope the course uses.', pairs: SCOPE_RULES.map(r => [r.label, ratio(r.course)] as [string, string]), explain: `The more time and wind, the more scope: ${scopeSummary('course')}. Many sailors use more (${scopeSummary('common')}).` },
        mc('Scope is measured from which height?', 'Water depth at high tide plus bow height above water', ['Water depth at low tide plus bow height above water, as you arrive', 'Water depth at high tide only, ignoring the bow', 'Water depth at mid-tide plus the boat’s draft and the height of the mast'], 'Scope is rode length divided by the height from the seabed to the bow fitting, using the deepest water you’ll see (high tide).'),
      ]),
      ...inLesson('where', [
        multiFrom('Features of a secure anchorage (Select all that apply.)', ['Shelter from wind and waves', 'Good holding ground', 'Room to swing', 'Enough depth at low tide'], ['A submarine cable nearby', 'In the middle of a shipping channel', 'A lee shore close astern'], 'Shelter (including from forecast shifts), good holding, room to swing, enough depth at low tide, and no cables or channels.'),
      ]),
      ...inLesson('types', [
        mc('Which anchor holds very well in sand and mud but may not reset when the wind shifts?', 'Fluke (Danforth)', ['Plough (CQR, Delta)', 'Claw (Bruce)', 'Grapnel'], 'The fluke (Danforth) is light with great holding in sand and mud, but can pull out and fail to reset if the boat swings round.'),
        mc('Which anchor is used for permanent moorings in soft mud?', 'Mushroom', ['Fluke (Danforth)', 'Grapnel', 'Plough (CQR)'], 'A mushroom anchor slowly buries itself in soft mud, which suits a permanent mooring, not a cruising boat’s working anchor.'),
        list('Name five types of anchor.', ANCHOR_TYPES.map(a => a.accept), `Course quiz: the fluke (Danforth), plough (CQR), claw (Bruce), kedge (Fisherman) and grapnel. The mushroom, for moorings, also counts here; type or brand names are both fine.`, { noun: 'type', key: 'deck7B:q2-types', pick: 5 }),
        mc('Which anchor suits a weedy or rocky bottom?', 'Kedge (Fisherman)', ['Fluke (Danforth)', 'Plough (CQR, Delta)', 'Mushroom'], 'Course slides, slides 8–9: the traditional kedge (Fisherman) hooks into weed and rock, where burying anchors struggle. It is heavy and awkward to stow.'),
        mc('Which anchor holds at short scope, so it suits a crowded anchorage?', 'Claw (Bruce)', ['Fluke (Danforth)', 'Kedge (Fisherman)', 'Grapnel'], 'Course slides, slide 7: the claw (Bruce) sets quickly, holds at short scope and resets when the boat swings.'),
        mc('Which anchor stows flat and makes a good lunch hook, but needs more scope than the others?', 'Fluke (Danforth)', ['Plough (CQR, Delta)', 'Claw (Bruce)', 'Kedge (Fisherman)'], 'Course slides, slide 5: the light fluke (Danforth) has high holding for its weight and stows flat, but needs more scope; use it as a lunch hook or second anchor.'),
        mc('Roughly how much heavier is a plough than a fluke anchor for the same holding?', 'About twice as heavy', ['About the same weight', 'About half the weight', 'About ten times as heavy'], 'Course slides, slide 6: ploughs tend to be about twice as heavy as pivoting-fluke anchors for the same holding power, but they stow neatly on a bow roller.'),
        tf('The kedge (Fisherman) anchor can be used to warp a boat from one berth to another or to haul off when aground.', true, 'Course slides, slide 8: that is the traditional kedge’s job, which is where “kedging off” gets its name.'),
        fill('Name the traditional anchor with small flukes at right angles to a stock, good in weed and rock.', anchorType('kedge').accept, 'The kedge, also called the Fisherman or Yachtsman anchor (Course slides, slide 8).', 'Type the anchor'),
        mc('Which anchor does the course recommend as a primary (working) anchor?', 'Plough (CQR, Delta)', ['Grapnel', 'Mushroom (for permanent moorings)', 'Kedge (Fisherman) with a stock'], 'Course slides, slide 6: the plough rights itself, holds in most bottoms and under big loads, and stows on the bow: a good primary anchor. The claw is another common choice.'),
      ]),
      ...inLesson('scope', [
        mc('Why use some chain next to the anchor?', 'It keeps the pull low on the anchor and resists chafe on the bottom', ['It floats the rode up clear of rocks and weed on the bottom, so it never chafes', 'It means the rode never needs marking to show how much is out, because chain is heavy', 'It’s lighter to haul up than the same length of rope, so the crew tires less'], 'Chain’s weight keeps the pull on the anchor nearly horizontal, and it won’t chafe through on rocks or the anchor itself.'),
        mc('Why is nylon used for the rest of the rode?', 'It stretches to absorb shock loads', ['It sinks fast and lies flat on the bottom', 'It never chafes, even on rock or coral', 'It doesn’t stretch, so the boat swings less'], 'Nylon’s stretch cushions the snatch loads as the boat surges, which helps the anchor stay set.'),
      ]),
      ...inLesson('setting', [
        { kind: 'order', prompt: 'Put the steps for anchoring in order.', items: ['Approach slowly into the wind', 'Stop the boat', 'Lower the anchor to the bottom', 'Fall back, paying out rode to the scope you want', 'Snub the rode and let the boat pull the anchor in', 'Back down to half throttle astern to set it', 'Take bearings to check you aren’t dragging'], explain: 'Into the wind, stop, lower (never throw), fall back to scope, snub so it bites, set it under power at half throttle astern, then take bearings or note a transit and recheck them.' , frames: anchorFrames('set', [1, 1, 2, 3, 4, 5, 6]) },
        fill('To avoid grounding at anchor, what two things do you consult before anchoring? The chart and the _____.', ['tide tables', 'tide table', 'tides', 'tide tables and chart', 'tide charts', 'tide and current tables', 'tables'], 'The handout’s answer: consult the chart and the tide tables, so you know there is enough water at low tide and enough rode out for high tide.', 'Type what you consult'),
      ]),
      ...inLesson('setting', [
        mc('How do you test the anchor under power?', 'Back down gradually to half throttle astern; it shouldn’t drag', ['Motor ahead at half throttle over the anchor to dig it in, then shut off the engine', 'Back down hard at full throttle the moment it touches the bottom, to dig it in', 'Pull the rode by hand until you feel the anchor bite'], 'Standard, afloat item 12: set the anchor so it doesn’t drag when tested under engine power at half-throttle astern.'),
        tf('You should throw the anchor as far as you can off the bow.', false, 'Lower it to the bottom under control, then pay out rode as the boat drifts back.'),
      ]),
      ...inLesson('scope', [
        num('What scope does the course use for an overnight stay? (Give the first number of the ratio, e.g. 4 for 4:1.)', OVERNIGHT.course, ':1', `Course figures: ${scopeSummary('course')}. Many sailors use more (${scopeSummary('common')}); use your instructor’s figures if they differ.`, 0),
        { ...num(`The chart shows ${EX.charted} ft, the tide will add ${EX.tide} ft, and your bow chock is ${EX.bow} ft above the water. How much rode do you let out for an overnight stay?`, EX_H * OVERNIGHT.course, 'ft', `The course’s worked example: ${EX.charted} + ${EX.tide} + ${EX.bow} = ${EX_H} ft, × ${OVERNIGHT.course} overnight = ${EX_H * OVERNIGHT.course} ft (lunch × ${scopeRule('lunch').course} = ${EX_H * scopeRule('lunch').course} ft; high wind and waves × ${scopeRule('rough').course} = ${EX_H * scopeRule('rough').course} ft).${moreScope(OVERNIGHT, EX_H)}`, 0), key: 'deck7B:slide10-example', visual: { type: 'scope', charted: EX.charted, rise: EX.tide, bow: EX.bow, ratio: OVERNIGHT.course } },
        mc('Which is one of the advantages of a chain rode the course lists?', CHAIN_ADVANTAGES[1], ['It stretches more than nylon, so the boat surges less', 'It floats clear of rocks and weed on the bottom', 'It lets you anchor at a shorter scope in any weather'], `The course lists three: ${CHAIN_ADVANTAGES.map(a => a.charAt(0).toLowerCase() + a.slice(1)).join('; ')}. Its weight sags in a curve that has to straighten before the anchor feels a jerk.`),
        multiFrom('Advantages of a chain rode (Select all that apply.)', [...CHAIN_ADVANTAGES], ['It stretches more than nylon line', 'It floats clear of the bottom', 'It never needs a shackle to the anchor'], `The course’s three: ${CHAIN_ADVANTAGES.map(a => a.charAt(0).toLowerCase() + a.slice(1)).join('; ')}.`),
        tf('A fluke (Danforth) anchor needs more scope than other types.', true, 'The course’s description of the pivoting twin-fluke anchor: light and high-holding in sand and mud, but it needs more scope than the others. It suits a lunch hook or second anchor.'),
        fill('The ground tackle must be adequate for the _____ of the boat.', ['size', 'size and weight', 'weight', 'size and displacement', 'displacement', 'length'], 'Course slides, slide 10: ground tackle (anchor, chain and line) must suit the size of the boat.', 'Type one word'),
        tf('When calculating scope, use the depth at low tide.', false, 'False: use the depth at high tide, the deepest water you’ll be in. If you use the low-tide depth, your scope shrinks as the tide rises.'),
      ]),
      ...inLesson('setting', [
        num('In the afloat test, you set the anchor under power in water deeper than how many metres?', 3, 'm', 'Standard, afloat item 12: set an anchor under power in water more than three metres deep, so it doesn’t drag at half-throttle astern.', 0),
        mc('When raising the anchor under power, when do you break it out of the bottom?', 'When the rode is straight up and down', ['As soon as the engine starts', 'While the rode is still at full scope', 'After motoring away at full speed'], 'Motor slowly up to the anchor while the foredeck crew takes in rode and points to where it lies. When it’s straight up and down, break it out and bring it aboard.'),
      ]),
      ...inLesson('scope', [
        mc('How do you stop the anchor shackle pin from working loose?', 'Mouse it: wire the pin so it can’t turn', ['Grease it well', 'Paint it red', 'Leave it finger-tight so it’s easy to undo'], 'Mousing the shackle (seizing the pin with wire or a cable tie) stops it unscrewing as the rode twists.'),
        tf('The bitter end of the anchor rode is the end that attaches to the anchor.', false, 'False. The bitter end is the inboard end of the rode: secure it to the boat so you can’t lose the whole anchor and rode over the side.'),
        mc('Why should you know the day’s largest tidal range before anchoring?', 'So you’ll stay afloat at low tide and have enough rode at high tide', ['So you can predict how the wind will shift during the night', 'So you know when the current will turn in your anchorage tonight', 'Because scope is always measured from the lowest low tide of the day'], 'The handout: the largest high–low difference tells you whether you’ll have enough water at low tide and enough rode at high tide.'),
      ]),
      /* Section IX (#265): weighing anchor (slides 13–14) */
      ...inLesson('setting', [
        { ...fill('What is it called when you raise the anchor? To _____ anchor.', ['weigh', 'weigh anchor', 'weighing', 'weigh the anchor'], 'Course slides, Section IX, slide 13: weighing anchor means raising it.', 'Type one word'), key: 'deck9:weigh-word' },
        { ...mc('You hoist the main before weighing anchor. Why must the mainsheet stay fully eased until the anchor is up?', 'Otherwise the boat sails over her own anchor', ['So the boom can be used to lift the anchor aboard', 'So the main helps hold the bow into the wind', 'So the sail dries out before you get underway'], 'Course slides, Section IX, slide 13: a drawing main drives the boat forward, over the anchor and its rode, before it’s free. Keep the sheet right out until the anchor is up.'), key: 'deck9:mainsheet-eased' },
        { ...mc('Getting ready to weigh anchor, what does the crew leave on the bow cleat?', 'A full turn, after taking off the half hitch and figure-eight', ['Nothing: the rode comes right off the cleat before the helm starts the engine', 'The half hitch only, so it can’t slip as the boat moves up to the anchor', 'The whole cleat hitch, with all its turns, until the anchor is aboard'], 'Course slides, Section IX, slide 13: off come the half hitch and figure-eight, but a full turn stays on, so the crew can still hold the load until the helm calls “Raise the anchor”.'), key: 'deck9:full-turn' },
        { ...fill('As the crew hauls the anchor rode in, what do they do with it so it’s ready to run next time?', ['flake it', 'flake', 'flaking', 'flake it neatly', 'flaking it', 'flake the rode', 'coil it', 'coil', 'coil it neatly', 'flake or coil it'], 'Course slides, Section IX, slide 14: flake it neatly as it comes in, so it runs out cleanly next time.', 'Type what they do'), key: 'deck9:flake' },
        { ...mc('When does the crew tell the helm while weighing anchor?', 'As soon as the anchor breaks free of the bottom', ['Only once the anchor is washed and stowed on the foredeck again', 'When half the rode is back aboard and the boat has stopped swinging', 'Only if the anchor won’t come up, or if the rode fouls the propeller'], 'Course slides, Section IX, slide 14: once it’s off the bottom the boat is drifting, so the helm needs to know at once to steer clear of other boats and shallows.'), key: 'deck9:off-bottom' },
        { ...tf('An anchor coated in mud or clay should be washed before it’s stowed.', true, 'Course slides, Section IX, slide 14: wash it off, then stow and secure it.'), key: 'deck9:wash' },
        { kind: 'order', prompt: 'Put the steps of weighing anchor in order (Course slides, Section IX).', items: ['Helm: main up if wanted, sheet fully eased; engine on', 'Helm: “Ready to weigh anchor”', 'Crew takes off the hitches, keeping a full turn: “Ready”', 'Helm: “Raise the anchor”', 'Crew hauls in and flakes the rode until it’s straight up and down', 'Crew tells the helm the anchor is off the bottom', 'Wash, stow and secure the anchor'], explain: 'Course slides, Section IX, slides 13–14: prepare (main eased, engine on), the two calls, haul and flake (motoring gently up only if needed), call it off the bottom, then wash and stow.', key: 'deck9:weigh-order' , frames: anchorFrames('weigh', [0, 0, 0, 1, 3, 4, 5]) },
      ]),
      ...inLesson('setting', [
        mc('Your anchor is dragging. What is the first action?', 'Increase scope (let out more rode)', ['Pull in some rode to tighten the pull', 'Raise the anchor and motor away at once', 'Drop a second anchor off the bow at once'], 'The handout’s first action is to increase scope. If it still drags, re-set or re-anchor, using the engine as needed.'),
      ]),
      /* Section IX (#264): the helm and crew calls, the set test, after anchoring, and deck quiz Q1–Q3 (slides 8–12, 15–16) */
      ...inLesson('setting', [
        { ...tf('When the helm calls “Lower the anchor”, the crew should throw the anchor as far as they can abeam of the boat.', false, 'Course quiz, Section IX: false. Never throw an anchor: lower it to the bottom under control, keeping it off the bow and minding your back. A thrown anchor can land in a tangle of its own rode, or on someone.'), key: 'deck9:q1-throw' },
        { ...tf('For a windy overnight stay, a scope of 5:1 is enough.', false, `Course quiz, Section IX: false. In windy or rough weather you need ${ratio(scopeRule('rough').course)}; ${ratio(OVERNIGHT.course)} is for a calm night (Course slides, slide 7). Many sailors use more (${scopeSummary('common')}).`), key: 'deck9:q2-windy-overnight' },
        { ...tf('Nylon is usually the line of choice for the anchor rode.', true, 'Course quiz, Section IX: true. Nylon stretches, so it cushions the snatch loads as the boat surges; most small cruising boats use a short length of chain and then a long nylon line (Course slides, slide 6).'), key: 'deck9:q3-nylon' },
        { ...fill('What scope do your Section IX slides give for rough or windy weather?', ['7:1', '7', '7 to 1', 'seven to one', '7 : 1', 'seven', '7-1'], `Course slides, slide 7: rough weather ${ratio(scopeRule('rough').course)}, overnight in calm ${ratio(OVERNIGHT.course)}, lunch stop ${ratio(scopeRule('lunch').course)}. Quiz Q2: 5:1 isn’t enough for a windy night.`, 'e.g. 4:1'), key: 'deck9:rough-scope' },
        { ...num('Once the rode is taut, for about how many seconds do you run the engine at half throttle astern to set the anchor?', 30, 's', 'Course slides, Section IX, slide 11: about 30 seconds at half throttle astern, watching abeam to see the boat stop. If it hasn’t set by then, re-anchor.', 5), key: 'deck9:set-30s' },
        { ...mc('With the engine at half throttle astern, how can the crew tell the anchor is setting?', 'The rode ahead lifts out of the water and goes taut', ['They can feel the anchor bumping along the bottom', 'The rode goes slack and hangs straight down from the bow', 'The bow swings steadily from side to side'], 'Course slides, Section IX, slide 11: a setting anchor pulls the rode up taut out of the water; if you can feel it bumping along the bottom, it isn’t setting. The helm often feels it bite as a jerk on the tiller or wheel.'), key: 'deck9:feel-set' },
        { ...tf('If the anchor hasn’t set after about 30 seconds at half throttle astern, you have to re-anchor.', true, 'Course slides, Section IX, slide 11: raise it and try again, in the same spot or a better one.'), key: 'deck9:reanchor' },
        { kind: 'order', prompt: 'Put these steps of anchoring under power in order (Course slides, Section IX).', items: ['Helm: “Ready to lower the anchor”', 'Crew: “Ready”', 'Helm stops head to wind: “Lower the anchor”', 'Crew lowers it and says when it’s on the bottom', 'Helm motors slowly astern while the crew pays out the scope', 'Crew cleats the rode and says it’s all out', 'About 30 seconds at half throttle astern to set it'], explain: 'Course slides, Section IX, slides 9–11: the helm calls, the crew answers; the anchor goes down with the boat stopped head to wind, the scope goes out as the boat backs, then the set test.', key: 'deck9:calls-order' , frames: anchorFrames('set', [1, 1, 2, 2, 3, 4, 5]) },
        { ...fill('Along with “Lower the anchor”, what does the helm tell the crew, so they know how much scope to pay out?', ['depth', 'the depth', 'water depth', 'the water depth', 'depth of water', 'depth of the water', 'the depth of the water', 'how deep it is', 'how deep', 'the depth reading', 'depth sounder reading'], 'Course slides, Section IX, slide 9: the helm gives the depth from the depth sounder. The crew doesn’t pay out the scope yet; that happens as the boat moves astern.', 'Type what the helm says'), key: 'deck9:tell-depth' },
        { ...tf('When the helm calls “Lower the anchor”, the crew lays out all the scope at once, before the boat starts moving astern.', false, 'Course slides, Section IX, slides 9–10: the anchor goes straight down to the bottom first. The crew pays out the scope as the helm motors slowly astern.'), key: 'deck9:scope-later' },
        { ...mc('Before the crew calls “Ready” to lower the anchor, what must they check?', 'The bitter end is made fast to the boat and the rode is free to run', ['The engine is in neutral and the depth sounder is switched off to save power', 'The anchor is untied and lying loose on the foredeck, with its flukes pointing aft', 'The rode is flaked in the cockpit, ready to be thrown over with the anchor'], 'Course slides, Section IX, slide 9: make sure the bitter end is secured (so you can’t lose the lot over the side) and the rode will run out without snagging.'), key: 'deck9:ready-check' },
        { ...mc('Where does the crew make the rode fast once the scope is out?', 'To a large cleat on the bow', ['To a jib-sheet winch in the cockpit', 'To a cleat at the stern', 'To the bow pulpit rail'], 'Course slides, Section IX, slide 10: a large bow cleat. It takes the whole load of the boat lying to her anchor.'), key: 'deck9:bow-cleat' },
        { ...mc('Before you anchor, what do you do with the headsail?', 'Lower and bag it, and push the bag up to the pulpit to clear the foredeck', ['Leave it hoisted and sheeted in hard, so it helps hold the bow into the wind', 'Lower it and leave it loose on the foredeck, where it is ready to rehoist at once', 'Furl it halfway so that it can be used to help back the boat off the anchor'], 'Course slides, Section IX, slide 8: get it down and bagged and push the bag forward, so the crew has a clear foredeck to work the anchor.'), key: 'deck9:headsail' },
        { ...fill('You’re staying at anchor overnight. What light do you show?', ['all-round white', 'all round white', 'all-round white light', 'all round white light', 'white all-round light', 'white all round light', 'white all-round', 'anchor light', 'an anchor light', 'the anchor light', 'white anchor light', 'a white all-round light', 'an all-round white light', '360 white light', 'white 360 light', 'all-round white anchor light', 'one white all-round light'], 'Course slides, Section IX, slide 12: the all-round white light (the anchor light), shown where it can best be seen. See the Navigation lights section.', 'Type the light'), keywords: [['white', '!masthead|mast head|stern|steaming|side|red|green|off$|no$|not$|flash|strobe|blink|never|without|dim$'], ['anchor', 'light', '!off$|no$|not$|red|green|flash|strobe|blink|never|without|dim$|masthead|steaming']], key: 'deck9:anchor-light' },
        (): Question => ({ ...multiFrom('Once the boat has settled to her anchor (Select all that apply.)', ['Shut off the engine', 'Lower and furl the main if it’s still up', 'Take bearings to check for dragging', 'At night, show the all-round white light', 'Let out more scope if the weather calls for it'], ['Hoist the headsail ready to leave', 'Leave the engine in gear astern', 'Show red and green sidelights all night'], 'Course slides, Section IX, slide 12: engine off, main down and furled, bearings taken, the anchor light at night, and more scope if the weather turns.')(), key: 'deck9:after' }),
      ]),
      /* Section IX (#266): ground tackle, the rode and slide 5's anchor notes (where Section VII and IX agree) */
      ...inLesson('scope', [
        { ...fill('All of a boat’s anchoring equipment (anchor, chain and line) is called the _____.', ['ground tackle', 'groundtackle', 'ground-tackle', 'the ground tackle', 'anchor tackle', 'tackle'], 'Course slides, Section IX, slide 6: ground tackle is the anchoring gear. What you need depends on the boat: the anchor’s weight and the breaking strength of the lines.', 'Type the term'), key: 'deck9:ground-tackle' },
        { ...fill('The chain, cable or rope fastened to the anchor is called the _____.', ['rode', 'the rode', 'anchor rode', 'the anchor rode', 'anchor line', 'cable'], 'Course slides, Section IX, slide 6: the rode, usually a short length of chain and then nylon line.', 'Type one word'), key: 'deck9:rode' },
        { ...fill('Ground tackle is sized to the boat: the weight of the anchor and the breaking _____ of the lines.', ['strength', 'breaking strength', 'strengths', 'load', 'breaking load'], 'Course slides, Section IX, slide 6: a bigger, heavier boat needs a heavier anchor and stronger lines.', 'Type one word'), key: 'deck9:breaking-strength' },
        { ...mc('About how much chain do most small cruising boats have in the rode, before the nylon line?', 'A short length: about 3–15 m (10–50 ft)', ['None: an all-rope rode is the norm on a small cruising boat', 'Just 1 m, enough to reach the shackle on the anchor', 'All chain, 100 m or more'], 'Course slides, Section IX, slide 6: a short length of chain (3–15 m, 10–50 ft), then a long nylon line. The chain keeps the pull flat, absorbs shocks as it sags and protects the rope from chafe.'), key: 'deck9:chain-length' },
      ]),
      ...inLesson('types', [
        { ...mc('Which anchor is also handy for grappling for lost gear?', 'Grapnel', ['Fluke (Danforth)', 'Plough (CQR, Delta)', 'Claw (Bruce)'], 'Course slides, Section IX, slide 5: the grapnel is good in rock, useful for fishing up lost items, and carried as a secondary anchor.'), key: 'deck9:grapnel-lost' },
        { ...mc('Which two anchors do your Section IX slides describe as secondary anchors?', 'Kedge (Fisherman) and grapnel', ['Plough (CQR) and claw (Bruce)', 'Fluke (Danforth) and plough (CQR)', 'Claw (Bruce) and fluke (Danforth)'], 'Course slides, Section IX, slide 5: the Fisherman (kedge) and the grapnel, both good in rock. The plough and claw are the all-round working anchors.'), key: 'deck9:secondary' },
        { ...mc('Section IX describes one anchor as all-round, best in mud and clay and fairly good in weed. Which?', 'Plough (CQR, Delta)', ['Fluke (Danforth, Fortress)', 'Kedge (Fisherman, with stock)', 'Grapnel'], 'Course slides, Section IX, slide 5: the CQR or plough. (The fluke is for soft bottoms but no good in weed; the kedge and grapnel are for rock.)'), key: 'deck9:plough-mud' },
        { ...tf('Your Section IX slides say the Bruce (claw) is good in silt bottoms and may hold in rock.', true, 'Course slides, Section IX, slide 5: true. It’s a good all-round anchor; Section IX adds that it isn’t good in weed, where the Section VII table differs (see the note in the lesson).'), key: 'deck9:claw-silt' },
      ]),
      ...inLesson('where', [
        anchorageBestQ,
        anchorageBestQ,
        anchorageFailQ,
        anchorageFailQ,
        list('What four things should you consider when selecting an anchorage site?', [...ANCHORAGE_FOUR, ...ANCHORAGE_EXTRAS].map(c => c.accept), `Course slides, slide 11: ${ANCHORAGE_FOUR.map(c => c.name.toLowerCase()).join(', ')}. Shelter from wind, waves and current, the tide range and how other boats are anchored (Course slides, slide 12) are worth naming too.`, { noun: 'consideration', key: 'deck7B:q1-anchorage', pick: 4 }),
        mc('Which of these is NOT one of the four considerations the course lists for picking an anchorage?', 'Distance to the nearest marina', ['Water depth', 'Bottom type', 'Swing room'], `Course slides, slide 11: ${ANCHORAGE_FOUR.map(c => c.name.toLowerCase()).join(', ')}.`),
        { ...fill('Name one feature of a secure anchorage.', ['shelter', 'shelter from wind', 'shelter from the wind', 'shelter from wind and waves', 'shelter from waves', 'protection from wind', 'protection from the wind and waves', 'good holding', 'good holding ground', 'holding ground', 'sand or mud bottom', 'sand', 'mud', 'room to swing', 'swinging room', 'enough room to swing', 'enough depth', 'enough depth at low tide', 'adequate depth', 'depth', 'no cables', 'no cables or pipelines', 'away from channels', 'out of the channel', 'a way out', 'an escape route', 'a clear way out', 'not too deep'], 'Shelter from wind and waves (including any forecast shift), good holding ground, enough depth at low tide but not too deep, room to swing, no cables, pipelines or channels, and a clear way out.', 'Type one feature'), keywords: [['shelter|protect|in the lee', '!no$|not$|without|lack|exposed|unprotected|open$|never'], ['holding|sand|mud|clay', '!poor|bad|no$|not$|weed|rock|foul|never|without'], ['room|swing|space', '!no$|not$|little|limited|lack|tight|insufficient|never|without'], ['depth|deep|shallow', '!too|not$|no$|shallow|insufficient|lack|never'], ['cable|pipeline', 'no$|away|clear|avoid|free|without|none$|not near'], ['channel|fairway', 'away|clear|outside|avoid|not in|no$|off the|out of'], ['way out|escape|exit|get out', '!no$|not$|without|lack|blocked|never'], ['obstruct', 'no$|free|clear|without|none$|away|avoid']] },
        mc('Which bottom usually gives the best holding?', 'Sand or mud', ['Smooth rock', 'Thick weed', 'Loose shingle on rock'], 'Most anchors dig in best in sand or mud. Weed and rock make it hard for them to set. The course ranks mud and clay best, sand good.'),
        tf('When choosing an anchorage, it helps to see how the boats already there are anchored.', true, 'Course slides, slide 12: anchor the way they have (one anchor or two, similar scope) so you all swing together.'),
        mc('A wreck or an underwater reef inside your swing circle is an example of which consideration?', 'Obstructions', ['Bottom type', 'Water depth', 'Shelter'], 'Course slides, slides 11–12: obstructions include underwater reefs, rocks and wrecks. Your anchor or rode can foul them, and the boat can swing onto them.'),
      ]),
      ...inLesson('setting', [
        mc('Which is a good way to check you aren’t dragging once anchored?', 'Take bearings or note transits on shore and recheck them', ['Watch whether the bow keeps pointing into the wind as it did when you anchored', 'Check that the wind instrument reading stays steady for a few minutes', 'Watch how the boat next to you swings with the wind and tide'], 'Fixed bearings or a pair of objects lined up on shore (a transit) will show if the boat is moving.'),
      ]),
    ],
  },
}

/* ============ 17. Knots, lines & docking ============ */

const knotNameQ = (): Question => {
  const k = pick(KNOTS)
  return fill(`Name the knot, bend or hitch: ${k.use}`, KNOT_NAMES[k.id] ?? [k.name], `${k.name}: ${k.use.charAt(0).toLowerCase() + k.use.slice(1)}`, 'Type the knot')
}

/** The knots drawn in the step-through (all of afloat item 23). */
const DRAWN_KNOTS = KNOTS.filter(k => k.steps && k.id !== 'rolling')

/** "Name this knot" from the finished drawing (#237). */
const knotPictureQ = (): Question => {
  const k = pick(DRAWN_KNOTS)
  return {
    ...fill('Name this knot, bend or hitch.', KNOT_NAMES[k.id], `${k.name}: ${lower(k.use)} Step through how it’s tied in the lesson.`, 'Type the knot'),
    visual: { type: 'knot', id: k.id as Exclude<typeof k.id, 'rolling'> },
    key: 'knot:name-picture',
  }
}

/** Which knot is being tied? A part-way step from the step-through, multiple choice. */
const knotStepQ = (): Question => {
  const k = pick(DRAWN_KNOTS)
  const others = sample(DRAWN_KNOTS.filter(x => x.id !== k.id), 3).map(x => x.name)
  const step = Math.min(k.steps!.length - 2, 1 + Math.floor(Math.random() * 2))
  return { ...mc('This knot is part way tied. Which knot is it?', k.name, others, `${k.name}, step ${step + 1}: ${k.steps![step]}`, { type: 'knot', id: k.id as Exclude<typeof k.id, 'rolling'>, step }), key: 'knot:which-step' }
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export const knots: Section = {
  ...meta('knots'),
  lessons: [
    {
      id: 'knots',
      title: 'The knots',
      body: (
        <>
          <p>For the exam you describe one use for each; on the water you tie each within 30 seconds. Your Section VII slides’ first quiz question is simply to get a piece of rope and try every knot: step through each one below, then race the clock.</p>
          <KnotPractice />
          <h3>What each one is for</h3>
          <Legend items={KNOTS.map(k => [k.name, k.uses.length > 1 ? <ul className="knot-uses">{k.uses.map(u => <li key={u}>{u}</li>)}</ul> : k.uses[0]])} />
          <p>
            For more animations, your course materials point to{' '}
            <a href="https://www.animatedknots.com/boating-knots" target="_blank" rel="noreferrer">
              animatedknots.com
            </a>
            ; the slide’s 2014 address no longer works.
          </p>
        </>
      ),
    },
    {
      id: 'lines',
      title: 'Coiling and winches',
      body: (
        <>
          <Legend items={COIL_STYLES} />
          <p>The standard asks for three ways to secure a coil. Schools vary in the details, so your instructor’s version is the one to learn:</p>
          <Legend items={COIL_SECURING} />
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
            Lying <strong>alongside</strong>, three things do the work. <strong>Breast lines</strong> run roughly square to the boat, about 90° to its centreline, one at the bow and one at the stern, and hold it in against the dock. <strong>Spring lines</strong> run at an angle and cross near the middle of the boat: they stop it moving forward and back along the dock. <strong>Fenders</strong> are inflated cushions between hull and dock. Switch the picture to “Cast off a line” to see which movement each one stops.
          </p>
          <ExamVsToday
            topic="Breast line"
            exam="Your course slides spell the first one “brest line”; the app accepts both."
            today="The usual spelling is “breast line”."
          >
            <p>A spring is often named by which way it leads, and schools differ on whether a forward spring is the one that leads forward or the one made fast forward, so learn each by what it stops.</p>
          </ExamVsToday>
          <p>
            <strong>Leaving the boat for the night</strong> (afloat item 22): stop the engine (neutral, idle, kill switch), close the fuel vent, disconnect the fuel line on an outboard and tilt it up, switch off electrics, coil and stow lines, furl or cover sails, close hatches, and double-check the dock lines and fenders.
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('knots', [
        ...Array.from({ length: 2 }, () => knotNameQ),
        ...KNOTS.map(k => (): Question => {
          const others = sample(KNOTS.filter(x => x.id !== k.id), 3)
          const why = `${k.name}: ${k.use.charAt(0).toLowerCase() + k.use.slice(1)}`
          // a use that names its own knot can only be asked with the name hidden
          const hidden = maskTerm(k.use, [k.name], true)
          return hidden !== k.use || Math.random() < 0.5 ? mc(`Which knot or hitch would you use for this?\n“${hidden}”`, k.name, others.map(o => o.name), why) : mc(`What is a common use for the ${k.name.toLowerCase()}?`, k.use, others.map(o => o.use), why)
        }),
      ]),
      ...inLesson('docking', [
        ...DOCK_LINES.map(l => (): Question => {
          const same = DOCK_LINES.filter(x => x.layout === l.layout && x.id !== l.id)
          return mc('Which dock line is highlighted?', l.name, sample(same, Math.min(3, same.length)).map(x => x.name), `${l.def} (${l.note}.)`, { type: 'docklines', highlight: l.id, layout: l.layout })
        }),
        fill('What do you call a dock line that runs at about 90° to the boat’s centreline and holds it in against the dock?', ['breast line', 'breast', 'brest line', 'brest', 'breast lines', 'brest lines'], 'Breast lines run square across from the boat to the dock, one at the bow and one at the stern. They hold the boat in; they do not stop it sliding forward or back.', 'Type the line'),
        fill('What do you call the dock lines that run at an angle and stop the boat moving forward and back along the dock?', ['spring line', 'spring', 'spring lines', 'springs'], 'Spring lines lead at an angle and cross near the middle of the boat, so one stops it moving forward and the other stops it drifting back.', 'Type the line'),
        fill('What do you call the inflated cushions between the hull and the dock?', ['fender', 'fenders', 'bumper', 'bumpers'], FENDER_DEF, 'Type the name'),
        list('Name the three things that hold a boat alongside a dock and protect it.', [['breast line', 'breast', 'brest line', 'brest', 'breast lines', 'brest lines'], ['spring line', 'spring', 'spring lines', 'springs'], ['fender', 'fenders']], 'Breast lines hold the boat in against the dock, spring lines stop it moving forward and back, and fenders cushion the hull.', { noun: 'line or fitting', key: 'dock:three' }),
        mc('Which lines stop a boat lying alongside from moving forward and back along the dock?', 'Spring lines', ['Breast lines', 'Fenders', 'The travelling stern line'], 'Springs lead at an angle along the dock, so they take the strain when the boat tries to move fore and aft. Breast lines hold it in; fenders only cushion.'),
        mc('Which lines hold a boat alongside in against the dock, stopping it swinging away?', 'Breast lines', ['Spring lines', 'Fenders', 'The primary bow line'], 'Breast lines run roughly square to the boat, so they resist the boat moving away from the dock.'),
        mc('A boat lies alongside with its breast lines on, but the line leading aft to the dock has been cast off. What can the wind do?', 'Push the boat forward along the dock', ['Swing the bow away from the dock', 'Push the boat sideways off the dock', 'Nothing: the breast lines hold it in every direction'], 'A line leading aft from the boat to the dock is the one that tightens when the boat surges forward. Without it only the breast lines remain, and they do not stop fore-and-aft movement.'),
        mc('Which movement does the stern breast line stop?', 'The stern swinging away from the dock', ['The boat surging forward along the dock', 'The boat drifting back along the dock', 'The hull touching the dock'], 'A breast line runs square across to the dock, so it holds that end of the boat in. Fore-and-aft movement is for the springs, and the hull touching the dock is what fenders are for.'),
        tf('True or false: fenders are what stop a boat moving forward and back along the dock.', false, 'Fenders only cushion the hull against the dock. Spring lines stop fore-and-aft movement and breast lines stop the boat swinging off.'),
        labelDock,
      ]),
      ...inLesson('knots', [
        { kind: 'match', prompt: 'Match each knot to its use.', pairs: [['Figure eight', 'Stopper knot'], ['Bowline', 'Temporary loop'], ['Double sheet bend', 'Join lines of different size'], ['Reef knot', 'Tie in a reef']], explain: 'From the handout’s Knots to Know page: figure eight stops a line running out, bowline makes a loop that won’t slip, sheet bend joins different diameters, reef knot ties two ends of the same line when reefing.' },
      ]),
      ...inLesson('lines', [
        fill('Which way round do you wrap a line on a winch?', ['clockwise', 'clockwise from the bottom up', 'clock wise'], 'Almost all winches turn clockwise, so the line goes on clockwise, from the bottom up.'),
        mc('How do you clear an override on a winch?', 'Take the load off with another line, then unwrap', ['Pull harder on the tail until the turn jumps free', 'Wind the handle backwards to unwind the turn', 'Ease the sheet fully so the winch spins free'], 'An override traps a turn under load. Take the strain with another line (a rolling hitch led to another winch), then free the turns.'),
        multiFrom('Safe winch technique includes… (Select all that apply.)', ['Keeping fingers away from the drum', 'Keeping tension on the tail', 'Removing the handle when finished'], ['Wrapping the tail around your hand for grip', 'Leaving the handle in at all times', 'Putting on all the turns before loading the line'], 'Winch loads can injure: hands flat and clear of the drum, tension on the tail to prevent overrides, and fit and remove the handle deliberately.'),
      ]),
      ...inLesson('docking', [
        fill('Which hitch does the handout say to use for tying fenders on, or a dock line to a ring?', KNOT_NAMES.rt2hh, 'The handout’s dock diagram says to tie fenders with a round turn and two half hitches, and its knots page uses the same hitch for a dock line to a ring or rail.'),
      ]),
      ...inLesson('knots', [
        { ...fill('What is the best knot to tie together two lines of unequal diameter, or to extend a line that is too short?', KNOT_NAMES['sheet-bend'], `The double sheet bend (a single sheet bend works too, but the extra turn is more secure). Course slides, Section VII Part D, slide 6 and quiz Q2: ${knot('sheet-bend').uses.map(lower).join(' ')}`, 'Type the knot'), key: 'deck7D:q2-sheet-bend' },
        knotPictureQ,
        knotPictureQ,
        knotStepQ,
        mc('Which knot is most commonly used to tie the jib sheets to the clew of the sail?', 'Bowline', ['Clove hitch', 'Reef knot', 'Figure eight'], 'Course slides, Section VII Part D, slide 5: the bowline makes a loop that won’t slip, and it still unties easily after the sheets have been loaded.'),
        mc('Which knot do you use for the sail ties that hold a lowered mainsail to the boom?', 'Reef knot', ['Bowline', 'Clove hitch', 'Double sheet bend'], 'Course slides, Section VII Part D, slide 6: the reef knot ties the ends of a sail tie, and the reef points or the clew cringle of a reefed sail down to the boom.'),
        mc('Why tie a figure eight in the end of a halyard that runs through a rope clutch?', 'So the end can’t run out through the clutch', ['So the clutch grips the line better', 'To make a loop to clip a shackle to', 'To join it to the next halyard'], 'Course slides, Section VII Part D, slide 5: the figure eight is a stopper knot that stops the line running out through a fairlead or rope clutch.'),
        mc('What is the clove hitch most commonly used for, according to your Section VII slides?', 'Tying the tiller off in the centre of the cockpit', ['Tying the sheets to the clew', 'Joining two lines of unequal diameter', 'A stopper in the end of a sheet'], 'Course slides, Section VII Part D, slide 6: a clove hitch holds the tiller centred, for example when docked or at anchor.'),
        mc('Which hitch do your slides suggest for hanging fenders from the toe rail or the lifelines?', 'Round turn and two half hitches', ['Reef knot, as used for a sail tie', 'Figure eight stopper knot', 'Bowline, with a long loop'], 'Course slides, Section VII Part D, slide 5: a round turn and two half hitches ties to a spar or rail: fenders to the toe rail or lifelines, or a dock line to a ring or rail.'),
        { kind: 'order', prompt: 'Put the steps for tying a bowline in order.', items: knot('bowline').steps!.map(x => x.split('. ')[0].replace(/\.$/, '')), explain: 'Make the small loop with the end side on top, the end up through it, round behind the standing part, and back down through the loop. “The rabbit comes up the hole, round the tree, and back down the hole.”', key: 'knot:order-bowline', frames: knotFrames('bowline') },
        { kind: 'order', prompt: 'Put the steps for tying a clove hitch round a post in order.', items: knot('clove').steps!.map(x => x.replace(/\.$/, '')), explain: 'Round the post, across over the standing part, round again, and tuck the end under the diagonal so both ends come out from under it.', key: 'knot:order-clove', frames: knotFrames('clove') },
        { kind: 'order', prompt: 'Put the steps for belaying a line to a cleat in order.', items: ['Take a full turn round the base of the cleat', 'Cross over the top and under the other horn', 'Cross back over the top (a figure eight)', 'Finish with a locking hitch'], explain: 'Standard, afloat item 23g: a full turn round the base takes the load, figure eights over the horns hold it, and a locking hitch finishes it. The turn first means you can still ease the line under load.', key: 'knot:order-cleat', frames: knotFrames('cleat') },
        num('Each knot must be tied within how many seconds in the afloat test?', 30, 'seconds', 'Standard, afloat item 23: tie each knot, bend and hitch within 30 seconds.', 0),
      ]),
      ...inLesson('lines', [
        fill('Which way of coiling a line keeps twists from building up in it?', ['figure eight', 'figure 8', 'figure eight coil', 'figure 8 coil', 'figure-eight coil', 'figure of eight'], 'A figure-eight coil lays the loops in a figure eight, so twists cancel out instead of building up.', 'Type the coil'),
        fill('Name one of the three ways the standard lists to secure a coil.', ['temporary', 'sea coil', 'sea-coil', 'seacoil', 'pull through', 'pull-through', 'pullthrough'], 'The standard’s three: temporary, sea-coil and pull-through.', 'Type one method'),
        { kind: 'match', prompt: 'Match each way of coiling or securing a line to its description.', pairs: [['Perfect coil', 'Loops laid the same way round, each the same size'], ['Figure-eight coil', 'Loops laid in a figure eight so twists don’t build up'], ['Sea-coil', 'Tail wrapped round the coil, then a loop pushed through and over the top'], ['Pull-through', 'A loop of the cleated line pulled through the coil and hung on the cleat']], explain: 'Standard, afloat item 5: coil two ways (perfect and figure eight) and secure three ways (temporary, sea-coil, pull-through). Your instructor demonstrates the school’s version of each.' },
      ]),
      ...inLesson('docking', [
        { kind: 'order', prompt: 'Leaving the boat for the night: put the outboard steps in order.', items: ['Shift into neutral', 'Let it idle for a moment', 'Stop it with the kill switch', 'Close the fuel tank vent', 'Disconnect the fuel line', 'Tilt the outboard up'], requires: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5]], explain: 'Standard, afloat item 22. Stop the engine from neutral and idle with the kill switch, then close the vent, disconnect the fuel line and tilt the motor up. Then electrics off, lines coiled, sails furled or covered, hatches closed, and dock lines and fenders checked.' },
        multiFrom('Securing the boat for the night: which belong on the list? (Select all that apply.)', ['Switch off the electrics', 'Furl or cover the sails', 'Close the hatches', 'Check the dock lines and fenders', 'Close the fuel tank vent'], ['Leave the kill cord on the engine', 'Open the seacocks to drain the bilge', 'Take the fenders aboard', 'Leave the fuel line connected'], 'Standard, afloat item 22: engine stopped and the fuel vent closed and line disconnected, electrics off, lines coiled, sails furled or covered, hatches closed, dock lines and fenders checked. Fenders stay out at the dock.'),
        tf('In the handout’s dock diagram, the spring line runs from near the shrouds aft to the dock and stops the boat moving forward.', true, 'A line led aft from forward on the boat stops it surging ahead. The stern and bow lines hold the ends in; together they stop the boat moving forward, back and away.'),
        tf('The secondary bow line goes with the boat when you leave.', false, 'The secondary bow line stays on the dock, ready for your return. The primary bow, spring, stern and travelling stern lines come with you.'),
      ]),
    ],
  },
}

/* ============ 18. VHF radio ============ */

export const radio: Section = {
  ...meta('radio'),
  lessons: [
    {
      id: 'basics',
      title: 'Using the VHF',
      body: (
        <>
          <Legend items={VHF_BASICS} />
          <Legend items={VHF_WORDS} />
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
          <Legend items={VHF_CALLS} />
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('basics', [
        fill('Which VHF channel is for distress, safety and calling?', ['16', 'channel 16', 'ch 16', 'ch16', 'sixteen'], 'Channel 16 is the international distress, safety and calling channel. Monitor it whenever you’re underway.'),
        fill('Which call is for grave and imminent danger?', ['mayday', 'mayday mayday mayday'], 'Mayday is for grave and imminent danger to a vessel or person, when immediate help is needed.'),
        mc('Which call is for an urgent situation without immediate danger to life?', 'Pan-Pan', ['Mayday', 'Sécurité', 'Over'], 'Pan-Pan is the urgency signal: serious, but not grave and imminent danger.'),
        fill('Which call is for safety information such as a navigation hazard?', ['Sécurité', 'securite', 'securitay', 'say cure ee tay', 'securite securite securite'], 'Sécurité (say-cure-ee-tay) warns others about hazards to navigation or weather.'),
        { kind: 'match', prompt: 'Match each call to its meaning.', pairs: [['Mayday', 'Grave and imminent danger'], ['Pan-Pan', 'Urgency'], ['Sécurité', 'Safety message']], explain: 'Distress, urgency and safety, in that order of priority.' },
      ]),
      ...inLesson('mayday', [
        { kind: 'order', prompt: 'Put the start of a Mayday call in order.', items: ['MAYDAY, MAYDAY, MAYDAY', 'This is (boat name ×3)', 'MAYDAY (boat name)', 'Position', 'Nature of the distress'], explain: 'Then add the assistance you need, the number of people aboard, a description of the boat and any other useful information, and end with “Over”.' },
      ]),
      ...inLesson('basics', [
        fill('What certificate do you need to operate a marine VHF in Canada? (Name or abbreviation)', ['ROC(M)', 'ROC M', 'ROCM', 'ROC', 'restricted operator certificate', 'restricted operator certificate maritime', 'restricted operators certificate', 'restricted operator certificate (maritime)', 'restricted operator’s certificate maritime'], 'The Restricted Operator Certificate (Maritime), ROC(M), from ISED Canada. The PCOC is for operating the boat, not the radio.'),
        mc('How do you get the marine weather forecast on a VHF?', 'Tune to the Coast Guard’s Continuous Marine Broadcast channel for your area', ['Call the Coast Guard on channel 16 and ask the operator to read you the forecast', 'Press and hold the DSC button to request the forecast for your area', 'Listen on channel 70, where the forecast repeats every ten minutes'], 'The Canadian Coast Guard’s Continuous Marine Broadcast repeats forecasts, warnings and conditions around the clock; Radio Aids to Marine Navigation lists the channel for each area (on the Great Lakes, for example, 21B or 83B). Older course materials say “a WX channel”: Environment Canada’s Weatheradio on the 162 MHz WX channels was shut down in 2026.'),
        mc('What does the red DSC button do on a radio programmed with an MMSI?', 'Sends a digital distress alert, with position if GPS is connected', ['Switches to channel 70 at low power to broadcast your position to every boat in port', 'Sends a weather request to the nearest Coast Guard station with your position', 'Calls the last vessel you spoke to on a working channel, to ask for help'], 'A DSC distress alert identifies your boat by its MMSI and, with a GPS connection, sends your position too.'),
        tf('Channel 16 should be monitored whenever you are underway.', true, 'Listening on 16 means you’ll hear distress calls you may be obliged to answer, plus safety broadcasts.'),
      ]),
      ...inLesson('mayday', [
        multiFrom('What goes in a Mayday call? (Select all that apply.)', ['Your boat’s name', 'Your position', 'The nature of the distress', 'Number of people aboard'], ['Your home address and phone number', 'Your ROC(M) certificate number', 'The marine forecast for your area'], 'Name, position, what’s wrong, the help you need, people aboard, a description of the boat, then “Over”.'),
        num('In a Mayday call, how many times do you say “Mayday” at the start?', 3, 'times', '“MAYDAY, MAYDAY, MAYDAY”, then “This is” and the boat name three times, then “MAYDAY” and the name once more.'),
        mc('After sending a Mayday, what should you do?', 'Release the button and listen for a reply, then repeat if needed', ['Keep holding the button down so that rescuers can home in on your signal', 'Switch to channel 72 and wait there for the Coast Guard to call you back', 'Turn the radio off to save the battery for later calls, then wait for help'], 'You can’t hear anyone while the button is pressed. Listen, and repeat the call if there’s no answer.'),
      ]),
      ...inLesson('basics', [
        mc('Which channel do you turn to for the continuous marine weather broadcast?', 'The Coast Guard broadcast channel for your area', ['Channel 16, where it is read out at the top of each hour', 'Channel 70, once you have sent a DSC request', 'Channel 9, on low power'], 'Radio Aids to Marine Navigation lists the Coast Guard’s broadcast channel for each area (on the Great Lakes, for example, 21B or 83B). 16 is for distress and calling; 70 is reserved for DSC data and never used for voice. Your course slides say “a WX channel”, from before Environment Canada shut down Weatheradio in 2026.'),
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
        fill('Which VHF channel does DSC use for digital alerts?', ['70', 'channel 70', 'ch 70', 'ch70', 'seventy'], 'DSC uses channel 70 for digital alerts only. Follow the alert with a voice call on 16.'),
      ]),
      ...inLesson('basics', [
        mc('What number identifies your boat in a DSC alert?', 'Its MMSI number', ['Its pleasure craft licence number', 'Its hull identification number', 'Your ROC(M) certificate number'], 'A DSC radio must be programmed with the boat’s nine-digit MMSI (Maritime Mobile Service Identity) before it can send an alert that identifies you.'),
      ]),
      ...inLesson('mayday', [
        mc('How do you start a Pan-Pan call?', '“PAN-PAN” three times, then “All stations” three times', ['“MAYDAY” three times, then “All stations” three times, then “This is” and your boat’s name', '“PAN-PAN” once only, then your boat’s name three times, then “over”', '“SÉCURITÉ” three times, then “All ships” three times, then the message'], 'PAN-PAN ×3, ALL STATIONS ×3, THIS IS (boat name ×3), then position, problem and help needed.'),
      ]),
      ...inLesson('basics', [
        mc('In the handout’s sample exam, which of these is listed as a source of weather information?', 'VHF radio', ['A depth sounder', 'The tide table', 'The ship’s log'], 'The handout lists VHF radio, commercial radio stations, airport weather offices, and weather websites including Environment Canada’s.'),
        tf('Sécurité is the call for a person in grave and imminent danger.', false, 'That’s Mayday. Sécurité is for safety information such as hazards and weather warnings.'),
      ]),
      ...inLesson('mayday', [
        mc('Who keeps watch on channel 16 and answers distress calls in Canadian waters?', 'Canadian Coast Guard MCTS stations', ['Environment Canada weather offices', 'Transport Canada marine inspectors', 'The nearest marina’s harbour master'], 'Canadian Coast Guard Marine Communications and Traffic Services (MCTS) stations monitor 16 and DSC 70 and coordinate with the rescue centres.'),
      ]),
    ],
  },
}

/* ============ 19. Under power ============ */

/** Prop walk depends on the propeller: right-hand walks the stern to port in reverse, left-hand to starboard. */
const propWalkQ = (): Question => {
  const rh = Math.random() < 0.6
  const side = rh ? 'port' : 'starboard'
  return {
    ...fill(`Your boat has a ${rh ? 'right' : 'left'}-hand propeller. From a standstill you go into reverse with the tiller centred. Which way does the stern walk: port or starboard?`, [side, `to ${side}`, `the stern goes to ${side}`], `Prop walk: in reverse a ${rh ? 'right' : 'left'}-hand propeller walks the stern to ${side}${rh ? ' (the usual case)' : ''}, strongest before the boat has sternway. Learn which way your boat kicks and use it.`, 'port or starboard'),
    key: 'propwalk-side',
  }
}

export const power: Section = {
  ...meta('power'),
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
          <Legend items={POWER_HANDLING} />
          <p>
            Prop walk and steerage surprise everyone at the dock the first time. Try them here: back out of a slip, then turn down the fairway. The stern walks one way or the other depending on the propeller, so pick your boat’s before you start.
          </p>
          <UnderPower />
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
        { kind: 'order', prompt: 'Put the pre-start checks in order.', items: ['Check the fuel tank is at least ⅓ full', 'Open the tank vent', 'Connect the fuel line', 'Squeeze the bulb until firm', 'Attach the kill cord'], requires: [[1, 3], [2, 3]], explain: 'The school’s pre-start checklist: fuel at least ⅓, vent open, fuel line clicked in, 2–3 squeezes of the bulb until firm, red kill cord on the kill switch.' },
        fill('The engine won’t start. According to the handout, what is the cause about 99% of the time?', ['flooded', 'flooding', 'it is flooded', 'its flooded', 'it’s flooded', 'the engine is flooded', 'engine is flooded', 'flooded engine', 'too much fuel', 'flooded with fuel'], 'The handout’s engine tips: 99% of the time it won’t start because it’s flooded, with too much fuel in the engine to ignite.'),
        multiFrom('Which can flood an outboard? (Select all that apply.)', ['Pulling the cord more than about three times with the choke out', 'Pressure building in the tank on a hot day', 'Pulling the cord too many times'], ['Leaving the kill cord attached', 'Running at idle', 'Closing the fuel tank vent at the end of the day'], 'The handout lists three causes: more than three pulls with the choke open, pressure in the tank on hot days forcing fuel through, and too many pulls.'),
        { kind: 'order', prompt: 'Put the steps for clearing a flooded engine in order.', items: ['Make sure the tank vent is open', 'Disconnect the fuel line', 'Close the choke', 'Throttle to maximum', 'Pull the cord a few times', 'If it starts, throttle down immediately', 'Reconnect the fuel line'], requires: [[0, 4], [1, 4], [2, 4], [3, 4], [4, 5], [5, 6]], explain: 'With the fuel line off, choke closed and throttle wide open, a few pulls clear the extra fuel. Throttle down at once if it fires so it doesn’t over-rev, then plug the line back in.' },
        fill('When starting an outboard, what gear should it be in?', ['neutral', 'in neutral'], 'Always start in neutral so the boat doesn’t lurch off the dock when the engine catches.'),
        mc('After the engine starts and you’re still tied to the dock, what should you check?', 'That forward and reverse both work', ['That the tank vent is now closed', 'That the kill cord is unclipped', 'That the choke is still pulled out'], 'Once it’s running: push the choke in, throttle to minimum, then try forward and reverse while still tied up.'),
        multiFrom('Before pulling the cord, which should be true? (Select all that apply.)', ['Kill cord attached', 'Tank vent open', 'Fuel bulb firm', 'Engine in neutral'], ['Choke pushed in for a cold start', 'Throttle at maximum', 'Fuel line disconnected'], 'Kill cord on, vent open, bulb firm, neutral. For a first (cold) start the choke is pulled out, not pushed in, and the throttle is at “start”.'),
      ]),
      ...inLesson('manoeuvres', [
        fill('In reverse, the propeller pulls the stern sideways. What is this called?', ['prop walk', 'propwalk', 'propeller walk', 'paddle wheel effect', 'paddlewheel effect', 'paddle-wheel effect', 'prop kick', 'transverse thrust'], 'Prop walk: in reverse the stern kicks to one side (to port with a typical right-handed prop). Learn which way your boat goes and use it.', 'Type the name'),
        { kind: 'order', prompt: 'Put the steps for leaving the dock under power in order.', items: ['Brief the crew', 'Start and check the engine', 'Look around for traffic and hazards', 'Take off the lines in the order the skipper calls', 'Push off or spring off', 'Bring lines and fenders aboard once clear'], explain: 'Standard, afloat item 8: brief, start and check the engine, look around, lines off in the skipper’s order (usually the ones holding you against the wind last), push or spring off, then get lines and fenders aboard.' },
        mc('What is prop walk?', 'The stern being pulled sideways when in reverse', ['The bow swinging towards the wind at low speed', 'The boat squatting by the stern at full throttle', 'Vibration from a bent or fouled propeller blade'], 'In reverse the propeller kicks the stern to one side (to port with a typical right-handed prop). Learn your boat’s and use it.'),
        mc('Why approach a dock into the wind or current?', 'It slows the boat and gives better control', ['It lets you come in faster and still steer', 'It cancels out the prop walk in reverse', 'It pushes the boat sideways onto the dock'], 'Heading into whichever is stronger lets you keep steerage at a slow speed over the ground.'),
        mc('How should crew get from the boat to the dock?', 'Step off when the boat is close and stopped', ['Jump across while the boat is still moving in', 'Swing ashore holding a shroud as you pass', 'Climb off over the bow pulpit as it nears'], 'Bring the boat alongside and stopped, then crew step (never jump) ashore with their lines.'),
        tf('A boat has no brakes; you stop with reverse.', true, 'You stop by going astern. The afloat test has you stop half a boat length from a buoy using reverse.'),
      ]),
      ...inLesson('engine', [
        tf('It’s fine to swap fuel tanks between the school’s boats.', false, 'The school rule is never to swap engines or tanks between boats.'),
        { kind: 'order', prompt: 'Put the first-start steps in order (after the pre-start checks).', items: ['Throttle to the start position', 'Pull the choke all the way out', 'Make sure the engine is in neutral', 'Slowly pull the cord out an arm’s length and check it for fraying', 'Start with a short, quick pull', 'Throttle to minimum'], requires: [[0, 4], [1, 4], [2, 3], [3, 4], [4, 5]], explain: 'From the handout’s engine tips: throttle to start, choke out, neutral, inspect the cord with a slow pull and let it recoil, then a short quick pull and throttle back.' },
        mc('The engine has just started for the first time. What do you do with the choke?', 'Push it in', ['Leave it out until you get home', 'Pull it out further', 'Disconnect it'], 'Once the engine is running: push in the choke, throttle down to minimum, then test forward and reverse at the dock.'),
        mc('Restarting a warm engine, where do you set the throttle?', 'At the “restart” position', ['At maximum', 'At “start” with the choke out', 'In reverse'], 'For a second or later start: throttle at restart, kill switch attached, vent open, bulb firm, pull to start, then throttle to minimum.'),
        multiFrom('The engine won’t start. What should you check? (Select all that apply.)', ['Is the kill switch connected?', 'Is the fuel line connected and not kinked?', 'Is the fuel line squashed under the lazarette lid?', 'Is the bulb firm?', 'Is there fuel in the tank?'], ['Is the VHF on channel 16?', 'Is the bilge pump switched on?', 'Are the navigation lights off?'], 'The handout’s troubleshooting list: kill switch, fuel line connected, bulb firm, line not kinked or squashed by the lazarette cover, fuel in the tank, and whether it’s flooded.'),
      ]),
      ...inLesson('manoeuvres', [
        num('In the afloat test, you stop with the bow how far from a buoy, using reverse? (in boat lengths)', 0.5, 'boat lengths', 'Standard, afloat item 9: stop with the bow one half boat length from a buoy using reverse, keeping a straight course, to learn your stopping distance.', 0.01),
        num('Coming alongside a dock in the afloat test, the boat must stop parallel and no more than how many feet off?', 2, 'ft', 'Standard, afloat item 10: alongside and parallel, port and starboard side to, no more than two feet off, without using lines and without the stern passing a given mark.', 0),
        mc('Why must the boat keep moving slowly rather than stop dead when manoeuvring near the dock?', 'The rudder only steers when water flows past it', ['The engine overheats if it idles too long', 'Prop walk is strongest when you’re stopped', 'It keeps the fenders against the dock'], 'No water flow, no steering. Slow is good; stopped means you’re at the mercy of wind and current.'),
        mc('At roughly what angle do you approach a dock when coming alongside?', 'A shallow angle, about 20–30°', ['Straight in at 90°', 'Parallel from the start, at speed', 'Stern first at 45°'], 'A shallow approach lets you turn parallel and use reverse to stop alongside without hitting the dock bow first.'),
        tf('Fend off with your feet between the hull and the dock if you’re coming in too fast.', false, 'Never put hands or feet between the boat and the dock. Use fenders, reverse, and go round again if needed.'),
        propWalkQ,
        fill('You put the engine in reverse from a standstill. Why does the boat barely answer the tiller at first? There is no water flowing past the _____.', ['rudder', 'the rudder', 'rudder blade'], 'The rudder only steers with water flowing past it. In reverse the prop wash goes forward, away from the rudder, so you have no steering until the boat gathers sternway. In forward gear the wash blows straight over the rudder.', 'Type the part'),
        mc('Going astern with a tiller, you want the stern to go to port. Which way do you push the tiller?', 'To starboard', ['To port', 'Hold it centred', 'Either way works'], 'Going astern, the stern goes the way the rudder blade points. Pushing the tiller to starboard swings the blade to port, so the stern goes to port. (Prop walk may help or fight you, depending on the propeller.)'),
        mc('You need to turn a stopped boat in a tight space. Why does a short burst ahead with the tiller over help?', 'The prop wash flows over the rudder before the boat gathers speed', ['Prop walk is strongest in forward gear, so it pushes the stern round', 'The keel pivots the boat around its stern whenever the engine is in gear', 'Forward gear makes the rudder bigger, so it turns the boat faster'], 'In forward gear the propeller blows water straight over the rudder, so it steers before the boat is really moving: a “kick ahead”. In reverse the wash goes the other way.'),
      ]),
    ],
  },
}

/* ============ 20. Under sail & COB ============ */

/** Read the jib telltales (the trim explainer's skill): what to do for each picture. */
const TT_DO = { windward: 'Trim in, or bear away', leeward: 'Ease the sheet, or head up', both: 'Leave it: the trim is right' } as const
const TT_WRONG = ['Trim in, or head up', 'Ease the sheet, or bear away']
const telltaleQ = (): Question => {
  const state = pick(['windward', 'leeward', 'windward', 'leeward', 'both'] as const)
  const right = TT_DO[state]
  const wrong = [...TT_WRONG, ...Object.values(TT_DO).filter(v => v !== right)].slice(0, 3)
  return {
    ...mc(
      'Sailing on a reach, you look at the telltales near the jib’s luff (shown from above). What should you do?',
      right,
      wrong,
      state === 'windward' ? 'The windward (inside) telltale is lifting: the sail is too far out for the course, or you are pinching. Trim in, or bear away, until both stream aft.' : state === 'leeward' ? 'The leeward (outside) telltale is fluttering: the sail is stalled, in too far for the course. Ease the sheet, or head up, until both stream aft.' : 'Both telltales are streaming aft, so the air is flowing smoothly on both sides. Leave the trim alone (and keep checking: when in doubt, let it out).',
      { type: 'telltales', state },
    ),
    key: 'telltale-read',
  }
}
const telltaleSteerQ = (): Question => {
  const windward = Math.random() < 0.5
  return {
    ...fill(`Your jib sheet is cleated. The ${windward ? 'windward (inside)' : 'leeward (outside)'} telltale starts to flutter. Which way do you steer: head up or bear away?`, windward ? ['bear away', 'bear off', 'bearing away', 'away'] : ['head up', 'heading up', 'luff up', 'up'], windward ? 'A lifting windward telltale means the wind is meeting the sail too fine: you’re pinching. Bear away (or trim in) until it streams.' : 'A fluttering leeward telltale means the sail is stalled: you’ve borne away too far for the trim. Head up (or ease) until it streams.', 'head up or bear away'),
    key: 'telltale-steer',
  }
}

/** “What's your next call?” (#259): from the same step table as the animation, so the bank and the drill agree. */
// the calls don't depend on the solved legs, but read them through cobSteps so the step table stays the one source
let cobCalls: CobCall[] | undefined
const cobCallList = () => (cobCalls ??= cobSteps('triangle').flatMap(s => s.calls.filter(c => c.accept)))
const cobNextCallQ = (): Question => {
  const COB_CALLS = cobCallList()
  const i = between(0, COB_CALLS.length - 2)
  const want = COB_CALLS[i + 1]
  const wrong = sample(COB_CALLS.filter((_, j) => j !== i && j !== i + 1), 3).map(c => c.text)
  return { ...mc(`Triangle method: just after “${COB_CALLS[i].text}”, what’s the next call?`, want.text, wrong, `The ${WHO[want.who].toLowerCase()} calls “${want.text}”. In order: ${COB_CALLS.map(c => `“${c.text}”`).join(', ')} (Course slides, Section VIII, slides 9–11).`), key: 'cob:next-call' }
}
const cobNextCallTypedQ = (): Question => {
  const COB_CALLS = cobCallList()
  const i = between(0, COB_CALLS.length - 2)
  const want = COB_CALLS[i + 1]
  return { ...fill(`Triangle method: the ${WHO[COB_CALLS[i].who].toLowerCase()} has just called “${COB_CALLS[i].text}”. What’s the next call?`, [want.text, ...want.accept!], `Next is “${want.text}” (${WHO[want.who].toLowerCase()}). The calls in order: ${COB_CALLS.map(c => `“${c.text}”`).join(', ')}.`, 'Type the call'), key: 'cob:next-call-typed' }
}

export const undersail: Section = {
  ...meta('undersail'),
  lessons: [
    {
      id: 'prelims',
      title: 'Preliminaries: PFD, heaving line and bending on sails',
      body: (
        <>
          <p>The afloat test starts before you leave the dock. These are the preliminaries in the Sail Canada standard, afloat items 1, 2 and 4.</p>
          <p>
            <strong>Putting on a PFD in the water</strong> (item 1a, practised on land): you may end up in the water without one on, so know how to put it on there. The five steps, ending in the <Link to={{ pathname: '/s/cold', search: '?lesson=hypothermia' }}>HELP position</Link>, are in{' '}
            <Link to={{ pathname: '/s/gear', search: '?lesson=pfd' }}>PFDs and heaving lines</Link>.
          </p>
          <p>
            <strong>Using a heaving line</strong> (item 1b):
          </p>
          <Steps items={HEAVING_LINE} />
          <p>
            <strong>Checking the boat</strong> (item 2): check the gear against Transport Canada’s requirements and the <strong>Sail Canada Cruising Boat Checklist</strong>, a fuller pre-departure list of the boat’s gear and systems. Ask your instructor for the copy your school uses.
          </p>
          <p>
            <strong>Bending on sails</strong> (item 4): choose the right sail for the conditions, attach it, check it, and stow or furl what you don’t use.
          </p>
          <Legend
            items={[
              ['Jib (hanked on)', 'Shackle the tack to the stem fitting, clip the hanks onto the forestay from the bottom up, shackle the halyard to the head, then lead the sheets through the fairleads and tie them to the clew (bowlines).'],
              ['Mainsail', 'Feed the foot into the boom and attach the tack and the clew (outhaul), slide the luff slides into the mast track, fit the battens, and attach the halyard to the head.'],
              ['Check and stow', 'Look for tears and missing hanks or slides; flake and tie the sail on the boom, or furl a roller-furling headsail with a few turns of the sheet round it.'],
            ]}
          />
        </>
      ),
    },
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
            <strong>Reading the telltales.</strong> The short yarns near the jib’s luff show the airflow on each side. Windward (inside) one lifting: trim in, or bear away. Leeward (outside) one fluttering: ease, or head up. Steer and trim below, then try a wind shift.
          </p>
          <TelltaleTrim />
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
      title: 'Crew overboard: first actions and roles',
      body: (
        <>
          <p>The aim is to get back to the person fast without ever losing sight of them. It happens to experienced sailors as well as new ones, so practise on any new or unfamiliar boat to learn how she handles before anyone goes over. Which method you use depends on {COB_FACTORS.map(f => f.name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>
          <p>
            <strong>Who does what.</strong> Your course slides call the lookout the <strong>spotter</strong>.
          </p>
          <Legend items={COB_ROLES} />
          <Recall title="Five techniques that work" items={COB_TECHNIQUES.map(t => (
            <>
              <strong>{t.title}.</strong> {t.why}
            </>
          ))} />
          <Recall title="Minimum actions" items={['Sound the alarm: “Crew overboard!”', 'Deploy a marker and buoyant objects', 'Appoint a lookout who points at the person and never looks away', 'Return using the triangle method (under sail)', 'Get the person back aboard']} />
          <Legend items={COB_RECOVERY.filter(([k]) => k === 'Two-person crew')} />
          <p>
            Then get back to them: <Link to={{ pathname: '/s/undersail', search: '?lesson=cob-return' }}>Getting back to them</Link>.
          </p>
        </>
      ),
    },
    {
      id: 'cob-return',
      title: 'Crew overboard: getting back to them',
      body: (
        <>
          <p>Your course slides teach two ways back: the triangle method under sail, and using the engine. Step through each, or turn on the drill and call each command before you see it:</p>
          <COBManoeuvre />
          <details className="cobm-more">
            <summary>The triangle method in words</summary>
            <COBStepsList method="triangle" />
          </details>
          <details className="cobm-more">
            <summary>Using the engine in words</summary>
            <COBStepsList method="power" />
          </details>
          <p>
            <strong>Using the engine.</strong> There’s no rule saying you must or mustn’t, but if you do:
          </p>
          <Steps items={COB_ENGINE} />
          <ExamVsToday
            topic="Windward or leeward?"
            exam={<>Your course slides keep the person <strong>to windward</strong> and pick them up on the windward side, so the boat can’t be pushed down on top of them. The exam answer for this course is windward.</>}
            today="Some other schools come alongside with the person to leeward, where the boat drifts towards them."
          />
          <p>
            The heaving-line throw at the end is afloat item 1b: the steps are in <Link to={{ pathname: '/s/undersail', search: '?lesson=prelims' }}>Preliminaries</Link>.
          </p>
        </>
      ),
    },
    {
      id: 'aboard',
      title: 'Crew overboard: getting them aboard',
      body: (
        <>
          <p>Getting to them is half the battle; getting them aboard can be harder. Step through each way back aboard:</p>
          <ReboardExplainer />
          <Legend items={COB_RECOVERY.filter(([k]) => k === 'Getting them aboard')} />
          <p>
            Once they’re aboard, treat them for cold: handle them gently, get them dry and insulated, and watch for hypothermia (see <Link to={{ pathname: '/s/cold', search: '?lesson=treating' }}>Treating hypothermia</Link>).
          </p>
        </>
      ),
    },
  ],
  bank: {
    items: [
      ...inLesson('cob-return', [
        { kind: 'order', prompt: 'Put the triangle-method commands in order.', items: ['“Crew overboard!”', '“Are you OK?”', '“Adjust sheets for a beam reach”', '“Ready about… Helm’s a-lee”', '“Bearing away, ease sheets for a broad reach”', '“Adjusting course to a close reach”'], explain: 'The handout’s triangle: alarm, check on them, sail off on a beam reach, tack, bear away on a broad reach to get downwind of them, then come up to a close reach to make the pick-up.' },
        fill('In the triangle method, on what point of sail do you approach the person in the water?', ['close reach', 'close reaching', 'a close reach', 'close-reach'], 'The handout: the person is approached on a close reach, and the sails are luffed to slow and stop the boat.'),
        mc('Why approach a crew overboard on a close reach?', 'You can ease the sails to slow down and stop under control', ['It’s the fastest point of sail, so you reach the person first and save time', 'The boom is out of the way on the windward side, so it can’t hit anyone', 'The person stays on your windward side the whole time'], 'On a close reach you can let the sails luff to spill wind and stop, then trim in to get going again.'),
      ]),
      ...inLesson('sails', [
        fill('Which sail do you hoist first?', ['mainsail', 'the mainsail', 'main', 'the main', 'main sail'], 'Standard, afloat item 14: head to wind, hoist the mainsail first, then the headsail.'),
        fill('Which way should the boat point when you hoist sails?', ['head to wind', 'head-to-wind', 'into the wind', 'head into the wind', 'bow into the wind', 'pointing into the wind', 'upwind', 'head up to wind', 'nose into the wind'], 'Head to wind the sails can go up without filling and the battens won’t catch on the shrouds.'),
      ]),
      ...inLesson('cob', [
        multiFrom('Minimum actions in a crew-overboard situation (Select all that apply.)', ['Sound the alarm', 'Deploy a marker and buoyant objects', 'Appoint a lookout', 'Return to the person'], ['Lower the anchor immediately', 'Drop all sails at once', 'Turn downwind to build speed'], 'Standard, afloat item 18: sound the alarm, deploy a marker and buoyant objects, appoint and keep a lookout, return by the triangle method, and get them back aboard.'),
      ]),
      ...inLesson('cob-return', [
        mc('Before using the engine for a crew-overboard recovery, what must you check?', 'That no lines are in the water to foul the propeller', ['That the anchor is ready to let go at the bow, in case you drift down', 'That the fuel tank vent is closed and the tank is at least half full', 'That both sails are fully hoisted and drawing so the boat keeps steerage way'], 'Standard, afloat item 19 stresses on-board control of all lines: a sheet round the prop leaves you with no engine at the worst moment.'),
      ]),
      ...inLesson('aboard', [
        multiFrom('Methods of getting a person back aboard (Select all that apply.)', [...REBOARD_METHODS.map(m => m.name), 'Parbuckling with a sail'], ['Towing them to shore alongside the boat', 'Hauling them up by the PFD shoulder straps alone'], `The standard asks for at least two. Your course slides give ${REBOARD_METHODS.filter(m => m.deck).map(m => m.name.toLowerCase()).join('; ')}; a rescue sling on a halyard and winch works too.`),
      ]),
      ...inLesson('sails', [
        mc('What does heaving to do?', 'Stops the boat, jib backed and tiller lashed to leeward', ['Turns the boat through the wind with the jib sheet freed', 'Drops both sails and holds the boat head to wind', 'Lets the boat run off downwind with the sails eased'], 'Tack without releasing the jib sheet, then put the tiller to leeward and lash it. The backed jib and main balance and the boat drifts slowly.'),
        mc('How much luff tension is right when hoisting?', 'Just enough to remove the wrinkles along the luff', ['As tight as the winch allows, to flatten the sail', 'Slack, so the sail is as full as possible', 'Enough to make vertical creases along the luff'], 'Tension the halyard (and cunningham) until the horizontal wrinkles along the luff just disappear.'),
      ]),
      ...inLesson('cob', [
        fill('Someone falls overboard. What is the first thing you shout?', ['crew overboard', 'man overboard', 'person overboard', 'man overboard!', 'crew overboard!', 'overboard', 'mob', 'cob', 'man over board', 'crew over board'], 'Standard, afloat item 18 starts with sounding the alarm: “Crew overboard!” Then marker and buoyancy, a lookout, and the return.', 'Type the alarm'),
        tf('The lookout in a crew-overboard situation should help trim the sails too.', false, 'The lookout (your course slides call them the spotter) keeps eyes on and an arm pointed at the person, and tells the helm where they are; nothing else.'),
      ]),
      ...inLesson('sails', [
        mc('After hoisting, what do you do with the halyard tails?', 'Flake or coil them so they run free', ['Wrap them round the winch and cleat them', 'Tie them round the mast in a knot', 'Leave them in a pile in the cockpit'], 'Standard, afloat item 14 includes flaking halyards, so they can run out cleanly when you need to drop a sail in a hurry.'),
        mc('How do you find the right sheet trim?', 'Ease until the sail just starts to luff, then trim in a little', ['Pull it in as hard as you can until the sail stops moving, then cleat it', 'Let it out until the sail flogs, then trim to stop it', 'Trim in until the boat heels hard, then hold it there until the sail goes quiet'], 'Ease to the luff, then trim in slightly. Telltales streaming aft evenly on both sides show smooth airflow.'),
        telltaleQ,
        telltaleQ,
        telltaleSteerQ,
        ...trimSetItems,
        { kind: 'match', prompt: 'Match each change of course to the sail adjustment.', pairs: [['Heading up', 'Harden the sheets: pull them right in'], ['Bearing away', 'Ease the sheets: let them right out'], ['Sails luffing', 'Trim in a little: the sail is just a bit too far out'], ['Leeward telltale stalling', 'Ease a little: the sail is just a bit too far in']], explain: 'Turning towards the wind needs the sails in; turning away needs them out. A luffing sail wants trimming in a little; a stalled leeward telltale means the sail is in too far, so ease it a little. The pairs differ in degree: a change of course means a big sheet change, a luffing sail or a stalled telltale only a small one.' },
        mc('Where can you lower or furl the sails, according to the standard?', 'Under power, at anchor or on a mooring', ['Only alongside the dock, once lines are on', 'Only while running downwind under sail', 'Only once you’re inside the marina basin'], 'Standard, afloat item 20: lower or furl sails while under power, at anchor or on a mooring, usually head to wind.'),
      ]),
      ...inLesson('cob-return', [
        { kind: 'order', prompt: 'Put the crew-overboard recovery under power in order.', items: ['Bring the boat into irons', 'Make sure no lines are trailing in the water', 'Start the engine', 'Lower or furl the sails', 'Approach slowly, in neutral before reaching the person'], requires: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 4], [3, 4]], explain: 'Standard, afloat item 19 with your course slides’ engine rule (Course slides, Section VIII, slide 12): stop the boat head to wind, check no lines are in the water before the engine starts (a sheet round a turning prop leaves you with no engine), start it, get the sails under control, then manoeuvre gently to the person in neutral.' },
        mc('In the triangle method, why bear away onto a broad reach after tacking?', 'To get downwind of them, so you can come up on a close reach', ['To build speed so you can tack back towards them as soon as you are upwind', 'To get upwind of them, so you can drift down onto them with the sails eased', 'To get far enough away to drop the sails safely'], 'The broad reach takes you below (downwind of) the person, which sets up the final close-reach approach where you can stop.'),
      ]),
      ...inLesson('cob', [
        mc('With a two-person crew, one falls overboard. What must the person left aboard do?', 'Keep sight, throw buoyancy, stop the boat, call for help, return', ['Sail home quickly to get help, then come back for them once the crew is ashore', 'Jump in after them with a PFD and hold on to them until help arrives', 'Go below to radio a Mayday before doing anything else, while the boat sails itself'], 'The person aboard must not lose sight of the victim: throw buoyancy, stop the boat (heave to or tack), send a Mayday or DSC alert, and return.'),
        tf('The standard assumes the crew overboard is wearing a PFD and able to help themselves.', true, 'Standard, afloat item 18 says to consider the crew overboard wearing a PFD and able to assist themselves. Both drills must be done without losing sight of the victim or marker.'),
      ]),
      ...inLesson('prelims', [
        { kind: 'order', prompt: 'Bending on a hanked jib: put the steps in order.', items: ['Shackle the tack to the stem fitting', 'Clip the hanks onto the forestay, bottom up', 'Shackle the halyard to the head', 'Lead the sheets through the fairleads and tie them to the clew'], explain: 'Standard, afloat item 4: attach the tack first so the sail can’t blow away, hank on from the bottom up, attach the halyard to the head, then lead the sheets aft through the fairleads and tie them to the clew.' },
        fill('Besides Transport Canada’s requirements, which organization’s Cruising Boat Checklist does the standard ask you to check the boat against?', ['Sail Canada', 'Sail Canada checklist', 'Sail Canada cruising boat checklist', 'Voile Canada'], 'Standard, afloat item 2: check the vessel’s gear against Transport Canada’s requirements and the Sail Canada Cruising Boat Checklist.', 'Type the organization'),
      ]),
      ...inLesson('sails', [
        multiFrom('Which sail-plan skills does the standard ask you to demonstrate on the water? (Select all that apply.)', ['Reefing and shaking out the reef in the mainsail', 'Reefing or changing the headsail', 'Easing or hardening sheets for the point of sail'], ['Hoisting a spinnaker single-handed', 'Changing a halyard at the masthead', 'Heaving to under a storm jib alone'], 'Standard, afloat item 17: reef and shake out the main, reef or change the headsail, and ease or harden sheets for the point of sail and conditions.'),
      ]),
      ...inLesson('cob-return', [
        cobNextCallQ,
        cobNextCallTypedQ,
        { ...fill('Using the engine, you’re coasting the last few boat lengths up to the person. What gear is the engine in?', ['neutral', 'in neutral', 'neutral gear'], 'Course slides, Section VIII, slide 12: in neutral as you coast up, and switched off once you reach them.', 'Type the gear'), key: 'cob:power-neutral' },
        { ...mc('In the triangle method, how does the boat turn back towards the person after the beam reach?', 'It tacks, bow through the wind, then bears away onto a broad reach', ['It gybes, stern through the wind, then heads up onto a close reach', 'It heaves to and drifts back down to them', 'It bears away onto a run and sails straight back'], 'Course slides, Section VIII, slides 8–10: tack rather than gybe, so everyone stays in control; the broad reach then takes you below the person to come up on a close reach.'), key: 'cob:tack-back' },
        { ...mc('In the triangle method, when does the helm head up onto the close reach towards the person?', 'When the person is about at right angles, far enough downwind of them', ['As soon as the boat has tacked and the sails have filled on the new side', 'When the boat is directly upwind of the person and the sails are still full', 'When the person is dead astern, a boat length or two behind the transom'], 'Course slides, Section VIII, slide 10: sail the broad reach until you can head up and approach on a close reach, with the person roughly at right angles.'), key: 'cob:when-head-up' },
        { ...tf('You should approach a crew overboard on a close-hauled course.', false, 'Course quiz, Section VIII: false. Come up on a close reach, which gives you the most control of your speed: ease the sails to slow down, trim to keep going. Close-hauled you can’t slow down by easing without stalling into irons.'), key: 'deck8:q1-close-hauled' },
        { ...tf('A crew overboard should be picked up on the windward side.', true, 'Course quiz, Section VIII: true. Keep them to windward and approach from downwind: the boat isn’t pushed down on top of them, you can come closer, and the helm judges it better. (Some other schools pick up to leeward; for this course, windward.)'), key: 'deck8:q2-windward' },
        { ...tf('The helm shouldn’t wait for the crew to trim the sails before turning onto a beam reach.', true, 'Course quiz, Section VIII: true. On “Crew overboard!” the helm turns onto a beam reach at once and tells the crew to trim for it; the turn doesn’t wait for the sails.'), key: 'deck8:q4-helm-no-wait' },
        { ...mc('Why does your course say to tack rather than gybe while you return to a crew overboard?', 'A tack keeps the boat under control while crew may be standing or off balance', ['A gybe turns the boat too far away from the person, so you lose sight of them and the line back', 'Tacking is always faster than gybing, so you get back to them sooner', 'The rules of the road forbid gybing near a person in the water'], 'Course slides, Section VIII, slide 8: in the confusion crew may be standing or awkwardly placed; a tack is the controlled turn, especially in rough weather. An uncontrolled gybe can injure someone or put a second person over.'), key: 'deck8:tack-not-gybe' },
        multiFrom('Why keep the crew overboard to windward as you come up to them? (Select all that apply.)', ['The boat is less likely to be pushed down on top of them', 'You can come closer to them', 'The helm can judge the approach better'], ['The sails shelter them from the wind', 'They can swim downwind to the boat more easily', 'The boom is on their side, ready to grab', 'It’s the only side with a boarding ladder'], 'Course slides, Section VIII, slide 8: keeping them to windward keeps them out from under the boat, lets you come closer, and the helm usually judges the approach better.'),
        { ...num('Over about what speed might a person in the water be unable to hold on to a heaving line?', 1, 'knot', 'Course slides, Section VIII, slide 8: over about 1 knot they may not be able to grasp the line, so arrive almost stopped.', 0.1), key: 'deck8:one-knot' },
        { kind: 'order', prompt: 'Using the engine to return to a crew overboard: put the steps in order.', items: COB_ENGINE, explain: 'Course slides, Section VIII, slide 12: no lines in the water before you start (or they wrap the prop), approach slowly from downwind, neutral as you coast up, and off once you reach them so it can’t be knocked into gear next to the person.', key: 'deck8:engine-order' },
        { ...mc('Using the engine, what do you do with it once you reach the person in the water?', 'Switch it off', ['Keep it in forward at idle to hold position', 'Put it in reverse to stop the boat beside them', 'Leave it in neutral, ready to go'], 'Course slides, Section VIII, slide 12: coast up in neutral, then switch it off when you reach them so it can’t be put into gear by accident with a person beside the prop.'), key: 'deck8:engine-off' },
        { kind: 'order', prompt: 'Put the triangle method in order, as your course slides give it.', items: ['Spotter shouts “Crew overboard!”', 'Throw buoyancy and shout “Are you OK?”', 'Helm turns onto a beam reach at once', '“Ready about, harden sheets, helm’s a-lee”', '“Bearing away, ease sheets for a broad reach”', 'Head up to a close reach and release the jib', 'Throw the heaving line and bring them alongside'], explain: 'Course slides, Section VIII, slides 9–10: the alarm, buoyancy and a check on them, a beam reach without waiting for trim, a tack with the sheets hardened so speed carries through, a broad reach to get below them, then up to a close reach with the jib let go and speed controlled by the main, the heaving line, and the person secured alongside.', key: 'deck8:triangle-order' },
      ]),
      ...inLesson('cob', [
        { ...tf('The spotter should change at least once during a crew-overboard recovery.', false, 'Course quiz, Section VIII: false. Keep the same spotter from the shout until the person is back at the boat, unless you really have to change. Spare crew can be extra spotters.'), key: 'deck8:q3-spotter' },
        { ...fill('What does your course call the crew member who keeps pointing at the person in the water?', ['spotter', 'the spotter', 'lookout', 'look out', 'look-out', 'the lookout', 'pointer'], 'The person who shouts “Crew overboard!” becomes the spotter (the standard says lookout) and keeps pointing at them until they’re back at the boat.', 'Type the role'), key: 'deck8:spotter-name' },
        list('What are the spotter’s two duties?', [
          ['Keep eyes on the person, and an arm pointed at them', 'keep eyes on them', 'keep eyes on the cob', 'keep pointing', 'point at them', 'point at the person', 'point', 'keep pointing at them', 'watch them', 'keep watching them', 'never lose sight of them', 'keep sight of them', 'keep them in sight', 'eyes on', 'point at the cob', 'keep an arm pointed at them'],
          ['Keep the helm told where they are, without blocking the helm’s view', 'tell the helm where they are', 'inform the helm', 'keep the helm informed', 'tell the helm', 'guide the helm', 'direct the helm', 'tell the skipper where they are', 'keep the skipper informed', 'communicate with the helm', 'keep talking to the helm', 'help the helm return', 'help the helm get back to them'],
        ], 'Course slides, Section VIII, slide 6: keep eyes on, and an arm pointed at, the person until they’re back at the boat; and keep the helm told where they are without getting in the helm’s line of sight.', { noun: 'duty', key: 'deck8:spotter-duties' }),
        list('What three things decide which crew-overboard method you use?', COB_FACTORS.map(f => [f.name, ...f.accept]), 'Course slides, Section VIII, slide 4: the competence of the crew left aboard, the circumstances, and how manoeuvrable the boat is.', { noun: 'factor', key: 'deck8:factors' }),
        tf('Practise crew-overboard manoeuvres on a new or unfamiliar boat before anyone actually falls over.', true, 'Course slides, Section VIII, slide 4: learn how the boat responds before you need it; it happens to experienced sailors too.'),
        { ...mc('Why does staying close to the person in the water matter so much?', 'Cold water soon leaves them less able to help in their own rescue', ['They will swim back to where they fell in, so you must wait there for them', 'The regulations require you to stay within a boat length until another vessel arrives', 'The heaving line is only 5 m long, so it can’t reach them from far away'], 'Course slides, Section VIII, slide 7: losing sight of them is the biggest danger, and cold water brings shock and hypothermia that make them less able to help themselves.'), key: 'deck8:stay-close' },
      ]),
      ...inLesson('aboard', [
        list('Name the four ways your course slides give for getting a crew overboard back aboard.', REBOARD_METHODS.filter(m => m.deck).map(m => [m.name, ...m.accept]), 'Course slides, Section VIII, slide 13: a boarding ladder, a line draped over the hull to stand on, a partially inflated dinghy, and the jib used as a sling. Carry some form of re-boarding device.', { noun: 'method', key: 'deck8:reboard-four' }),
        list('Name two ways of getting a person out of the water and back aboard.', REBOARD_METHODS.map(m => [m.name, ...m.accept]), 'Standard item 18e asks for at least two. Your course slides give a boarding ladder, a line over the hull to stand on, a partially inflated dinghy and the jib as a sling; a rescue sling on a halyard works too.', { noun: 'method', key: 'deck8:reboard-two', pick: 2 }),
        { kind: 'match', prompt: 'Match each way back aboard to how it works.', pairs: REBOARD_METHODS.filter(m => m.deck).map(m => [m.name, m.short] as [string, string]), explain: 'Course slides, Section VIII, slide 13: four methods. A cold person may not have the strength to climb, which is why the ones that lift or roll them (the jib sling, a halyard) matter.', key: 'deck8:aboard-match' },
        { ...mc('The heaving line has reached the person. What do you do before rigging the way back aboard?', 'Pull them alongside and secure them to the boat', ['Let go of the line so it can’t pull them under, and throw a second line instead', 'Motor slowly ahead with the line cleated to tow them round to the ladder', 'Wait for them to swim round to the stern'], `Course slides, Section VIII, slide 10: pull them to the boat and secure them alongside, so they can’t drift away while you rig ${reboard('ladder').name.toLowerCase()}, line or sling.`), key: 'deck8:aboard-secure' },
        { ...mc('Why might a boarding ladder alone not be enough?', 'A cold, tired person may not have the strength to climb it', ['Ladders aren’t allowed on boats under 9 m because they can foul the rudder', 'It only works with the engine running and the boat stopped in the water', 'The person must take their PFD off to climb it, because the rungs are too close together'], 'Cold water saps strength fast. Have a way to lift or roll them aboard too: a line to stand in, a half-inflated dinghy, or the jib (or a sling) on a halyard.'), key: 'deck8:aboard-ladder-cold' },
      ]),
    ],
  },
}
