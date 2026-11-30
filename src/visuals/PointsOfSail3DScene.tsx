import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, DoubleSide, Quaternion, Shape, Vector3, type Group } from 'three'
import { Stage } from '../three/Stage'
import { BOAT, GOOSENECK, HOUNDS, JIB_HEAD, JIB_TACK, MASTHEAD, approach, bellyDir, boomEnd, hullArrays, jibClew, rigFor, sailArrays, windFrom, type MeshArrays, type P3 } from './sail3d'

/**
 * The points-of-sail dial's 3D boat (#433), loaded lazily by PointsOfSailDial through src/three/lazy3d. The dial
 * drives it: the boom and jib swing to `trim()`'s angles, the hull heels (illustratively) and the sails luff in irons.
 * It starts seen from dead astern, so port is on the left and starboard on the right; the navy arrow on the water is the wind.
 */

export interface PointsOfSail3DProps {
  heading: number
  wingOnWing: boolean
  label: string
  reduce: boolean
  resetKey: number
}

const ASPECT = 5 / 4
/** the camera starts dead astern, so port is exactly on the left and starboard on the right, and raised enough to
 * see the wind arrow on the water and the jib past the main at every heading */
const VIEW = { az: 0, el: 0.6 }
const NAVY = '#0f3a5c'
const SAIL = '#fbfbf7'
/** lift the scene so the frame centres on the boat between keel and masthead */
const LIFT = -4.8
/** where the wind arrow sits on the water: abeam on the windward side, away from the sails (so it never hides behind
 * them or the boat, even with the wind dead ahead or dead astern), shifted fore or aft towards where the wind comes
 * from; and the water's radius */
const WIND_X = 6
const WIND_Z = 2
const WATER_R = 10

function toGeometry(a: MeshArrays) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(a.positions, 3))
  g.setIndex(new BufferAttribute(a.indices, 1))
  g.computeVertexNormals()
  return g
}

const UP = new Vector3(0, 1, 0)

/** A thin cylinder from a to b (spars and stays). */
function Spar({ a, b, r, color = NAVY }: { a: P3; b: P3; r: number; color?: string }) {
  const va = new Vector3(a.x, a.y, a.z)
  const vb = new Vector3(b.x, b.y, b.z)
  const len = va.distanceTo(vb)
  const q = new Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize())
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q}>
      <cylinderGeometry args={[r, r, len, 10]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  )
}

function Hull() {
  const geo = useMemo(() => toGeometry(hullArrays()), [])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#ffffff" roughness={0.55} side={DoubleSide} />
      </mesh>
      {/* the keel fin and rudder */}
      <mesh position={[0, -BOAT.draft - BOAT.keel.depth / 2 + 0.1, BOAT.keel.z]}>
        <boxGeometry args={[0.18, BOAT.keel.depth, BOAT.keel.chord]} />
        <meshStandardMaterial color="#33414f" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.7, BOAT.length / 2 - 0.5]}>
        <boxGeometry args={[0.1, 1.1, 0.5]} />
        <meshStandardMaterial color="#33414f" roughness={0.7} />
      </mesh>
    </group>
  )
}

/** A sail mesh whose vertices the boat rewrites in place each frame the rig moves. */
function useSailGeometry() {
  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const a = sailArrays({ tack: GOOSENECK, head: MASTHEAD, clew: boomEnd(0) }, { x: 1, y: 0, z: 0 }, 0, false)
    g.setAttribute('position', new BufferAttribute(a.positions, 3))
    g.setIndex(new BufferAttribute(a.indices, 1))
    return g
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  return geo
}

function write(geo: BufferGeometry, a: MeshArrays) {
  const p = geo.getAttribute('position') as BufferAttribute
  ;(p.array as Float32Array).set(a.positions)
  p.needsUpdate = true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
}

/** The wind arrow's outline, pointing along +y: a shaft and a broad head, flat so it reads from above. */
const ARROW = (() => {
  const L = 4.4
  const w = 0.22
  const hw = 0.75
  const hl = 1.5
  const sh = new Shape()
  sh.moveTo(-w, -L / 2)
  sh.lineTo(w, -L / 2)
  sh.lineTo(w, L / 2 - hl)
  sh.lineTo(hw, L / 2 - hl)
  sh.lineTo(0, L / 2)
  sh.lineTo(-hw, L / 2 - hl)
  sh.lineTo(-w, L / 2 - hl)
  sh.closePath()
  return sh
})()

/**
 * The wind: a navy arrow lying flat on the water beside the boat, pointing the way the wind blows. Flat on the water
 * and seen from above, it reads at every heading, even dead ahead or dead astern.
 */
function WindArrow3D({ heading }: { heading: number }) {
  const f = windFrom(heading)
  // windward: the side the wind comes over; head to wind or dead downwind, the side opposite the boom
  const windward = Math.abs(f.x) > 1e-6 ? Math.sign(f.x) : -rigFor(heading).side
  return (
    <group position={[windward * WIND_X, 0.04, f.z * WIND_Z]} rotation={[0, Math.atan2(f.x, f.z), 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[ARROW]} />
        <meshStandardMaterial color={NAVY} roughness={0.5} side={DoubleSide} />
      </mesh>
    </group>
  )
}

/** The boat: eases its boom, jib and heel to the rig for the heading (or jumps there under reduced motion). */
function Boat({ heading, wingOnWing, reduce }: { heading: number; wingOnWing: boolean; reduce: boolean }) {
  const target = useMemo(() => rigFor(heading, wingOnWing), [heading, wingOnWing])
  const shown = useRef({ boom: target.boom, jib: target.jib, heel: target.heel, phase: 0.25 })
  const roll = useRef<Group>(null)
  const boom = useRef<Group>(null)
  const invalidate = useThree(s => s.invalidate)
  const main = useSailGeometry()
  const jib = useSailGeometry()

  const draw = useCallback(() => {
    const s = shown.current
    const f = windFrom(heading)
    const wind = { x: -f.x, y: 0, z: -f.z }
    const m = { tack: GOOSENECK, head: MASTHEAD, clew: boomEnd(s.boom) }
    const j = { tack: JIB_TACK, head: JIB_HEAD, clew: jibClew(s.jib) }
    const camber = target.luffing ? 0.02 : 0.11
    write(main, sailArrays(m, bellyDir(m, wind, target.side), camber, target.luffing, s.phase))
    write(jib, sailArrays(j, bellyDir(j, wind, wingOnWing ? -target.side : target.side), camber, target.luffing, s.phase + 0.3))
    if (boom.current) boom.current.rotation.y = s.boom
    if (roll.current) roll.current.rotation.z = -s.heel
  }, [heading, wingOnWing, target, main, jib])

  useLayoutEffect(() => {
    if (reduce) Object.assign(shown.current, { boom: target.boom, jib: target.jib, heel: target.heel, phase: 0.25 })
    draw()
    invalidate()
  }, [target, reduce, draw, invalidate])

  useFrame((_, dt) => {
    const s = shown.current
    const moving = s.boom !== target.boom || s.jib !== target.jib || s.heel !== target.heel
    const flapping = target.luffing && !reduce
    if (!moving && !flapping) return
    s.boom = approach(s.boom, target.boom, dt)
    s.jib = approach(s.jib, target.jib, dt)
    s.heel = approach(s.heel, target.heel, dt)
    if (flapping) s.phase = (s.phase + dt * 1.6) % 1
    draw()
    invalidate()
  })

  return (
    <group ref={roll}>
      <Hull />
      <Spar a={{ x: 0, y: BOAT.freeboard - 0.05, z: BOAT.mast.z }} b={MASTHEAD} r={0.09} />
      {/* the boom: pivots about the mast at the gooseneck, pointing aft */}
      <group ref={boom} position={[GOOSENECK.x, GOOSENECK.y, GOOSENECK.z]}>
        <mesh position={[0, 0, BOAT.boom.length / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, BOAT.boom.length, 10]} />
          <meshStandardMaterial color={NAVY} roughness={0.6} />
        </mesh>
      </group>
      <Spar a={{ ...JIB_TACK, y: JIB_TACK.y - 0.1 }} b={HOUNDS} r={0.025} color="#5d6b78" />
      <Spar a={MASTHEAD} b={{ x: 0, y: BOAT.freeboard + 0.2, z: BOAT.length / 2 - 0.15 }} r={0.025} color="#5d6b78" />
      {[main, jib].map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={SAIL} roughness={0.8} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

function Water() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
      <circleGeometry args={[WATER_R, 64]} />
      <meshStandardMaterial color="#9cc7e0" roughness={0.9} transparent opacity={0.85} />
    </mesh>
  )
}

export default function PointsOfSail3DScene({ heading, wingOnWing, label, reduce, resetKey }: PointsOfSail3DProps) {
  return (
    <Stage label={label} box={{ w: 17, h: 16.5 }} aspect={ASPECT} view={VIEW} resetKey={resetKey} reduce={reduce} className="pos-3d">
      <group position={[0, LIFT, 0]}>
        <Water />
        <WindArrow3D heading={heading} />
        <Boat heading={heading} wingOnWing={wingOnWing} reduce={reduce} />
      </group>
    </Stage>
  )
}
