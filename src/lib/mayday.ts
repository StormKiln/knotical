/**
 * The spoken form of the Mayday script built in MaydayBuilder (#427), in the same order as the on-screen script.
 * The optional call sign or MMSI ("if you have one") is left out. The boat description is the student's, defaulting to the
 * lesson's own example, so the model call keeps every part of the call the lesson teaches.
 * "Mayday" is written in normal case so speech engines say the word rather than spell the capitals.
 */
/** The lesson's example description, the builder's starting value. */
export const EXAMPLE_DESCRIPTION = '8 metre white sailboat'

/** The number of people the script states: a whole number, at least 1. */
export const maydayPeople = (people: number) => (Number.isFinite(people) && people > 0 ? Math.floor(people) : 1)

export function maydaySpoken(boat: string, where: string, what: string, people: number, description = EXAMPLE_DESCRIPTION): string {
  const b = boat.trim() || 'your boat'
  const n = maydayPeople(people)
  const parts = [
    'Mayday, Mayday, Mayday.',
    `This is ${b}, ${b}, ${b}.`,
    `Mayday ${b}.`,
    where.trim() && `My position is ${where.trim()}.`,
    what.trim() && `We are ${what.trim()}.`,
    'We require immediate assistance.',
    `${n} ${n === 1 ? 'person' : 'people'} on board.`,
    description.trim() && `${description.trim().replace(/[.\s]+$/, '')}.`,
    'Over.',
  ]
  return parts.filter(Boolean).join(' ')
}
