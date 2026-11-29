import { norm } from './sailing'

/** The centre the right-of-way pictures turn about (the point the boats converge on). */
export const CENTRE = { x: 200, y: 155 }

/** Turn a point and heading clockwise by `theta` degrees about the picture's centre. */
export function turn<T extends { x: number; y: number; heading: number }>(p: T, theta: number): T {
  if (!theta) return p
  const r = (theta * Math.PI) / 180
  const vx = p.x - CENTRE.x
  const vy = p.y - CENTRE.y
  return { ...p, heading: norm(p.heading + theta), x: CENTRE.x + vx * Math.cos(r) - vy * Math.sin(r), y: CENTRE.y + vx * Math.sin(r) + vy * Math.cos(r) }
}
