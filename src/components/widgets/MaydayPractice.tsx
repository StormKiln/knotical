import { useEffect, useRef, useState } from 'react'
import { speak, speechSupported } from '../../lib/speech'
import { recordingSupported, useRecorder } from '../../lib/recorder'
import '../../mayday.css'

/** Radio procedure is slow and clear (#427). */
const RADIO_RATE = 0.85

/**
 * Extras for the Mayday script: hear it read at radio pace, and record yourself to play back against it.
 * Everything here is optional: the script itself is on screen, and each extra hides when the browser lacks it.
 */
export function MaydayPractice({ text }: { text: string }) {
  const canSpeak = speechSupported()
  const canRecord = recordingSupported()
  const [speaking, setSpeaking] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)
  const recordButton = useRef<HTMLButtonElement>(null)
  const { state, url, start, stop, discard } = useRecorder()

  const halt = () => {
    stopRef.current?.()
    stopRef.current = null
    setSpeaking(false)
  }
  // Editing the script, or leaving the page, ends the reading.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => halt, [text])

  const toggleRead = () => {
    if (speaking) return halt()
    setSpeaking(true)
    stopRef.current = speak(text, { rate: RADIO_RATE, onEnd: () => setSpeaking(false) })
  }

  if (!canSpeak && !canRecord) return null
  const recording = state === 'recording'
  return (
    <div className="mayday-practice">
      <div className="mayday-practice-row">
        {canSpeak && (
          <button className="btn-ghost" onClick={toggleRead}>
            {speaking ? 'Stop reading' : 'Read it aloud'}
          </button>
        )}
        {canRecord && (
          <button ref={recordButton} className="btn-ghost" onClick={recording ? stop : () => { halt(); void start() }}>
            {recording ? 'Stop recording' : state === 'recorded' ? 'Record again' : 'Record yourself'}
          </button>
        )}
        {canRecord && state === 'recorded' && (
          <button
            className="btn-ghost"
            onClick={() => {
              discard()
              // this button goes away with the clip
              recordButton.current?.focus()
            }}
          >
            Delete recording
          </button>
        )}
      </div>
      {url && <audio controls src={url} aria-label="Your recording of the Mayday call" />}
      <p className="widget-note" role="status" aria-live="polite">
        {recording
          ? 'Recording. Read the script on screen, then press Stop recording.'
          : state === 'denied'
            ? 'The microphone is blocked, so nothing was recorded. You can still read the script out loud on your own.'
            : state === 'error'
              ? 'Recording did not work on this device. You can still read the script out loud on your own.'
              : state === 'recorded'
                ? 'Play your recording and follow the script beside it. It stays on this device and is gone when you leave the page.'
                : canRecord
                  ? 'Your browser asks for the microphone when you press Record yourself. The recording stays on this device: nothing is uploaded.'
                  : ''}
      </p>
    </div>
  )
}
