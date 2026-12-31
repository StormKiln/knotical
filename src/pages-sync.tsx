import { useEffect, useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link } from './components/transitionLinks'
import { QrCode } from './components/QrCode'
import { deleteSynced, installSync, joinSync, startSync, stopSync, syncNow, type JoinResult } from './lib/sync'
import { cleanCode, showCode } from './lib/syncCrypto'
import { syncAvailable, useSync, type SyncStatus } from './lib/syncLink'

const JOIN_ERROR: Record<Exclude<JoinResult, 'ok'>, string> = {
  'not-found': 'Nothing is synced under that code. Check it against the other device.',
  unreadable: 'That copy couldn’t be read. Update Knotical on both devices (close and reopen it), then try again.',
  offline: 'Couldn’t reach the sync service. Check your connection and try again.',
}

const STATUS: Record<SyncStatus, string> = {
  idle: '',
  syncing: 'Syncing…',
  offline: 'Couldn’t reach the sync service. Your progress is safe here and will sync later.',
  unreadable: 'The synced copy couldn’t be read. Close and reopen Knotical to update it, then sync again.',
  ended: 'Syncing was turned off for this code. Your progress is still on this device.',
}

const joinUrl = (code: string) => `${location.origin}${location.pathname}#/sync?code=${code}`

function Join({ initial, onDone }: { initial: string; onDone: () => void }) {
  const [text, setText] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const id = useId()
  const join = async () => {
    const code = cleanCode(text)
    if (!code) return setError('A sync code has 20 letters and numbers.')
    setError('')
    setBusy(true)
    const r = await joinSync(code)
    setBusy(false)
    if (r === 'ok') onDone()
    else setError(JOIN_ERROR[r])
  }
  return (
    <section className="crew-card" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>I have a code</h2>
      <p>Enter the code shown on your other device. Progress from both is combined, and nothing is lost.</p>
      <form
        onSubmit={e => {
          e.preventDefault()
          void join()
        }}
      >
        <label htmlFor={id} className="crew-label">
          Sync code
        </label>
        <input
          id={id}
          className="crew-name sync-code"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={error ? `${id}-e` : undefined}
          aria-invalid={error ? true : undefined}
        />
        {error && (
          <p id={`${id}-e`} className="fine crew-error" role="alert">
            {error}
          </p>
        )}
        <div className="home-actions">
          <button className="btn" disabled={busy}>
            {busy ? 'Joining…' : 'Sync this device'}
          </button>
        </div>
      </form>
    </section>
  )
}

function Start({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <section className="crew-card" aria-labelledby="sync-start-h">
      <h2 id="sync-start-h">Start here</h2>
      <p>Get a code on this device, then enter it on your other one. After that, scores, lesson checks, reviews and your exam date stay in step on their own.</p>
      <button
        className="btn"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          void startSync().then(onDone)
        }}
      >
        {busy ? 'Starting…' : 'Get a sync code'}
      </button>
    </section>
  )
}

function Synced({ code, at, status, onLeave }: { code: string; at?: number; status: SyncStatus; onLeave: (msg: string) => void }) {
  const [copied, setCopied] = useState('')
  const [sure, setSure] = useState(false)
  const [error, setError] = useState('')
  const when = at && new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(showCode(code))
      setCopied('Code copied.')
    } catch {
      setCopied('Couldn’t copy it. Select the code and copy it yourself.')
    }
  }
  return (
    <>
      <section className="crew-card" aria-labelledby="sync-on-h">
        <h2 id="sync-on-h">Add another device</h2>
        <div className="crew-share">
          <div className="crew-qr">
            <QrCode text={joinUrl(code)} label="QR code that opens Knotical on another device with this sync code" />
            <p className="fine">Point a phone camera at it.</p>
          </div>
          <div className="crew-linkbox">
            <p className="crew-label">Your sync code</p>
            <p className="sync-code">{showCode(code)}</p>
            <button className="btn-ghost" onClick={copy}>
              Copy code
            </button>
            <p className="fine crew-status" role="status">
              {copied}
            </p>
            <p className="fine">
              If Knotical is on your iPhone’s home screen, open it from there and type the code on this page. The camera opens Safari, which keeps separate progress.
            </p>
          </div>
        </div>
        <p className="fine">Treat the code like a password: anyone who has it can see and change your progress. Keep a copy, because it can’t be recovered if you lose every device.</p>
      </section>
      <section className="crew-card" aria-labelledby="sync-status-h">
        <h2 id="sync-status-h">This device</h2>
        <p role="status">{STATUS[status] || (when ? `Last synced ${when}.` : 'Not synced yet.')}</p>
        <div className="home-actions">
          <button className="btn" onClick={() => void syncNow()} disabled={status === 'syncing'}>
            Sync now
          </button>
          <button
            className="btn-ghost"
            onClick={() => {
              stopSync()
              onLeave('This device no longer syncs. Its progress is still here.')
            }}
          >
            Stop on this device
          </button>
          {sure ? (
            <button
              className="btn crew-danger"
              autoFocus
              onBlur={() => setSure(false)}
              onClick={async () => {
                setError('')
                if (await deleteSynced()) onLeave('The synced copy is deleted. Each device keeps its own progress.')
                else setError('Couldn’t reach the sync service, so nothing was deleted. Try again later.')
              }}
            >
              Yes, stop on every device
            </button>
          ) : (
            <button className="btn-text" onClick={() => setSure(true)}>
              Delete the synced copy
            </button>
          )}
        </div>
        {error && (
          <p className="fine crew-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </>
  )
}

export default function SyncPage() {
  const { link, status } = useSync()
  const [params, setParams] = useSearchParams()
  const [note, setNote] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const code = params.get('code') ?? ''
  useEffect(() => {
    document.title = 'Sync devices: Knotical'
    if (syncAvailable()) installSync()
  }, [])
  // the buttons just pressed are gone, so put focus back at the top of the page
  const done = (msg: string) => {
    setNote(msg)
    setParams({}, { replace: true })
    heading.current?.focus()
  }
  const other = link && code && cleanCode(code) !== link.code
  return (
    <div className="page-narrow quiz-page crew-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1 ref={heading} tabIndex={-1}>
          Sync your devices
        </h1>
        <p className="lede">Study on your phone, carry on with your laptop. There’s no account: a private code links your devices, and your progress is encrypted before it leaves them.</p>
      </div>
      <div role="status" className="crew-note">
        {note && <p>{note}</p>}
      </div>
      {!syncAvailable() ? (
        <section className="crew-card">
          <p>
            Automatic sync isn’t switched on yet. You can still <Link to="/crew?to=move">copy your progress to another device</Link>.
          </p>
        </section>
      ) : link ? (
        <>
          {other && <p className="fine">This device already syncs with another code. To use the new one, stop syncing here first.</p>}
          <Synced code={link.code} at={link.at} status={status} onLeave={done} />
        </>
      ) : (
        <>
          {status === 'ended' && <p className="fine">{STATUS.ended}</p>}
          {code ? (
            <Join key={code} initial={code} onDone={() => done('This device is now synced.')} />
          ) : (
            <>
              <Start onDone={() => done('Syncing is on. Now add your other device.')} />
              <Join initial="" onDone={() => done('This device is now synced.')} />
            </>
          )}
        </>
      )}
    </div>
  )
}
