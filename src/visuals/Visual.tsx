import type { VisualSpec } from './spec'
import { Buoy } from './Buoy'
import { NightView } from './NavLights'
import { RowView } from './RowView'
import { FleetView } from './FleetView'
import { ChartSymbol, Flag } from './ChartSymbol'
import { DockLines } from './DockLines'
import { TopBoat, WindArrow } from './TopBoat'
import { CurrentGraph, TideGraph } from './TideGraph'
import { ChannelChart } from './Channel'
import { HeelScene } from './HeelScene'
import { heelState, plan } from './heel'
import { LeeShoreChart } from './LeeShoreChart'
import { QUIZ_BOAT, compass, COMPASS_WORD } from './leeShore'
import { KnotPicture } from './KnotSteps'
import { EmergencyScene } from './EmergencyScene'
import { BodyView, PostureScene } from './Body'
import { BurningItem, FireTriangle, GasCutaway, RefuelScene } from './Fire'
import { CompassRose, LatScaleReading } from './ChartPieces'
import { LuffSection } from './LuffSection'
import { BearingWatch } from './BearingWatch'
import { NightWatch } from './NightWatch'
import { TurnView, WindFromView } from './WindFigures'
import { SpeedZoneQuizView } from './SpeedZone'
import { CloudPicture } from './CloudAtlas'
import { SquallScene } from './SquallScene'
import { LightCharBar } from './LightCharBar'
import { LampOnly, LampWatch } from './LampWatch'
import { HornFigure } from './HornButton'
import { SQUALL_STAGES, squallMoment } from './squall'
import { RangeView } from './RangeView'
import { AnchorPicture } from './AnchorTypes'
import { AnchorageChart } from './AnchorageChart'
import { depthAt, spotById, swingRadius } from './anchorage'

export function PosView({ heading, size = 240 }: { heading: number; size?: number }) {
  return (
    <svg viewBox="-120 -120 240 240" width={size} height={size} className="pos-view" role="img" aria-label="A sailboat seen from above with the wind from the top">
      <circle r="112" fill="#cfe6f3" />
      <circle r="112" fill="none" stroke="#7fb3d5" strokeDasharray="2 6" />
      <WindArrow x={-90} y={-108} len={50} />
      <TopBoat heading={heading} scale={2.2} />
    </svg>
  )
}

export function Visual({ spec }: { spec: VisualSpec }) {
  switch (spec.type) {
    case 'buoy':
      return <Buoy kind={spec.buoy} num={spec.num} size={170} />
    case 'lights':
      return <NightView vessel={spec.vessel} aspect={spec.aspect} />
    case 'pos':
      return <PosView heading={spec.heading} />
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
    case 'flag':
      return <Flag flag={spec.flag} size={170} />
    case 'docklines':
      return <DockLines highlight={spec.highlight} layout={spec.layout} />
    case 'tidegraph':
      return <TideGraph time={spec.mark !== undefined ? +spec.mark : undefined} dst={spec.mark !== undefined} />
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
