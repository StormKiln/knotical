import { useState } from 'react'
import { Segmented } from '../ui'
import '../../emergencies.css'

const INK = '#1c2733'
const HULL = 'M0 -32 C11 -20 13 6 9 28 Q0 31 -9 28 C-13 6 -11 -20 0 -32 Z'

type Turn = 'away' | 'straight' | 'up'

/** Sail angles off the centreline (degrees), and the turn they produce, wind from the left (port beam). */
const TRIM: Record<Turn, { main: number; jib: number; turn: number; helm: string; say: string }> = {
  away: { main: 60, jib: 8, turn: 28, helm: 'Lee helm', say: 'Bear away: harden the jib and ease the main. The jib, ahead of the keel, pushes the bow off the wind while the eased main stops pushing the stern: lee helm turns the boat downwind.' },
  straight: { main: 32, jib: 22, turn: 0, helm: 'Neutral helm', say: 'Straight: set the two for a neutral helm, then make small trims to hold the course. You can tack and gybe this way on any point of sail.' },
  up: { main: 6, jib: 44, turn: -28, helm: 'Weather helm', say: 'Head up: ease the jib and harden the main. The main, behind the keel, pushes the stern away from the wind and the bow turns into it: weather helm.' },
}

function SailBoat({ main, jib }: { main: number; jib: number }) {
  return (
    <g transform="scale(2.3)">
      <path d={HULL} fill="#fff" stroke={INK} strokeWidth=".8" />
      {/* the rudder is no use: dashed, with a red cross */}
      <line x1="0" y1="28" x2="0" y2="37" stroke="#8b98a5" strokeWidth="1.6" strokeDasharray="2 1.4" />
      <path d="M-3 31 l6 6 M3 31 l-6 6" stroke="#d2232a" strokeWidth="1" strokeLinecap="round" />
      <g className="ss-turn" style={{ transform: `translate(0px, -6px) rotate(${-main}deg)` }}>
        <path d="M0 0 Q14 13 0 32 Z" fill="#fff" stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
        <line x1="0" y1="0" x2="0" y2="33" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g className="ss-turn" style={{ transform: `translate(0px, -30px) rotate(${-jib}deg)` }}>
        <path d="M0 0 Q11 10 0 22 Z" fill="#f4f8fa" stroke={INK} strokeWidth=".6" strokeLinejoin="round" />
      </g>
      <circle cx="0" cy="-6" r="1.3" fill={INK} />
    </g>
  )
}

/** Steering with the sails (Section VII Part D slide 11) and with a trailing weighted line (slide 12), seen from above. */
export function SailSteer() {
  const [turn, setTurn] = useState<Turn>('away')
  const t = TRIM[turn]
  return (
    <div className="widget sail-steer">
      <Segmented
        label="What do you want the boat to do?"
        value={turn}
        onChange={setTurn}
        options={[
          { value: 'away', label: 'Bear away' },
          { value: 'straight', label: 'Go straight' },
          { value: 'up', label: 'Head up' },
        ]}
      />
      <div className="sail-steer-views">
        <svg viewBox="0 0 300 260" className="sail-steer-svg" role="img" aria-label={`Boat seen from above, wind from the left, rudder useless. ${t.helm}: jib ${t.jib < 20 ? 'hardened' : 'eased'}, main ${t.main < 20 ? 'hardened' : t.main > 45 ? 'eased' : 'trimmed for balance'}.`}>
          <rect width="300" height="260" rx="14" fill="#dcebf4" />
          {[50, 110, 170, 230].map((y, i) => (
            <g key={y} className="ss-wind" style={{ animationDelay: `${i * 0.35}s` }}>
              <path d={`M12 ${y} h40 M44 ${y - 6} l8 6 l-8 6`} stroke="#5f6f7d" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
          <text x="14" y="30" fontSize="12" fill="#5f6f7d" fontFamily="IBM Plex Sans Condensed">
            wind
          </text>
          <g transform="translate(160 140)">
            {/* the boat swings to its new heading, its track ahead of the bow (CSS transitions: the global reduced-motion rule makes them instant) */}
            <g className="ss-turn ss-slow" style={{ transform: `rotate(${t.turn}deg)` }}>
              <path d="M0 -84 V-124" stroke="#b0157a" strokeWidth="2.4" strokeDasharray="5 4" fill="none" />
              <path d="M-6 -116 L0 -126 L6 -116" stroke="#b0157a" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <SailBoat main={t.main} jib={t.jib} />
            </g>
          </g>
          <text x="286" y="248" textAnchor="end" fontSize="15" fontWeight="700" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
            {t.helm}
          </text>
        </svg>
        <svg viewBox="0 0 300 260" className="sail-steer-svg" role="img" aria-label="Running downwind with a long line trailed astern, one end cleated on each quarter and a light weight in the middle. The port end is shortened, so the boat turns to port.">
          <rect width="300" height="260" rx="14" fill="#dcebf4" />
          <path d="M150 12 v30 M144 34 l6 8 l6 -8" stroke="#5f6f7d" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="160" y="28" fontSize="12" fill="#5f6f7d" fontFamily="IBM Plex Sans Condensed">
            wind astern
          </text>
          <g transform="translate(150 170) rotate(180)">
            <g transform="scale(1.8)">
              <path d={HULL} fill="#fff" stroke={INK} strokeWidth=".9" />
              <g transform="translate(0 -6) rotate(-80)">
                <path d="M0 0 Q14 13 0 32 Z" fill="#fff" stroke={INK} strokeWidth=".6" />
                <line x1="0" y1="0" x2="0" y2="33" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          </g>
          {/* bow down the page (running), stern up: the boat's port side is on the right of the picture */}
          <path d="M166 120 Q176 92 168 64" stroke="#b0157a" strokeWidth="2" fill="none" />
          <path d="M134 120 Q106 56 168 64" stroke="#b0157a" strokeWidth="2" fill="none" />
          <circle cx="168" cy="64" r="5" fill="#5f6f7d" stroke={INK} />
          <text x="184" y="96" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
            port end
          </text>
          <text x="184" y="109" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
            shortened
          </text>
          <path d="M172 236 q26 2 40 -20" stroke="#b0157a" strokeWidth="2.4" strokeDasharray="5 4" fill="none" />
          <path d="M204 216 l9 -2 l1 9" stroke="#b0157a" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="286" y="250" textAnchor="end" fontSize="12" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
            turns to port
          </text>
        </svg>
      </div>
      <p className="sail-steer-say" aria-live="polite">
        {t.say}
      </p>
      <p className="hint">The second picture: downwind only, trail a long line with a light weight in its middle, one end cleated on each quarter. Shorten the port end to turn to port, the starboard end to turn to starboard.</p>
    </div>
  )
}
