/**
 * Speech synthesis for drills that are spoken on the water: Mayday calls, crew commands, radio (#414).
 * Everything that uses it must also work silently: show the transcript, and treat speech as an extra.
 */

/** Whether this browser can speak. */
export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'

export type SpeakOptions = {
  /** 0.1–10, 1 is normal. Radio procedure is slow and clear, so callers usually pass about 0.85. */
  rate?: number
  /** Called once speaking finishes, is cancelled or fails. */
  onEnd?: () => void
  /** Called as each word starts, with its character offset in the text (where the browser reports boundaries). */
  onWord?: (charIndex: number) => void
}

/** Speak `text`, interrupting anything already being spoken. Returns a function that stops it. */
export function speak(text: string, { rate = 1, onEnd, onWord }: SpeakOptions = {}): () => void {
  if (!speechSupported()) {
    onEnd?.()
    return () => {}
  }
  const synth = window.speechSynthesis
  synth.cancel()
  let done = false
  const finish = () => {
    if (done) return
    done = true
    onEnd?.()
  }
  // Chrome silently cuts off an utterance after about 15 s without firing onend, so long text is queued as
  // sentence-sized utterances; onEnd fires once, after the last.
  const chunks = splitSentences(text)
  chunks.forEach((chunk, i) => {
    const u = new SpeechSynthesisUtterance(chunk.text)
    u.rate = rate
    u.lang = 'en-CA'
    if (i === chunks.length - 1) u.onend = finish
    u.onerror = finish
    if (onWord) u.onboundary = e => e.name === 'word' && onWord(chunk.offset + e.charIndex)
    synth.speak(u)
  })
  if (chunks.length === 0) finish()
  return () => {
    synth.cancel()
    finish()
  }
}

// Words whose full stop does not end a sentence. Splitting there would make the voice stop mid-sentence.
const ABBREVIATION = /^(?:[a-z]|e\.g|i\.e|etc|approx|vs|no|st|mt|pt|mr|mrs|ms|dr|capt|lat|min|max|ft|ch)$/i

/**
 * Split into sentence-sized pieces, each with its offset in `text`. A piece ends at . ! or ? followed by a space (so a
 * decimal like 45.4 or a time like 14:00 never splits), or at a line break. A full stop after an abbreviation (e.g.,
 * approx.), a single letter or a dotted word (a.m.) does not end a piece: joining two sentences costs nothing, but a
 * wrong split makes the voice pause inside one.
 */
export function splitSentences(text: string): { text: string; offset: number }[] {
  const out: { text: string; offset: number }[] = []
  let start = 0
  const push = (end: number) => {
    if (text.slice(start, end).trim()) out.push({ text: text.slice(start, end), offset: start })
    start = end
  }
  for (const m of text.matchAll(/([.!?]+)["'’”)\]]*\s+|\n\s*/g)) {
    if (m[1] === '.') {
      const word = /(\S+)$/.exec(text.slice(start, m.index))?.[1].replace(/^["'‘“([]+/, '') ?? ''
      if (ABBREVIATION.test(word) || word.includes('.')) continue
    }
    push(m.index + m[0].length)
  }
  push(text.length)
  return out
}

/** Stop anything being spoken. */
export function cancelSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel()
}
