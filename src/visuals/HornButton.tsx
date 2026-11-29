import { useEffect, useRef, useState } from 'react'
import { glyphs, hornSeconds, patternText, playHorn, type HornPattern } from '../lib/horn'
import { useRevealed } from './reveal'

/** The pattern as the Rules lesson draws it: a bar per blast (short and long), or a bell. Decorative: the words are the alternative. */
export function BlastBars({ pattern }: { pattern: HornPattern }) {
  return (
    <span className="blasts" aria-hidden>
      {pattern === 'bell' ? <span className="bell">🔔</span> : pattern === 'continuous' ? <span className="blast p continuous" /> : pattern.map((b, i) => <span key={i} className={`blast ${b}`} />)}
    </span>
  )
}

/**
 * Play and stop one signal. Shared by the button and by keyboard shortcuts (P on a card), so a shortcut press
 * toggles the same state the button shows. Silences the signal when the pattern changes or the component unmounts.
 */
export function useHorn(pattern: HornPattern | undefined) {
  const [playing, setPlaying] = useState(false)
  const stop = useRef<() => void>(undefined)
  useEffect(
    () => () => {
      stop.current?.()
      stop.current = undefined
    },
    [pattern],
  )
  const toggle = () => {
    if (!pattern) return
    if (stop.current && playing) {
      stop.current()
      return
    }
    setPlaying(true)
    stop.current = playHorn(pattern, () => setPlaying(false))
  }
  return { playing, toggle }
}

/** The Play/Stop button for a signal held by `useHorn`. A signal longer than 3 seconds can be stopped (WCAG 1.4.2). */
export function HornPlayButton({ pattern, playing, toggle, label = 'Play signal', className }: { pattern: HornPattern; playing: boolean; toggle: () => void; label?: string; className?: string }) {
  const long = hornSeconds(pattern) > 3
  return (
    <button type="button" className={`horn-play btn-ghost${playing ? ' playing' : ''}${className ? ` ${className}` : ''}`} aria-pressed={playing} onClick={toggle}>
      <span aria-hidden>{playing ? '■' : '▶'}</span> {playing && long ? 'Stop' : playing ? 'Playing' : label}
    </button>
  )
}

/** Play/Stop for one signal. Never plays by itself. */
export function PlayHorn({ pattern, label, className }: { pattern: HornPattern; label?: string; className?: string }) {
  const h = useHorn(pattern)
  return <HornPlayButton pattern={pattern} playing={h.playing} toggle={h.toggle} label={label} className={className} />
}

/**
 * A sound signal in a question or on a lesson page. `listen` (the "what does this signal mean?" question) shows only
 * the Play button until the student answers, then the pattern as glyphs and words; `after` (the question gave the
 * meaning and asked for the pattern) shows nothing until answered, then lets them hear the right signal. With no mode
 * the glyphs and Play button are always shown.
 */
export function HornFigure({ pattern, mode }: { pattern: HornPattern; mode?: 'listen' | 'after' | 'options' }) {
  const revealed = useRevealed()
  if (mode === 'options') return null // each answer option has its own Play button (OptionPlays)
  const open = !mode || revealed
  if (mode === 'after' && !revealed) return null
  return (
    <div className="horn-figure">
      <PlayHorn pattern={pattern} label={mode === 'listen' ? 'Play the signal' : 'Hear the signal'} />
      {open && (
        <div className="horn-pattern">
          <BlastBars pattern={pattern} />
          <span className="horn-glyphs" aria-hidden>
            {glyphs(pattern)}
          </span>
          <span className="horn-text">{patternText(pattern)}</span>
        </div>
      )}
      <p className="horn-hint">No sound? Check the silent switch and the volume.</p>
    </div>
  )
}

/** The pattern an answer option shows as glyphs, "(● ▬)", or undefined if it shows none. */
export function patternFromGlyphs(text: string): HornPattern | undefined {
  if (text.includes('🔔')) return 'bell'
  const g = [...text].filter(c => c === '●' || c === '▬')
  return g.length ? g.map(c => (c === '●' ? 's' : 'p')) : undefined
}

/** One Play button per answer option, lettered as the options are, for a question whose options are sound signals. */
export function OptionPlays({ options }: { options: string[] }) {
  return (
    <div className="horn-options" role="group" aria-label="Hear each option">
      <span className="horn-hint">Hear each option:</span>
      {options.map((o, i) => {
        const p = patternFromGlyphs(o)
        return p ? <PlayHorn key={i} pattern={p} label={`Play ${String.fromCharCode(65 + i)}`} /> : null
      })}
    </div>
  )
}

/** Several signals to hear, one Play button each, named by their blasts (for a matching or "which of these" question). */
export function HornSet({ patterns }: { patterns: HornPattern[] }) {
  return (
    <div className="horn-set">
      {patterns.map((p, i) => {
        const t = patternText(p)
        return <PlayHorn key={i} pattern={p} label={`Play ${t}`} />
      })}
      <p className="horn-hint">No sound? Check the silent switch and the volume.</p>
    </div>
  )
}
