/**
 * Options that are numbers, bands, sizes or Rule numbers read best in ascending order, as on a paper exam, so a
 * multiple-choice item like that is sorted instead of shuffled (#357).
 */

/** The number an option leads with: "34 to 47 knots" 34, "Rule 7: …" 7, "1:20 000" 20000, "Under 12 knots" just below 12. */
function leadingNumber(option: string): number | null {
  const s = option.trim()
  const ratio = s.match(/^1:(\d+(?: \d{3})*)\b/)
  if (ratio) return Number(ratio[1].replace(/ /g, ''))
  const m = s.match(/^(about |approximately |under |over |less than |rule )?(\d+(?:[, ]\d{3})*(?:\.\d+)?)(?!\d|:\d)/i)
  if (!m) return null
  const n = Number(m[2].replace(/[, ]/g, ''))
  const word = (m[1] ?? '').toLowerCase()
  return word === 'under ' || word === 'less than ' ? n - 0.5 : word === 'over ' ? n + 0.5 : n
}

/**
 * The order (indexes into `options`) that puts numeric options in ascending order, or null when the options are not
 * all numeric or lead with the same number (a tie means the number alone doesn't say what the order should be).
 */
export function ascendingOrder(options: string[]): number[] | null {
  const keys = options.map(leadingNumber)
  if (options.length < 2 || keys.some(k => k === null) || new Set(keys).size !== keys.length) return null
  return options.map((_, i) => i).sort((a, b) => (keys[a] as number) - (keys[b] as number))
}
