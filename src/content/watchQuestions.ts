import type { Question } from '../quiz/types'
import { mc } from '../quiz/helpers'
import { between, coin, pick } from '../lib/random'
import type { LightVessel } from '../visuals/spec'
import { seenFrom } from '../visuals/NavLights'
import { changes, lampName } from '../visuals/nightScene'
import { bearingTrend, type WatchSpec } from '../visuals/bearingScene'

/* ---------- Rule 7 by eye (#386) ---------- */

const STEADY = 'Risk of collision: its bearing is steady as the range closes'
const AHEAD = 'Its bearing is drawing ahead, so it should cross ahead of you'
const AFT = 'Its bearing is drawing aft, so it should pass astern of you'
const UNSURE = 'You can’t tell until it is closer'

const SAFE = ' Even so, Rule 7(d)(ii): a changing bearing does not rule out risk with a very large vessel, a tow, or at close range, and if there is any doubt, risk is deemed to exist (Collision Regulations, Rule 7(a)).'

const watchSpec = (drift: number): WatchSpec => ({ side: coin() ? 'starboard' : 'port', start: between(36, 58), drift })

/**
 * "Watch B for a few seconds": half the draws keep a steady bearing while the range closes, the rest draw ahead or
 * aft. The student has to judge the bearing, which the older items state in the prompt.
 */
export const bearingWatchQ = (): Question => {
  const drift = pick([0, 0, -8, 8, 0])
  const spec = watchSpec(drift)
  const trend = bearingTrend(spec)
  const right = { steady: STEADY, ahead: AHEAD, aft: AFT }[trend]
  const wrong = [STEADY, AHEAD, AFT].filter(o => o !== right)
  return {
    ...mc(
      'You are at the helm of Boat A. Watch Boat B for a few seconds. What does its bearing tell you?',
      right,
      [...wrong, UNSURE],
      trend === 'steady'
        ? 'Rule 7(d)(i): if the compass bearing of an approaching vessel does not appreciably change, risk of collision is deemed to exist. The bearing lines from A to B stay parallel (B stays lined up against the same spot) while the range shrinks.'
        : `The bearing lines from A to B swing ${trend === 'ahead' ? 'towards your bow' : 'towards your stern'}: B is drawing ${trend}, so it should pass ${trend === 'ahead' ? 'ahead of' : 'astern of'} you.${SAFE}`,
      { type: 'bearing', ...spec },
    ),
    key: 'rule7-watch-bearing',
  }
}

const GIVE = 'Give way: alter to starboard in good time and pass astern of B'
const GIVE_PORT = 'Give way: alter to port and cross ahead of B'
const STAND = 'Stand on: hold your course and speed, and keep watching B'

/**
 * The two-step version: the bearing is steady (risk exists), both boats are power-driven and crossing, so who acts
 * depends on which side B is on (Rules 7, 15, 16 and 17).
 */
export const bearingActQ = (): Question => {
  const spec = watchSpec(0)
  const giveWay = spec.side === 'starboard'
  const right = giveWay ? GIVE : STAND
  const wrong = giveWay ? [STAND, GIVE_PORT, 'Stand on: speed up and pass ahead of B'] : [GIVE, GIVE_PORT, 'Stand on: alter to port to open the distance']
  return {
    ...mc(
      `Boats A and B are both power-driven, and you are at the helm of A. Watch B for a few seconds. Are you the give-way or the stand-on vessel, and what do you do?`,
      right,
      wrong,
      giveWay
        ? 'B is on your starboard bow and its bearing is steady, so there is risk of collision (Collision Regulations, Rule 7(d)(i)). Two power-driven vessels crossing: the one that has the other on her starboard side keeps out of the way (Collision Regulations, Rule 15) and takes early, substantial action (Collision Regulations, Rule 16), avoiding crossing ahead of the other. Turn to starboard and pass astern.'
        : 'B is on your port bow and its bearing is steady, so there is risk of collision (Collision Regulations, Rule 7(d)(i)). B has you on its starboard side, so B keeps out of the way (Collision Regulations, Rule 15). You are the stand-on vessel: keep your course and speed (Collision Regulations, Rule 17(a)(i)), and watch B in case it does not act.',
      { type: 'bearing', ...spec },
    ),
    key: 'rule7-watch-act',
  }
}

/* ---------- night watch (#388) ---------- */

type Dir = 'port' | 'starboard'
/** A turn seen from a boat at anchor: the vessel's aspect to you goes up when it turns to port, down when it turns to starboard. */
const TURNS: { from: () => number; to: () => number; dir: Dir; now: string }[] = [
  { from: () => 0, to: () => between(70, 100), dir: 'port', now: 'now crossing from your left to your right' },
  { from: () => 0, to: () => between(260, 290), dir: 'starboard', now: 'now crossing from your right to your left' },
  { from: () => between(70, 100), to: () => 0, dir: 'starboard', now: 'now heading straight at you' },
  { from: () => between(260, 290), to: () => 0, dir: 'port', now: 'now heading straight at you' },
  { from: () => between(70, 100), to: () => between(150, 210), dir: 'port', now: 'now heading away from you' },
  { from: () => between(260, 290), to: () => between(150, 210), dir: 'starboard', now: 'now heading away from you' },
  { from: () => between(150, 210), to: () => between(70, 100), dir: 'starboard', now: 'now crossing from your left to your right' },
  { from: () => between(150, 210), to: () => between(260, 290), dir: 'port', now: 'now crossing from your right to your left' },
]
const TURN_VESSELS: LightVessel[] = ['sail', 'power', 'tricolour']
const other = (d: Dir): Dir => (d === 'port' ? 'starboard' : 'port')
const turnWhy = (v: LightVessel, from: number, to: number) => {
  const sees = (a: number) => (a === 0 ? 'both sidelights' : a < 120 ? 'its green (starboard) side' : a > 240 ? 'its red (port) side' : 'its sternlight')
  return `You went from seeing ${sees(from)} to ${sees(to)}. Green is visible only from the vessel’s starboard side and red only from its port side (each sidelight shows 112.5° from dead ahead, Rule 21), and both only dead ahead. ${v === 'power' ? 'The white masthead light shows only over the bow arc (225°, Rule 21(a)), so it is lit whenever you can see its bow side, and the vessel is power-driven the whole time (Collision Regulations, Rule 23). ' : v === 'tricolour' ? 'The tricolour shows the same arcs from the top of the mast (Collision Regulations, Rule 25(b)). ' : ''}Its aspect to you is growing when it turns to port and shrinking when it turns to starboard, so this vessel has turned to`
}

/** "Watch the lights for a few seconds. What did the vessel do?": the aspect changes smoothly and the visible lamps change with it. */
export const nightTurnQ = (): Question => {
  const vessel = pick(TURN_VESSELS)
  let t = pick(TURNS)
  let from = t.from()
  let to = t.to()
  for (let i = 0; i < 20 && !changes(vessel, from, { aspect: to }); i++) {
    t = pick(TURNS)
    from = t.from()
    to = t.to()
  }
  const right = `Turned to ${t.dir}: ${t.now}`
  const wrongs = [`Turned to ${other(t.dir)}: ${t.now}`, `Turned to ${t.dir}: ${pick(TURNS.filter(x => x.now !== t.now)).now}`, 'Held its course, and started its engine']
  return {
    ...mc('You are at anchor, watching a vessel some way off. Watch its lights for a few seconds. What did the vessel do?', right, wrongs, `${turnWhy(vessel, from, to)} ${t.dir}, ${t.now.replace('now ', 'and is now ')}.`, { type: 'nightwatch', vessel, aspect: from, to: { aspect: to } }),
    key: 'night-turn',
  }
}

interface Switch {
  from: LightVessel
  to: LightVessel
  group: 'engine on' | 'engine off' | 'anchored' | 'rearranged'
  did: string
  /** the rule that makes the change mean this; what was seen is added from the aspect (see switchWhy) */
  rule: string
}
export const SWITCHES: Switch[] = [
  { from: 'sail', to: 'power', group: 'engine on', did: 'It started its engine: it is now a power-driven vessel', rule: 'A sailing vessel shows only sidelights and a sternlight (Collision Regulations, Rule 25); once the engine is in use it is a power-driven vessel (Collision Regulations, Rule 3(c)) and shows the masthead light as well (Collision Regulations, Rule 23).' },
  { from: 'tricolour', to: 'power', group: 'engine on', did: 'It started its engine: it is now a power-driven vessel', rule: 'The tricolour is for sailing only (Collision Regulations, Rule 25(b)); once the engine is in use the vessel is power-driven and shows the Rule 23 lights: masthead light, sidelights and sternlight.' },
  { from: 'redgreen', to: 'power', group: 'engine on', did: 'It started its engine: it is now a power-driven vessel', rule: 'Red over green says “I am sailing” (Collision Regulations, Rule 25(c)); once the engine is in use the vessel is power-driven (Collision Regulations, Rule 3(c)) and shows the masthead light (Collision Regulations, Rule 23).' },
  { from: 'power', to: 'sail', group: 'engine off', did: 'It stopped its engine and is now under sail alone', rule: 'With the engine no longer in use it is a sailing vessel (Collision Regulations, Rule 3(c)), which shows no masthead light (Collision Regulations, Rule 25).' },
  { from: 'power', to: 'anchor', group: 'anchored', did: 'It stopped and anchored', rule: 'A vessel at anchor shows an all-round white light where it can best be seen (Collision Regulations, Rule 30), instead of its running lights.' },
  { from: 'sail', to: 'tricolour', group: 'rearranged', did: 'It switched its sailing lights to the masthead tricolour', rule: 'A sailing vessel under 20 m may combine its sidelights and sternlight in one tricolour at the masthead (Collision Regulations, Rule 25(b)): a different arrangement of the same arcs, not a change from sail to power.' },
]

/** What an observer at `aspect` sees of a vessel, as a map from lamp key to its name. */
const visibleLamps = (v: LightVessel, aspect: number) => new Map(seenFrom(v, aspect).map(l => [`${l.id}@${l.h}`, lampName(v, l)]))

/** The lamps that went out and the lamps that came on, as the observer at `aspect` sees them. */
export function visibleChange(s: Pick<Switch, 'from' | 'to'>, aspect: number) {
  const before = visibleLamps(s.from, aspect)
  const after = visibleLamps(s.to, aspect)
  return {
    gone: [...before].filter(([k]) => !after.has(k)),
    came: [...after].filter(([k]) => !before.has(k)),
    key: `${[...before.keys()].sort().join('|')}>${[...after.keys()].sort().join('|')}`,
  }
}

/**
 * Can this change be asked about from `aspect`? Something visible must change, the cue the keyed answer rests on must
 * be on view (the masthead light for an engine start or stop), and no other switch may look exactly the same, so no
 * wrong option can also be true of what was seen.
 */
export function switchAskable(s: Switch, aspect: number): boolean {
  const c = visibleChange(s, aspect)
  if (!c.gone.length && !c.came.length) return false
  if ((s.group === 'engine on' || s.group === 'engine off') && ![...c.gone, ...c.came].some(([k]) => k.startsWith('masthead@'))) return false
  return SWITCHES.every(o => o === s || visibleChange(o, aspect).key !== c.key)
}

const list = (xs: string[]) => (xs.length < 2 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
/** The explanation, from what was actually visible: what went out, what came on, then the rule. */
export function switchWhy(s: Switch, aspect: number): string {
  const c = visibleChange(s, aspect)
  const parts = [c.gone.length ? `the ${list(c.gone.map(g => g[1]))} went out` : '', c.came.length ? `the ${list(c.came.map(g => g[1]))} came on` : ''].filter(Boolean)
  return `From where you are, ${parts.join(' and ')}. ${s.rule}`
}

/** "The lights change. What changed aboard?": the vessel keeps its heading and its lights are switched. */
export const nightSwitchQ = (): Question => {
  let s = pick(SWITCHES)
  let aspect = 60
  for (let i = 0; i < 200; i++) {
    s = pick(SWITCHES)
    aspect = pick([0, between(10, 105), between(255, 350), between(0, 359)])
    if (switchAskable(s, aspect)) break
  }
  // each wrong answer comes from a different group, and none looks the same as the right one (switchAskable)
  const groups = [...new Set(SWITCHES.map(x => x.group))].filter(g => g !== s.group)
  const picked = groups.map(g => pick(SWITCHES.filter(x => x.group === g)))
  return {
    ...mc('You are watching a vessel at night. It holds the same heading, but its lights change. What changed aboard?', s.did, picked.map(x => x.did), switchWhy(s, aspect), { type: 'nightwatch', vessel: s.from, aspect, to: { vessel: s.to } }),
    key: 'night-switch',
  }
}

/** For the quiz banks: the lights items. */
export const nightWatchItems = [nightTurnQ, nightSwitchQ]
