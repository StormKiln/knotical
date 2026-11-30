import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import '../three.css'

/**
 * The shared 3D stage (#431; see lazy3d.tsx for how the pieces fit). Import this only from a lazy scene module:
 * it pulls in three.js. One Canvas, rendered on demand (nothing is drawn while nothing moves), with:
 * - soft, even lighting that reads well on rope, wood and metal, and a pale sky background like the 2D figures;
 * - a camera framed on a w × h box at the origin (`fitDistance`), looking from `view` (azimuth and elevation in
 *   radians) so the depth shows from the start;
 * - drag to orbit (no zoom or pan, so the page still scrolls with the wheel; on touch, only a sideways drag orbits and
 *   an up or down swipe scrolls the page, see three.css); `resetKey` changing puts the view back.
 * A scene that needs its own look (a night scene) passes `background` and `lights={false}` and adds its own lights.
 * A scene that moves its own model instead (the night-lights orbit, #432) passes `orbit={false}`: no controls; the
 * camera stays where `view` puts it, looking at the origin.
 * If the browser takes the WebGL context away while the scene is up (the GPU resets, or too many contexts), the Stage
 * throws, so the lazy3d error boundary shows the 2D figure and the widget drops 3D, instead of a blank picture.
 */

export const FOV = 32
export const BACKGROUND = '#eef4f7'

/** How far back a camera with this field of view must stand to show a w × h box, for a canvas of this aspect. */
export function fitDistance(w: number, h: number, aspect: number, fov = FOV): number {
  const t = Math.tan(((fov / 2) * Math.PI) / 180)
  return Math.max(h / 2 / t, w / 2 / (t * aspect))
}

export function Lights() {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#9fb0bd', 1.1]} />
      <directionalLight position={[-0.4, 0.8, 1]} intensity={1.8} />
      <directionalLight position={[0.7, -0.3, 0.6]} intensity={0.45} />
    </>
  )
}

export interface StageProps {
  /** what the picture shows, for screen readers */
  label: string
  /** width and height of the box to frame, in scene units, and the canvas's aspect (width / height) */
  box: { w: number; h: number }
  aspect: number
  /** where the camera starts: azimuth (positive = from the right) and elevation, radians */
  view?: { az: number; el: number }
  /** change it to put the camera back where it started */
  resetKey?: number
  /** under reduced motion the orbit stops dead instead of gliding */
  reduce?: boolean
  /** the sky colour behind the scene (default the 2D figures' pale sky) */
  background?: string
  /** the shared daylight `Lights`; false when the scene lights itself */
  lights?: boolean
  /** false: no drag-to-orbit controls; the camera stays put (#432) */
  orbit?: boolean
  className?: string
  children: ReactNode
}

export function Stage({ label, box, aspect, view = { az: 0, el: 0 }, resetKey = 0, reduce = false, background = BACKGROUND, lights = true, orbit = true, className = '', children }: StageProps) {
  const d = fitDistance(box.w, box.h, aspect) * 1.05
  const pos: [number, number, number] = [d * Math.cos(view.el) * Math.sin(view.az), d * Math.sin(view.el), d * Math.cos(view.el) * Math.cos(view.az)]
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const first = useRef(true)
  const [lost, setLost] = useState(false)
  if (lost) throw new Error('WebGL context lost')
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    controls.current?.reset()
  }, [resetKey])
  return (
    <div className={`three-stage ${className}`} role="img" aria-label={label} style={{ aspectRatio: String(aspect), background }}>
      <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: FOV, position: pos, near: d / 20, far: d * 10 }} gl={{ antialias: true }} onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setLost(true), { once: true })}>
        <color attach="background" args={[background]} />
        {lights && <Lights />}
        {children}
        {orbit && <OrbitControls ref={controls} makeDefault enablePan={false} enableZoom={false} enableDamping={!reduce} rotateSpeed={0.7} />}
      </Canvas>
    </div>
  )
}
