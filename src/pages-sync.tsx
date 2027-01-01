import { useEffect, useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link } from './components/transitionLinks'
import { QrCode } from './components/QrCode'
import { clearGoogleReply, googleReply } from './lib/googleReply'
import { finishGoogle, goToGoogle, type GoogleResult } from './lib/googleSync'
import { deleteSynced, installSync, joinSync, startSync, stopSync, syncNow, type JoinResult } from './lib/sync'
import { cleanCode, showCode } from './lib/syncCrypto'
import { googleAvailable, syncAvailable, useSync, type SyncLink, type SyncStatus } from './lib/syncLink'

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

const GOOGLE_DONE: Partial<Record<GoogleResult, string>> = {
  started: 'You’re signed in. Now sign in on your other device.',
  joined: 'You’re signed in, and your progress is here.',
  connected: 'You’re signed in. Now sign in on your other devices.',
  switched: 'You’re signed in. Sign in on any device still using the old code, too.',
}

const GOOGLE_ERROR: Partial<Record<GoogleResult, string>> = {
  cancelled: 'Google sign-in was cancelled. Nothing has changed.',
  elsewhere: 'That sign-in didn’t finish. If you started it in the Knotical app on your home screen, go back there and use a sync code instead. Otherwise, try again.',
  refused: 'Google sign-in wasn’t accepted. Try again, or use a sync code.',
  storage: 'This browser is blocking storage, so sign-in can’t work here.',
  unreadable: 'The synced copy couldn’t be read. Close and reopen Knotical to update it, then try again.',
  offline: 'Couldn’t reach the sync service. Check your connection and try again.',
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

function GoogleButton({ onError }: { onError: (r: GoogleResult) => void }) {
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    // coming Back from Google can restore this page exactly as it was left
    const back = () => setBusy(false)
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])
  return (
    <button
      className="google-btn"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        const failed = await goToGoogle()
        if (failed) {
          setBusy(false)
          onError(failed)
        }
      }}
    >
      <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {busy ? 'Going to Google…' : 'Sign in with Google'}
    </button>
  )
}

function GooglePrivacy() {
  return (
    <p className="fine google-fine">
      Knotical doesn’t get your name or email. Whoever runs it could technically read the progress you sync this way; with a sync code, they can’t. <a href="./privacy.html">Privacy</a>
    </p>
  )
}

function Start({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <section className="crew-card" aria-labelledby="sync-start-h">
      <h2 id="sync-start-h">Get a code</h2>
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

function AddDevice({ code, google }: { code: string; google?: boolean }) {
  const [copied, setCopied] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(showCode(code))
      setCopied('Code copied.')
    } catch {
      setCopied('Couldn’t copy it. Select the code and copy it yourself.')
    }
  }
  return (
    <section className="crew-card" aria-labelledby="sync-on-h">
      <h2 id="sync-on-h">{google ? 'Add a device with a code' : 'Add another device'}</h2>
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
      <p className="fine">Treat the code like a password: anyone who has it can see and change your progress.{!google && ' Keep a copy, because it can’t be recovered if you lose every device.'}</p>
    </section>
  )
}

function DeleteCopy({ onLeave }: { onLeave: (msg: string) => void }) {
  const [sure, setSure] = useState(false)
  const [error, setError] = useState('')
  return (
    <section className="crew-card" aria-labelledby="sync-delete-h">
      <h2 id="sync-delete-h">Delete the synced copy</h2>
      <p>This stops syncing on every device and forgets your Google account if it’s connected. Each device keeps its own progress.</p>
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
        <button className="btn-ghost" onClick={() => setSure(true)}>
          Delete…
        </button>
      )}
      {error && (
        <p className="fine crew-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

function Account({ link, status, onLeave, onError }: { link: SyncLink; status: SyncStatus; onLeave: (msg: string) => void; onError: (r: GoogleResult) => void }) {
  const when = link.at && new Date(link.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <>
      <section className="crew-card" aria-labelledby="sync-status-h">
        <h2 id="sync-status-h">{link.google ? 'Signed in with Google' : 'Synced with a code'}</h2>
        {link.google && <p>To use your progress on another device, open Knotical there and sign in with the same Google account.</p>}
        <p className="fine" role="status">
          {STATUS[status] || (when ? `Last synced ${when}.` : 'Not synced yet.')}
        </p>
        <div className="home-actions">
          <button className="btn" onClick={() => void syncNow()} disabled={status === 'syncing'}>
            Sync now
          </button>
          <button
            className="btn-ghost"
            onClick={() => {
              stopSync()
              onLeave(link.google ? 'You’re signed out. Your progress is still on this device.' : 'This device no longer syncs. Its progress is still here.')
            }}
          >
            {link.google ? 'Sign out' : 'Stop on this device'}
          </button>
        </div>
      </section>
      {link.google ? (
        <details className="sync-more">
          <summary>Sync code and deleting</summary>
          <AddDevice code={link.code} google />
          <DeleteCopy onLeave={onLeave} />
        </details>
      ) : (
        <>
          {googleAvailable() && (
            <section className="crew-card" aria-labelledby="sync-google-h">
              <h2 id="sync-google-h">Skip the code next time</h2>
              <p>Sign in, and your other devices only need the same Google account. You can also get your progress back if you lose your devices.</p>
              <GoogleButton onError={onError} />
              <GooglePrivacy />
            </section>
          )}
          <AddDevice code={link.code} />
          <DeleteCopy onLeave={onLeave} />
        </>
      )}
    </>
  )
}

export default function SyncPage() {
  const { link, status } = useSync()
  const [params, setParams] = useSearchParams()
  const [note, setNote] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const [reply] = useState(googleReply)
  const [finishing, setFinishing] = useState(reply !== undefined)
  const [googleError, setGoogleError] = useState('')
  const started = useRef(false)
  const code = params.get('code') ?? ''
  useEffect(() => {
    if (syncAvailable()) installSync()
  }, [])
  const title = link ? 'Your account' : googleAvailable() && !code ? 'Sign in' : 'Sync your devices'
  useEffect(() => {
    document.title = `${title}: Knotical`
  }, [title])
  // the buttons just pressed are gone, so put focus back at the top of the page
  const done = (msg: string) => {
    setNote(msg)
    setParams({}, { replace: true })
    heading.current?.focus()
  }
  const failed = (r: GoogleResult) => {
    setNote('')
    setGoogleError(GOOGLE_ERROR[r] ?? '')
  }
  useEffect(() => {
    if (!reply || started.current) return
    clearGoogleReply()
    started.current = true // Google's answer works once, and development mode runs effects twice
    void finishGoogle(reply).then(r => {
      setFinishing(false)
      if (GOOGLE_DONE[r]) setNote(GOOGLE_DONE[r])
      else failed(r)
    })
  }, [reply])
  const codes = (
    <>
      <Start onDone={() => done('Syncing is on. Now add your other device.')} />
      <Join initial="" onDone={() => done('This device is now synced.')} />
    </>
  )
  const other = link && code && cleanCode(code) !== link.code
  return (
    <div className="page-narrow quiz-page crew-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {!link && <p className="lede">Study on your phone, carry on with your laptop. Your scores, reviews and exam date follow you.</p>}
      </div>
      <div role="status" className="crew-note">
        {note && <p>{note}</p>}
      </div>
      {googleError && (
        <p className="crew-error" role="alert">
          {googleError}
        </p>
      )}
      {!syncAvailable() ? (
        <section className="crew-card">
          <p>
            Automatic sync isn’t switched on yet. You can still <Link to="/crew?to=move">copy your progress to another device</Link>.
          </p>
        </section>
      ) : finishing ? (
        <p className="fine" role="status">
          Signing in…
        </p>
      ) : link ? (
        <>
          {other && <p className="fine">This device already syncs with another code. To use the new one, stop syncing here first.</p>}
          <Account link={link} status={status} onLeave={done} onError={failed} />
        </>
      ) : (
        <>
          {status === 'ended' && <p className="fine">{STATUS.ended}</p>}
          {code ? (
            <Join key={code} initial={code} onDone={() => done('This device is now synced.')} />
          ) : googleAvailable() ? (
            <>
              <section className="crew-card signin-card" aria-label="Sign in with Google">
                <GoogleButton onError={failed} />
                <p>Do this once on each device, with the same account.</p>
                <GooglePrivacy />
              </section>
              <details className="sync-more">
                <summary>Use a sync code instead</summary>
                {codes}
              </details>
            </>
          ) : (
            codes
          )}
        </>
      )}
    </div>
  )
}
