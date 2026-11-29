/** Feet to metres, exactly (1 ft = 0.3048 m), rounded sensibly: one decimal under 5 m, whole metres from 5 m. */
export function feetToMetres(ft: number): string {
  const m = ft * 0.3048
  if (m >= 5) return String(Math.round(m))
  return String(Math.round(m * 10) / 10)
}

/** “20 ft (6 m)”: keeps the slide's feet and gives the metric figure Canadian charts use (#358). */
export const ftM = (ft: number): string => `${ft} ft (${feetToMetres(ft)} m)`
