import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Record the student's voice for self-review (#427). Local only: the clip lives in memory as an object URL and is never uploaded.
 * The microphone is requested only when `start` is called (from a button press), and released as soon as recording stops.
 */
export type RecorderState = 'idle' | 'recording' | 'recorded' | 'denied' | 'error'

export const recordingSupported = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

/**
 * The clip's media type: the recorder's own (audio/webm in Chrome and Firefox, audio/mp4 in Safari), else the first chunk's.
 * Never guess a container: a wrong type (e.g. webm on Safari) stops playback, while an empty one lets the browser sniff it.
 */
export const clipType = (recorderType: string | undefined, chunks: Blob[]) => recorderType || chunks[0]?.type || ''

export function useRecorder() {
  const [state, setState] = useState<RecorderState>('idle')
  const [url, setUrl] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const current = useRef<string | null>(null)
  const alive = useRef(true)
  const starting = useRef(false)

  const release = useCallback(() => {
    stream.current?.getTracks().forEach(t => t.stop())
    stream.current = null
  }, [])
  const revoke = useCallback(() => {
    if (current.current) URL.revokeObjectURL(current.current)
    current.current = null
  }, [])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      const r = rec.current
      if (r) {
        r.ondataavailable = null
        r.onstop = null
        if (r.state !== 'inactive') r.stop()
      }
      rec.current = null
      release()
      revoke()
    }
  }, [release, revoke])

  const start = useCallback(async () => {
    if (!recordingSupported() || starting.current || rec.current) return
    starting.current = true
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current) {
        s.getTracks().forEach(t => t.stop())
        return
      }
      stream.current = s
      const r = new MediaRecorder(s)
      const chunks: Blob[] = []
      r.ondataavailable = e => e.data.size > 0 && chunks.push(e.data)
      r.onstop = () => {
        release()
        rec.current = null
        if (!alive.current) return
        if (!chunks.length) return setState('error')
        revoke()
        const next = URL.createObjectURL(new Blob(chunks, { type: clipType(r.mimeType, chunks) }))
        current.current = next
        setUrl(next)
        setState('recorded')
      }
      r.onerror = () => {
        release()
        rec.current = null
        if (alive.current) setState('error')
      }
      rec.current = r
      r.start()
      setState('recording')
    } catch (e) {
      release()
      if (alive.current) setState(e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'error')
    } finally {
      starting.current = false
    }
  }, [release, revoke])

  const stop = useCallback(() => {
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop()
  }, [])

  const discard = useCallback(() => {
    revoke()
    setUrl(null)
    setState('idle')
  }, [revoke])

  return { state, url, start, stop, discard }
}
