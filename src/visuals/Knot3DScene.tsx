import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Color, Quaternion, Vector2, Vector3, type Group } from 'three'
import { Stage } from '../three/Stage'
import { tangents, tubeArrays } from '../three/tube'
import { CLEAT_HALF, cutPath, hornRadius, knotModel, segmentsBefore, toneAt, type Knot3DModel, type P3, type Prop3D, type Rope3D } from './knot3d'
import { INK, TONE } from './KnotSteps'
import type { Shape } from './knotRope'

/**
 * The knot viewer's 3D scene (#431), loaded lazily by KnotTying through src/three/lazy3d. The rope is a tube along
 * the drawing's own path, with real depth at each crossing (knot3d.ts), grown to the same cut as the 2D step;
 * drag it round, turn it with the buttons, or mirror it.
 */

export interface Knot3DProps {
  shape: Shape
  /** how far along each strand to draw (point index), as in KnotFigure */
  cuts: readonly number[]
  next: { strand: number; to: number } | null
  mirror: boolean
  /** extra turn about the vertical, radians (the Turn buttons) */
  yaw: number
  resetKey: number
  label: string
  reduce: boolean
}

const RADIAL = 14
/** strand lay: three strands, one turn every this many rope diameters */
const LAY_PITCH = 2.6
const ASPECT = 320 / 220

const models = new WeakMap<Shape, Knot3DModel[]>()
function modelFor(shape: Shape, mirror: boolean) {
  let m = models.get(shape)
  if (!m) models.set(shape, (m = []))
  const k = mirror ? 1 : 0
  return (m[k] ??= knotModel(shape, mirror))
}

const rgb = (hex: string): [number, number, number] => {
  const c = new Color(hex)
  return [c.r, c.g, c.b]
}

function ropeGeometry(rope: Rope3D) {
  const fills = Object.fromEntries(Object.entries(TONE).map(([k, v]) => [k, { fill: rgb(v.fill), lay: rgb(v.lay) }]))
  let s = 0
  const arc = rope.pts.map((p, i) => (i ? (s += Math.hypot(p.x - rope.pts[i - 1].x, p.y - rope.pts[i - 1].y, p.z - rope.pts[i - 1].z)) : 0))
  const pitch = rope.r * 2 * LAY_PITCH
  const t = tubeArrays(rope.pts, rope.r, RADIAL, (i, k) => {
    const tone = fills[toneAt(rope.strand, rope.pts[i].t)]
    // three strands twisting along the rope: a darker groove between them
    const ph = (((k / RADIAL) * 3 + (arc[i] / pitch) * 3) % 1 + 1) % 1
    const groove = Math.max(0, 1 - Math.abs(ph - 0.5) * 4)
    const mix = 0.15 + 0.6 * groove
    return [tone.fill[0] + (tone.lay[0] - tone.fill[0]) * mix, tone.fill[1] + (tone.lay[1] - tone.fill[1]) * mix, tone.fill[2] + (tone.lay[2] - tone.fill[2]) * mix]
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(t.positions, 3))
  g.setAttribute('normal', new BufferAttribute(t.normals, 3))
  g.setAttribute('color', new BufferAttribute(t.colors, 3))
  g.setIndex(new BufferAttribute(t.indices, 1))
  g.computeBoundingSphere()
  return { g, segIndices: t.segIndices }
}

function Rope({ rope, cut }: { rope: Rope3D; cut: number }) {
  const geo = useMemo(() => ropeGeometry(rope), [rope])
  useEffect(() => () => geo.g.dispose(), [geo])
  const n = segmentsBefore(rope.pts, cut)
  useLayoutEffect(() => {
    geo.g.setDrawRange(0, n * geo.segIndices)
  }, [geo, n])
  const shown = cutPath(rope.pts, cut)
  const tip = shown[shown.length - 1]
  const tipTone = TONE[toneAt(rope.strand, tip.t)].fill
  const whipped = rope.strand.open !== 'end' && rope.strand.open !== 'both'
  const start = rope.pts[0]
  return (
    <group>
      <mesh geometry={geo.g}>
        <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
      </mesh>
      {/* the last partial segment, so the rope ends exactly at the cut */}
      {shown.length >= 2 && <Segment a={shown[Math.max(0, shown.length - 2)]} b={tip} r={rope.r} color={tipTone} />}
      <mesh position={[start.x, start.y, start.z]}>
        <sphereGeometry args={[rope.r, RADIAL, 10]} />
        <meshStandardMaterial color={TONE[toneAt(rope.strand, 0)].fill} roughness={0.85} />
      </mesh>
      <mesh position={[tip.x, tip.y, tip.z]}>
        <sphereGeometry args={[rope.r * (whipped ? 1.04 : 1), RADIAL, 10]} />
        <meshStandardMaterial color={whipped ? INK : tipTone} roughness={0.7} />
      </mesh>
    </group>
  )
}

const UP = new Vector3(0, 1, 0)

/** A short cylinder from a to b. */
function Segment({ a, b, r, color }: { a: P3; b: P3; r: number; color: string }) {
  const va = new Vector3(a.x, a.y, a.z)
  const vb = new Vector3(b.x, b.y, b.z)
  const len = va.distanceTo(vb)
  if (len < 1e-3) return null
  const q = new Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize())
  const mid = va.add(vb).multiplyScalar(0.5)
  return (
    <mesh position={mid} quaternion={q}>
      <cylinderGeometry args={[r, r, len, RADIAL, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

/** Where the working end goes next: a thin magenta line along the path, with an arrowhead. */
function NextLine({ rope, from, to }: { rope: Rope3D; from: number; to: number }) {
  const pts = useMemo(() => cutPath(rope.pts, to).filter(p => p.t >= from), [rope, from, to])
  const geo = useMemo(() => {
    if (pts.length < 2) return null
    const t = tubeArrays(pts, 1.3, 6, () => [0.69, 0.08, 0.48])
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(t.positions, 3))
    g.setAttribute('normal', new BufferAttribute(t.normals, 3))
    g.setIndex(new BufferAttribute(t.indices, 1))
    return g
  }, [pts])
  useEffect(() => () => geo?.dispose(), [geo])
  if (!geo) return null
  const end = pts[pts.length - 1]
  const dir = tangents(pts)[pts.length - 1]
  const q = new Quaternion().setFromUnitVectors(UP, new Vector3(dir.x, dir.y, dir.z))
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#b0157a" roughness={0.6} />
      </mesh>
      <mesh position={[end.x, end.y, end.z]} quaternion={q}>
        <coneGeometry args={[3.6, 9, 12]} />
        <meshStandardMaterial color="#b0157a" roughness={0.6} />
      </mesh>
    </group>
  )
}

const WOOD = '#d2a66c'
const METAL = '#b9c3cc'

function Prop({ prop }: { prop: Prop3D }) {
  if (prop.kind === 'post') {
    const h = prop.top - prop.bottom
    return (
      <mesh position={[prop.x, prop.bottom + h / 2, 0]}>
        <cylinderGeometry args={[prop.r, prop.r, h, 40]} />
        <meshStandardMaterial color={WOOD} roughness={0.9} />
      </mesh>
    )
  }
  return <Cleat x={prop.x} y={prop.y} deck={prop.deck} />
}

/** A horn cleat lying along x, its horns' axis at depth 0, bolted to a deck behind. */
function Cleat({ x, y, deck }: { x: number; y: number; deck: number }) {
  // the horn's outline, turned: a tip of radius 0 would pinch the normals, so keep it just above
  const profile = useMemo(() => Array.from({ length: 41 }, (_, i) => -CLEAT_HALF + (2 * CLEAT_HALF * i) / 40).map(dx => new Vector2(Math.max(0.05, hornRadius(dx)), dx)), [])
  return (
    <group position={[x, y, 0]}>
      {/* the lathe turns about y; lay it along x */}
      <mesh rotation={[0, 0, -Math.PI / 2]}>
        <latheGeometry args={[profile, 28]} />
        <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.5} />
      </mesh>
      {[-24, 24].map(px => (
        <mesh key={px} position={[px, 0, deck / 2]}>
          <boxGeometry args={[12, 8, -deck]} />
          <meshStandardMaterial color={METAL} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0, deck]}>
        <circleGeometry args={[420, 64]} />
        <meshStandardMaterial color="#e1e7ec" roughness={0.95} />
      </mesh>
    </group>
  )
}

/** The model, turned smoothly to the Turn buttons' angle (or straight there under reduced motion). */
function Turntable({ yaw, reduce, children }: { yaw: number; reduce: boolean; children: ReactNode }) {
  const g = useRef<Group>(null)
  const invalidate = useThree(s => s.invalidate)
  useLayoutEffect(() => {
    if (reduce && g.current) g.current.rotation.y = yaw
    invalidate()
  }, [yaw, reduce, invalidate])
  useFrame((_, dt) => {
    const o = g.current
    if (!o) return
    const d = yaw - o.rotation.y
    if (Math.abs(d) < 1e-3) {
      o.rotation.y = yaw
      return
    }
    o.rotation.y += d * Math.min(1, dt * 7)
    invalidate()
  })
  return <group ref={g}>{children}</group>
}

/** Render a frame whenever the rope grows. */
function Redraw({ dep }: { dep: string }) {
  const invalidate = useThree(s => s.invalidate)
  useEffect(() => invalidate(), [dep, invalidate])
  return null
}

export default function Knot3DScene({ shape, cuts, next, mirror, yaw, resetKey, label, reduce }: Knot3DProps) {
  const model = modelFor(shape, mirror)
  const lim = model.ropes.map((r, i) => cuts[i] ?? r.pts[r.pts.length - 1].t)
  // the cleat is drawn from above: lay its deck flat and look down on it, so turning it spins it on the deck
  const deck = model.prop?.kind === 'cleat'
  return (
    <Stage label={label} box={{ w: model.frame.w, h: model.frame.h }} aspect={ASPECT} view={deck ? { az: 0.3, el: 0.95 } : { az: 0.38, el: 0.32 }} resetKey={resetKey} reduce={reduce} className="knot-3d">
      <Redraw dep={lim.join(',') + (next ? `>${next.strand}:${next.to}` : '')} />
      <Turntable yaw={yaw} reduce={reduce}>
        <group rotation={deck ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}>
          {model.prop && <Prop prop={model.prop} />}
          {model.ropes.map((r, i) => (
            <Rope key={i} rope={r} cut={lim[i]} />
          ))}
          {next && <NextLine rope={model.ropes[next.strand]} from={lim[next.strand]} to={next.to} />}
        </group>
      </Turntable>
    </Stage>
  )
}
