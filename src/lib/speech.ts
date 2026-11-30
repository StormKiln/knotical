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

/** Split into sentence-sized pieces (ends at . ! ? or a line break), each with its offset in `text`. */
export function splitSentences(text: string): { text: string; offset: number }[] {
  const out: { text: string; offset: number }[] = []
  for (const m of text.matchAll(/[^.!?\n]*(?:[.!?]+["')\]]*|\n|$)\s*/g)) {
    if (m[0].trim()) out.push({ text: m[0], offset: m.index })
  }
  return out
}

/** Stop anything being spoken. */
export function cancelSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel()
}
