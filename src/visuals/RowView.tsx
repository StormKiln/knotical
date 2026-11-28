import { motion, useReducedMotion } from 'framer-motion'
import type { RowScenario } from './spec'
import { TopBoat, WindArrow } from './TopBoat'

export function RowView({ scenario, animate = true }: { scenario: RowScenario; animate?: boolean }) {
  const reduce = useReducedMotion()
  const hasSail = scenario.boats.some(b => b.type === 'sail')
  return (
    <svg viewBox="0 0 400 310" className="row-view" role="img" aria-label="Two boats converging, seen from above">
      <rect width="400" height="310" rx="12" fill="#cfe6f3" />
      {[...Array(9)].map((_, i) => (
        <path key={i} d={`M${(i * 97) % 380} ${30 + ((i * 61) % 260)} q10 -5 20 0 t20 0`} fill="none" stroke="#7fb3d5" strokeWidth="1.3" />
      ))}
      {hasSail && <WindArrow x={30} y={14} len={54} />}
      {scenario.boats.map(b => {
        const r = (b.heading * Math.PI) / 180
        const dx = Math.sin(r) * 34
        const dy = -Math.cos(r) * 34
        return (
          <g key={b.label}>
            <line x1={b.x} y1={b.y} x2={b.x + dx * 3.2} y2={b.y + dy * 3.2} stroke="#0f3a5c" strokeDasharray="2 6" strokeWidth="2" strokeLinecap="round" opacity=".55" />
            <motion.g
              initial={{ x: 0, y: 0 }}
              animate={animate && !reduce ? { x: [0, dx], y: [0, dy] } : { x: 0, y: 0 }}
              transition={{ duration: 3.2, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
            >
              <TopBoat x={b.x} y={b.y} heading={b.heading} type={b.type} label={b.label} scale={1.15} hull={b.type === 'power' ? '#fdf1d8' : '#ffffff'} />
            </motion.g>
          </g>
        )
      })}
    </svg>
  )
}
