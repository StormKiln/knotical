import type { PointerEvent as RPE } from 'react'
import { useTouchSafeDrag } from '../lib/touchDrag'
import { CURRENT, CURRENT_SPAN, TIDES, currentAt, fmt, inCurrentTable, tideAt, toMin } from './tides'

const W = 600
const H = 220
const PAD = { l: 40, r: 14, t: 18, b: 30 }
const x = (m: number) => PAD.l + (m / 1440) * (W - PAD.l - PAD.r)

interface Props {
  time?: number
  dst?: boolean
  onTime?: (m: number) => void
  /** a span of the day to shade as the accepted answer, in minutes (a set question once answered) */
  band?: readonly [number, number]
  /** a second cursor, drawn in the same style at a fixed time (the other turning point of a rise) */
  also?: number
}

function Axis({ dst }: { dst?: boolean }) {
  return (
    <g className="axis">
      {[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => (
        <g key={h}>
          <line x1={x(h * 60)} x2={x(h * 60)} y1={PAD.t} y2={H - PAD.b} stroke="#c9d6df" strokeDasharray="2 4" />
          <text x={x(h * 60)} y={H - 10} textAnchor="middle">
            {String((h + (dst ? 1 : 0)) % 24).padStart(2, '0')}00
          </text>
        </g>
      ))}
    </g>
  )
}

function scrub(e: RPE<SVGSVGElement>, onTime?: (m: number) => void) {
  if (!onTime || (e.type === 'pointermove' && e.buttons !== 1)) return
  const r = e.currentTarget.getBoundingClientRect()
  const px = ((e.clientX - r.left) / r.width) * W
  onTime(Math.max(0, Math.min(1439, ((px - PAD.l) / (W - PAD.l - PAD.r)) * 1440)))
}

export function TideGraph({ time, dst, onTime, band, also }: Props) {
  const touch = useTouchSafeDrag<SVGSVGElement>(e => scrub(e, onTime))
  const y = (h: number) => H - PAD.b - (h / 18) * (H - PAD.t - PAD.b)
  const pts = Array.from({ length: 145 }, (_, i) => [x(i * 10), y(tideAt(i * 10))])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${x(1440)} ${y(0)} L${x(0)} ${y(0)} Z`
  const off = dst ? 60 : 0
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="graph" {...touch} role="img" aria-label="Tide height through the day">
      <Axis dst={dst} />
      {band && <rect x={x(band[0])} y={PAD.t} width={Math.max(2, x(band[1]) - x(band[0]))} height={H - PAD.t - PAD.b} fill="#1f8a4c" opacity=".25" className="tide-band" />}
      {[0, 5, 10, 15].map(h => (
        <text key={h} x={PAD.l - 8} y={y(h) + 4} textAnchor="end" className="axis-label">
          {h} ft
        </text>
      ))}
      <path d={area} fill="#7fb3d5" opacity=".45" />
      <path d={line} fill="none" stroke="#0f3a5c" strokeWidth="2.5" />
      <line x1={x(0)} x2={x(1440)} y1={y(0)} y2={y(0)} stroke="#1c2733" strokeWidth="1.5" />
      <text x={x(1440) - 4} y={y(0) - 5} textAnchor="end" className="axis-label">
        chart datum
      </text>
      {TIDES.map(p => (
        <g key={p.t} transform={`translate(${x(toMin(p.t))} ${y(p.h)})`}>
          <circle r="4.5" fill={p.type === 'High' ? '#0f3a5c' : '#b0157a'} stroke="#fff" strokeWidth="1.5" />
          <text y={p.type === 'High' ? -10 : 18} textAnchor="middle" className="pt-label">
            {fmt(toMin(p.t) + off)}, {p.h} ft
          </text>
        </g>
      ))}
      {[time, also].map((t, i) =>
        t === undefined ? null : (
          <g key={i}>
            <line x1={x(t)} x2={x(t)} y1={PAD.t} y2={H - PAD.b} stroke="#b0157a" strokeWidth="2" />
            <circle cx={x(t)} cy={y(tideAt(t))} r="6" fill="#b0157a" stroke="#fff" strokeWidth="2" />
          </g>
        ),
      )}
    </svg>
  )
}

export function CurrentGraph({ time, dst, onTime }: Props) {
  const touch = useTouchSafeDrag<SVGSVGElement>(e => scrub(e, onTime))
  const y = (r: number) => PAD.t + ((9 - r) / 18) * (H - PAD.t - PAD.b)
  const [from, to] = CURRENT_SPAN
  const pts = Array.from({ length: Math.floor((to - from) / 5) + 1 }, (_, i) => [x(from + i * 5), y(currentAt(from + i * 5))])
  pts.push([x(to), y(0)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const off = dst ? 60 : 0
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="graph" {...touch} role="img" aria-label="Tidal current rate through the day">
      <Axis dst={dst} />
      <rect x={x(0)} y={PAD.t} width={x(1440) - x(0)} height={y(0) - PAD.t} fill="#1f8a4c" opacity=".07" />
      <rect x={x(0)} y={y(0)} width={x(1440) - x(0)} height={H - PAD.b - y(0)} fill="#d2232a" opacity=".06" />
      {/* outside the table's turns an ebb is running, but the table gives no rate */}
      {[
        [0, from],
        [to, 1440],
      ].map(([a, b]) => (
        <g key={a}>
          <rect x={x(a)} y={PAD.t} width={x(b) - x(a)} height={H - PAD.t - PAD.b} fill="#c9d6df" opacity=".55" />
          <text x={(x(a) + x(b)) / 2} y={y(-2)} textAnchor="middle" className="axis-label">
            ebb
          </text>
          <text x={(x(a) + x(b)) / 2} y={y(-2) + 13} textAnchor="middle" className="axis-label">
            (no rate)
          </text>
        </g>
      ))}
      <text x={PAD.l + 6} y={PAD.t + 14} className="axis-label">
        Flood (+) 090°T
      </text>
      <text x={PAD.l + 6} y={H - PAD.b - 6} className="axis-label">
        Ebb (−) 270°T
      </text>
      <line x1={x(0)} x2={x(1440)} y1={y(0)} y2={y(0)} stroke="#1c2733" />
      {[-8, -4, 4, 8].map(r => (
        <text key={r} x={PAD.l - 8} y={y(r) + 4} textAnchor="end" className="axis-label">
          {r > 0 ? '+' : ''}
          {r}
        </text>
      ))}
      <path d={line} fill="none" stroke="#0f3a5c" strokeWidth="2.5" />
      {CURRENT.map(p => (
        <g key={p.t} transform={`translate(${x(toMin(p.t))} ${y(p.rate)})`}>
          <circle r="4.5" fill={p.type === 'Turn' ? '#fff' : '#0f3a5c'} stroke="#0f3a5c" strokeWidth="2" />
          <text y={p.rate >= 0 && p.type === 'Max' ? -10 : p.type === 'Max' ? 18 : -9} textAnchor="middle" className="pt-label">
            {fmt(toMin(p.t) + off)}
            {p.type === 'Max' ? `, ${p.rate > 0 ? '+' : ''}${p.rate.toFixed(1)} kn` : ''}
          </text>
        </g>
      ))}
      {time !== undefined && (
        <g>
          <line x1={x(time)} x2={x(time)} y1={PAD.t} y2={H - PAD.b} stroke="#b0157a" strokeWidth="2" />
          {inCurrentTable(time) && <circle cx={x(time)} cy={y(currentAt(time))} r="6" fill="#b0157a" stroke="#fff" strokeWidth="2" />}
        </g>
      )}
    </svg>
  )
}
