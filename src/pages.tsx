import { useEffect } from 'react'
import { Link } from './components/transitionLinks'
import { SECTION_META as SECTIONS, metaIndex as sectionIndex } from './content/meta'
import { ChartMap } from './components/ChartMap'
import { ReadinessCard } from './components/ReadinessCard'
import { PASS, resetProgress, useProgress } from './lib/progress'
import { useReviewSummary } from './lib/history'
import { googleAvailable, syncAvailable, useSync } from './lib/syncLink'

export function Home() {
  const p = useProgress()
  const passed = SECTIONS.filter(s => (p.best[s.id] ?? 0) >= PASS).length
  const next = SECTIONS.find(s => (p.best[s.id] ?? 0) < PASS) ?? SECTIONS[0]
  const nextIdx = sectionIndex(next.id)
  const review = useReviewSummary()
  const synced = useSync().link !== undefined && syncAvailable()
  const started = Object.keys(p.visited).length > 0 || Object.keys(p.best).length > 0
  useEffect(() => {
    document.title = 'Knotical: Basic Cruising study guide'
  }, [])
  return (
    <div className="home">
      <aside className="home-side">
      <div className="home-intro">
        <h1 className="wordmark">Knotical</h1>
        <p className="lede">Everything in the Sail Canada Basic Cruising course, in twenty buoys. Read the lessons, play with the diagrams, then prove it with a quiz. Questions are reshuffled every time.</p>
        <div className="progress-card">
          <div className="progress-track" aria-hidden>
            {SECTIONS.map((s, i) => (
              <span key={s.id} className={`pt-dot ${i % 2 ? 'red' : 'green'}${(p.best[s.id] ?? 0) >= PASS ? ' on' : ''}`} />
            ))}
          </div>
          <p>
            <strong>{passed}</strong> of {SECTIONS.length} sections passed
            {p.examBest !== undefined && <>, mock exam best {p.examBest}%</>}
          </p>
          <div className="home-actions">
            <Link className="btn" to={`/s/${next.id}`}>
              {started ? 'Continue' : 'Start'} with {nextIdx + 1}. {next.short}
            </Link>
            {review.tracked > 0 && (
              <Link className={`btn-ghost review-cta${review.due.length ? ' has-due' : ''}`} to="/review">
                {review.due.length > 0 ? `Review ${review.due.length} due` : 'Review: all caught up'}
              </Link>
            )}
            <Link className="btn-ghost" to="/cards">
              Flashcards
            </Link>
            <Link className="btn-ghost" to="/exam">
              Take a mock exam
            </Link>
          </div>
          {!syncAvailable() ? (
            <p className="fine">
              On a phone and a laptop? <Link to="/crew?to=move">Use your progress on another device</Link>.
            </p>
          ) : synced ? (
            <p className="home-account">
              Your progress is synced. <Link to="/sync">Your account</Link>
            </p>
          ) : (
            <div className="home-account">
              <p>
                <strong>Studying on your phone and laptop?</strong> Keep your progress on both.
              </p>
              <Link className="btn-ghost" to="/sync">
                {googleAvailable() ? 'Sign in' : 'Sync your devices'}
              </Link>
            </div>
          )}
        </div>
        <ReadinessCard />
      </div>
      <div className="home-about">
        <div className="course-facts">
          <p className="facts-title">About the course</p>
          <ul>
            <li>Skipper or crew a 6–10 m keelboat by day, in familiar waters, in winds under about 15 knots.</li>
            <li>At least 28 hours, 18 of them on the water.</li>
            <li>Closed-book written exam; you need {PASS}% to pass.</li>
            <li>Passing lets you apply for a Pleasure Craft Operator Card without another exam.</li>
          </ul>
          <p className="fine">
            Studying with friends? <Link to="/crew">Share your chart with the crew</Link>.
          </p>
          <p className="fine">
            <strong>About the sources.</strong> The <strong>course slides</strong> are cited by their titles, such as “Section IV Part B slides”, and each slide set’s end quiz as “Section IV quiz”; the <strong>course handout</strong> carries the exam’s answer key. The <strong>Sail Canada standard</strong> is cited by item number (“the Sail Canada standard, item 27”), and this app’s sections by name. Where the course differs from Transport Canada or Environment Canada today, an <em>On the exam / On the water today</em> box shows both: write the course answer on the exam.
          </p>
          <p className="fine">Each section on the chart is a buoy. Tap one to choose its lessons or its quiz. Passed sections light up.</p>
        </div>
        <p className="fine disclaimer">
          A study companion built from the Basic Cruising standard and course handout for a group of students. It isn’t affiliated with Sail Canada or Advantage Boating. Your instructor’s answer is the one that counts. <a href="./privacy.html">Privacy</a>.{' '}
          {started && (
            <button
              className="btn-text"
              onClick={() => {
                if (window.confirm(synced ? 'Clear all your scores on every synced device?' : 'Clear all your scores on this device?')) resetProgress()
              }}
            >
              Reset my progress
            </button>
          )}
        </p>
      </div>
      </aside>
      <div className="home-chart">
        <ChartMap />
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="page-narrow quiz-page">
      <div className="q-card">
        <h1>Off the chart</h1>
        <p>That page doesn’t exist.</p>
        <Link to="/" className="btn">
          Back to the chart
        </Link>
      </div>
    </div>
  )
}
