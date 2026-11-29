import { useId, type ReactNode } from 'react'
import { TopBoat, WindArrow } from './TopBoat'
import { CIRCLE_BOATS, SCENE, SHORT, STRIP, polar, sailAngle, sceneGeometry, turn, windName } from './windGeometry'
import { norm } from './sailing'
import { useTween } from '../lib/useTween'

/* Section I Parts D and E figures, drawn in the app's own style (TopBoat, WindArrow). */

const WINDWARD = '#17598f'
const LEEWARD = '#8a3f05'

/** A small "N" compass mark. */
function North({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="wf-north" aria-hidden="true">
      <path d="M0 -14 L6 6 L0 2 L-6 6 Z" fill="#0f3a5c" />
      <text y="22" textAnchor="middle">
        N
      </text>
    </g>
  )
}

/** The hull's two sides drawn in colour: windward (nearest the wind, top) and leeward (away from it, bottom). */
function SidedBoat({ x, y, scale }: { x: number; y: number; scale: number }) {
  const id = useId().replace(/:/g, '')
  const hull = 'M0 -32 C11 -20 13 6 9 28 Q0 31 -9 28 C-13 6 -11 -20 0 -32 Z'
  return (
    <g>
      <defs>
        <clipPath id={`${id}-w`}>
          <rect x={x - 80 * scale} y={y - 40 * scale} width={160 * scale} height={40 * scale} />
        </clipPath>
        <clipPath id={`${id}-l`}>
          <rect x={x - 80 * scale} y={y} width={160 * scale} height={40 * scale} />
        </clipPath>
      </defs>
      <TopBoat x={x} y={y} heading={90} scale={scale} />
      {(['w', 'l'] as const).map(k => (
        <g key={k} clipPath={`url(#${id}-${k})`}>
          <path d={hull} transform={`translate(${x} ${y}) rotate(90) scale(${scale})`} fill="none" stroke={k === 'w' ? WINDWARD : LEEWARD} strokeWidth={4 / scale} strokeLinejoin="round" />
        </g>
      ))}
    </g>
  )
}

/** Windward and leeward sides of a boat beam-on to the wind (Part D, slide 6). */
export function WindSidesFigure() {
  const b = { x: 230, y: 168 }
  return (
    <svg viewBox="0 0 460 300" className="wind-fig" role="img" aria-label="A boat seen from above, beam-on to a wind blowing from the top. The side nearest the wind, the windward side, is blue; the side away from it, the leeward side, is orange. Upwind (to weather) is towards the top, downwind (the lee) towards the bottom.">
      <rect width="460" height="300" rx="12" fill="#cfe6f3" />
      <WindArrow x={230} y={14} len={52} />
      <text x="244" y="84" className="wf-note">
        comes FROM here
      </text>
      <SidedBoat x={b.x} y={b.y} scale={2.2} />
      <g className="wf-label">
        <text x="230" y="122" textAnchor="middle" style={{ fill: WINDWARD }}>
          Windward side
        </text>
        <text x="230" y="230" textAnchor="middle" style={{ fill: LEEWARD }}>
          Leeward side
        </text>
      </g>
      <g className="wf-note">
        <text x="20" y="34">↑ upwind · to weather</text>
        <text x="20" y="284">↓ downwind · the lee</text>
      </g>
    </svg>
  )
}

/** The windward/leeway scene: heading vs course over ground, with the leeway angle (Part D, slide 9). */
export function WindScene({ labels = true, children, label }: { labels?: boolean; children?: ReactNode; label: string }) {
  const g = sceneGeometry()
  return (
    <svg viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} className="wind-fig" role="img" aria-label={label}>
      <rect width={SCENE.w} height={SCENE.h} rx="12" fill="#cfe6f3" />
      <North x={428} y={26} />
      <WindArrow x={24} y={10} len={46} />
      <line x1={g.bow.x} y1={g.bow.y} x2={g.headingEnd.x} y2={g.headingEnd.y} stroke="#0f3a5c" strokeWidth="2.5" strokeDasharray="7 6" />
      <line x1={g.bow.x} y1={g.bow.y} x2={g.cogEnd.x} y2={g.cogEnd.y} stroke="#b0157a" strokeWidth="3" />
      <path d={g.arc} fill="none" stroke="#0f3a5c" strokeWidth="1.6" />
      <SidedBoat x={SCENE.boat.x} y={SCENE.boat.y} scale={SCENE.scale} />
      {labels && (
        <g className="wf-label">
          <text x={g.headingEnd.x} y={g.headingEnd.y - 10} textAnchor="end">
            Heading (intended course)
          </text>
          <text x={g.cogEnd.x} y={g.cogEnd.y + 22} textAnchor="end" style={{ fill: '#b0157a' }}>
            Course over ground (actual track)
          </text>
          <text x={g.arcMid.x + 8} y={g.arcMid.y + 4} className="wf-small">
            Leeway
          </text>
          <text x={SCENE.boat.x} y={SCENE.boat.y - 36} textAnchor="middle" style={{ fill: WINDWARD }} className="wf-small">
            windward side
          </text>
          <text x={SCENE.boat.x} y={SCENE.boat.y + 48} textAnchor="middle" style={{ fill: LEEWARD }} className="wf-small">
            leeward side
          </text>
        </g>
      )}
      {children}
    </svg>
  )
}

export function LeewayFigure() {
  return <WindScene label="Wind from the north blowing on a boat heading east. A dashed line shows its heading, the course it intends to steer; a solid line angled a little downwind shows its course over ground, the track it actually makes. The angle between them is leeway." />
}

/** An arrow along a quadratic curve with a head at the end. */
function CurveArrow({ d, end, angle, colour }: { d: string; end: { x: number; y: number }; angle: number; colour: string }) {
  return (
    <g fill="none" stroke={colour} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
      <path d="M-7 -9 L0 0 L7 -9" transform={`translate(${end.x} ${end.y}) rotate(${angle + 180})`} />
    </g>
  )
}

/** One boat turning towards the wind (heading up) and away from it (bearing away) (Part D, slide 16). */
export function HeadUpBearAwayFigure() {
  return (
    <svg viewBox="0 0 520 300" className="wind-fig" role="img" aria-label="A boat on a beam reach with the wind from the top. One arrow curves up towards the wind: heading up, which can go as far as close-hauled. Another curves down away from the wind: bearing away, also called bearing off.">
      <rect width="520" height="300" rx="12" fill="#cfe6f3" />
      <WindArrow x={24} y={12} len={46} />
      <g opacity=".35">
        <TopBoat x={330} y={76} heading={47} scale={1.3} />
        <TopBoat x={330} y={224} heading={135} scale={1.3} />
      </g>
      <TopBoat x={160} y={150} heading={90} scale={1.8} />
      <CurveArrow d="M232 138 Q286 132 304 102" end={{ x: 304, y: 102 }} angle={330} colour={WINDWARD} />
      <CurveArrow d="M232 162 Q286 168 304 198" end={{ x: 304, y: 198 }} angle={210} colour={LEEWARD} />
      <g className="wf-label">
        <text x="372" y="66" style={{ fill: WINDWARD }}>
          Heading up
        </text>
        <text x="372" y="232" style={{ fill: LEEWARD }}>
          Bearing away
        </text>
      </g>
      <g className="wf-note">
        <text x="372" y="86">closer to the wind,</text>
        <text x="372" y="104">as far as close-hauled</text>
        <text x="372" y="252">away from the wind</text>
        <text x="372" y="270">(bearing off)</text>
      </g>
    </svg>
  )
}

const tackWord = (t: string) => (t === 'none' ? 'head to wind' : `${t} tack`)

/** The whole sailing circle: five points of sail on each tack and one boat in irons (Part E, slides 5, 9, 14). */
export function SailingCircleFigure() {
  const R = 118
  const L = 166
  const names = CIRCLE_BOATS.map(b => `${SHORT[b.point]}${b.tack === 'none' ? '' : ` on ${tackWord(b.tack)}`}`).join(', ')
  return (
    <svg viewBox="-260 -222 520 432" className="wind-fig circle-fig" role="img" aria-label={`The sailing circle with the wind from the top: ${names}. The no-go zone is about 45 degrees either side of the wind. Boats on the right are on port tack, on the left starboard tack.`}>
      <path d={`M0 0 L${polar(-45, 150).x} ${polar(-45, 150).y} A150 150 0 0 1 ${polar(45, 150).x} ${polar(45, 150).y} Z`} fill="#d2232a" opacity=".12" />
      <path d="M0 -150 A150 150 0 0 1 0 150 Z" fill="#d2232a" opacity=".04" />
      <path d="M0 -150 A150 150 0 0 0 0 150 Z" fill="#1f8a4c" opacity=".05" />
      <circle r="150" fill="none" stroke="#7fb3d5" />
      <circle r={R} fill="none" stroke="#7fb3d5" strokeDasharray="2 7" />
      <WindArrow x={-250} y={-214} len={44} />
      <text x="0" y="-158" textAnchor="middle" className="wf-note nogo">
        no-go zone
      </text>
      {CIRCLE_BOATS.map(b => {
        const p = polar(b.at, R)
        return <TopBoat key={`${b.point}${b.tack}`} x={p.x} y={p.y} heading={b.heading} scale={0.82} />
      })}
      <g className="wf-label circle-labels">
        {CIRCLE_BOATS.map(b => {
          const top = b.at === 0
          const bottom = Math.abs(180 - b.at) < 20
          const p = top ? { x: 0, y: -188 } : bottom ? { x: b.at < 180 ? 10 : -10, y: 172 } : polar(b.at, L)
          const anchor = top ? 'middle' : b.at < 180 ? 'start' : 'end'
          return (
            <text key={`${b.point}${b.tack}`} x={p.x} y={p.y + 5} textAnchor={anchor}>
              {SHORT[b.point]}
            </text>
          )
        })}
      </g>
      <g className="wf-label">
        <text x="-252" y="200" style={{ fill: '#176c3b' }} className="tack-cap">
          Starboard tack
        </text>
        <text x="252" y="200" textAnchor="end" style={{ fill: '#b5161d' }} className="tack-cap">
          Port tack
        </text>
      </g>
    </svg>
  )
}

/** Head to wind round to a run (wing on wing), sails eased point by point (Part E, slides 10–12, 21–22). */
export function PointsStrip() {
  return (
    <ol className="points-strip" aria-label="From head to wind to a run, bearing away on port tack">
      {STRIP.map(s => {
        const a = sailAngle(s.heading)
        return (
          <li key={s.point}>
            <svg viewBox="-60 -64 120 128" aria-hidden="true">
              <rect x="-60" y="-64" width="120" height="128" rx="10" fill="#cfe6f3" />
              <WindArrow x={-48} y={-58} len={22} />
              <TopBoat y={4} heading={s.heading} scale={1.05} wingOnWing={s.wingOnWing} />
            </svg>
            <p className="ps-name">{s.point === 'In irons (no-go zone)' ? 'In irons' : SHORT[s.point]}</p>
            <p className="ps-sail">{s.point === 'In irons (no-go zone)' ? 'sails flapping' : s.wingOnWing ? `main out ~${a}°, jib wing on wing` : `sails out ~${a}°`}</p>
          </li>
        )
      })}
    </ol>
  )
}

/** Quiz picture: a boat with a curved arrow turning it towards or away from the wind (from the top). */
export function TurnView({ heading, up, size = 260, play = false, reduce = false }: { heading: number; up: boolean; size?: number; /** swing the boat round to its new heading (the quiz's reveal, #379) */ play?: boolean; reduce?: boolean }) {
  const to = norm(turn(heading, 0, up ? 'up' : 'away', 35))
  const [shownHeading] = useTween([play ? to : heading], { ms: 1400, reduce, wrap: [0] })
  // a curved arrow from just ahead of the bow round towards the new heading
  const r = 92
  const a = polar(heading, r)
  const b = polar(to, r)
  const sweep = norm(to - heading) < 180 ? 1 : 0
  return (
    <svg viewBox="-130 -130 260 260" width={size} height={size} className="pos-view" role="img" aria-label={`A boat seen from above with the wind from the top, and an arrow turning its bow ${up ? 'towards' : 'away from'} the wind${play ? `: the boat swings round, ${up ? 'heading up' : 'bearing away'}` : ''}`}>
      <circle r="124" fill="#cfe6f3" />
      <WindArrow x={-108} y={-122} len={46} />
      <TopBoat heading={shownHeading} scale={2} />
      <path d={`M${a.x} ${a.y} A${r} ${r} 0 0 ${sweep} ${b.x} ${b.y}`} fill="none" stroke="#b0157a" strokeWidth="4" strokeLinecap="round" />
      <path d="M-8 -10 L0 0 L8 -10" transform={`translate(${b.x} ${b.y}) rotate(${to + (sweep ? 90 : -90) + 180})`} fill="none" stroke="#b0157a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Quiz picture: a compass rose with the wind blowing in from one of the eight points. */
export function WindFromView({ from, size = 240 }: { from: number; size?: number }) {
  const hand = polar(from, 106)
  const tail = polar(from, 30)
  return (
    <svg viewBox="-125 -125 250 250" width={size} height={size} className="pos-view wind-fig" role="img" aria-label={`A compass rose marked N, NE, E, SE, S, SW, W and NW, with an arrow starting at the ${windName(from).short} mark and pointing across to the ${windName((from + 180) % 360).short} mark`}>
      <circle r="120" fill="#cfe6f3" stroke="#7fb3d5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(b => {
        const p = polar(b, 100)
        return (
          <text key={b} x={p.x} y={p.y + 5} textAnchor="middle" className="wf-note">
            {windName(b).short}
          </text>
        )
      })}
      <line x1={polar(from, 82).x} y1={polar(from, 82).y} x2={tail.x} y2={tail.y} stroke="#0f3a5c" strokeWidth="5" strokeLinecap="round" />
      <path d="M-11 -10 L0 6 L11 -10" transform={`translate(${tail.x} ${tail.y}) rotate(${from})`} fill="none" stroke="#0f3a5c" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={hand.x * 0.77} cy={hand.y * 0.77} r="5" fill="#0f3a5c" />
    </svg>
  )
}
