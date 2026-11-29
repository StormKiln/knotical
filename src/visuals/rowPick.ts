/**
 * Which answer a right-of-way question's "You said" text stands for, so the review can draw the student's choice
 * beside the right one (#381). 'A'/'B' is the boat said to keep clear; 'both' is both altering to starboard.
 * Undefined when the text is not one of those (for example "both alter to port").
 */
export function pickedRowAnswer(given: string | undefined, you?: string): 'A' | 'B' | 'both' | undefined {
  if (!given) return undefined
  const boat = /^Boat ([AB]) keeps clear/.exec(given)
  if (boat) return boat[1] as 'A' | 'B'
  if (/^Both alter course to starboard/.test(given)) return 'both'
  // "you are at the helm" questions: give way means the helm's boat does
  if (you === 'A' && /^Give way/.test(given)) return 'A'
  if (you === 'A' && /^Stand on/.test(given)) return 'B'
  return undefined
}
