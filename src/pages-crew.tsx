import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { Link } from './components/transitionLinks'
import { AnimatePresence, motion } from 'framer-motion'
import { useReducedMotion } from './lib/motion'
import { SECTION_META as SECTIONS } from './content/meta'
import { CrewChart } from './components/CrewChart'
import { QrCode } from './components/QrCode'
import {
  MAX_QR_URL,
  NAME_MAX,
  applyTransfer,
  crewUrl,
  crewWeakest,
  decodeSummary,
  decodeTransfer,
  encodeSummary,
  encodeTransfer,
  hasProgress,
  summarize,
  type CrewSummary,
} from './lib/crew'
import { MAX_MEMBERS, findByName, removeMember, renameMember, saveMember, setMyName, useBoard } from './lib/crewBoard'
import { PASS, getProgress, useProgress, type Progress } from './lib/progress'

const sectionName = (id: string) => SECTIONS.find(s => s.id === id)?.short ?? id
const MAX_MOVE_QR = 900

const niceDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })

const passedCount = (best: Record<string, number>) => SECTIONS.filter(s => (best[s.id] ?? 0) >= PASS).length

function Stats({ s }: { s: Pick<CrewSummary, 'best' | 'mock' | 'ready'> }) {
  return (
    <dl className="crew-stats">
      <div>
        <dt>Passed</dt>
        <dd>
          {passedCount(s.best)}/{SECTIONS.length}
        </dd>
      </div>
      <div>
        <dt>Mock exam</dt>
        <dd>{s.mock === undefined ? 'not yet' : `${s.mock}%`}</dd>
      </div>
      <div>
        <dt>Readiness</dt>
        <dd>{s.ready}%</dd>
      </div>
    </dl>
  )
}

/** A friendly panel for a link that can't be read. Nothing was changed. */
function LinkProblem({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <section className="crew-card crew-problem" role="alert">
      <h2>Couldn’t read that link</h2>
      <p>{message}</p>
      <p className="fine">Nothing on this device was changed.</p>
      <button className="btn-ghost" onClick={onDismiss}>
        Dismiss
      </button>
    </section>
  )
}

/** Copy / Share / QR for one link. Share uses the phone's share sheet when there is one. */
function ShareLink({ url, title, text, qrLabel, qr = true }: { url: string; title: string; text: string; qrLabel: string; qr?: boolean }) {
  const [status, setStatus] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Link copied.')
    } catch {
      input.current?.select()
      setStatus('Link selected: copy it with your keyboard or the share menu.')
    }
  }
  const share = async () => {
    try {
      await navigator.share({ title, text, url })
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') void copy()
    }
  }
  return (
    <div className="crew-share">
      {qr && url.length <= MAX_QR_URL * 3 && (
        <div className="crew-qr">
          <QrCode text={url} label={qrLabel} />
          <p className="fine">Point a phone camera at it.</p>
        </div>
      )}
      <div className="crew-linkbox">
        <label htmlFor={id} className="crew-label">
          Link
        </label>
        <input id={id} ref={input} readOnly value={url} className="crew-link" onFocus={e => e.currentTarget.select()} />
        <div className="home-actions">
          {canShare && (
            <button className="btn" onClick={share}>
              Share…
            </button>
          )}
          <button className={canShare ? 'btn-ghost' : 'btn'} onClick={copy}>
            Copy link
          </button>
        </div>
        <p className="fine crew-status" role="status">
          {status}
        </p>
      </div>
    </div>
  )
}

type Done = (msg?: string, focusMember?: string) => void

function IncomingSummary({ summary, onDone }: { summary: CrewSummary; onDone: Done }) {
  const { members } = useBoard()
  const existing = findByName(summary.name)
  const older = existing !== undefined && summary.day < existing.day
  const full = !existing && members.length >= MAX_MEMBERS
  const who = summary.name || 'A crewmate'
  return (
    <motion.section className="crew-card crew-incoming" aria-labelledby="crew-in-title" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <p className="crew-kicker">Someone shared their chart</p>
      <h2 id="crew-in-title">{who}</h2>
      <p className="fine">Snapshot from {niceDay(summary.day)}. It lives only in the link; nothing has been saved yet.</p>
      <CrewChart best={summary.best} />
      <Stats s={summary} />
      {existing && (
        <p className="fine">
          You already have {existing.name} from {niceDay(existing.day)}.{older ? ' This link is older than that.' : ' This one will replace it.'}
        </p>
      )}
      {full && <p className="fine">The crew board is full. Remove someone first.</p>}
      <div className="home-actions">
        <button
          className="btn"
          disabled={full}
          onClick={() => {
            const r = saveMember(summary)
            onDone(r ? `${r.member.name} ${r.updated ? 'updated' : 'added to the crew board'}.` : undefined, r?.member.id)
          }}
        >
          {existing ? (older ? 'Replace with the older one' : `Update ${existing.name}`) : 'Add to my crew board'}
        </button>
        <button className="btn-ghost" onClick={() => onDone()}>
          Not now
        </button>
      </div>
    </motion.section>
  )
}

function IncomingTransfer({ incoming, onDone }: { incoming: Progress; onDone: (msg?: string) => void }) {
  const mine = useProgress()
  const [sure, setSure] = useState(false)
  const count = (p: Progress) => `${Object.keys(p.best).length} sections with scores, ${Object.keys(p.history).length} questions tracked`
  return (
    <motion.section className="crew-card crew-incoming" aria-labelledby="crew-move-title" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <p className="crew-kicker">Move to this device</p>
      <h2 id="crew-move-title">Bring over progress from another device?</h2>
      <ul className="crew-compare">
        <li>
          <strong>In the link:</strong> {count(incoming)}
          {incoming.examBest !== undefined ? `, mock exam best ${incoming.examBest}%` : ''}.
        </li>
        <li>
          <strong>On this device:</strong> {hasProgress(mine) ? count(mine) : 'nothing yet'}
          {mine.examBest !== undefined ? `, mock exam best ${mine.examBest}%` : ''}.
        </li>
      </ul>
      <p>
        <strong>Merge</strong> keeps the better score for every section and every question from both sides. <strong>Replace</strong> throws away what is on this device and uses only the link.
      </p>
      <div className="home-actions">
        <button
          className="btn"
          onClick={() => {
            applyTransfer(incoming, 'merge')
            onDone('Merged. Nothing was lowered or forgotten.')
          }}
        >
          Merge with this device
        </button>
        {sure ? (
          <button
            className="btn crew-danger"
            autoFocus
            onClick={() => {
              applyTransfer(incoming, 'replace')
              onDone('Replaced with the progress from the link.')
            }}
          >
            Yes, replace everything here
          </button>
        ) : (
          <button className="btn-ghost" onClick={() => setSure(true)}>
            Replace this device
          </button>
        )}
        <button className="btn-text" onClick={() => onDone()}>
          Cancel
        </button>
      </div>
    </motion.section>
  )
}

function IncomingMove({ param, onDone }: { param: string; onDone: (msg?: string) => void }) {
  const [transfer, setTransfer] = useState<Awaited<ReturnType<typeof decodeTransfer>>>()
  useEffect(() => {
    let live = true
    void decodeTransfer(param).then(r => live && setTransfer(r))
    return () => {
      live = false
    }
  }, [param])
  if (!transfer)
    return (
      <p className="fine" role="status">
        Reading the link…
      </p>
    )
  return transfer.ok ? <IncomingTransfer incoming={transfer.value} onDone={onDone} /> : <LinkProblem message={transfer.error} onDismiss={() => onDone()} />
}

function Incoming({ onDone }: { onDone: Done }) {
  const [params] = useSearchParams()
  const p = params.get('p')
  const m = params.get('m')
  const summary = useMemo(() => (p === null ? undefined : decodeSummary(p)), [p])
  return (
    <>
      {summary && (summary.ok ? <IncomingSummary summary={summary.value} onDone={onDone} /> : <LinkProblem message={summary.error} onDismiss={() => onDone()} />)}
      {m !== null && <IncomingMove key={m} param={m} onDone={onDone} />}
    </>
  )
}

function MyLink() {
  const p = useProgress()
  const { me } = useBoard()
  const nameId = useId()
  const summary = useMemo(() => summarize(p, me), [p, me])
  const url = useMemo(() => crewUrl('p', encodeSummary(summary)), [summary])
  return (
    <section className="crew-card" aria-labelledby="crew-share-title">
      <h2 id="crew-share-title">Share my chart</h2>
      <p>
        A short link with your best score in each section, your mock exam best and how ready you are. Anyone who opens it sees a read-only chart. Your answers and history stay on this device.
      </p>
      <label htmlFor={nameId} className="crew-label">
        Your name <span className="fine">(optional)</span>
      </label>
      <input id={nameId} className="crew-name" value={me} maxLength={NAME_MAX} autoComplete="given-name" placeholder="So the crew knows who it is" onChange={e => setMyName(e.target.value)} />
      <ShareLink key={url} url={url} title="My Knotical chart" text={`${summary.name || 'My'} Basic Cruising progress`} qrLabel="QR code for your crew link" />
    </section>
  )
}

function Member({ m, highlight }: { m: CrewSummary & { id?: string }; highlight?: string }) {
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(m.name)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const nameId = useId()
  const id = m.id
  const submit = () => {
    if (id && renameMember(id, draft)) {
      setRenaming(false)
      setError('')
    } else setError('Pick a name nobody else on the board has.')
  }
  return (
    <motion.li layout="position" className="crew-member" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
      <div className="crew-member-head">
        {renaming ? (
          <form
            className="crew-rename"
            onSubmit={e => {
              e.preventDefault()
              submit()
            }}
          >
            <label htmlFor={nameId} className="sr-only">
              New name for {m.name}
            </label>
            <input id={nameId} className="crew-name" autoFocus maxLength={NAME_MAX} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Escape' && setRenaming(false)} />
            <button className="btn">Save</button>
            <button type="button" className="btn-text" onClick={() => setRenaming(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <h3 id={id ? `crew-member-${id}` : undefined} tabIndex={id ? -1 : undefined}>
            {id ? m.name : 'You'}
          </h3>
        )}
        {id && !renaming && (
          <div className="crew-member-actions">
            <button
              className="btn-text"
              onClick={() => {
                setDraft(m.name)
                setRenaming(true)
              }}
            >
              Rename<span className="sr-only"> {m.name}</span>
            </button>
            {confirm ? (
              <button className="btn-text crew-remove" autoFocus onClick={() => removeMember(id)} onBlur={() => setConfirm(false)}>
                Really remove?
              </button>
            ) : (
              <button className="btn-text" onClick={() => setConfirm(true)}>
                Remove<span className="sr-only"> {m.name}</span>
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <p className="fine crew-error" role="alert">
          {error}
        </p>
      )}
      <p className="fine">{id ? `Updated ${niceDay(m.day)}` : 'Live from this device'}</p>
      <CrewChart best={m.best} highlight={highlight} />
      <Stats s={m} />
    </motion.li>
  )
}

function Board() {
  const { members } = useBoard()
  const p = useProgress()
  const mine = useMemo(() => summarize(p), [p])
  const everyone = hasProgress(p) ? [mine, ...members] : members
  const weakest = everyone.length >= 2 ? crewWeakest(everyone) : undefined
  return (
    <section className="crew-card" aria-labelledby="crew-board-title">
      <h2 id="crew-board-title">Crew board</h2>
      {members.length === 0 ? (
        <p>
          Nobody yet. When a crewmate sends you their link, open it and choose “Add to my crew board”. Their snapshot is stored on this device only; ask them for a fresh link whenever you want it updated.
        </p>
      ) : (
        <>
          {weakest && (
            <div className="crew-topic">
              <p className="crew-kicker">Suggested group topic</p>
              <p>
                <Link to={`/s/${weakest.id}`}>
                  <strong>{sectionName(weakest.id)}</strong>
                </Link>
                : the crew averages {weakest.avg}%{weakest.tried === 0 ? ', and nobody has tried its quiz yet' : `, ${weakest.tried} of ${everyone.length} have tried its quiz`}.
              </p>
            </div>
          )}
          <ul className="crew-list">
            <AnimatePresence initial={false}>
              {hasProgress(p) && <Member key="me" m={mine} highlight={weakest?.id} />}
              {members.map(m => (
                <Member key={m.id} m={m} highlight={weakest?.id} />
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}
    </section>
  )
}

/** `target`: the student came here for this card (`/crew?to=move`, the home page link), so bring it into view. */
function MoveDevice({ target }: { target: boolean }) {
  const { key } = useLocation()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!target) return
    heading.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    // a fresh visit (location key "default") keeps the browser's own focus
    if (key !== 'default') heading.current?.focus({ preventScroll: true })
  }, [target, key])
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const make = async () => {
    setBusy(true)
    setError('')
    try {
      setUrl(crewUrl('m', await encodeTransfer(getProgress())))
    } catch {
      setError('Couldn’t build the link. Your progress is unchanged.')
    }
    setBusy(false)
  }
  return (
    <section className="crew-card" aria-labelledby="crew-move-h">
      <h2 id="crew-move-h" ref={heading} tabIndex={-1}>
        Move to another device
      </h2>
      <p>
        Makes a private link with <strong>everything</strong>: scores, lesson checks and your per-question review history. Open it on the other device and choose to merge or replace. Don’t post it in a group chat; it isn’t for sharing.
      </p>
      <button className="btn-ghost" onClick={make} disabled={busy}>
        {url ? 'Make a fresh link' : 'Make a move link'}
      </button>
      {error && (
        <p className="fine crew-error" role="alert">
          {error}
        </p>
      )}
      {url && (
        <ShareLink
          key={url}
          url={url}
          qr={url.length <= MAX_MOVE_QR}
          title="Knotical progress"
          text="My Knotical progress, to open on another device"
          qrLabel="QR code for your move link"
        />
      )}
      {url && url.length > MAX_MOVE_QR && <p className="fine">This one is too long for a scannable QR code. Copy it or share it instead.</p>}
    </section>
  )
}

export default function CrewPage() {
  const [params, setParams] = useSearchParams()
  const [note, setNote] = useState('')
  const reduce = useReducedMotion()
  useEffect(() => {
    document.title = 'Crew: Knotical'
  }, [])
  // the incoming card unmounts on any choice: focus the new board entry after "Add", the page heading otherwise
  const [focusTo, setFocusTo] = useState<{ member?: string } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const done: Done = (msg, member) => {
    setNote(msg ?? '')
    setParams({}, { replace: true })
    setFocusTo({ member })
  }
  useEffect(() => {
    if (!focusTo) return
    const el = (focusTo.member && document.getElementById(`crew-member-${focusTo.member}`)) || heading.current
    if (!el) return
    el.focus({ preventScroll: true })
    // the new entry is still sliding into place (framer layout transform), so centre it on its layout position
    // (offsetTop ignores transforms) rather than where it is drawn this frame
    let top = 0
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop
    window.scrollTo({ top: Math.max(0, top - (window.innerHeight - el.offsetHeight) / 2), behavior: 'instant' })
  }, [focusTo])
  const incoming = params.has('p') || params.has('m')
  return (
    <div className="page-narrow quiz-page crew-page">
      <div className="quiz-head">
        <Link to="/" className="back">
          ← Chart
        </Link>
        <h1 ref={heading} tabIndex={-1}>
          Crew
        </h1>
        <p className="lede">Study with your crew. Everything travels in the link itself: there’s no account and no server, and nobody can see anything you haven’t sent.</p>
      </div>
      <div role="status" className="crew-note">
        <AnimatePresence>
          {note && (
            <motion.p key={note} initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {note}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {incoming && <Incoming onDone={done} />}
      <MyLink />
      <Board />
      <MoveDevice target={params.get('to') === 'move'} />
    </div>
  )
}
