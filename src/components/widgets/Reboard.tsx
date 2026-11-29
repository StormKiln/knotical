import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Segmented } from '../ui'
import { REBOARD_METHODS, reboard, type ReboardMethod } from '../../content/terms'
import '../../reboard.css'

/**
 * “Back aboard” (#260): the Section VIII deck's ways of getting a crew overboard out of the water (slide 13), plus
 * the heaving line and securing them alongside that end the triangle method (slide 10). Drawn side-on from astern:
 * the boat's windward side on the right, the person in a PFD in the water on the left.
 */

export type ReboardTab = 'heave' | ReboardMethod['id']

interface Pose {
  x: number
  y: number
  /** 0 upright, 90 lying on their side */
  rot: number
}

export interface ReboardStep {
  title: string
  cob: string
  crew: string
  person: Pose
  /** heaving line: 'thrown' lands past them, 'held' runs to them, 'tied' is made fast to the stanchion */
  line?: 'thrown' | 'held' | 'tied'
  ladder?: boolean
  /** depth of the bottom of the line loop */
  loop?: number
  dinghy?: boolean
  /** depth of the belly of the jib hung over the side */
  jib?: number
  /** crew hauling on a halyard or line at the winch */
  haul?: boolean
}

const WATER = 150
const IN_WATER: Pose = { x: 186, y: WATER, rot: 0 }
const ABOARD: Pose = { x: 262, y: 84, rot: 0 }

export const REBOARD_STEPS: Record<ReboardTab, { name: string; caution: string; steps: ReboardStep[] }> = {
  heave: {
    name: 'Heaving line and alongside',
    caution: 'Keep hold of the bitter end. Throw past them and upwind so the line drifts onto them; with the boat almost stopped (under about 1 knot) they can hold on.',
    steps: [
      { title: 'Throw past them', cob: 'Watches for the line and grabs it as it lands across them.', crew: 'Throws from the windward side, past and upwind of them, keeping the bitter end.', person: { x: 96, y: WATER, rot: 0 }, line: 'thrown' },
      { title: 'Pull them in', cob: 'Holds the line with both hands, or wraps it round an arm; doesn’t try to swim.', crew: 'Pulls them in steadily, hand over hand, to the windward side.', person: IN_WATER, line: 'held' },
      { title: 'Secure them alongside', cob: 'Stays close to the hull, keeping hands and feet clear of it in the waves.', crew: 'Makes the line fast round their chest or to the PFD and to a cleat or stanchion base, so they can’t drift off while you rig the way back aboard.', person: IN_WATER, line: 'tied' },
    ],
  },
  ladder: {
    name: reboard('ladder').name,
    caution: 'Engine off: a stern ladder is right beside the propeller. A cold, tired person may not have the strength to climb, so have a way to lift them too.',
    steps: [
      { title: 'Lower the ladder', cob: 'Moves to the ladder, still held alongside.', crew: 'Drops the boarding (swim) ladder so its bottom rungs are well under water.', person: { x: 200, y: WATER, rot: 0 }, ladder: true, line: 'tied' },
      { title: 'Climb', cob: 'Gets a foot on a rung under water and climbs, hands on the ladder or the rail.', crew: 'Takes their arms or PFD and helps them up; doesn’t let go of the line.', person: { x: 214, y: 118, rot: 0 }, ladder: true },
      { title: 'Aboard', cob: 'Rolls in over the rail and sits down low in the cockpit.', crew: 'Gets them in and down, out of the wind.', person: ABOARD, ladder: true },
    ],
  },
  loop: {
    name: reboard('loop').name,
    caution: 'Tie both ends of the line to strong points on deck. Every time they stand, take up the slack so the step rises with them.',
    steps: [
      { title: 'Hang a loop over the side', cob: 'Holds on alongside.', crew: 'Makes both ends of a long line fast on deck and drapes the bight over the side, its bottom about a metre under water.', person: IN_WATER, loop: 188, line: 'tied' },
      { title: 'Step into it', cob: 'Puts a foot in the loop and stands up in it, holding the toe rail or a stanchion.', crew: 'Holds their arms or PFD.', person: { x: 204, y: 132, rot: 0 }, loop: 176 },
      { title: 'Shorten it', cob: 'Stands again as the loop is shortened.', crew: 'Takes in the line (round a winch if need be) so the step rises.', person: { x: 212, y: 106, rot: 0 }, loop: 140, haul: true },
      { title: 'Roll aboard', cob: 'Rolls in under or over the lifelines.', crew: 'Pulls them in and gets them down into the cockpit.', person: ABOARD, loop: 140 },
    ],
  },
  dinghy: {
    name: reboard('dinghy').name,
    caution: 'Only partly blown up, so the soft tube sinks under their weight and they can roll in. Tie the dinghy alongside first.',
    steps: [
      { title: 'Dinghy alongside', cob: 'Moves to the dinghy’s soft tube.', crew: 'Ties the partly inflated dinghy alongside, between the person and the hull.', person: { x: 110, y: WATER, rot: 0 }, dinghy: true },
      { title: 'Roll into the dinghy', cob: 'Gets an arm over the sagging tube and rolls in over it.', crew: 'Reaches down and pulls them in by the PFD.', person: { x: 168, y: 140, rot: 80 }, dinghy: true },
      { title: 'Up from the dinghy', cob: 'Kneels or stands in the dinghy, a much shorter step to the deck.', crew: 'Pulls them up over the rail.', person: ABOARD, dinghy: true },
    ],
  },
  jib: {
    name: reboard('jib').name,
    caution: 'Lower the jib with its foot still made fast along the deck. The winch does the work, so it works for someone too cold to help (parbuckling).',
    steps: [
      { title: 'Lower the jib over the side', cob: 'Waits alongside.', crew: 'Lowers the jib, keeps its foot made fast along the deck, and lets the loose side (the luff) go over the side into the water, halyard still attached.', person: { x: 150, y: WATER, rot: 0 }, jib: 196, line: 'tied' },
      { title: 'Float them into the belly', cob: 'Floats over the sail so it lies under them.', crew: 'Guides them into the belly of the sail.', person: { x: 196, y: 164, rot: 70 }, jib: 196 },
      { title: 'Haul the halyard', cob: 'Lies still; the sail rolls them up the side.', crew: 'Winches the halyard in: the sail rolls them up the hull.', person: { x: 214, y: 116, rot: 80 }, jib: 120, haul: true },
      { title: 'Over the rail', cob: 'Is rolled onto the deck.', crew: 'Takes them in and keeps them lying down if they’ve been in long.', person: ABOARD, jib: 96, haul: true },
    ],
  },
  sling: {
    name: reboard('sling').name,
    caution: 'Not one of your slides’ four, but the same idea as the jib: a halyard on a winch does the lifting.',
    steps: [
      { title: 'Sling round them', cob: 'Puts the horseshoe sling over the head and under the arms.', crew: 'Clips a halyard to the sling’s ring.', person: IN_WATER, line: 'tied' },
      { title: 'Winch them up', cob: 'Keeps arms down so the sling can’t slip off.', crew: 'Winches the halyard in steadily.', person: { x: 212, y: 110, rot: 0 }, haul: true },
      { title: 'Over the rail', cob: 'Is guided onto the deck.', crew: 'Swings them in and eases them down.', person: ABOARD, haul: true },
    ],
  },
}

const TABS: { value: ReboardTab; label: string }[] = [
  { value: 'heave', label: 'Heaving line' },
  { value: 'ladder', label: 'Ladder' },
  { value: 'loop', label: 'Line loop' },
  { value: 'dinghy', label: 'Dinghy' },
  { value: 'jib', label: 'Jib sling' },
  { value: 'sling', label: 'Rescue sling' },
]

/** A person in a PFD, centred on the head; `rot` lays them over. */
function Person({ pose, reduce }: { pose: Pose; reduce: boolean }) {
  return (
    <motion.g className="rb-person" initial={false} animate={{ x: pose.x, y: pose.y, rotate: pose.rot }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 50, damping: 13 }}>
      <g className={reduce ? undefined : 'rb-bob'}>
        <path d="M-8 4 Q-11 18 -9 30 L9 30 Q11 18 8 4 Z" className="rb-pfd" />
        <path d="M-8 8 L-17 -4 M8 8 L17 -4" className="rb-arm" />
        <circle r="7" cy="-3" className="rb-head" />
      </g>
    </motion.g>
  )
}

const HULL = 'M226 92 L360 92 L360 230 L262 230 Q238 196 232 150 Q228 118 226 92 Z'

/** Step-through of the ways back aboard, each with what the person in the water and the crew do. */
export function ReboardExplainer() {
  const reduce = !!useReducedMotion()
  const [tab, setTab] = useState<ReboardTab>('heave')
  const [i, setI] = useState(0)
  const m = REBOARD_STEPS[tab]
  const s = m.steps[i]
  const last = i === m.steps.length - 1
  const pick = (t: ReboardTab) => {
    setTab(t)
    setI(0)
  }
  const pt = s.person
  const lineTo = s.line === 'thrown' ? 'M244 64 Q150 10 70 146' : s.line === 'held' ? `M244 64 Q215 96 ${pt.x + 8} ${pt.y + 6}` : `M230 92 Q216 120 ${pt.x + 6} ${pt.y + 8}`
  const t = (d = 0.6) => (reduce ? { duration: 0 } : { duration: d })
  return (
    <div className="widget rb">
      <Segmented label="Way back aboard" value={tab} onChange={pick} options={TABS} />
      <svg viewBox="0 0 360 230" className="rb-svg" role="img" aria-label={`${m.name}, step ${i + 1} of ${m.steps.length}: ${s.title}. In the water: ${s.cob} Crew: ${s.crew}`}>
        <rect width="360" height="230" className="rb-sky" />
        <rect y={WATER} width="360" height={230 - WATER} className="rb-water" />
        {/* the hull, seen from astern, cut at the centreline; windward side towards the person */}
        <path d={HULL} className="rb-hull" />
        <line x1="226" y1="92" x2="360" y2="92" className="rb-deck" />
        <line x1="232" y1="92" x2="232" y2="54" className="rb-stanchion" />
        <line x1="232" y1="56" x2="360" y2="56" className="rb-lifeline" />
        <text x="352" y="82" textAnchor="end" className="rb-label">
          Deck
        </text>
        <text x="8" y="20" className="rb-label">
          Windward side
        </text>
        {/* crew on deck */}
        <g className="rb-crew" transform={`translate(${s.haul ? 300 : 250} 74)`}>
          <circle r="6" cy="-6" />
          <path d="M-6 2 L6 2 L5 18 L-5 18 Z" />
        </g>
        {s.haul && (
          <g className="rb-winch">
            <circle cx="322" cy="88" r="6" />
            <text x="322" y="108" textAnchor="middle" className="rb-label">
              winch
            </text>
          </g>
        )}
        {s.ladder && (
          <motion.g initial={reduce ? false : { opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={t()} className="rb-ladder">
            <line x1="226" y1="92" x2="222" y2="196" />
            <line x1="214" y1="92" x2="210" y2="196" />
            {[110, 130, 150, 170, 190].map(y => (
              <line key={y} x1={225 - (y - 92) * 0.04} y1={y} x2={213 - (y - 92) * 0.04} y2={y} />
            ))}
          </motion.g>
        )}
        {s.loop !== undefined && <motion.path initial={false} animate={{ d: `M240 92 Q220 ${s.loop} 204 ${s.loop} Q192 ${s.loop} 230 92` }} transition={t()} className="rb-rope" />}
        {s.dinghy && (
          <motion.g initial={reduce ? false : { opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={t()} className="rb-dinghy">
            <path d="M130 146 Q132 158 150 160 L208 160 Q226 158 226 146 Q214 152 178 152 Q140 152 130 146 Z" />
            <path d="M130 146 Q140 141 160 143 Q178 147 196 142 Q214 139 226 146" className="rb-tube" />
          </motion.g>
        )}
        {s.jib !== undefined && <motion.path initial={false} animate={{ d: `M250 92 Q236 ${s.jib} 196 ${s.jib} Q176 ${s.jib - 10} 232 60` }} transition={t()} className="rb-sail" />}
        {s.line && <motion.path initial={false} animate={{ d: lineTo }} transition={t()} className="rb-rope" />}
        <Person pose={pt} reduce={reduce} />
        <rect y={WATER + 3} width="360" height={227 - WATER} className="rb-water-front" />
        <path d={`M0 ${WATER} q15 -5 30 0${' t30 0'.repeat(11)}`} className="rb-wave" />
      </svg>
      <ol className="rb-dots" aria-label="Steps">
        {m.steps.map((x, j) => (
          <li key={x.title}>
            <button type="button" className={j === i ? 'on' : j < i ? 'past' : undefined} aria-current={j === i ? 'step' : undefined} aria-label={`Step ${j + 1}: ${x.title}`} onClick={() => setI(j)}>
              {j + 1}
            </button>
          </li>
        ))}
      </ol>
      <div className="rb-caption" aria-live="polite">
        <p className="rb-title box-title">
          {m.name} · {i + 1}. {s.title}
        </p>
        <dl className="rb-roles">
          <div>
            <dt>In the water</dt>
            <dd>{s.cob}</dd>
          </div>
          <div>
            <dt>Crew</dt>
            <dd>{s.crew}</dd>
          </div>
        </dl>
      </div>
      <p className="rb-caution">{m.caution}</p>
      <div className="rb-nav">
        <button type="button" className="btn-ghost" onClick={() => setI(i - 1)} disabled={i === 0}>
          Back
        </button>
        <button type="button" className="btn" onClick={() => setI(last ? 0 : i + 1)}>
          {last ? 'Start again' : 'Next'}
        </button>
      </div>
      <p className="widget-note">Your course slides’ four: {REBOARD_METHODS.filter(x => x.deck).map(x => x.name.toLowerCase()).join('; ')}. Carry some kind of re-boarding device; it’s required once the freeboard is over 0.5 m.</p>
    </div>
  )
}
