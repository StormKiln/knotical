import type { ReactNode } from 'react'
import type { EmergencyId } from '../content/seamanship'
import { emergency } from '../content/seamanship'
import '../emergencies.css'

const INK = '#1c2733'

/** A small keelboat side-on, bow to the right; origin on the waterline amidships. */
function SideBoat({ x, y, rot = 0, mast = true, main = true, jib = true, children }: { x: number; y: number; rot?: number; mast?: boolean; main?: boolean; jib?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M-6 14 L8 14 L5 40 L-3 40 Z" fill="#33475b" stroke={INK} strokeWidth="1.2" />
      <path d="M-44 6 L-48 30 L-40 30 L-38 10 Z" fill="#33475b" stroke={INK} strokeWidth="1.2" />
      {mast && (
        <>
          <line x1="2" y1="-6" x2="2" y2="-84" stroke="#8b98a5" strokeWidth="3.5" />
          {main && <path d="M3 -80 Q-14 -40 -34 -10 L3 -10 Z" fill="#fff" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />}
          {jib && <path d="M5 -76 L46 -4 L8 -6 Z" fill="#f4f8fa" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />}
        </>
      )}
      <path d="M-52 -6 L56 -10 Q52 6 38 14 L-40 14 Q-50 8 -52 -6 Z" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <path d="M-18 -7 L-12 -16 L22 -17 L28 -9" fill="#f2f6f8" stroke={INK} strokeWidth="1.2" />
      <path d="M-50 4 Q0 8 52 0" stroke="#0f3a5c" strokeWidth="3" fill="none" opacity=".85" />
      {children}
    </g>
  )
}

function Sea({ night, y = 86 }: { night?: boolean; y?: number }) {
  return (
    <>
      <rect width="240" height="150" fill={night ? '#16263a' : '#dcebf4'} />
      {night && (
        <>
          <circle cx="198" cy="26" r="11" fill="#f4f1d8" />
          <circle cx="204" cy="22" r="10" fill="#16263a" />
          {[30, 70, 120, 160, 225].map((x, i) => (
            <circle key={x} cx={x} cy={14 + (i % 3) * 12} r="1.3" fill="#f4f1d8" className="em-twinkle" style={{ animationDelay: `${i * 0.4}s` }} />
          ))}
        </>
      )}
      <rect y={y} width="240" height={150 - y} fill={night ? '#24476a' : '#7fb3d5'} opacity=".8" />
      <path d={`M0 ${y} q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0`} fill="none" stroke="#fff" strokeWidth="1.6" opacity=".7" />
    </>
  )
}

const SCENES: Record<EmergencyId, () => ReactNode> = {
  aground: () => (
    <>
      <Sea />
      <path d="M0 150 L0 132 Q70 128 110 118 Q150 110 240 124 L240 150 Z" fill="#ebd9a6" stroke="#c9b27a" />
      <SideBoat x={112} y={84} rot={-5} />
      <g className="em-flash" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round">
        <path d="M100 120 l-8 -6 M126 118 l8 -6 M113 124 v-8" />
      </g>
    </>
  ),
  prop: () => (
    <>
      <rect width="240" height="150" fill="#7fb3d5" />
      <rect width="240" height="22" fill="#dcebf4" />
      <path d="M0 22 q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#fff" strokeWidth="1.6" />
      <path d="M240 10 L120 18 Q70 26 40 60 L240 60 Z" fill="#fff" stroke={INK} strokeWidth="1.6" />
      <path d="M100 60 L118 60 L116 84 L104 84 Z" fill="#33475b" stroke={INK} />
      <line x1="110" y1="84" x2="110" y2="104" stroke="#8b98a5" strokeWidth="4" />
      <g transform="translate(110 108)">
        <ellipse rx="6" ry="20" fill="#c9a227" stroke={INK} />
        <circle r="4" fill="#8b98a5" stroke={INK} />
      </g>
      <path d="M86 98 q24 -14 48 0 q-24 12 -48 0 M84 112 q26 -12 52 0 q-26 14 -52 0 M136 105 q30 6 60 30 q20 10 44 4" fill="none" stroke="#b0157a" strokeWidth="3" strokeLinecap="round" />
      {[0, 1, 2].map(i => (
        <circle key={i} cx={92 + i * 12} cy={80} r="2.4" fill="#fff" opacity=".8" className="em-bubble" style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
    </>
  ),
  shroud: () => (
    <>
      <Sea y={110} />
      <g transform="translate(120 108)">
        <path d="M-40 -18 L40 -18 Q38 2 20 10 L-20 10 Q-38 2 -40 -18 Z" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <rect x="-2.5" y="-102" width="5" height="84" fill="#8b98a5" stroke={INK} />
        <line x1="0" y1="-98" x2="-36" y2="-18" stroke={INK} strokeWidth="1.4" />
        <path d="M0 -98 L14 -66 l-6 4 l10 4 l-4 8" stroke={INK} strokeWidth="1.4" fill="none" />
        <path d="M36 -18 l-6 -14 l6 -4 l-8 -6" stroke={INK} strokeWidth="1.4" fill="none" />
        <g className="em-flash" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round">
          <path d="M24 -50 l8 -4 M22 -42 l10 2 M18 -56 l2 -8" />
        </g>
      </g>
    </>
  ),
  forestay: () => (
    <>
      <Sea />
      <SideBoat x={110} y={84} jib={false}>
        <path d="M3 -82 Q20 -56 18 -40 q-2 8 6 12" stroke={INK} strokeWidth="1.4" fill="none" />
        <path d="M5 -70 Q28 -30 44 -6 L10 -6 Z" fill="#f4f8fa" stroke={INK} strokeWidth="1.2" strokeDasharray="4 2" />
        <g className="em-flash" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round">
          <path d="M54 -18 l8 -6 M56 -8 l10 0 M48 -24 l2 -8" />
        </g>
      </SideBoat>
    </>
  ),
  backstay: () => (
    <>
      <Sea />
      <path d="M14 40 h34 M40 33 l9 7 l-9 7" stroke="#5f6f7d" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="14" y="30" fontSize="10" fill="#5f6f7d" fontFamily="IBM Plex Sans Condensed">
        wind
      </text>
      <SideBoat x={130} y={84}>
        {/* the backstay has parted: the top half swings from the masthead, a stub stays on the stern */}
        <g className="em-whip">
          <path d="M2 -84 Q-12 -64 -10 -46 q1 9 -7 14" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
        <path d="M-50 -5 L-42 -22 l-4 -3" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M8 -74 q12 -2 20 4 M22 -76 l7 6 l-9 2" stroke="#d2232a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="em-flash" />
        <g className="em-flash" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round">
          <path d="M-46 -32 l-8 -4 M-40 -36 l-2 -8 M-34 -30 l8 -4" />
        </g>
      </SideBoat>
    </>
  ),
  halyard: () => (
    <>
      <Sea />
      <SideBoat x={120} y={84} main={false}>
        {/* the broken halyard hangs slack from the masthead; the main has slid half way down its track */}
        <path d="M3 -82 q10 12 5 26 q-4 10 4 16" stroke={INK} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <g className="em-slide">
          <path d="M3 -44 Q-6 -34 -14 -28 Q-22 -20 -34 -10 L3 -10 Z" fill="#fff" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M-4 -36 q4 8 -2 18 M-14 -26 q5 6 -1 14 M-24 -18 q3 4 -1 8" stroke="#8b98a5" strokeWidth="1" fill="none" />
        </g>
        <g className="em-flash" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round">
          <path d="M-8 -86 l-8 -4 M-4 -94 l-3 -8 M10 -92 l6 -6" />
        </g>
      </SideBoat>
      <path d="M104 22 v16 M98 32 l6 7 l6 -7" stroke="#b0157a" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" className="em-fall" />
    </>
  ),
  drag: () => (
    <>
      <Sea night y={64} />
      <path d="M0 150 L0 136 Q120 130 240 138 L240 150 Z" fill="#3b4f5e" />
      <g transform="translate(70 64) scale(.72)">
        <SideBoat x={0} y={0} jib={false} />
        <circle cx="2" cy="-88" r="4" fill="#fffbe0" className="em-twinkle" />
      </g>
      <path d="M108 64 Q160 96 196 134" stroke="#c9d6df" strokeWidth="1.6" fill="none" strokeDasharray="3 2" />
      <g transform="translate(200 134) rotate(-20)">
        <path d="M0 -10 V6 M-8 2 Q0 10 8 2" stroke="#c9d6df" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
      <path d="M206 138 q8 -3 16 0 t16 0" stroke="#7a8a96" strokeWidth="2" fill="none" />
      <path d="M150 50 h-34 M142 44 l-8 6 l8 6" stroke="#f2c230" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" className="em-flash" />
    </>
  ),
  fire: () => (
    <>
      <Sea />
      <SideBoat x={120} y={84} jib={false}>
        <g className="em-flame">
          <path d="M-6 -14 Q-12 -30 -2 -42 Q-2 -30 6 -28 Q4 -40 14 -48 Q12 -32 18 -24 Q20 -16 14 -14 Z" fill="#f28a1a" />
          <path d="M0 -14 Q-2 -24 4 -30 Q6 -22 10 -22 Q12 -18 10 -14 Z" fill="#f2c230" />
        </g>
      </SideBoat>
      {[0, 1, 2].map(i => (
        <circle key={i} cx={128 + i * 10} cy={20 + i * 2} r={8 + i * 3} fill="#5f6f7d" opacity=".35" className="em-smoke" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
    </>
  ),
  capsize: () => (
    <>
      <Sea y={80} />
      <g transform="translate(110 74) rotate(-80)">
        <path d="M-6 14 L8 14 L5 40 L-3 40 Z" fill="#33475b" stroke={INK} strokeWidth="1.2" />
        <path d="M-52 -6 L56 -10 Q52 6 38 14 L-40 14 Q-50 8 -52 -6 Z" fill="#fff" stroke={INK} strokeWidth="1.6" />
      </g>
      <line x1="104" y1="84" x2="10" y2="88" stroke="#8b98a5" strokeWidth="3.5" />
      <path d="M100 84 Q60 74 14 86 Z" fill="#fff" stroke={INK} opacity=".9" />
      {[160, 182].map((x, i) => (
        <g key={x} className="em-bob" style={{ animationDelay: `${i * 0.5}s` }}>
          <ellipse cx={x} cy={86} rx="11" ry="4" fill="#f28a1a" stroke={INK} />
          <circle cx={x} cy={79} r="6" fill="#f2c9a0" stroke={INK} />
        </g>
      ))}
    </>
  ),
  leak: () => (
    <>
      <rect width="240" height="150" fill="#f4f8fa" />
      <path d="M30 20 L210 20 Q206 90 160 124 Q120 140 80 124 Q34 90 30 20 Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <clipPath id="em-hull">
        <path d="M30 20 L210 20 Q206 90 160 124 Q120 140 80 124 Q34 90 30 20 Z" />
      </clipPath>
      <rect y="96" width="240" height="60" fill="#7fb3d5" opacity=".75" clipPath="url(#em-hull)" className="em-rise" />
      <line x1="44" y1="70" x2="196" y2="70" stroke="#9b6b3c" strokeWidth="4" />
      <rect x="110" y="122" width="12" height="10" fill="#8b98a5" stroke={INK} />
      <path d="M116 120 Q108 96 92 82 M116 120 Q120 92 132 80 M116 120 Q118 100 116 84" stroke="#0f3a5c" strokeWidth="2.4" fill="none" strokeLinecap="round" className="em-spray" />
    </>
  ),
  steering: () => (
    <>
      <rect width="240" height="150" fill="#f4f8fa" />
      <g transform="translate(90 72)" className="em-spin">
        <circle r="44" fill="none" stroke="#5f6f7d" strokeWidth="6" />
        {[0, 45, 90, 135].map(a => (
          <line key={a} x1={-44 * Math.cos((a * Math.PI) / 180)} y1={-44 * Math.sin((a * Math.PI) / 180)} x2={44 * Math.cos((a * Math.PI) / 180)} y2={44 * Math.sin((a * Math.PI) / 180)} stroke="#5f6f7d" strokeWidth="3" />
        ))}
        <circle r="8" fill="#8b98a5" stroke={INK} />
      </g>
      <path d="M90 72 Q130 76 150 100 l6 -2 M166 104 q14 4 22 18 q6 12 30 14" stroke={INK} strokeWidth="2" fill="none" />
      <g className="em-flash" stroke="#d2232a" strokeWidth="2.4" strokeLinecap="round">
        <path d="M156 92 l4 -8 M164 96 l8 -4 M160 108 l6 6" />
      </g>
      <text x="196" y="60" fontSize="34" fontWeight="700" fill="#b0157a" fontFamily="IBM Plex Sans Condensed">
        ?
      </text>
    </>
  ),
  tide: () => (
    <>
      <rect width="240" height="150" fill="#dcebf4" />
      <rect y="98" width="240" height="52" fill="#7fb3d5" opacity=".8" />
      <line x1="0" y1="72" x2="240" y2="72" stroke="#0f3a5c" strokeWidth="1.4" strokeDasharray="5 4" />
      <text x="234" y="66" textAnchor="end" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
        high water
      </text>
      <path d="M0 150 L0 138 Q120 132 240 136 L240 150 Z" fill="#ebd9a6" stroke="#c9b27a" />
      <SideBoat x={100} y={98} rot={8} jib={false} />
      <path d="M150 104 Q180 120 204 136" stroke={INK} strokeWidth="1.4" fill="none" />
      <g className="em-fall">
        <path d="M24 78 v16 M18 88 l6 7 l6 -7" stroke="#b0157a" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
}

/** A small hand-drawn picture of each emergency, for the drill card and quiz questions. */
export function EmergencyScene({ id, size = 240 }: { id: EmergencyId; size?: number }) {
  return (
    <svg viewBox="0 0 240 150" width={size} className="em-scene" role="img" aria-label={`Illustration: ${emergency(id).what.toLowerCase()}`}>
      {SCENES[id]()}
    </svg>
  )
}
