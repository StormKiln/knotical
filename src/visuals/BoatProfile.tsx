import { useRef, type MouseEvent, type ReactNode } from 'react'
import { PARTS, nearestPart } from '../content/parts'

interface Props {
  active?: string | null
  onPick?: (id: string) => void
  /** show hotspots without names (quiz mode) */
  anonymous?: boolean
  reveal?: { correct: string; picked?: string | null }
  /** only draw hotspots for these part ids (the active one is always drawn); default is all */
  show?: ReadonlySet<string>
  /** drawn on top of the diagram, in its coordinates (the label-the-diagram pins) */
  children?: ReactNode
  /** replaces the default accessible name */
  label?: string
}

const INK = '#1c2733'

/** Side view of a small cruising sloop with tappable hotspots. */
export function BoatProfile({ active, onPick, anonymous, reveal, show, children, label }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const drawn = PARTS.filter(p => !show || show.has(p.id) || p.id === active)
  /** Tap areas overlap where dots are close: a pointer click picks the nearest dot, not the area on top. */
  const pickAt = (e: MouseEvent, own: string) => {
    const el = svg.current
    const m = el?.getScreenCTM?.()
    // keyboard/assistive-technology clicks have no position; they act on the focused spot
    if (!el || !m || e.detail === 0) return onPick?.(own)
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const u = pt.matrixTransform(m.inverse())
    onPick?.((nearestPart(drawn, u.x, u.y) ?? { id: own }).id)
  }
  return (
    <svg ref={svg} viewBox="80 20 680 590" className="boat-profile" role="group" aria-label={label ?? (anonymous ? 'Diagram of a sailboat. Use the list above to choose your answer.' : 'Diagram of a sailboat')}>
      <defs>
        <linearGradient id="sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#cfe6f3" />
          <stop offset="1" stopColor="#7fb3d5" />
        </linearGradient>
        <linearGradient id="sailfill" x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef3f6" />
        </linearGradient>
      </defs>

      {/* underwater */}
      <rect x="80" y="470" width="680" height="140" fill="url(#sea)" opacity=".7" />

      {/* rig behind sails: backstay, and the slack topping lift (dashed) sagging aft of the leech */}
      <line x1="441" y1="46" x2="142" y2="430" stroke={INK} strokeWidth="1.6" />
      <path d="M443 44 Q240 150 212 357" fill="none" stroke={INK} strokeWidth="1" strokeDasharray="4 3" />

      {/* mainsail: head (436,58), clew (232,349), tack (436,345); the leech stays clear of the backstay */}
      <path d="M436 58 Q360 205 232 349 L436 345 Z" fill="url(#sailfill)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      {[0.25, 0.5, 0.72].map((t, i) => {
        const x = (1 - t) ** 2 * 436 + 2 * (1 - t) * t * 360 + t * t * 232
        const y = (1 - t) ** 2 * 58 + 2 * (1 - t) * t * 205 + t * t * 349
        return <line key={i} x1={x} y1={y} x2={x + 34} y2={y} stroke="#8b98a5" strokeWidth="3" strokeLinecap="round" />
      })}
      {/* reef points and the reefing cringles on leech and luff */}
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={286 + i * 16.5} cy={308} r="1.8" fill={INK} />
      ))}
      <circle cx="267" cy="308" r="4" fill="none" stroke={INK} strokeWidth="1.6" />
      <circle cx="436" cy="308" r="4" fill="none" stroke={INK} strokeWidth="1.6" />

      {/* genoa: its clew reaches back past the mast */}
      <path d="M460 75 L688 402 L425 390 Z" fill="url(#sailfill)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      {Array.from({ length: 8 }, (_, i) => {
        const y = 100 + i * 38
        const x = 441 + ((y - 48) / 362) * 259
        return <circle key={i} cx={x} cy={y} r="2.3" fill={INK} />
      })}
      <path d="M556 226 l-12 4" stroke="#d2232a" strokeWidth="2" strokeLinecap="round" />
      <path d="M556 232 l-12 3" stroke="#1f8a4c" strokeWidth="2" strokeLinecap="round" />

      {/* forestay, mast, shrouds, halyard */}
      <line x1="441" y1="48" x2="700" y2="410" stroke={INK} strokeWidth="1.6" />
      <rect x="436.5" y="40" width="7" height="356" fill="#8b98a5" stroke={INK} strokeWidth="1.2" />
      <line x1="447" y1="52" x2="447" y2="388" stroke="#b0157a" strokeWidth="1.2" opacity=".8" />
      <polyline points="442,62 472,221 455,420" fill="none" stroke={INK} strokeWidth="1.4" />
      <line x1="440" y1="221" x2="474" y2="221" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <rect x="452" y="388" width="8" height="16" rx="2" fill="#8b98a5" stroke={INK} strokeWidth="1" />
      <rect x="452.5" y="412" width="7" height="24" rx="1.5" fill="#5f6f7d" stroke={INK} strokeWidth="1" />
      <rect x="440" y="60" width="6" height="8" fill={INK} />
      {/* shroud telltales: a pair of yarns (port and starboard shrouds) streaming aft */}
      <path d="M465 309 q-5 -3 -9 1 t-9 1" fill="none" stroke="#d2232a" strokeWidth="2" strokeLinecap="round" />
      <path d="M464 322 q-5 -3 -9 1 t-9 1" fill="none" stroke="#1f8a4c" strokeWidth="2" strokeLinecap="round" />

      {/* boom, gooseneck, vang, outhaul, mainsheet */}
      <line x1="438" y1="350" x2="212" y2="357" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle cx="438" cy="350" r="4.5" fill="#fff" stroke={INK} strokeWidth="2" />
      <line x1="380" y1="353" x2="438" y2="392" stroke={INK} strokeWidth="2.4" />
      <line x1="232" y1="349" x2="210" y2="354" stroke="#b0157a" strokeWidth="2" />
      <polyline points="250,357 252,394 256,430" fill="none" stroke="#b0157a" strokeWidth="1.6" />

      {/* hull */}
      <path d="M140 428 Q420 442 700 410 L690 470 Q600 502 420 502 Q250 500 152 480 Z" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <path d="M150 470 Q420 486 692 458" fill="none" stroke="#0f3a5c" strokeWidth="5" opacity=".85" />
      <path d="M380 500 L470 501 L456 580 Q430 592 404 580 Z" fill="#33475b" stroke={INK} strokeWidth="1.6" />
      {/* transom: the raked aft face of the hull, the rudder hangs on it */}
      <path d="M140 428 L152 480 L161 478 L150 429 Z" fill="#e3ebf0" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      {/* rudder + tiller */}
      <path d="M112 436 L141 436 L146 562 Q132 572 122 560 Z" fill="#33475b" stroke={INK} strokeWidth="1.6" />
      <circle cx="143" cy="458" r="3" fill="#8b98a5" stroke={INK} />
      <circle cx="145" cy="500" r="3" fill="#8b98a5" stroke={INK} />
      <line x1="124" y1="433" x2="232" y2="414" stroke="#9b6b3c" strokeWidth="5" strokeLinecap="round" />

      {/* cockpit, cabin, companionway */}
      <path d="M176 431 L300 432 L300 446 L176 445 Z" fill="#dfe8ee" stroke={INK} strokeWidth="1" />
      <path d="M300 432 L322 396 L540 393 L562 425 Z" fill="#f2f6f8" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="309" y="404" width="18" height="26" fill="#c8d4dc" stroke={INK} strokeWidth="1" />
      {[380, 420, 470, 510].map(x => (
        <rect key={x} x={x} y="405" width="22" height="8" rx="3" fill="#0f3a5c" opacity=".8" />
      ))}
      {/* toe rail: a low aluminium rail along the hull-deck join, both sides */}
      <path d="M143 425 Q420 439 699 407" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M143 425 Q420 439 699 407" fill="none" stroke="#b8c3cc" strokeWidth="2.6" strokeLinecap="round" />
      {/* winch, cleats, fairlead */}
      <rect x="275" y="412" width="14" height="14" rx="3" fill="#8b98a5" stroke={INK} />
      <path d="M630 414 h20 M635 414 v-4 h10 v4" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="360" cy="428" r="3.5" fill="#8b98a5" stroke={INK} />
      <polyline points="425,390 360,428 289,419" fill="none" stroke="#b0157a" strokeWidth="1.4" />
      <rect x="683" y="398" width="9" height="9" rx="2" fill="#8b98a5" stroke={INK} />

      {/* rails, stanchions, lifelines */}
      <path d="M650 414 L656 381 L694 386 L700 410" fill="none" stroke="#5f6f7d" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M143 428 L146 392 L196 394 L198 431" fill="none" stroke="#5f6f7d" strokeWidth="2.4" strokeLinejoin="round" />
      {[256, 607].map(x => (
        <line key={x} x1={x} y1={x > 400 ? 418 : 432} x2={x} y2={x > 400 ? 384 : 392} stroke="#5f6f7d" strokeWidth="2.4" />
      ))}
      <path d="M196 394 Q420 392 656 381" fill="none" stroke="#5f6f7d" strokeWidth="1.2" />
      {/* fender */}
      <line x1="584" y1="386" x2="584" y2="432" stroke={INK} strokeWidth="1" />
      <rect x="575" y="432" width="18" height="38" rx="9" fill="#0f3a5c" stroke={INK} />
      {/* waterline sparkle */}
      <path d="M80 470 Q110 464 140 470 T200 470 M690 470 Q720 464 760 470" fill="none" stroke="#fff" strokeWidth="2" opacity=".9" />


      {/* inset: rudder hinge pulled apart, pintles (pins, on the rudder) above gudgeons (eyes, on the transom) */}
      <g aria-hidden="true">
        <rect x="520" y="512" width="220" height="92" rx="8" fill="#f4f8fa" stroke="#5f6f7d" strokeWidth="1.2" />
        <path d="M540 520 L600 520 L600 598 L548 598 Z" fill="#33475b" stroke={INK} strokeWidth="1.4" />
        <rect x="660" y="520" width="62" height="78" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
        {[530, 570].map(y => (
          <g key={y}>
            <rect x="600" y={y - 4} width="22" height="8" fill="#8b98a5" stroke={INK} />
            <line x1="618" y1={y + 4} x2="618" y2={y + 16} stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <rect x="626" y={y + 18} width="34" height="7" fill="#8b98a5" stroke={INK} />
            <circle cx="618" cy={y + 21.5} r="6" fill="#f4f8fa" stroke={INK} strokeWidth="2" />
          </g>
        ))}
      </g>

      {/* inset: jiffy (slab) reef tied in on the boom (mirrored so the bow is to the right, as in the main view) */}
      <g aria-hidden="true" transform="translate(1340 0) scale(-1 1)">
        <rect x="590" y="30" width="160" height="140" rx="8" fill="#f4f8fa" stroke="#5f6f7d" strokeWidth="1.2" />
        <rect x="608" y="38" width="6" height="126" fill="#8b98a5" stroke={INK} />
        <path d="M614 44 L726 128 L614 128 Z" fill="url(#sailfill)" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M616 130 Q640 146 664 132 Q690 147 712 132 Q724 140 732 136 L732 148 L616 148 Z" fill="#ffffff" stroke={INK} strokeWidth="1.2" />
        <line x1="614" y1="150" x2="740" y2="150" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        {[634, 656, 678, 700].map(x => (
          <line key={x} x1={x} y1="126" x2={x} y2="154" stroke={INK} strokeWidth="1.4" />
        ))}
        <circle cx="726" cy="128" r="3.5" fill="none" stroke={INK} strokeWidth="1.5" />
        <circle cx="616" cy="128" r="3.5" fill="none" stroke={INK} strokeWidth="1.5" />
        <path d="M726 131 L736 150" stroke="#b0157a" strokeWidth="1.8" />
      </g>

      {/* hotspots */}
      {drawn.map(p => {
        const isActive = active === p.id
        const isCorrect = reveal?.correct === p.id
        const isWrong = reveal?.picked === p.id && !isCorrect
        return (
          <g
            key={p.id}
            className={`hotspot${isActive ? ' active' : ''}${isCorrect ? ' correct' : ''}${isWrong ? ' wrong' : ''}`}
            transform={`translate(${p.x} ${p.y})`}
            // quiz mode: the names are hidden, so 16 identical stops would be useless; the list is the keyboard route
            {...(anonymous ? { 'aria-hidden': true } : { role: 'button', tabIndex: onPick ? 0 : -1, 'aria-label': p.name })}
            onClick={e => pickAt(e, p.id)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onPick?.(p.id)
              }
            }}
          >
            <circle r="36" className="hs-hit" />
            <circle r="8" className="hs-dot" />
            <circle r="19" className="hs-focus" />
            {(isActive || isCorrect) && !anonymous && <circle r="13" className="hs-ring" />}
            {isCorrect && anonymous && <circle r="13" className="hs-ring" />}
          </g>
        )
      })}
      {children}
    </svg>
  )
}
