import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../../lib/motion'
import { Segmented } from '../ui'
import { CREW_SIZES, DRILL_ROLES, assign, clock, debrief, holders, isRunning, newDrill, nextOpen, roleById, roleOf, secs, start, type CrewSize, type Drill, type RoleId } from '../../lib/cobFirstActions'
import { rand } from '../../lib/random'
import '../../cobFirstActions.css'

const clockNow = () => performance.now()
const SIZE_OPTIONS = CREW_SIZES.map(n => ({ value: String(n), label: `${n} crew` }))

/**
 * “First actions” drill (#415): the alarm sounds, a crew of 3 to 5 is on deck, and you give each person one of the
 * lesson's three roles (spotter, helm, crew) by tapping them, against the clock. Afterwards it shows what slipped. Silent: everything is written out.
 */
export function COBFirstActions({ now = clockNow, pick = rand }: { now?: () => number; pick?: (n: number) => number }) {
  const reduce = useReducedMotion()
  const [size, setSize] = useState<CrewSize>(3)
  const [drill, setDrill] = useState<Drill>(() => newDrill(3, pick(3)))
  const [active, setActive] = useState<RoleId>('spotter')
  const [elapsed, setElapsed] = useState(0)
  const [said, setSaid] = useState('')
  const startBtn = useRef<HTMLButtonElement>(null)
  const crewList = useRef<HTMLUListElement>(null)
  const debriefHead = useRef<HTMLHeadingElement>(null)

  const running = isRunning(drill)
  const finished = drill.finishedAt !== null
  const began = drill.startedAt !== null

  // the clock: text only, and stopped as soon as every role is named
  useEffect(() => {
    if (!running || drill.startedAt === null) return
    const t0 = drill.startedAt
    const id = setInterval(() => setElapsed(now() - t0), 250)
    return () => clearInterval(id)
  }, [running, drill.startedAt, now])

  const fresh = (n: CrewSize) => {
    setDrill(newDrill(n, pick(n)))
    setActive('spotter')
    setElapsed(0)
    setSaid('')
  }
  const changeSize = (v: string) => {
    const n = Number(v) as CrewSize
    setSize(n)
    fresh(n)
  }
  const sound = () => {
    setDrill(d => start(d, now()))
    setSaid('Crew overboard! The clock is running. Name the spotter first.')
    // the alarm button goes away: carry focus to the crew, who are tapped next
    requestAnimationFrame(() => crewList.current?.querySelector('button')?.focus())
  }
  const give = (crewId: string) => {
    if (!running) return
    const t = now()
    const next = assign(drill, active, crewId, t)
    setDrill(next)
    const who = drill.crew.find(m => m.id === crewId)!.name
    const extra = active === 'spotter' && holders(drill, 'spotter').some(id => id !== crewId)
    const role = active === 'crew' ? 'crew' : `${extra ? 'an extra' : 'the'} ${roleById(active).name.toLowerCase()}`
    const open = nextOpen(next)
    if (next.finishedAt !== null && next.startedAt !== null) {
      setElapsed(next.finishedAt - next.startedAt)
      setSaid(`${who} is ${role}. Everyone has a role, in ${secs(next.finishedAt - next.startedAt)} seconds.`)
      // every button is disabled now: carry focus to the debrief
      requestAnimationFrame(() => debriefHead.current?.focus())
    } else {
      setSaid(`${who} is ${role}.${open ? ` Next: ${roleById(open).name.toLowerCase()}.` : ''}`)
    }
    if (open) setActive(open)
  }
  const again = () => {
    fresh(size)
    requestAnimationFrame(() => startBtn.current?.focus())
  }

  const findings = finished ? debrief(drill) : []
  const holderNames = (r: RoleId) => {
    const ids = holders(drill, r)
    return ids.length ? ids.map(id => drill.crew.find(m => m.id === id)!.name).join(', ') : null
  }

  return (
    <div className="widget cfa">
      <p className="widget-sub">Crew overboard: first actions. Sound the alarm, then give each person on deck a role (spotter, helm or crew) by tapping them, against the clock.</p>
      <div className="cfa-bar">
        <Segmented label="Crew on deck" value={String(size)} options={SIZE_OPTIONS} onChange={changeSize} disabled={running} />
        <span className="cfa-clock" role="timer" aria-label="Time since the alarm">
          {clock(elapsed)}
        </span>
      </div>

      {!began && (
        <div className="cfa-alarm">
          <button ref={startBtn} type="button" className="btn" onClick={sound}>
            Sound the alarm
          </button>
          <span className="cfa-hint">The clock starts when you do.</span>
        </div>
      )}
      {began && (
        <p className={`cfa-shout${running ? ' live' : ''}`}>
          <strong>Crew overboard!</strong>
          {!finished && <span> {drill.crew.find(m => m.id === drill.sawId)!.name} saw them go.</span>}
        </p>
      )}

      <div className="cfa-roles" role="group" aria-label="Role to name">
        {DRILL_ROLES.map(r => (
          <button key={r.id} type="button" className={`cfa-role${active === r.id ? ' on' : ''}${holders(drill, r.id).length ? ' held' : ''}`} aria-pressed={active === r.id} disabled={!running} onClick={() => setActive(r.id)}>
            <span className="cfa-role-name">{r.name}</span>
            <span className="cfa-role-who">{holderNames(r.id) ?? 'Not named'}</span>
            <span className="cfa-role-job">{r.duties.join('; ')}.</span>
          </button>
        ))}
      </div>

      <ul ref={crewList} className="cfa-crew" aria-label="Crew on deck">
        {drill.crew.map((m, i) => {
          const role = roleOf(drill, m.id)
          return (
            <motion.li key={`${size}-${m.id}`} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.06 }}>
              <button type="button" className={`cfa-member${role ? ' has' : ''}`} disabled={!running} onClick={() => give(m.id)}>
                <svg viewBox="0 0 48 48" className="cfa-fig" aria-hidden="true">
                  <circle cx="24" cy="15" r="7" />
                  <path d="M11 44 C11 31 16 25 24 25 C32 25 37 31 37 44 Z" />
                </svg>
                <span className="cfa-member-name">{m.name}</span>
                <span className="cfa-member-role">{role ? role.name : began && !finished ? 'Tap to name' : 'No role yet'}</span>
                {began && m.id === drill.sawId && <span className="cfa-saw">Saw them go</span>}
              </button>
            </motion.li>
          )
        })}
      </ul>

      <p className="cfa-said" aria-live="polite">
        {said}
      </p>

      {finished && (
        <div className="cfa-debrief">
          <h4 ref={debriefHead} tabIndex={-1}>
            What happened
          </h4>
          <ul className="cfa-findings">
            {findings.map((f, i) => (
              <li key={i} className={f.tone}>
                <span aria-hidden="true">{f.tone === 'ok' ? '✓' : '✗'}</span> {f.text}
              </li>
            ))}
          </ul>
          <table className="cfa-times">
            <caption>When each person was given a role</caption>
            <thead>
              <tr>
                <th scope="col">Who</th>
                <th scope="col">Role</th>
                <th scope="col">After</th>
              </tr>
            </thead>
            <tbody>
              {drill.crew.map(m => (
                <tr key={m.id}>
                  <th scope="row">{m.name}</th>
                  <td>{roleOf(drill, m.id)?.name}</td>
                  <td>{secs(drill.placed[m.id].at)} s</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="btn" onClick={again}>
            Drill again
          </button>
        </div>
      )}
    </div>
  )
}
