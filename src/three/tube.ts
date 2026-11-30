/**
 * A tube round a path of points, as plain arrays for a three.js BufferGeometry (#431). Rings sit at the points
 * themselves (one ring per point, framed by parallel transport so the tube never twists or flips), which keeps
 * a prefix of the path a prefix of the index buffer: drawing the first n segments is `setDrawRange(0, n * ringIndices)`.
 * No three.js import, so it is unit-tested in node and can be shared by any scene that draws rope or line.
 */

export interface V3 {
  x: number
  y: number
  z: number
}

export interface TubeArrays {
  positions: Float32Array
  normals: Float32Array
  colors: Float32Array
  indices: Uint32Array
  /** index count for one segment between two rings */
  segIndices: number
}

const norm = (v: V3): V3 => {
  const l = Math.hypot(v.x, v.y, v.z) || 1
  return { x: v.x / l, y: v.y / l, z: v.z / l }
}
const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x })
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z

/** Tangent at each point (central differences). */
export function tangents(pts: readonly V3[]): V3[] {
  const n = pts.length
  return pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    return norm({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z })
  })
}

/**
 * @param color rgb (0–1) for ring `i`, around-the-tube vertex `k` of `radial`; lets a caller band the colours along
 * the rope and draw the lay of its strands
 */
export function tubeArrays(pts: readonly V3[], r: number, radial: number, color: (i: number, k: number) => readonly [number, number, number]): TubeArrays {
  const n = pts.length
  const T = tangents(pts)
  // first normal: any direction square to the first tangent
  const seed = Math.abs(T[0].z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 }
  let N = norm(cross(cross(T[0], seed), T[0]))
  const ring = radial + 1
  const positions = new Float32Array(n * ring * 3)
  const normals = new Float32Array(n * ring * 3)
  const colors = new Float32Array(n * ring * 3)
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      // parallel transport: take the last normal and remove its component along the new tangent
      const t = T[i]
      const d = dot(N, t)
      N = norm({ x: N.x - t.x * d, y: N.y - t.y * d, z: N.z - t.z * d })
    }
    const B = cross(T[i], N)
    const p = pts[i]
    for (let k = 0; k <= radial; k++) {
      const a = (k / radial) * Math.PI * 2
      const c = Math.cos(a)
      const s = Math.sin(a)
      const nx = c * N.x + s * B.x
      const ny = c * N.y + s * B.y
      const nz = c * N.z + s * B.z
      const o = (i * ring + k) * 3
      positions[o] = p.x + r * nx
      positions[o + 1] = p.y + r * ny
      positions[o + 2] = p.z + r * nz
      normals[o] = nx
      normals[o + 1] = ny
      normals[o + 2] = nz
      const col = color(i, k)
      colors[o] = col[0]
      colors[o + 1] = col[1]
      colors[o + 2] = col[2]
    }
  }
  const segIndices = radial * 6
  const indices = new Uint32Array(Math.max(0, n - 1) * segIndices)
  let w = 0
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < radial; k++) {
      const a = i * ring + k
      const b = (i + 1) * ring + k
      // counter-clockwise seen from outside, so the faces point out
      indices[w++] = a
      indices[w++] = a + 1
      indices[w++] = b
      indices[w++] = b
      indices[w++] = a + 1
      indices[w++] = b + 1
    }
  return { positions, normals, colors, indices, segIndices }
}
