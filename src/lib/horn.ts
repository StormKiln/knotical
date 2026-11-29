/**
 * The sound signals of the Collision Regulations, and the WebAudio horn that sounds them (#382).
 *
 * Rule 32: a short blast is about 1 second, a prolonged blast 4 to 6 seconds. Rule 34 gives the manoeuvring signals
 * (vessels in sight of one another) and Rule 35 the fog signals (in or near an area of restricted visibility).
 * Nothing here touches audio until `playHorn` is called from a tap, so importing it costs the home page nothing.
 */

export type Blast = 's' | 'p'
/** a run of short and prolonged blasts, the rapid bell of a vessel at anchor, or a horn sounded continuously (a distress signal) */
export type HornPattern = Blast[] | 'bell' | 'continuous'

export interface Signal {
  name: string
  /** when it is used, as the Rules lesson's list says it */
  when: string
  pattern: Blast[]
  bell?: boolean
  /** which Rule the signal belongs to: the manoeuvring signals (Rule 34(a), (d)), the overtaking signals in a narrow channel (34(c)) or the fog signals (Rule 35) */
  group: 'manoeuvre' | 'overtake' | 'fog'
  /** what the signal means, short enough to be an answer option */
  means: string
  /** the question that asks for this signal in words ("… sounds…") */
  ask: string
  /** the Rule paragraph that prescribes it, for explanations */
  rule: string
}

export const SIGNALS: Signal[] = [
  { name: 'One short', when: 'I am altering my course to starboard (power-driven, in sight of another vessel).', pattern: ['s'], group: 'manoeuvre', means: 'I am altering my course to starboard', ask: 'A power-driven vessel in sight of another alters course to starboard. It sounds…', rule: 'Rule 34(a): one short blast means “I am altering my course to starboard” (Great Lakes Basin, including the Ottawa River: Rule 34(g) differs.)' },
  { name: 'Two short', when: 'I am altering my course to port (power-driven, in sight of another vessel).', pattern: ['s', 's'], group: 'manoeuvre', means: 'I am altering my course to port', ask: 'A power-driven vessel in sight of another alters course to port. It sounds…', rule: 'Rule 34(a): two short blasts mean “I am altering my course to port” (Great Lakes Basin, including the Ottawa River: Rule 34(g) differs.)' },
  { name: 'Three short', when: 'I am operating astern propulsion (power-driven, in sight of another vessel).', pattern: ['s', 's', 's'], group: 'manoeuvre', means: 'I am operating astern propulsion', ask: 'A power-driven vessel in sight of another puts its engine astern. It sounds…', rule: 'Rule 34(a): three short blasts mean “I am operating astern propulsion”' },
  { name: 'Five or more short', when: 'Danger or doubt: I don’t understand your intentions.', pattern: ['s', 's', 's', 's', 's'], group: 'manoeuvre', means: 'Doubt or danger: I don’t understand your intentions', ask: 'A vessel in sight of another doubts its intentions, or fears it is not taking enough action to avoid a collision. It sounds…', rule: 'Rule 34(d): at least five short and rapid blasts show doubt that the other vessel is taking enough action to avoid collision' },
  { name: 'Two prolonged, one short', when: 'In a narrow channel: I intend to overtake you on your starboard side.', pattern: ['p', 'p', 's'], group: 'overtake', means: 'I intend to overtake you on your starboard side', ask: 'In a narrow channel, a vessel astern intends to overtake you on your starboard side. It sounds…', rule: 'Rule 34(c)(i): in a narrow channel, two prolonged blasts followed by one short mean “I intend to overtake you on your starboard side”' },
  { name: 'Two prolonged, two short', when: 'In a narrow channel: I intend to overtake you on your port side.', pattern: ['p', 'p', 's', 's'], group: 'overtake', means: 'I intend to overtake you on your port side', ask: 'In a narrow channel, a vessel astern intends to overtake you on your port side. It sounds…', rule: 'Rule 34(c)(i): in a narrow channel, two prolonged blasts followed by two short mean “I intend to overtake you on your port side”' },
  { name: 'Prolonged, short, prolonged, short', when: 'In a narrow channel: I agree to be overtaken.', pattern: ['p', 's', 'p', 's'], group: 'overtake', means: 'I agree: you may overtake me', ask: 'In a narrow channel, the vessel ahead agrees to be overtaken. It sounds…', rule: 'Rule 34(c)(ii), the reply to the overtaking signal of Rule 9(e)(i): the vessel to be overtaken, if in agreement, sounds one prolonged, one short, one prolonged and one short blast, in that order' },
  { name: 'One prolonged', when: 'In fog: power-driven vessel making way. Repeat at intervals of not more than 2 minutes. Also used approaching a blind bend.', pattern: ['p'], group: 'fog', means: 'A power-driven vessel making way', ask: 'A power-driven vessel making way in fog sounds…', rule: 'Rule 35(a): a power-driven vessel making way sounds one prolonged blast at intervals of not more than 2 minutes' },
  { name: 'Two prolonged', when: 'In fog: power-driven vessel underway but stopped.', pattern: ['p', 'p'], group: 'fog', means: 'A power-driven vessel underway but stopped', ask: 'A power-driven vessel underway in fog but stopped, making no way, sounds…', rule: 'Rule 35(b): a power-driven vessel underway but stopped sounds two prolonged blasts, about 2 seconds apart, at intervals of not more than 2 minutes' },
  { name: 'One prolonged, two short', when: 'In fog: sailing vessel (also vessels restricted, constrained, fishing or towing). Every 2 minutes.', pattern: ['p', 's', 's'], group: 'fog', means: 'A sailing vessel underway (or one fishing, towing or restricted in its ability to manoeuvre)', ask: 'A sailing vessel underway in fog sounds…', rule: 'Rule 35(c): sailing vessels, and vessels not under command, restricted in ability to manoeuvre, constrained by draught, fishing or towing, sound one prolonged and two short blasts at intervals of not more than 2 minutes' },
  { name: 'Rapid bell for 5 seconds', when: 'In fog: vessel at anchor, every minute.', pattern: [], bell: true, group: 'fog', means: 'A vessel at anchor', ask: 'A vessel at anchor in fog sounds…', rule: 'Rule 35(g): a vessel at anchor rings the bell rapidly for about 5 seconds at intervals of not more than 1 minute' },
]

export const patternOf = (s: Signal): HornPattern => (s.bell ? 'bell' : s.pattern)

/** The signal that has this pattern, if any. */
export const signalFor = (p: HornPattern): Signal | undefined => SIGNALS.find(s => (s.bell ? p === 'bell' : typeof p !== 'string' && s.pattern.join('') === p.join('')))

/** Glyphs for a pattern: ● short, ▬ prolonged, a bell for the rapid bell. */
export const glyphs = (p: HornPattern): string => (p === 'bell' ? '🔔' : p === 'continuous' ? '▬▬▬▬▬▬' : p.map(b => (b === 's' ? '●' : '▬')).join(' '))

const COUNT = ['zero', 'one', 'two', 'three', 'four', 'five']
const times = (n: number, word: string) => `${COUNT[n] ?? n} ${word} ${n === 1 ? 'blast' : 'blasts'}`

/** The pattern in words, the text alternative to hearing it: "one prolonged blast, two short blasts". */
export function patternText(p: HornPattern): string {
  if (p === 'bell') return 'a bell rung rapidly for about 5 seconds'
  if (p === 'continuous') return 'a horn sounded continuously'
  const runs: { b: Blast; n: number }[] = []
  for (const b of p) {
    const last = runs[runs.length - 1]
    if (last && last.b === b) last.n++
    else runs.push({ b, n: 1 })
  }
  return runs.map(r => times(r.n, r.b === 's' ? 'short' : 'prolonged')).join(', ')
}

/** Short blast about 1 s (Rule 32); prolonged 4 to 6 s (we sound 4.5). */
const SHORT = 0.9
const PROLONGED = 4.5
const BELL_STRIKES = 20
const BELL_EVERY = 0.25
/** how long “continuous sounding” plays on a button: long enough to hear that it never stops, with a Stop button */
const CONTINUOUS = 12

/** Silence after blast `i`: about 2 s between two prolonged blasts (Rule 35(b)), quick between five short (34(d)). */
function gapAfter(p: Blast[], i: number): number {
  if (p[i] === 'p' && p[i + 1] === 'p') return 2
  return p.length >= 5 ? 0.4 : 0.7
}

/** How long the whole signal sounds, in seconds. */
export function hornSeconds(p: HornPattern): number {
  if (p === 'bell') return BELL_STRIKES * BELL_EVERY
  if (p === 'continuous') return CONTINUOUS
  return p.reduce((a, b, i) => a + (b === 's' ? SHORT : PROLONGED) + (i < p.length - 1 ? gapAfter(p, i) : 0), 0)
}

/** One AudioContext for the whole page: browsers cap how many may exist, and each holds an audio thread. */
let sharedCtx: AudioContext | null = null
const audioContext = () => (sharedCtx ??= new AudioContext())

/** the signal currently sounding: its output gain, oscillators, the timer that ends it and what to tell the caller then */
let active: { out: GainNode; oscs: OscillatorNode[]; timer?: number; onEnd?: () => void } | null = null

/** Silence whatever is sounding. */
export function stopHorn() {
  const a = active
  active = null
  if (!a) return
  window.clearTimeout(a.timer)
  for (const o of a.oscs) {
    try {
      o.stop()
    } catch {
      /* already stopped */
    }
  }
  a.out.disconnect()
  a.onEnd?.()
}

/**
 * Sound a signal at real length, silencing any signal already sounding (one at a time). Call it from a tap, never on
 * load. `onEnd` fires when it finishes or is stopped. Returns a function that stops it.
 */
export function playHorn(p: HornPattern, onEnd?: () => void): () => void {
  try {
    stopHorn()
    // iOS mutes Web Audio while the ring/silent switch is on; "playback" asks Safari 17+ to sound it anyway
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    const ac = audioContext()
    void ac.resume?.()
    let t = ac.currentTime + 0.05
    const out = ac.createGain()
    out.gain.value = 0.18
    out.connect(ac.destination)
    const oscs: OscillatorNode[] = []
    if (p === 'bell') {
      for (let i = 0; i < BELL_STRIKES; i++) {
        const o = ac.createOscillator()
        const g = ac.createGain()
        o.type = 'triangle'
        o.frequency.value = 1320
        g.gain.setValueAtTime(0.9, t)
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.22)
        o.connect(g).connect(out)
        o.start(t)
        o.stop(t + 0.25)
        oscs.push(o)
        t += BELL_EVERY
      }
    } else {
      const runs = p === 'continuous' ? [{ len: CONTINUOUS, gap: 0 }] : p.map((b, i) => ({ len: b === 's' ? SHORT : PROLONGED, gap: gapAfter(p, i) }))
      runs.forEach(({ len, gap }) => {
        for (const f of [196, 247]) {
          const o = ac.createOscillator()
          const g = ac.createGain()
          o.type = 'sawtooth'
          o.frequency.value = f
          g.gain.setValueAtTime(0, t)
          g.gain.linearRampToValueAtTime(0.5, t + 0.04)
          g.gain.setValueAtTime(0.5, t + len - 0.06)
          g.gain.linearRampToValueAtTime(0, t + len)
          o.connect(g).connect(out)
          o.start(t)
          o.stop(t + len)
          oscs.push(o)
        }
        t += len + gap
      })
    }
    const me: NonNullable<typeof active> = { out, oscs, onEnd }
    me.timer = window.setTimeout(() => {
      if (active === me) {
        active = null
        me.onEnd?.()
      }
    }, (t - ac.currentTime) * 1000)
    active = me
    // stops this signal only: by then another may be sounding
    return () => {
      if (active === me) stopHorn()
    }
  } catch {
    onEnd?.() // audio unavailable: nothing sounds, so don't leave a Stop button showing
    return () => {}
  }
}
