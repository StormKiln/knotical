import type { RowScenario, VisualSpec } from './spec'
import { Buoy } from './Buoy'
import { ArcDiagram, NightView } from './NavLights'
import { RowView } from './RowView'
import { FleetView } from './FleetView'
import { ChartSymbol, Flag } from './ChartSymbol'
import { DockLines } from './DockLines'
import { KitIcon } from './SafetyKit'
import { TopBoat, WindArrow } from './TopBoat'
import { CurrentGraph, TideGraph } from './TideGraph'
import { ChannelChart } from './Channel'
import { HeelScene } from './HeelScene'
import { bestPlan, heelState, plan, type SailPlanId } from './heel'
import { LeeShoreChart } from './LeeShoreChart'
import { QUIZ_BOAT, compass, COMPASS_WORD } from './leeShore'
import { KnotPicture } from './KnotSteps'
import { EmergencyScene } from './EmergencyScene'
import { BodyView, PostureScene } from './Body'
import { BurningItem, FireTriangle, GasCutaway, RefuelScene } from './Fire'
import { CompassRose, LatScaleReading } from './ChartPieces'
import { LuffSection } from './LuffSection'
import { BearingWatch } from './BearingWatch'
import { ScopeRevealFigure, TideRevealFigure } from './TideScopeReveal'
import { NightWatch } from './NightWatch'
import { TurnView, WindFromView } from './WindFigures'
import { SpeedZoneQuizView } from './SpeedZone'
import { CloudPicture } from './CloudAtlas'
import { SquallScene } from './SquallScene'
import { LightCharBar } from './LightCharBar'
import { LampOnly, LampWatch } from './LampWatch'
import { HornFigure, HornSet } from './HornButton'
import { SQUALL_STAGES, squallMoment } from './squall'
import { RangeView } from './RangeView'
import { AnchorPicture } from './AnchorTypes'
import { AnchorageChart } from './AnchorageChart'
import { depthAt, spotById, swingRadius } from './anchorage'
import { TackGybeFrame } from './TackGybeFrame'
import { AnchorSeqFrame } from './AnchorFrameView'
import { avoidingAction } from './avoid'
import { useTween } from '../lib/useTween'
import { useReducedMotion } from '../lib/motion'
import { FleetArrows, PosOverlay, hasReveal, posRevealLabel, useSettled } from './AnswerReveal'
import { useGiven, useRevealed } from './reveal'
import { useMemo, useState, type ReactNode } from 'react'

export function PosView({ heading, size = 240, label = 'A sailboat seen from above with the wind from the top', children }: { heading: number; size?: number; label?: string; children?: ReactNode }) {
  return (
    <svg viewBox="-120 -120 240 240" width={size} height={size} className="pos-view" role="img" aria-label={label}>
      <circle r="112" fill="#cfe6f3" />
      <circle r="112" fill="none" stroke="#7fb3d5" strokeDasharray="2 6" />
      {children}
      <WindArrow x={-90} y={-108} len={50} />
      <TopBoat heading={heading} scale={2.2} />
    </svg>
  )
}

/**
 * A quiz picture. Once the question has been answered and its verdict is showing (the `Revealed` context) a picture that can
 * show the answer plays it once, with a Play again button; the rest are drawn as asked (#379).
 */
export function Visual({ spec }: { spec: VisualSpec }) {
  const answered = useRevealed()
  if (answered && hasReveal(spec)) return <RevealedVisual spec={spec} />
  return <Asked spec={spec} />
}

/** The answered picture, which replays when its button is pressed. */
function RevealedVisual({ spec }: { spec: VisualSpec }) {
  const [plays, setPlays] = useState(0)
  return (
    <div className="q-reveal">
      <Answer key={plays} spec={spec} />
      <button type="button" className="btn-ghost q-replay" onClick={() => setPlays(n => n + 1)}>
        Play again
      </button>
    </div>
  )
}

function Answer({ spec }: { spec: VisualSpec }) {
  const reduce = useReducedMotion()
  const settled = useSettled(reduce)
  switch (spec.type) {
    case 'row':
      return <RowReveal scenario={spec.scenario} avoid={spec.avoid!} />
    case 'fleet':
      return (
        <FleetView scenario={spec.scenario} focus={spec.focus} label={`Boats converging, with arrows from Boat ${spec.focus} to each boat it keeps clear of`}>
          <FleetArrows scenario={spec.scenario} focus={spec.focus!} reduce={reduce} />
        </FleetView>
      )
    case 'lights':
      return (
        <div className="q-lights-reveal">
          <NightView vessel={spec.vessel} aspect={spec.aspect} silhouette />
          <ArcDiagram vessel={spec.vessel} observer={spec.aspect} />
        </div>
      )
    case 'pos':
      return (
        <PosView heading={spec.heading} label={posRevealLabel(spec.heading)}>
          <PosOverlay heading={spec.heading} reduce={reduce} />
        </PosView>
      )
    case 'range':
      return <RangeView offset={settled ? 0 : spec.offset} night={spec.night} label={`Looking up a range from the helm${spec.night ? ' at night' : ''}: the boat steers back onto the line, and the rear mark ends directly above the front mark.`} />
    case 'channel':
      return <ChannelChart spec={spec.channel} revealed={settled} reduce={reduce} />
    case 'anchorage':
      return <AnchorageReveal spec={spec} reduce={reduce} />
    case 'telltales':
      return <LuffSection state={spec.state} attack={spec.state === 'windward' ? 2 : spec.state === 'leeward' ? 34 : 15} />
    case 'turn':
      return <TurnView heading={spec.heading} up={spec.up} play={settled} reduce={reduce} />
    case 'heel':
      return <HeelReveal kn={spec.kn} sail={spec.sail} settled={settled} reduce={reduce} />
    case 'tidegraph':
      return <TideRevealFigure reveal={spec.reveal!} />
    case 'scope':
      return <ScopeRevealFigure charted={spec.charted} rise={spec.rise} bow={spec.bow} ratio={spec.ratio} />
    default:
      return <Asked spec={spec} />
  }
}

/** The best spot with its swing circle, and the spot the student picked with its own, when it was another. */
function AnchorageReveal({ spec, reduce }: { spec: Extract<VisualSpec, { type: 'anchorage' }>; reduce: boolean }) {
  const given = useGiven()
  const k = spec.keyed!
  const at = spotById(k.spot).at
  const radius = swingRadius(depthAt(at), k)
  const letter = /Spot ([A-Z])\b/.exec(given ?? '')?.[1]
  const other = letter && letter !== k.spot && spec.letters.includes(letter) ? spotById(letter) : null
  const also = other ? { at: other.at, radius: swingRadius(depthAt(other.at), k) } : null
  return <AnchorageChart wind={spec.wind} letters={spec.letters} chosen={{ at, radius, letter: k.spot, ok: true }} also={also} label={`Chart of a cove with spots ${spec.letters.join(', ')}. The best spot, ${k.spot}, is shown with its swing circle, ${radius} feet, clear of every hazard.${other ? ` Your spot, ${other.id}, is shown with its own swing circle in red.` : ''}`} reduce={reduce} />
}

/**
 * The results review of a missed right-of-way question: the student's choice played beside the correct avoiding
 * action (stacked on a phone, side by side from 600px).
 */
export function RowCompare({ spec, picked }: { spec: Extract<VisualSpec, { type: 'row' }>; picked: 'A' | 'B' | 'both' }) {
  const avoid = spec.avoid!
  const mine = useMemo(() => avoidingAction({ ...avoid, answer: picked, scenario: spec.scenario }), [spec, avoid, picked])
  const right = useMemo(() => avoidingAction({ ...avoid, scenario: spec.scenario }), [spec, avoid])
  return (
    <div className="review-compare">
      <figure>
        <RowView scenario={spec.scenario} avoid={mine} label={`Your answer: ${picked === 'both' ? 'both boats alter to starboard' : `Boat ${picked} keeps clear`}`} />
        <figcaption>Your answer</figcaption>
      </figure>
      <figure>
        <RowView scenario={spec.scenario} avoid={right} />
        <figcaption>Correct</figcaption>
      </figure>
    </div>
  )
}

/** Two boats converging, playing the avoiding action. */
function RowReveal({ scenario, avoid }: { scenario: RowScenario; avoid: NonNullable<Extract<VisualSpec, { type: 'row' }>['avoid']> }) {
  const track = useMemo(() => avoidingAction({ ...avoid, scenario }), [scenario, avoid])
  return <RowView scenario={scenario} avoid={track} />
}

/** Heel and helm easing as sail is reduced to the plan that suits the wind. */
function HeelReveal({ kn, sail, settled, reduce }: { kn: number; sail: SailPlanId; settled: boolean; reduce: boolean }) {
  const to = bestPlan(kn)
  const now = heelState(kn, settled ? to : sail)
  const [heel, helm, leeway] = useTween([now.heel, now.helm, now.leeway], { ms: 1600, reduce })
  const id = settled ? to : sail
  return <HeelScene kn={kn} sail={id} heel={heel} helm={helm} leeway={leeway} label={`A boat close-hauled with ${plan(id).label.toLowerCase()}, seen from astern heeled ${Math.round(heel)} degrees, and from above with the tiller held ${Math.round(helm)} degrees to windward${settled ? '. Reducing sail has eased the heel and the helm' : ''}`} />
}

function Asked({ spec }: { spec: VisualSpec }) {
  switch (spec.type) {
    case 'buoy':
      return <Buoy kind={spec.buoy} num={spec.num} size={170} />
    case 'lights':
      return <NightView vessel={spec.vessel} aspect={spec.aspect} />
    case 'pos':
      return <PosView heading={spec.heading} />
    case 'tackgybe':
      return <TackGybeFrame mode={spec.mode} frame={spec.frame} />
    case 'anchorseq':
      return <AnchorSeqFrame phase={spec.phase} frame={spec.frame} />
    case 'row':
      return <RowView scenario={spec.scenario} />
    case 'fleet':
      return <FleetView scenario={spec.scenario} focus={spec.focus} />
    case 'symbol':
      return <ChartSymbol sym={spec.sym} size={130} />
    case 'lightchar':
      if (spec.watch) return <LampWatch char={spec.char} />
      if (spec.lampOnly) return <LampOnly char={spec.char} />
      return <LightCharBar char={spec.char} neutral className="light-rhythm-quiz" />
    case 'horn':
      return <HornFigure pattern={spec.pattern} mode={spec.mode} />
    case 'hornset':
      return <HornSet patterns={spec.patterns} />
    case 'flag':
      return <Flag flag={spec.flag} size={170} />
    case 'kit':
      return <KitIcon id={spec.id} size={150} title="An icon of one piece of safety equipment" />
    case 'docklines':
      return <DockLines highlight={spec.highlight} layout={spec.layout} />
    case 'tidegraph':
      if (spec.reveal) return null
      return <TideGraph time={spec.mark !== undefined ? +spec.mark : undefined} dst={spec.mark !== undefined} />
    case 'scope':
      return null
    case 'currentgraph':
      return <CurrentGraph />
    case 'channel':
      return <ChannelChart spec={spec.channel} />
    case 'range':
      return <RangeView offset={spec.offset} night={spec.night} />
    case 'heel': {
      const s = heelState(spec.kn, spec.sail)
      return <HeelScene kn={spec.kn} sail={spec.sail} heel={s.heel} helm={s.helm} leeway={s.leeway} label={`A boat close-hauled with ${plan(spec.sail).label.toLowerCase()}, seen from astern heeled ${Math.round(s.heel)} degrees, and from above with the tiller held ${Math.round(s.helm)} degrees to windward`} />
    }
    case 'leeshore':
      return <LeeShoreChart wind={spec.wind} boat={QUIZ_BOAT} showKinds={false} letters label={`Chart of a bay with shores A (north), B (east), C (south) and D (west), a boat in the middle, and the wind blowing from the ${COMPASS_WORD[compass(spec.wind)]}`} />
    case 'knot':
      return <KnotPicture id={spec.id} step={spec.step} />
    case 'emergency':
      return <EmergencyScene id={spec.id} size={280} />
    case 'body':
      return <BodyView marks={spec.marks} pack={spec.pack} />
    case 'posture':
      return <PostureScene posture={spec.posture} animate={false} wisps={0} />
    case 'firetriangle':
      return <FireTriangle blank={spec.blank} />
    case 'burning':
      return <BurningItem item={spec.item} />
    case 'gases':
      return <GasCutaway gas={spec.gas} label="Cutaway of a sailboat showing where a gas is collecting" />
    case 'refuel':
      return <RefuelScene step={spec.step} legacy />
    case 'compassrose':
      return <CompassRose variation={spec.variation} size={260} neutral />
    case 'latscale':
      return <LatScaleReading from={spec.from} to={spec.to} />
    case 'telltales':
      return <LuffSection state={spec.state} attack={spec.state === 'windward' ? 2 : spec.state === 'leeward' ? 34 : 15} still />
    case 'turn':
      return <TurnView heading={spec.heading} up={spec.up} />
    case 'windfrom':
      return <WindFromView from={spec.from} />
    case 'bearing':
      return <BearingWatch spec={spec} />
    case 'nightwatch':
      return <NightWatch vessel={spec.vessel} aspect={spec.aspect} to={spec.to} />
    case 'speedzone':
      return <SpeedZoneQuizView dist={spec.dist} kmh={spec.kmh} />
    case 'cloud':
      return <CloudPicture id={spec.cloud} />
    case 'anchor':
      return <AnchorPicture id={spec.id} size={170} />
    case 'anchorage': {
      const at = spec.circle ? spotById(spec.circle.spot).at : null
      const radius = spec.circle && at ? swingRadius(depthAt(at), spec.circle) : 0
      return <AnchorageChart wind={spec.wind} letters={spec.letters} chosen={spec.circle && at ? { at, radius, letter: spec.circle.spot } : null} label={`Chart of a cove open to the south, wind from the ${COMPASS_WORD[compass(spec.wind)]}, with soundings in feet, bottom letters, a wreck, a rock awash, a submarine cable and two anchored boats. Spots ${spec.letters.join(', ')} are marked.${spec.circle ? ` Spot ${spec.circle.spot} is shown with its swing circle, ${radius} feet.` : ''}`} />
    }
    case 'squall': {
      const m = squallMoment(spec.step)
      const st = SQUALL_STAGES[spec.step]
      return <SquallScene step={spec.step} rig="sail" heel={m.heel} still label={`A sailboat under full sail on open water, seen from astern. To the west: ${st.sign}`} />
    }
  }
}
