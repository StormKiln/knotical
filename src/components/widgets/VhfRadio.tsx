import { useState } from 'react'
import { CHANNELS, DISTRESS, channel, checkCallingWatch, type ChannelId, type WatchResult } from '../../lib/vhfRadio'
import { Segmented } from '../ui'
import '../../vhfRadio.css'

/**
 * “The VHF face” (#426): pick a channel or tap DISTRESS to have it explained in the lesson's own words, then set the
 * radio for a calling watch. Nothing here transmits.
 */
export default function VhfRadio() {
  const [ch, setCh] = useState<ChannelId>('weather')
  const [distress, setDistress] = useState(false)
  const [result, setResult] = useState<WatchResult | null>(null)

  const now = channel(ch)
  const heading = distress ? DISTRESS.label : now.label
  const explanation = distress ? DISTRESS.explain : now.explain

  const pickChannel = (id: ChannelId) => {
    setCh(id)
    setDistress(false)
    setResult(null)
  }

  return (
    <div className="vhf">
      <div className="vhf-body">
        <div className="vhf-screen" role="img" aria-label={`Radio display: ${now.label}`}>
          {/^\d+$/.test(now.display) && <span className="vhf-screen-label">CH</span>}
          <span className="vhf-screen-ch" aria-hidden="true">
            {now.display}
          </span>
        </div>
        <button type="button" className={`vhf-key${distress ? ' on' : ''}`} aria-pressed={distress} onClick={() => setDistress(d => !d)}>
          {DISTRESS.label}
        </button>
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
