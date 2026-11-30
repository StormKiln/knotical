/**
 * Pure logic for the crew-commands call-and-response drill (#420). Every call is the wording of the
 * Crew › Commands and responses lesson (COMMANDS table, COMMAND_WORDS, and its “Match each command” answers).
 * The roles are named as the lesson's table names them (command, response, alert, trim call), not by person.
 */

export type DrillMode = 'tack' | 'gybe' | 'other'
export type BeatKind = 'command' | 'response' | 'alert' | 'trim' | 'action'

/** One line of the transcript. `action` lines are what the crew do silently, so they are never spoken. */
export interface Beat {
  kind: BeatKind
  text: string
}

export interface Question {
  /** The call just heard (spoken, and shown in the transcript). */
  heard: Beat
  prompt: string
  /** What the student must pick: the next beat in the sequence. */
  answer: Beat
  /** All four choices, in display order. */
  options: string[]
  /** Why the answer is right, in the lesson's words. */
  why: string
}

export const MODE_LABEL: Record<DrillMode, string> = { tack: 'Tacking', gybe: 'Gybing', other: 'Other commands' }

const q = (s: string) => `“${s}”`

/** Lesson wording: COMMANDS rows, with the command's two equivalent forms (“Ready about” = “Prepare to tack”). */
const SEQUENCES = {
  tack: { commands: [q('Ready about'), q('Prepare to tack')], response: q('Ready'), alert: q('Helm’s a-lee'), trim: q('Trim for close-hauled') },
  gybe: { commands: [q('Ready to gybe'), q('Prepare to gybe')], response: q('Ready'), alert: q('Gybe-ho'), trim: q('Trim for broad reach') },
} as const

/** Wrong choices for each step. All come from the lesson's own table and none could also fit the step. */
const WRONG = {
  tack: { response: [q('Helm’s a-lee'), q('Gybe-ho'), q('Harden sheets')], alert: [q('Gybe-ho'), q('Prepare to gybe'), q('Bear away')], trim: [q('Gybe-ho'), q('Ready about'), q('Helm’s a-lee')] },
  gybe: { response: [q('Gybe-ho'), q('Helm’s a-lee'), q('Ease sheets')], alert: [q('Helm’s a-lee'), q('Prepare to tack'), q('Head up')], trim: [q('Helm’s a-lee'), q('Prepare to gybe'), q('Gybe-ho')] },
} as const

const WHY = {
  response: 'The crew answer “Ready” when they are prepared (the table’s Response column).',
  tack: { alert: '“Helm’s a-lee”: the tiller is being pushed to leeward and the boat is turning into the wind now.', trim: 'After the tack the helm calls “Trim for …” with the new point of sail, here “Trim for close-hauled”: the crew set the sails for it until the telltales fly.' },
  gybe: { alert: '“Gybe-ho”: the stern is crossing the wind and the boom is coming across. Heads down.', trim: 'After the gybe the helm calls “Trim for …” with the new point of sail, here “Trim for broad reach”: the crew set the sails for it until the telltales fly.' },
} as const

/** The four commands with no spoken response (lesson “Match each command” answers). */
export const OTHER_COMMANDS: { command: string; does: string }[] = [
  { command: q('Head up'), does: 'Turn towards the wind' },
  { command: q('Bear away'), does: 'Turn away from the wind' },
  { command: q('Ease sheets'), does: 'Let the sheets out' },
  { command: q('Harden sheets'), does: 'Pull the sheets in' },
]

/** Same choices, new order each step and round, with no randomness so tests and replays are repeatable. */
function rotate<T>(list: readonly T[], by: number): T[] {
  const n = by % list.length
  return [...list.slice(n), ...list.slice(0, n)]
}

/** The beats of a whole tack or gybe, in order: command, response, alert, trim call. */
export function sequenceBeats(mode: 'tack' | 'gybe', round: number): Beat[] {
  const s = SEQUENCES[mode]
  return [
    { kind: 'command', text: s.commands[round % s.commands.length] },
    { kind: 'response', text: s.response },
    { kind: 'alert', text: s.alert },
    { kind: 'trim', text: s.trim },
  ]
}

/** The questions for one run of the drill. `round` varies the opening command and the order of the choices. */
export function buildDrill(mode: DrillMode, round = 0): Question[] {
  if (mode === 'other') {
    const meanings = OTHER_COMMANDS.map(c => c.does)
    return rotate(OTHER_COMMANDS, round).map((c, i) => ({
      heard: { kind: 'command', text: c.command },
      prompt: 'There is no spoken response to this command. What do the crew do?',
      answer: { kind: 'action', text: c.does },
      options: rotate(meanings, round + i),
      why: 'These four commands have no spoken response in the lesson’s table; the crew simply do them.',
    }))
  }
  const beats = sequenceBeats(mode, round)
  const wrong = WRONG[mode]
  const steps: { prompt: string; wrong: readonly string[]; why: string }[] = [
    { prompt: 'Pick the crew’s response.', wrong: wrong.response, why: WHY.response },
    { prompt: 'Pick the alert that comes next.', wrong: wrong.alert, why: WHY[mode].alert },
    { prompt: 'The manoeuvre is done. Pick the call that follows.', wrong: wrong.trim, why: WHY[mode].trim },
  ]
  return steps.map((s, i) => ({
    heard: beats[i],
    prompt: s.prompt,
    answer: beats[i + 1],
    options: rotate([beats[i + 1].text, ...s.wrong], round + i),
    why: s.why,
  }))
}

/** What is spoken for a beat: the words without the quotation marks. */
export const spokenText = (b: Beat) => b.text.replace(/[“”]/g, '')
