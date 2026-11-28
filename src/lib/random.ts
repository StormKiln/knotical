export const rand = (n: number) => Math.floor(Math.random() * n)
export const pick = <T,>(a: readonly T[]): T => a[rand(a.length)]
export function shuffle<T>(a: readonly T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export const sample = <T,>(a: readonly T[], n: number) => shuffle(a).slice(0, n)
export const between = (lo: number, hi: number) => lo + rand(hi - lo + 1)
export const coin = () => Math.random() < 0.5

/** A shuffle that is never in the original order (for 2+ items), so a matching column is never pre-solved. */
export function shuffleMoved<T>(a: readonly T[]): T[] {
  if (a.length < 2) return [...a]
  for (let i = 0; i < 10; i++) {
    const s = shuffle(a)
    if (s.some((x, j) => x !== a[j])) return s
  }
  return [...a.slice(1), a[0]]
}
