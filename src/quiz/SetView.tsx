import { useState, type KeyboardEvent } from 'react'
import type { SetQ } from './types'
import type { Answer } from './QuestionView'
import { gradeSet, setCentre, setCircular, setMiss } from './grade'
import { bandText, clampSet, describeSet, minutesText, readoutText, setControl } from './set'
import { Dial, ScopeFigure, TideFigure, TrimFigure, type FigureProps } from './SetFigures'
import { useReducedMotion, useTween } from '../lib/motion'
import { norm, tackOf } from '../visuals/sailing'

interface Props {
  q: SetQ
  locked: boolean
  reveal: boolean
  onAnswer: (a: Answer) => void
}

/**
 * A "set the figure" question (#380, #384): turn the boat, the wind arrow, the jib sheet, the tide cursor or the rode
 * until the picture shows the answer, then check it. Everything is by keyboard and buttons as well as by dragging.
 */
export function SetView({ q, locked, reveal, onAnswer }: Props) {
  const reduce = useReducedMotion()
  const c = setControl(q)
  const [value, setValue] = useState(q.start)
  const revealed = locked && reveal
  const circular = setCircular(q.figure)
  const centre = setCentre(q)
  // once shown, the figure springs to the middle of the accepted band (the short way round for an angle)
  const goal = revealed ? (circular ? value + (norm(centre - value + 180) - 180) : centre) : value
  const shown = useTween(goal, reduce || !revealed)
  const set = (v: number) => {
    if (!locked) setValue(clampSet(q, v))
  }
  // a slider whose right-hand end is a smaller value (trimming in) reads the other way round
  const dir = c.invert ? -1 : 1
  const onKey = (e: KeyboardEvent) => {
    if (locked) return
    const move = (d: number) => {
      e.preventDefault()
      set(value + d)
    }
    const small = e.shiftKey && c.fine ? c.fine : c.step
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        return move(small * dir)
      case 'ArrowLeft':
      case 'ArrowDown':
        return move(-small * dir)
      case 'PageUp':
        return move(c.big * dir)
      case 'PageDown':
        return move(-c.big * dir)
      case 'Home':
        e.preventDefault()
        return set(q.figure === 'pos' ? (q.scene?.wind ?? 0) : c.invert ? c.invert - c.min : c.min)
      case 'End':
        e.preventDefault()
        return set(q.figure === 'pos' ? (q.scene?.wind ?? 0) + 180 : c.invert ? c.invert - c.max : c.max)
    }
  }
  const fig: FigureProps = { q, value: shown, mine: value, revealed, locked, reduce, onChange: set, onKey }
  const slid = c.invert ? c.invert - value : value
  const lo = c.invert ? c.invert - q.target.max : q.target.min
  const hi = c.invert ? c.invert - q.target.min : q.target.max
  const pct = (v: number) => `${(((v - c.min) / (c.max - c.min)) * 100).toFixed(1)}%`
  const ok = gradeSet(q, value)
  const miss = setMiss(q, value)
  const away = Math.abs(Math.round(miss))
  const missText = q.figure === 'tide' ? minutesText(away) : c.unit.trim() === 'ft' ? `${away} ft` : `${away}°`
  const otherTack = q.figure === 'pos' && !ok && q.target.side && tackOf(norm(value - (q.scene?.wind ?? 0))) !== 'none' && tackOf(norm(value - (q.scene?.wind ?? 0))) !== q.target.side
  return (
    <div className="set-q">
      <div className="q-visual set-figure">
        {q.figure === 'pos' || q.figure === 'wind' ? <Dial {...fig} /> : q.figure === 'trim' ? <TrimFigure {...fig} /> : q.figure === 'tide' ? <TideFigure {...fig} /> : <ScopeFigure {...fig} />}
      </div>
      <p className="set-readout">{readoutText(q, revealed ? value : shown, revealed)}</p>
      {!circular && (
        <div className="set-track" style={revealed ? ({ '--from': pct(lo), '--to': pct(hi) } as React.CSSProperties) : undefined} data-band={revealed || undefined}>
          <input
            type="range"
            className="set-range"
            min={c.min}
            max={c.max}
            step={1}
            value={Math.round(revealed ? (c.invert ? c.invert - shown : shown) : slid)}
            disabled={locked}
            onChange={e => set(c.invert ? c.invert - +e.target.value : +e.target.value)}
            onKeyDown={onKey}
            aria-label={{ trim: 'Jib sheet', steer: 'Boat course', tide: 'Time of day', scope: 'Rode paid out' }[q.figure === 'trim' && q.scene?.steer ? 'steer' : (q.figure as 'trim' | 'tide' | 'scope')]}
            aria-valuetext={readoutText(q, value, revealed)}
          />
          {c.invert && (
            <span className="up-scale" aria-hidden>
              <span>← ease</span>
              <span>trim in →</span>
            </span>
          )}
        </div>
      )}
      {!locked && (
        <div className="set-steps" role="group" aria-label={circular ? 'Turn by buttons' : 'Adjust by buttons'}>
          {c.buttons.map(([label, d]) => (
            <button key={label} type="button" className="btn-ghost set-step" onClick={() => set(value + d)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <p className="hint set-hint">
        {circular ? 'Drag the magenta handle round the circle, or use ← → (5°, hold Shift for 1°), Page Up / Page Down (45°) and the buttons.' : 'Use the slider, the ← → keys, Page Up / Page Down or the buttons.'}
      </p>
      {revealed && (
        <p className="set-reveal" role="status">
          You set: {describeSet(q, value)}. {ok ? 'That is inside the accepted band' : `That is ${missText} outside it`} ({bandText(q)}).{otherTack ? ' You ended on the other tack: the wind is over the other side of the boat.' : ''}
        </p>
      )}
      {!locked && (
        <button className="btn submit" type="button" onClick={() => onAnswer({ correct: ok, given: describeSet(q, value) })}>
          Check answer
        </button>
      )}
    </div>
  )
}
