import { useEffect, useId, useRef, useState } from 'react'
import { MODE_LABEL, buildDrill, spokenText, type Beat, type DrillMode } from '../../lib/crewCommands'
import { cancelSpeech, speak, speechSupported } from '../../lib/speech'
import { Segmented } from '../ui'
import '../../crewCommands.css'

const MODES: DrillMode[] = ['tack', 'gybe', 'other']
const KIND_LABEL: Record<Beat['kind'], string> = { command: 'Command', response: 'Response', alert: 'Alert', action: 'Means' }

/**
 * “Call and response”: a command is shown in a transcript (and spoken, if sound is on), and the student picks the
 * crew’s response and then the next call in the sequence, with the lesson’s words (#420). Speech is an extra:
 * the transcript and the choices carry the whole drill, so it works with sound off.
 */
export default function CrewCommands() {
  const [mode, setMode] = useState<DrillMode>('tack')
  const [round, setRound] = useState(0)
  const [sound, setSound] = useState(false)
  const [qi, setQi] = useState(0)
  const [transcript, setTranscript] = useState<Beat[]>(() => [buildDrill('tack', 0)[0].heard])
  const [wrong, setWrong] = useState<string[]>([])
  const [missed, setMissed] = useState<number[]>([])
  const [finished, setFinished] = useState(false)
  const stop = useRef<() => void>(() => {})
  // A wrong pick only marks its button aria-disabled (pick() ignores a repeat), so focus stays on it.
  // after a right answer its button is removed, or becomes a wrong choice for the next question: move focus to the new prompt
  const refocus = useRef(false)
  const promptRef = useRef<HTMLParagraphElement>(null)
  const doneRef = useRef<HTMLParagraphElement>(null)
  const canSpeak = speechSupported()
  const promptId = useId()

  const questions = buildDrill(mode, round)
  const question = questions[qi]

  const say = (b: Beat, on = sound) => {
    stop.current()
    stop.current = on && canSpeak && b.kind !== 'action' ? speak(spokenText(b), { rate: 0.9 }) : () => {}
  }

  const start = (m: DrillMode, r: number, on = sound) => {
    const first = buildDrill(m, r)[0].heard
    setMode(m)
    setRound(r)
    setQi(0)
    setTranscript([first])
    setWrong([])
    setMissed([])
    setFinished(false)
    say(first, on)
  }
  useEffect(() => () => cancelSpeech(), [])
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    ;(finished ? doneRef : promptRef).current?.focus()
  }, [qi, finished, round])

  const pick = (choice: string) => {
    if (finished || wrong.includes(choice)) return
    if (choice !== question.answer.text) {
      setWrong(w => (w.includes(choice) ? w : [...w, choice]))
      setMissed(m => (m.includes(qi) ? m : [...m, qi]))
      return
    }
    const added: Beat[] = [...question.lines]
    const next = questions[qi + 1]
    // the “other commands” drill moves on to a fresh command; a tack or gybe continues from the answer itself
    if (next && next.heard.text !== question.answer.text) added.push(next.heard)
    setTranscript(t => [...t, ...added])
    setWrong([])
    refocus.current = true
    if (next) {
      setQi(qi + 1)
      // speak every new spoken line (a gybe's two “Ready” answers), never the silent actions
      const spoken = added.filter(x => x.kind !== 'action')
      if (spoken.length) say({ kind: spoken[0].kind, text: spoken.map(x => x.text).join('. ') })
    } else {
      setFinished(true)
      say(question.answer)
    }
  }

  const toggleSound = () => {
    const on = !sound
    setSound(on)
    if (on) say(finished ? transcript[transcript.length - 1] : question.heard, true)
    else stop.current()
  }

  const total = questions.length
  const right = total - missed.length
  return (
    <div className="widget cc" aria-label="Crew commands: call and response drill">
      <p className="widget-sub">
        <strong>Try it: call and response.</strong> Read each call in the transcript{canSpeak ? ' (or turn the sound on and listen)' : ''}, then pick what comes next.
      </p>
      <div className="cc-controls">
        <Segmented<DrillMode> label="Drill" value={mode} options={MODES.map(m => ({ value: m, label: MODE_LABEL[m] }))} onChange={m => start(m, 0)} />
        {canSpeak && (
          <button type="button" className={`chip${sound ? ' on' : ''}`} aria-pressed={sound} onClick={toggleSound}>
            Sound
          </button>
        )}
      </div>

      <ol className="cc-transcript" aria-label="Transcript">
        {transcript.map((b, i) => (
          <li key={i} className={`cc-line cc-${b.kind}`}>
            <span className="cc-kind">{KIND_LABEL[b.kind]}</span>
            <span className="cc-text">{b.text}</span>
          </li>
        ))}
      </ol>

      {!finished ? (
        <div className="cc-ask">
          <p className="cc-prompt" id={promptId} ref={promptRef} tabIndex={-1}>
            <span className="cc-step">
              {qi + 1} of {total}
            </span>{' '}
            {question.prompt}
          </p>
          <div className="cc-options" role="group" aria-labelledby={promptId}>
            {question.options.map(o => (
              <button key={o} type="button" className="cc-option" aria-disabled={wrong.includes(o) || undefined} onClick={() => pick(o)}>
                {o}
              </button>
            ))}
          </div>
          {canSpeak && sound && (
            <button type="button" className="btn-text" onClick={() => say(question.heard, true)}>
              Hear {question.heard.text} again
            </button>
          )}
        </div>
      ) : (
        <div className="cc-done">
          <p ref={doneRef} tabIndex={-1}>
            <strong>Done.</strong> {right} of {total} right the first time.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              refocus.current = true
              start(mode, round + 1)
            }}
          >
            Drill again
          </button>
        </div>
      )}

      <div className="cc-feedback" role="status" aria-live="polite">
        {wrong.length > 0 && !finished && <p className="cc-bad">Not that one. Check the table above and try again.</p>}
        {transcript.length > 1 && wrong.length === 0 && <p className="cc-good">{finished ? 'The whole sequence, in order.' : 'Right.'} {questions[finished ? qi : qi - 1].why}</p>}
      </div>
    </div>
  )
}
