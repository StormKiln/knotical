import type { ReactNode } from 'react'
import type { FleetScenario } from './spec'
import { TopBoat, WindArrow } from './TopBoat'
import { FLEET_CENTRE } from './fleet'

/** Several boats converging on a balloon in the water (or, `centre: 'none'`, just converging), seen from above. */
export function FleetView({ scenario, focus, label, children }: { scenario: FleetScenario; focus?: string; label?: string; children?: ReactNode }) {
  const c = FLEET_CENTRE
  const balloon = scenario.centre !== 'none'
  const hasSail = scenario.boats.some(b => b.type === 'sail')
  const names = scenario.boats.map(b => `${b.label} ${b.type === 'sail' ? 'under sail' : b.type === 'power' ? 'powerboat' : 'motoring'}`).join(', ')
  const aria = balloon ? `Boats converging on a balloon, wind from the top: ${names}` : `Power-driven boats converging, seen from above: ${names}`
  return (
    <svg viewBox="0 0 400 350" className="row-view fleet-view" role="img" aria-label={label ?? aria}>
      <rect width="400" height="350" rx="12" fill="#cfe6f3" />
      {[...Array(9)].map((_, i) => (
        <path key={i} d={`M${(i * 97) % 380} ${30 + ((i * 61) % 300)} q10 -5 20 0 t20 0`} fill="none" stroke="#7fb3d5" strokeWidth="1.3" />
      ))}
      {hasSail && <WindArrow x={28} y={14} len={50} />}
      {balloon && (
        <g>
          <circle cx={c.x} cy={c.y} r="11" fill="#f2f6f8" stroke="#1c2733" strokeWidth="1.4" />
          <path d={`M${c.x - 11} ${c.y} h22 M${c.x} ${c.y - 11} v22`} stroke="#e8731a" strokeWidth="1.6" />
        </g>
      )}
      {scenario.boats.map(b => {
        const r = (b.heading * Math.PI) / 180
        const dx = Math.sin(r) * 30
        const dy = -Math.cos(r) * 30
        return (
          <g key={b.label} opacity={focus && focus !== b.label ? 0.75 : 1}>
            <line x1={b.x} y1={b.y} x2={b.x + dx * 2.2} y2={b.y + dy * 2.2} stroke="#0f3a5c" strokeDasharray="2 6" strokeWidth="2" strokeLinecap="round" opacity=".5" />
            {focus === b.label && <circle cx={b.x} cy={b.y} r="30" fill="none" stroke="#e8731a" strokeWidth="2.5" />}
            {b.type === 'motoring' && (
              <path d={`M${b.x - dx * 1.05 - 6} ${b.y - dy * 1.05} q6 4 12 0 M${b.x - dx * 1.3 - 8} ${b.y - dy * 1.3} q8 5 16 0`} fill="none" stroke="#fff" strokeWidth="2" />
            )}
            <TopBoat x={b.x} y={b.y} heading={b.heading} type={b.type === 'power' ? 'power' : 'sail'} showSails={b.type === 'sail'} label={b.label} scale={0.95} hull={b.type === 'sail' ? '#ffffff' : '#fdf1d8'} />
          </g>
        )
      })}
      {children}
      <text x="392" y="342" textAnchor="end" fontSize="11" fill="#0f3a5c" fontFamily="IBM Plex Sans Condensed">
        {hasSail ? 'Cream hull: power-driven (sails down = motoring)' : 'All power-driven'}
      </text>
    </svg>
  )
}
