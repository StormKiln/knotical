/**
 * The VHF face (#426). Every sentence here is the radio lesson's own wording (sectionsE “basics” and “mayday”, and
 * terms.ts VHF_BASICS / VHF_CALLS). The course does not explain squelch, dual watch or high/low power, so those
 * controls say so instead of guessing.
 */

export type ChannelId = '16' | '70' | 'working' | 'weather'

export interface RadioChannel {
  id: ChannelId
  /** shown on the display */
  display: string
  /** the name on the selector */
  label: string
  explain: string
}

export const CHANNELS: RadioChannel[] = [
  {
    id: '16',
    display: '16',
    label: 'Channel 16',
    explain: 'The international distress, safety and calling channel. Monitor it whenever you’re underway. Canadian Coast Guard MCTS stations keep watch on it.',
  },
  {
    id: '70',
    display: '70',
    label: 'Channel 70 (DSC)',
    explain: 'The DSC channel, for digital alerts only. It is never used for voice: follow a DSC alert with the voice call on 16.',
  },
  {
    id: 'working',
    display: 'WORKING',
    label: 'A working channel',
    explain: 'After a call on 16, agree on a working channel and both switch to it, to keep 16 clear. Long messages are announced on 16 and read on a working channel.',
  },
  {
    id: 'weather',
    display: 'WEATHER',
    label: 'Weather broadcast',
    explain: 'The Canadian Coast Guard’s Continuous Marine Broadcast: forecasts, warnings and conditions, repeating around the clock. Its channel is listed for your area in Radio Aids to Marine Navigation (on the Great Lakes, for example, 21B or 83B).',
  },
]

export const channel = (id: ChannelId) => CHANNELS.find(c => c.id === id)!

export type ControlId = 'distress' | 'squelch' | 'dual' | 'power'

export interface RadioControl {
  id: ControlId
  label: string
  explain: string
  /** false when the course text says nothing about it */
  covered: boolean
}

const NOT_COVERED = 'This course’s lessons don’t explain this control, so it isn’t explained here. Check your radio’s own manual.'

export const CONTROLS: RadioControl[] = [
  {
    id: 'distress',
    label: 'DISTRESS',
    covered: true,
    explain:
      'The red DSC button. A radio programmed with your MMSI sends a digital distress alert at the press of this button, including your position if it’s connected to GPS. Lift the cover and hold it for about 5 seconds; the alert goes out on channel 70. Then make the voice Mayday on channel 16. This practice face never sends anything.',
  },
  { id: 'squelch', label: 'Squelch', covered: false, explain: NOT_COVERED },
  { id: 'dual', label: 'Dual watch', covered: false, explain: NOT_COVERED },
  { id: 'power', label: 'Hi / Lo power', covered: false, explain: NOT_COVERED },
]

export const control = (id: ControlId) => CONTROLS.find(c => c.id === id)!

export interface WatchResult {
  ok: boolean
  message: string
}

/** The task “set it for a calling watch”: the radio is on channel 16. */
export function checkCallingWatch(ch: ChannelId): WatchResult {
  switch (ch) {
    case '16':
      return { ok: true, message: 'Set for a calling watch: channel 16 is the distress, safety and calling channel, and you monitor it whenever you’re underway.' }
    case '70':
      return { ok: false, message: 'Channel 70 is for DSC digital alerts only, never voice. Voice calls and the voice Mayday go on 16.' }
    case 'working':
      return { ok: false, message: 'A working channel is where you move after a call, to keep 16 clear. A calling watch stays on 16.' }
    case 'weather':
      return { ok: false, message: 'The weather broadcast is for forecasts and warnings. For a calling watch, monitor channel 16.' }
  }
}
