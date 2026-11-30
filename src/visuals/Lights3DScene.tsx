import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Shape, type Group, type Object3D } from 'three'
import { Stage } from '../three/Stage'
import { MASTHEAD_H, visible } from './NavLights'
import { arcTheta, fansFor, FAN_R, lamps3d, vesselYaw, type Fan } from './lights3d'
import { aspectDelta } from './nightScene'
import { norm } from './sailing'
import type { LightVessel } from './spec'

/**
 * The 3D night-lights scene (#432), loaded lazily by LightsExplorer through src/three/lazy3d. A vessel on dark water
 * with its lamps (NavLights `lampsFor`) and their arcs laid out on the water (`ARCS`), seen from the observer's
 * bearing. The camera stays put and the vessel turns, so the lamps lit are always `visible(id, bearing)`: the same
 * test the 2D NightView uses. Moving between bearings eases round the short way, lighting and dimming lamps as each
 * arc edge passes; under reduced motion it jumps.
 */

export interface Lights3DProps {
  vessel: LightVessel
  /** the observer's relative bearing from the vessel's bow, degrees clockwise */
  aspect: number
  reduce: boolean
  label: string
}

const NIGHT = '#050d16'
const WATER = '#071a2b'
const ASPECT = 320 / 200
/** the camera's height above the water, as an angle: a little above deck level, as from another boat's cockpit */
const ELEVATION = 0.42

/** A vessel's hull outline from above (x to starboard, y forward), about 10 long like NavLights' frame. */
function hullShape() {
  const s = new Shape()
  s.moveTo(0, 5.3)
  s.quadraticCurveTo(2.2, 3.4, 2.3, 0.6)
  s.quadraticCurveTo(2.3, -3.2, 1.7, -4.7)
  s.lineTo(-1.7, -4.7)
  s.quadraticCurveTo(-2.3, -3.2, -2.3, 0.6)
  s.quadraticCurveTo(-2.2, 3.4, 0, 5.3)
  return s
}

function Hull({ small }: { small: boolean }) {
  const shape = useMemo(() => hullShape(), [])
  const k = small ? 0.5 : 1
  return (
    <group scale={[k, 1, k]}>
      {/* laid flat: the outline's y becomes -z (forward) and the extrusion becomes height */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]}>
        <extrudeGeometry args={[shape, { depth: small ? 0.7 : 1.25, bevelEnabled: false }]} />
        <meshBasicMaterial color="#1d3a52" />
      </mesh>
      {!small && (
        <mesh position={[0, MASTHEAD_H / 2, 0]}>
          <cylinderGeometry args={[0.07, 0.09, MASTHEAD_H, 8]} />
          <meshBasicMaterial color="#35597a" />
        </mesh>
      )}
    </group>
  )
}

/** One arc on the water: a sector (sidelights, sternlight, masthead) or an all-round disc or ring. */
function FanMesh({ fan, y }: { fan: Fan; y: number }) {
  const opacity = fan.kind === 'sector' ? (fan.id === 'masthead' ? 0.16 : fan.id === 'stern' ? 0.3 : 0.38) : fan.ring ? 0.85 : 0.2
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      {fan.kind === 'sector' ? (
        <circleGeometry args={[fan.r, 48, arcTheta(fan).start, arcTheta(fan).length]} />
      ) : fan.ring ? (
        <ringGeometry args={[fan.r - 0.18, fan.r + 0.18, 96]} />
      ) : (
        <circleGeometry args={[fan.r, 96]} />
      )}
      <meshBasicMaterial color={fan.color} transparent opacity={opacity} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** Faint fixed stars on a dome behind the scene, placed deterministically. */
function Stars() {
  const geo = useMemo(() => {
    const n = 90
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const az = ((i * 137.508) % 360) * (Math.PI / 180)
      const el = 0.08 + ((i * 0.618) % 1) * 0.9
      const r = 120
      p.set([r * Math.cos(el) * Math.sin(az), r * Math.sin(el), r * Math.cos(el) * Math.cos(az)], i * 3)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(p, 3))
    return g
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <points geometry={geo}>
      <pointsMaterial color="#ffffff" size={1.6} sizeAttenuation={false} transparent opacity={0.4} />
    </points>
  )
}

/** The vessel, its lamps and arcs, turned so the observer is at `aspect`; eases there unless `reduce`. */
function Vessel({ vessel, aspect, reduce }: Omit<Lights3DProps, 'label'>) {
  const lamps = useMemo(() => lamps3d(vessel), [vessel])
  const fans = useMemo(() => fansFor(vessel), [vessel])
  const g = useRef<Group>(null)
  const lampRefs = useRef<(Object3D | null)[]>([])
  const shown = useRef(aspect)
  const invalidate = useThree(s => s.invalidate)

  const apply = (b: number) => {
    if (g.current) g.current.rotation.y = vesselYaw(b)
    lamps.forEach((l, i) => {
      const o = lampRefs.current[i]
      if (o) o.visible = visible(l.id, b)
    })
  }

  useLayoutEffect(() => {
    if (reduce) shown.current = aspect
    apply(shown.current)
    invalidate()
    // apply reads only refs and `lamps`, which the vessel key covers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect, reduce, lamps, invalidate])

  useFrame((_, dt) => {
    const d = aspectDelta(shown.current, aspect)
    if (Math.abs(d) < 0.05) {
      if (shown.current !== aspect) {
        shown.current = aspect
        apply(aspect)
        invalidate()
      }
      return
    }
    shown.current = norm(shown.current + d * Math.min(1, dt * 8))
    apply(shown.current)
    invalidate()
  })

  return (
    <group ref={g}>
      <Hull small={vessel === 'small'} />
      {fans.map((f, i) => (
        <FanMesh key={f.id} fan={f} y={0.02 + i * 0.012} />
      ))}
      {lamps.map((l, i) => (
        <group
          key={l.key}
          position={l.pos}
          ref={o => {
            lampRefs.current[i] = o
          }}
        >
          <mesh>
            <sphereGeometry args={[0.3, 16, 12]} />
            <meshBasicMaterial color={l.color} />
          </mesh>
          <mesh>
            <sphereGeometry args={[1.1, 16, 12]} />
            <meshBasicMaterial color={l.color} transparent opacity={0.28} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export default function Lights3DScene({ vessel, aspect, reduce, label }: Lights3DProps) {
  return (
    <Stage label={label} box={{ w: FAN_R * 3.2, h: 21 }} aspect={ASPECT} view={{ az: 0, el: ELEVATION }} reduce={reduce} background={NIGHT} lights={false} orbit={false} className="lights-3d">
      {/* lift the picture so the masthead and the near arcs both fit */}
      <group position={[0, -2.3, 0]}>
        <Stars />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[60, 64]} />
          <meshBasicMaterial color={WATER} />
        </mesh>
        <Vessel vessel={vessel} aspect={aspect} reduce={reduce} />
      </group>
    </Stage>
  )
}
