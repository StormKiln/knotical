import { useId, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { Segmented } from '../ui'
import {
  ANCHORS,
  DECK,
  DEFAULT_WEARER,
  JACKLINES,
  PULPIT,
  STRONG_POINT,
  canStand,
  jacklineFor,
  judge,
  settle,
  step,
  type AnchorId,
  type Dir,
  type Pt,
  type Setup,
  type TetherId,
  type WindSide,
} from '../../lib/tether'
import '../../tether.css'

const OUTLINE = DECK.map(p => `${p.x},${p.y}`).join(' ')
const KEYS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
const DIR_LABEL: Record<Dir, string> = { left: 'Aft', right: 'Forward', up: 'Port', down: 'Starboard' }

/**
 * “Where do I clip on?” (#419): a plan view of the deck, bow to the right. Pick where the tether is clipped (a
 * windward or leeward jackline, a strong point, a lifeline or the pulpit), how long the tether is, and which side
 * the wind is on, then walk along the deck. The circle is how far the tether lets you reach; the red part is the
 * reach beyond the deck edge. The verdict follows the lesson’s advice and is written out beside the picture.
 */
export function TetherPicker() {
  const [setup, setSetup] = useState<Setup>({ anchor: 'windward-jackline', tether: 'short', wind: 'port' })
  const [wearer, setWearer] = useState<Pt>(DEFAULT_WEARER)
  const [taut, setTaut] = useState<string | null>(null)
  const help = useId()

  const change = (patch: Partial<Setup>) => {
    const next = { ...setup, ...patch }
    setSetup(next)
    const w = settle(next, wearer)
    setWearer(w)
    setTaut(w === wearer ? null : 'Your tether is taut: you’ve been brought back to where it reaches.')
  }

  const move = (dir: Dir) => {
    const r = step(setup, wearer, dir)
    setWearer(r.to)
    setTaut(r.blocked === 'tether' ? 'The tether has gone taut: you can’t go further that way.' : r.blocked === 'deck' ? 'That’s the edge of the deck.' : null)
  }
  const onKey = (e: KeyboardEvent) => {
    const dir = KEYS[e.key]
    if (!dir) return
    e.preventDefault()
    move(dir)
  }
  const onClick = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    if (!box.width) return
    const p = { x: ((e.clientX - box.left) / box.width) * 400, y: ((e.clientY - box.top) / box.height) * 200 }
    if (canStand(setup, p)) {
      setWearer(p)
      setTaut(null)
    } else {
      setTaut('You can’t stand there with this tether.')
    }
  }

  const v = judge(setup, wearer)
  const jack = jacklineFor(setup.anchor, setup.wind)
  const windward: WindSide = setup.wind
  const summary = `Plan view of the deck, bow to the right. Clipped to ${ANCHORS.find(a => a.id === setup.anchor)?.label.toLowerCase()} with a ${setup.tether} tether; wind from ${windward}. ${v.headline}.`

  return (
    <div className="tp">
      <div className="tp-controls">
        <Segmented<AnchorId> label="Where the tether is clipped" value={setup.anchor} options={ANCHORS.map(a => ({ value: a.id, label: a.label }))} onChange={anchor => change({ anchor })} />
        <div className="tp-row">
          <Segmented<TetherId>
            label="Tether length"
            value={setup.tether}
            options={[
              { value: 'short', label: 'Short tether' },
              { value: 'long', label: 'Long tether' },
            ]}
            onChange={tether => change({ tether })}
          />
          <Segmented<WindSide>
            label="Wind comes from"
            value={setup.wind}
            options={[
              { value: 'port', label: 'Wind on port' },
              { value: 'starboard', label: 'Wind on starboard' },
            ]}
            onChange={wind => change({ wind })}
          />
        </div>
      </div>

      <div className="tp-stage" role="group" aria-label="Deck, plan view. Use the arrow keys to move along the deck." aria-describedby={help} tabIndex={0} onKeyDown={onKey}>
        <svg viewBox="0 0 400 200" className="tp-svg" role="img" aria-label={summary} onClick={onClick}>
          <rect x="0" y="0" width="400" height="200" className="tp-water" />
          <text x="8" y="16" className="tp-label">Port</text>
          <text x="8" y="194" className="tp-label">Starboard</text>
          <text x="392" y="16" textAnchor="end" className="tp-label">Bow</text>
          <circle cx={v.clip.x} cy={v.clip.y} r={v.reach} className="tp-fall" />
          <polygon points={OUTLINE} className="tp-deck" />
          <clipPath id={`${help}-deck`}>
            <polygon points={OUTLINE} />
          </clipPath>
          <circle cx={v.clip.x} cy={v.clip.y} r={v.reach} className="tp-reach" clipPath={`url(#${help}-deck)`} />
          {/* lifelines run round the edge, from the pushpit to the pulpit */}
          <polygon points={OUTLINE} className={setup.anchor === 'lifeline' ? 'tp-lifeline on' : 'tp-lifeline'} />
          {/* drawn over the deck, or the deck hides it */}
          <text x="36" y="104" className="tp-label">Stern</text>
          {(['port', 'starboard'] as const).map(side => {
            const [a, b] = JACKLINES[side]
            const picked = jack && jack[0].y === a.y
            return <line key={side} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={picked ? 'tp-jack on' : 'tp-jack'} />
          })}
          <rect x={STRONG_POINT.x - 5} y={STRONG_POINT.y - 5} width="10" height="10" className={setup.anchor === 'strong-point' ? 'tp-pt on' : 'tp-pt'} />
          <circle cx={PULPIT.x} cy={PULPIT.y} r="6" className={setup.anchor === 'pulpit' ? 'tp-pt on' : 'tp-pt'} />
          <text x={STRONG_POINT.x} y={STRONG_POINT.y + 20} textAnchor="middle" className="tp-label">strong point</text>
          <text x={JACKLINES.port[0].x} y={JACKLINES.port[0].y - 6} className="tp-label">jackline</text>
          <text x={JACKLINES.starboard[0].x} y={JACKLINES.starboard[0].y + 14} className="tp-label">jackline</text>
          <text x="394" y="84" textAnchor="end" className="tp-label">pulpit</text>
          {/* the wind, on its side */}
          <g className="tp-wind" transform={`translate(70 ${windward === 'port' ? 22 : 178})`}>
            <line x1="0" y1="0" x2="0" y2={windward === 'port' ? 14 : -14} />
            <path d={windward === 'port' ? 'M-4 9 L0 15 L4 9' : 'M-4 -9 L0 -15 L4 -9'} />
            <text x="10" y="3" className="tp-label">wind</text>
          </g>
          <line x1={v.clip.x} y1={v.clip.y} x2={wearer.x} y2={wearer.y} className={`tp-tether ${v.status}`} />
          <circle cx={v.clip.x} cy={v.clip.y} r="3.5" className="tp-clip" />
          <circle cx={wearer.x} cy={wearer.y} r="7" className={`tp-me ${v.status}`} />
        </svg>
      </div>

      <p id={help} className="tp-help">
        Tap the deck, or focus it and use the arrow keys (or the buttons), to walk along the deck. Your tether goes taut at its length, so you can’t go where it won’t reach.
      </p>
      <div className="tp-pad" role="group" aria-label="Move along the deck">
        {(['up', 'left', 'right', 'down'] as const).map(d => (
          <button key={d} type="button" className={`tp-btn tp-${d}`} onClick={() => move(d)}>
            {DIR_LABEL[d]}
          </button>
        ))}
      </div>

      <div className={`tp-verdict ${v.status}`} role="status" aria-live="polite">
        <strong>{v.headline}</strong>
        <ul>
          {v.notes.map(n => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        {taut && <p className="tp-taut">{taut}</p>}
      </div>
      <p className="tp-key">
        Circle: how far the tether lets you reach, green on deck. Red: reach beyond the deck edge, where you’d go over the side. The drawing isn’t to scale, and tether lengths aren’t given in the lesson.
      </p>
    </div>
  )
}
