import { useId, useMemo } from 'react'
import { cutSamples, findCrossings, insideProp, sampleStrand, toPath, type Prop, type Sample, type Shape, type Strand, type Tone } from './knotRope'
import { KNOT_DRAWINGS, type KnotId } from './knotShapes'
import '../knots.css'

export const INK = '#1c2733'
export const TONE: Record<Tone, { fill: string; lay: string }> = {
  standing: { fill: '#e9d9b0', lay: '#b89f63' },
  working: { fill: '#e2673f', lay: '#a63f20' },
  second: { fill: '#5f93c4', lay: '#2f5f8f' },
}

const toneAt = (st: Strand, t: number): Tone => {
  let tone = st.tones[0].tone
  for (const b of st.tones) if (t >= b.at) tone = b.tone
  return tone
}

/** Split a run of samples where the colour changes. */
function bands(st: Strand, run: Sample[]): { tone: Tone; pts: Sample[] }[] {
  const out: { tone: Tone; pts: Sample[] }[] = []
  for (const p of run) {
    const tone = toneAt(st, p.t)
    const last = out[out.length - 1]
    if (last && last.tone === tone) last.pts.push(p)
    else out.push({ tone, pts: last ? [last.pts[last.pts.length - 1], p] : [p] })
  }
  return out
}

/** One piece of rope: outline, colour, and the diagonal lay of the strands. */
function Piece({ st, run, outline = true }: { st: Strand; run: Sample[]; outline?: boolean }) {
  if (run.length < 2) return null
  const d = toPath(run)
  return (
    <>
      {outline && <path d={d} stroke={INK} strokeWidth={st.w + 3} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {bands(st, run).map((b, i) => (
        <g key={i}>
          <path d={toPath(b.pts)} stroke={TONE[b.tone].fill} strokeWidth={st.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={toPath(b.pts)} stroke={TONE[b.tone].lay} strokeWidth={st.w - 2} fill="none" strokeDasharray="1.6 3.4" strokeDashoffset={-b.pts[0].s} opacity=".75" />
        </g>
      ))}
    </>
  )
}

const cleatPath = (cx: number, cy: number) =>
  `M${cx - 62} ${cy} Q${cx - 60} ${cy - 9} ${cx - 44} ${cy - 7} Q${cx - 20} ${cy - 4} ${cx} ${cy - 5} Q${cx + 20} ${cy - 4} ${cx + 44} ${cy - 7} Q${cx + 60} ${cy - 9} ${cx + 62} ${cy} Q${cx + 60} ${cy + 9} ${cx + 44} ${cy + 7} Q${cx + 20} ${cy + 4} ${cx} ${cy + 5} Q${cx - 20} ${cy + 4} ${cx - 44} ${cy + 7} Q${cx - 60} ${cy + 9} ${cx - 62} ${cy} Z`

function PropBack({ prop, id }: { prop: Prop; id: string }) {
  switch (prop.kind) {
    case 'post':
      return (
        <g>
          <defs>
            <linearGradient id={`${id}-wood`} x1="0" x2="1">
              <stop offset="0" stopColor="#b98a52" />
              <stop offset=".45" stopColor="#e3c08a" />
              <stop offset="1" stopColor="#9c6f3c" />
            </linearGradient>
          </defs>
          <rect x={prop.x - prop.w / 2} y={prop.top} width={prop.w} height={260 - prop.top} fill={`url(#${id}-wood)`} stroke={INK} strokeWidth="1.4" />
          <ellipse cx={prop.x} cy={prop.top} rx={prop.w / 2} ry={prop.w / 6} fill="#efd7ad" stroke={INK} strokeWidth="1.4" />
        </g>
      )
    case 'spar':
      return <rect x="-40" y={prop.y - prop.h / 2} width="400" height={prop.h} fill="#dfe5ea" stroke={INK} strokeWidth="1.4" />
    case 'cleat':
      return (
        <g>
          <path d={cleatPath(prop.cx, prop.cy)} fill="#c3ccd4" stroke={INK} strokeWidth="1.4" />
          <path d={`M${prop.cx - 54} ${prop.cy - 1} Q${prop.cx} ${prop.cy - 4} ${prop.cx + 54} ${prop.cy - 1}`} stroke="#eef2f5" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )
  }
}

const propClip = (prop: Prop) => {
  switch (prop.kind) {
    case 'post':
      return <rect x={prop.x - prop.w / 2} y={prop.top - 40} width={prop.w} height={300} />
    case 'spar':
      return <rect x="-40" y={prop.y - prop.h / 2} width="400" height={prop.h} />
    case 'cleat':
      return <path d={cleatPath(prop.cx, prop.cy)} />
  }
}

/** Runs of consecutive samples meeting `keep`. */
function runs(s: Sample[], keep: (p: Sample) => boolean): Sample[][] {
  const out: Sample[][] = []
  let cur: Sample[] = []
  for (const p of s) {
    if (keep(p)) cur.push(p)
    else if (cur.length) {
      out.push(cur)
      cur = []
    }
  }
  if (cur.length) out.push(cur)
  return out
}

export interface KnotFigureProps {
  shape: Shape
  /** how far along each strand to draw (point index); omitted = all of it */
  cuts?: readonly number[]
  /** the next move: strand and the point index it reaches */
  next?: { strand: number; to: number } | null
  label: string
  className?: string
}

/** One drawn frame: the rope, cut where it passes under, with the post, spar or cleat it's tied to. */
export function KnotFigure({ shape, cuts, next, label, className = 'knot-fig' }: KnotFigureProps) {
  const uid = `kn${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const full = useMemo(() => shape.strands.map(st => sampleStrand(st.pts)), [shape])
  const crossingsAll = useMemo(() => findCrossings(full), [full])
  const lim = shape.strands.map((st, i) => cuts?.[i] ?? st.pts.length - 1)
  const shown = full.map((s, i) => cutSamples(s, lim[i]))
  const crossings = crossingsAll.filter(c => c.over.t <= lim[c.over.strand] && c.under.t <= lim[c.under.strand])
  const prop = shape.prop
  const arrow = next ? cutSamples(full[next.strand], next.to).filter(p => p.t >= lim[next.strand]) : null
  const z = shape.zoom
  const r = Math.max(...shape.strands.map(s => s.w)) / 2 + 5
  return (
    <svg viewBox="0 0 320 220" className={className} role="img" aria-label={label}>
      <clipPath id={`${uid}-frame`}>
        <rect width="320" height="220" rx="14" />
      </clipPath>
      <rect width="320" height="220" rx="14" fill="#eef4f7" />
      <g clipPath={`url(#${uid}-frame)`}>
        <g transform={z ? `translate(${z.cx} ${z.cy}) scale(${z.k}) translate(${-z.cx} ${-z.cy})` : undefined}>
          {prop && <PropBack prop={prop} id={uid} />}
          {/* all outlines, then all colour, so the rope reads as one piece; crossings are cut in afterwards */}
          {shape.strands.map((st, i) => (
            <path key={`o${i}`} d={toPath(shown[i])} stroke={INK} strokeWidth={st.w + 3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {shape.strands.map((st, i) => (
            <Piece key={`f${i}`} st={st} run={shown[i]} outline={false} />
          ))}
          {prop && (
            <>
              {/* the prop hides what is behind it, then the parts in front are drawn again over it */}
              <clipPath id={`${uid}-prop`}>{propClip(prop)}</clipPath>
              <g clipPath={`url(#${uid}-prop)`}>
                <PropBack prop={prop} id={`${uid}b`} />
                {shape.strands.map((st, i) => runs(shown[i], p => p.z >= 0 || !insideProp(prop, p.x, p.y)).map((rn, k) => <Piece key={`${i}-${k}`} st={st} run={rn} />))}
              </g>
            </>
          )}
          {crossings.map((c, k) => {
            if (prop && c.over.z < 0 && insideProp(prop, c.x, c.y)) return null
            const st = shape.strands[c.over.strand]
            const run = shown[c.over.strand].slice(Math.max(0, c.over.i - 6), c.over.i + 8)
            return (
              <g key={k}>
                <clipPath id={`${uid}-c${k}`}>
                  <circle cx={c.x} cy={c.y} r={r} />
                </clipPath>
                <g clipPath={`url(#${uid}-c${k})`}>
                  <Piece st={st} run={run} />
                </g>
              </g>
            )
          })}
          {/* whipping on the working end */}
          {shape.strands.map((st, i) => {
            if (st.open === 'end' || st.open === 'both') return null
            const s = shown[i]
            if (s.length < 3) return null
            const tip = s[s.length - 1]
            const back = s.findLast(p => tip.s - p.s >= 6) ?? s[0]
            return <path key={`w${i}`} d={toPath([back, tip])} stroke={INK} strokeWidth={st.w + 1} strokeLinecap="round" opacity=".85" />
          })}
          {arrow && arrow.length > 1 && <NextArrow pts={arrow} k={z?.k ?? 1} />}
        </g>
      </g>
    </svg>
  )
}

function NextArrow({ pts, k }: { pts: Sample[]; k: number }) {
  const a = pts[pts.length - 1]
  const b = pts.findLast(p => a.s - p.s >= 8) ?? pts[0]
  const ang = Math.atan2(a.y - b.y, a.x - b.x)
  const L = 9 / k
  const head = [-0.5, 0.5].map(d => `${(a.x - L * Math.cos(ang + d)).toFixed(1)} ${(a.y - L * Math.sin(ang + d)).toFixed(1)}`)
  return (
    <g className="knot-next" aria-hidden="true">
      <path d={toPath(pts)} pathLength={1} stroke="#b0157a" strokeWidth={2.6 / k} fill="none" strokeLinecap="round" className="knot-next-line" />
      <path d={`M${head[0]} L${a.x.toFixed(1)} ${a.y.toFixed(1)} L${head[1]}`} stroke="#b0157a" strokeWidth={2.6 / k} fill="none" strokeLinecap="round" strokeLinejoin="round" className="knot-next-head" />
    </g>
  )
}

/** The finished knot, or one step of tying it (for quiz pictures and flashcards). */
export function KnotPicture({ id, step }: { id: KnotId; step?: number }) {
  const k = KNOT_DRAWINGS[id]
  const s = step === undefined ? k.steps[k.steps.length - 1] : k.steps[step]
  return <KnotFigure shape={k.shapes[s.shape]} cuts={s.cuts} label={step === undefined ? 'Drawing of a finished knot' : 'Drawing of a knot, partly tied'} className="knot-fig knot-pic" />
}
