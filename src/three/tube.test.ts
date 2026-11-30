import { describe, expect, it } from 'vitest'
import { tubeArrays } from './tube'

const helix = Array.from({ length: 40 }, (_, i) => ({ x: Math.cos(i / 4) * 20, y: Math.sin(i / 4) * 20, z: i }))

describe('tubeArrays', () => {
  const t = tubeArrays(helix, 2, 8, () => [1, 0, 0])
  const v = (i: number) => [t.positions[i * 3], t.positions[i * 3 + 1], t.positions[i * 3 + 2]]

  it('puts every vertex one radius from its point', () => {
    for (let i = 0; i < helix.length; i++)
      for (let k = 0; k <= 8; k++) {
        const [x, y, z] = v(i * 9 + k)
        expect(Math.hypot(x - helix[i].x, y - helix[i].y, z - helix[i].z)).toBeCloseTo(2, 5)
      }
  })

  it('winds every face outwards', () => {
    for (let f = 0; f < t.indices.length; f += 3) {
      const [a, b, c] = [t.indices[f], t.indices[f + 1], t.indices[f + 2]].map(v)
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      const i = t.indices[f]
      const vn = [t.normals[i * 3], t.normals[i * 3 + 1], t.normals[i * 3 + 2]]
      expect(n[0] * vn[0] + n[1] * vn[1] + n[2] * vn[2]).toBeGreaterThan(0)
    }
  })

  it('lays segments out in path order, so a draw range shows a prefix of the path', () => {
    expect(t.indices.length).toBe((helix.length - 1) * t.segIndices)
    const firstSeg = Array.from(t.indices.slice(0, t.segIndices))
    expect(Math.max(...firstSeg)).toBeLessThan(2 * 9)
  })
})
