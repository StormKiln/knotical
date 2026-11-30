import { useEffect, useRef, useState } from 'react'
import { PAIRS, NAMES_SORTED, isMatch } from '../../visuals/actMatch'
import '../../actMatcher.css'

/**
 * “What does it govern?” (#421): pick what an act or regulation covers, then pick its name. Pairs lock when right;
 * a wrong pick says so and clears. Buttons only, so it works by keyboard, touch and screen reader.
 */
export function ActMatcher() {
  const [governs, setGoverns] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [said, setSaid] = useState('Pick what a law covers, then pick its name.')
  // a match disables the focused name, and Start over removes itself: send focus to the next thing to pick
  const root = useRef<HTMLDivElement>(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    root.current?.querySelector<HTMLButtonElement>('.am-list:not(.am-names) button:not(:disabled), .am-count button')?.focus()
  }, [done])

  const pickGoverns = (g: string) => {
    setGoverns(g === governs ? null : g)
    setSaid(g === governs ? 'Pick what a law covers, then pick its name.' : 'Now pick the name it belongs to.')
  }

  const pickName = (name: string) => {
    if (!governs) {
      setSaid('First pick what a law covers, from the first list.')
      return
    }
    if (isMatch(name, governs)) {
      refocus.current = true
      setDone(d => new Set(d).add(name))
      setSaid(`Right: ${name}.${done.size + 1 === PAIRS.length ? ' All matched.' : ''}`)
    } else {
      setSaid(`Not ${name}. Try another.`)
    }
    setGoverns(null)
  }

  const nameOf = (g: string) => PAIRS.find(p => p.governs === g)!.name
  const reset = () => {
    refocus.current = true
    setDone(new Set())
    setGoverns(null)
    setSaid('Pick what a law covers, then pick its name.')
  }

  return (
    <div className="widget am" ref={root}>
      <p className="opt-label">What does each one govern?</p>
      <p className="am-said" role="status" aria-live="polite">
        {said}
      </p>
      <div className="am-cols">
        <ul className="am-list" aria-label="What it covers">
          {PAIRS.map(p => {
            const ok = done.has(p.name)
            return (
              <li key={p.name}>
                <button
                  type="button"
                  className={`am-item${governs === p.governs ? ' on' : ''}${ok ? ' ok' : ''}`}
                  aria-pressed={governs === p.governs}
                  disabled={ok}
                  onClick={() => pickGoverns(p.governs)}
                >
                  {p.governs}
                  {ok && <span className="am-match">{nameOf(p.governs)}</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <ul className="am-list am-names" aria-label="Names">
          {NAMES_SORTED.map(n => (
            <li key={n}>
              <button type="button" className="am-item am-name" disabled={done.has(n)} onClick={() => pickName(n)}>
                {n}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="hint am-count">
        {done.size} of {PAIRS.length} matched.{' '}
        {done.size > 0 && (
          <button type="button" className="btn-text" onClick={reset}>
            Start over
          </button>
        )}
      </p>
    </div>
  )
}
