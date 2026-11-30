/** The spoken form of the Mayday script built in MaydayBuilder (#427). Same wording as the on-screen script, without the bracketed prompts. */
export function maydaySpoken(boat: string, where: string, what: string, people: number): string {
  const b = boat.trim() || 'your boat'
  const n = Number.isFinite(people) && people > 0 ? Math.floor(people) : 1
  const parts = [
    'MAYDAY, MAYDAY, MAYDAY.',
    `This is ${b}, ${b}, ${b}.`,
    `MAYDAY ${b}.`,
    where.trim() && `My position is ${where.trim()}.`,
    what.trim() && `We are ${what.trim()}.`,
    'We require immediate assistance.',
    `${n} ${n === 1 ? 'person' : 'people'} on board.`,
    'Over.',
  ]
  return parts.filter(Boolean).join(' ')
}
