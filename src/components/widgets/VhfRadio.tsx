import { useState } from 'react'
import { CHANNELS, CONTROLS, channel, checkCallingWatch, control, type ChannelId, type ControlId, type WatchResult } from '../../lib/vhfRadio'
import { Segmented } from '../ui'
import '../../vhfRadio.css'

/**
 * “The VHF face” (#426): tap a control to have it explained in the lesson's own words, then set the radio for a
 * calling watch. Nothing here transmits; controls the course doesn't explain say so.
 */
export default function VhfRadio() {
  const [ch, setCh] = useState<ChannelId>('weather')
  const [shown, setShown] = useState<ControlId | null>(null)
  const [result, setResult] = useState<WatchResult | null>(null)

  const explanation = shown ? control(shown).explain : channel(ch).explain
  const heading = shown ? control(shown).label : channel(ch).label

  const pickChannel = (id: ChannelId) => {
    setCh(id)
    setShown(null)
    setResult(null)
  }

  return (
    <div className="vhf">
      <div className="vhf-body">
        <div className="vhf-screen" role="img" aria-label={`Radio display: ${channel(ch).label}`}>
          <span className="vhf-screen-label">CH</span>
          <span className="vhf-screen-ch" aria-hidden="true">{channel(ch).display}</span>
        </div>
        <div className="vhf-controls" role="group" aria-label="Radio controls">
          {CONTROLS.map(c => (
            <button
              key={c.id}
              type="button"
              className={`vhf-key vhf-key-${c.id}${shown === c.id ? ' on' : ''}${c.covered ? '' : ' plain'}`}
              aria-pressed={shown === c.id}
              onClick={() => setShown(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="vhf-channels">
        <Segmented label="Channel" value={ch} options={CHANNELS.map(c => ({ value: c.id, label: c.label }))} onChange={pickChannel} />
      </div>

      <div className="vhf-explain" aria-live="polite">
        <strong>{heading}</strong>
        <p>{explanation}</p>
      </div>

      <div className="vhf-task">
        <p>
          <strong>Try it:</strong> set the radio for a calling watch.
        </p>
        <button type="button" className="btn" onClick={() => setResult(checkCallingWatch(ch))}>
          Check my setting
        </button>
        <p className={`vhf-result${result ? (result.ok ? ' ok' : ' no') : ''}`} aria-live="polite" role="status">
          {result?.message ?? ''}
        </p>
      </div>
    </div>
  )
}
