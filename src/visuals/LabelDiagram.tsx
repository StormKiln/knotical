import type { CSSProperties } from 'react'
import type { Label, LabelPin } from '../quiz/types'
import { BoatProfile } from './BoatProfile'
import { DeckPlan } from './DeckPlan'
import { RigFront } from './RigFront'
import { ChartSymbol } from './ChartSymbol'
import type { ChartSym } from './spec'
import { TopBoat, WindArrow } from './TopBoat'
import { DockLines } from './DockLines'
import { BODY_BOUNDS, BODY_TOP, PIN_LIFT, PIN_R } from './labelPins'
import { SailDiagram } from './SailDiagrams'
import { SAIL_DIAGRAMS } from './sailGeometry'
import { WindScene } from './WindFigures'
import { FlareIcon, KitIcon, type KitId } from './SafetyKit'
import { AnchorPicture } from './AnchorTypes'
import { PfdIcon } from './PfdTypes'
import type { AnchorId } from '../content/terms'
import { CapacityPlate } from './CapacityPlate'
import { LightsLabelFigure } from './NavLights'
import { BodyFigure } from './Body'
import { SkyScene } from './CloudAtlas'

/** How a pin looks: waiting, answered, being filled in now, or (after checking) right or wrong. `done` is answered with the verdict hidden. */
export type PinState = 'idle' | 'filled' | 'active' | 'right' | 'wrong' | 'done'

interface Props {
  q: Label
  states: readonly PinState[]
  /** the pin being filled in now, if any */
  active?: number | null
  /** a pointer tap on a pin; the lists below the diagram are the keyboard route */
  onPick?: (i: number) => void
}

const STATE_WORD: Record<PinState, string> = { idle: 'empty', filled: 'filled in', active: 'selected', right: 'right', wrong: 'wrong', done: 'answered' }

/** What a screen reader hears for the whole picture; the numbered list beside it is the way in. */
export const diagramName = (q: Label) => {
  const what = { boat: 'a sailboat', sail: 'the sails of a sailboat', rig: 'the rig of a sailboat', symbols: 'chart symbols', points: 'boats on different points of sail', directions: 'a boat seen from above with positions around it', dock: 'a boat lying alongside a dock with its lines and fenders', wind: 'a boat beam-on to the wind, with its heading and its course over ground', deck: 'a sailboat’s deck seen from above', rigfront: 'a sailboat’s rig seen from ahead', sailplan: SAIL_DIAGRAMS.sailplan.title, furler: SAIL_DIAGRAMS.furler.title, sheetlead: SAIL_DIAGRAMS.sheetlead.title, reef: SAIL_DIAGRAMS.reef.title, sailparts: SAIL_DIAGRAMS.sailparts.title, kit: 'pictures of the required safety equipment for a 6–9 m sailboat', flares: 'drawings of the approved flare types', anchors: 'drawings of anchors of different types', pfds: 'drawings of a lifejacket, a PFD and an inflatable PFD', plate: 'a boat’s capacity plate and compliance notice, with the hull serial number on the transom below', notice: 'a larger sailboat’s stand-alone compliance notice (the course’s conformity label), with the hull serial number on the transom below', lights: 'a power-driven vessel seen from above with the coloured arcs of its four navigation lights', body: 'a person seen from the front', sky: 'a sky with clouds drawn at their heights, and lines at about 2000 metres (6500 feet) and 7000 metres (23,000 feet)' }[q.diagram]
  return `Diagram of ${what} with ${q.pins.length} numbered pins. Name each one in the list below.`
}

/** The picture on one tile of a tile-sheet diagram. */
function tileIcon(diagram: Label['diagram'], id: string) {
  if (diagram === 'kit') return <KitIcon id={id as KitId} size={88} />
  if (diagram === 'flares') return <FlareIcon type={id as 'A' | 'B' | 'C' | 'D'} size={88} />
  if (diagram === 'anchors') return <AnchorPicture id={id as AnchorId} label="" size={88} />
  if (diagram === 'pfds') return <PfdIcon id={id as 'lifejacket' | 'pfd' | 'inflatable'} size={88} />
  return <ChartSymbol sym={id as ChartSym} size={88} />
}

/** A map-pin: the tip touches the thing named, the numbered head hangs clear of it. */
function Pin({ n, x, y, dir, state, delay, onPick }: { n: number; x: number; y: number; dir: 1 | -1; state: PinState; delay: number; onPick?: () => void }) {
  const cy = dir * PIN_LIFT
  // the tail runs from the tip to the head's tangent points (x = ±16.8, y = -19.8 on a head of radius 22 centred 34 up)
  const shape = `M0 0 L-16.8 -19.8 A${PIN_R} ${PIN_R} 0 1 1 16.8 -19.8 Z`
  return (
    <g className={`lp lp-${state}${dir === 1 ? ' lp-down' : ''}`} transform={`translate(${x} ${y})`} style={{ '--d': `${delay}ms` } as CSSProperties} onClick={onPick} aria-hidden="true">
      <circle className="lp-hit" cx="0" cy={cy} r={PIN_R + 8} />
      <g className="lp-body">
        <g transform={dir === 1 ? 'scale(1 -1)' : undefined}>
          <path className="lp-shape" d={shape} />
        </g>
        <circle className="lp-tip" r="3.2" />
        <text className="lp-n" x="0" y={cy} dy="0.36em" textAnchor="middle">
          {n}
        </text>
        {(state === 'right' || state === 'wrong') && (
          <g className="lp-badge" transform={`translate(15 ${cy - 16})`}>
            <circle r="9.5" />
            <path d={state === 'right' ? 'M-4.2 0.4 L-1.2 3.4 L4.4 -3' : 'M-3.6 -3.6 L3.6 3.6 M3.6 -3.6 L-3.6 3.6'} />
          </g>
        )}
      </g>
    </g>
  )
}

/** Where each boat of the points-of-sail diagram sits: on a ring round the middle, bow pointing outwards along its heading. */
export const RING = 98
export function pointsLayout(pin: LabelPin) {
  const h = ((pin.heading ?? 0) * Math.PI) / 180
  const u = { x: Math.sin(h), y: -Math.cos(h) }
  const boat = { x: u.x * RING, y: u.y * RING }
  const tip = { x: boat.x + u.x * 36, y: boat.y + u.y * 36 }
  return { boat, tip, dir: (u.y <= 0.05 ? -1 : 1) as 1 | -1 }
}

export function LabelDiagram({ q, states, active, onPick }: Props) {
  const state = (i: number): PinState => (active === i && (states[i] === 'idle' || states[i] === 'filled') ? 'active' : (states[i] ?? 'idle'))

  if (q.diagram === 'symbols' || q.diagram === 'kit' || q.diagram === 'flares' || q.diagram === 'anchors' || q.diagram === 'pfds') {
    return (
      <div className={`label-symbols${q.diagram === 'symbols' ? '' : ' label-kit'}`} role="img" aria-label={diagramName(q)}>
        {q.pins.map((p, i) => {
          const s = state(i)
          return (
            <div key={p.id} className={`lsym lp-${s}`} style={{ '--d': `${i * 45}ms` } as CSSProperties} onClick={() => onPick?.(i)} aria-hidden="true">
              <span className="lsym-n">{i + 1}</span>
              {tileIcon(q.diagram, p.id)}
              {(s === 'right' || s === 'wrong') && <span className="lsym-badge">{s === 'right' ? '✓' : '✕'}</span>}
            </div>
          )
        })}
      </div>
    )
  }

  if (q.diagram === 'sailplan' || q.diagram === 'furler' || q.diagram === 'sheetlead' || q.diagram === 'reef' || q.diagram === 'sailparts') {
    return (
      <SailDiagram id={q.diagram} label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 55} onPick={() => onPick?.(i)} />
        ))}
      </SailDiagram>
    )
  }

  if (q.diagram === 'lights') {
    return (
      <LightsLabelFigure label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </LightsLabelFigure>
    )
  }

  if (q.diagram === 'plate') {
    return (
      <CapacityPlate label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </CapacityPlate>
    )
  }

  if (q.diagram === 'notice') {
    return (
      <CapacityPlate kind="notice" blank label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </CapacityPlate>
    )
  }

  if (q.diagram === 'sky') {
    return (
      <SkyScene label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </SkyScene>
    )
  }

  if (q.diagram === 'body') {
    // The body figure keeps its own drawing; the pins sit on a stage of the same box laid over it (see bodyToStage).
    return (
      <div className="label-body" role="img" aria-label={diagramName(q)}>
        <div className="label-body-fig" style={{ top: `${(BODY_TOP / BODY_BOUNDS.y1) * 100}%` }} aria-hidden="true">
          <BodyFigure label="" />
        </div>
        <svg className="label-body-pins" viewBox={`0 0 ${BODY_BOUNDS.x1} ${BODY_BOUNDS.y1}`} aria-hidden="true">
          {q.pins.map((p, i) => (
            <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
          ))}
        </svg>
      </div>
    )
  }

  if (q.diagram === 'wind') {
    return (
      <WindScene labels={false} label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </WindScene>
    )
  }

  if (q.diagram === 'dock') {
    return (
      <DockLines layout="alongside" label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </DockLines>
    )
  }

  if (q.diagram === 'directions') {
    return (
      <svg viewBox="-200 -230 400 460" className="label-directions" role="img" aria-label={diagramName(q)}>
        <rect x="-200" y="-230" width="400" height="460" rx="14" fill="#cfe6f3" opacity=".75" />
        <path d="M0 -150 V-110 M0 110 V150 M60 0 H120 M-60 0 H-120" stroke="#0f3a5c" strokeWidth="1.5" strokeDasharray="4 5" opacity=".5" />
        <TopBoat x={0} y={0} heading={0} scale={3} showSails={false} />
        <text x="-186" y="-206" className="ldir-bow">
          Bow ↑ (seen from above)
        </text>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        ))}
      </svg>
    )
  }

  if (q.diagram === 'deck' || q.diagram === 'rigfront') {
    const View = q.diagram === 'deck' ? DeckPlan : RigFront
    return (
      <View show={NONE} label={diagramName(q)}>
        {q.pins.map((p, i) => (
          <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 55} onPick={() => onPick?.(i)} />
        ))}
      </View>
    )
  }

  if (q.diagram === 'points') {
    return (
      <svg viewBox="-190 -190 380 385" className="label-points" role="img" aria-label={diagramName(q)}>
        <circle r="150" fill="#cfe6f3" opacity=".55" />
        <circle r={RING} fill="none" stroke="#7fb3d5" strokeDasharray="2 7" />
        <WindArrow x={-172} y={-178} len={40} />
        {q.pins.map(p => {
          const { boat } = pointsLayout(p)
          return <TopBoat key={p.id} x={boat.x} y={boat.y} heading={p.heading ?? 0} scale={0.95} />
        })}
        {q.pins.map((p, i) => {
          const { tip, dir } = pointsLayout(p)
          return <Pin key={p.id} n={i + 1} x={tip.x} y={tip.y} dir={dir} state={state(i)} delay={i * 60} onPick={() => onPick?.(i)} />
        })}
      </svg>
    )
  }

  return (
    <BoatProfile show={NONE} label={diagramName(q)}>
      {q.pins.map((p, i) => (
        <Pin key={p.id} n={i + 1} x={p.x ?? 0} y={p.y ?? 0} dir={p.dir ?? -1} state={state(i)} delay={i * 55} onPick={() => onPick?.(i)} />
      ))}
    </BoatProfile>
  )
}

const NONE: ReadonlySet<string> = new Set()

/** The word for a pin's state, for the text that sits beside the picture. */
export const pinStateWord = (s: PinState) => STATE_WORD[s]
