import { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Outlet, RouterProvider, createHashRouter, useLocation, type RouteObject } from 'react-router-dom'
import { Link, NavLink } from './components/transitionLinks'
import { Home, NotFound } from './pages'
import { SECTION_META as SECTIONS } from './content/meta'
import { PASS, useProgress } from './lib/progress'
import { useReviewSummary } from './lib/history'
import { googleAvailable, syncAvailable, useSync } from './lib/syncLink'
import { ErrorBoundary } from './components/ErrorBoundary'
import { PwaPrompts } from './components/PwaPrompts'
import { loadSection, loadSections, prefetchSectionsWhenIdle } from './content/load'
import { MotionToggle } from './components/MotionToggle'
import { InstructorQuestionsLink } from './components/InstructorQuestionsLink'
import { useMotionPaused } from './lib/motion'

const SectionPage = lazy(() => import('./pages-section'))
const QuizPage = lazy(() => import('./pages-quiz').then(m => ({ default: m.QuizPage })))
const ReviewPage = lazy(() => import('./pages-review'))
const DrillPage = lazy(() => import('./pages-drill'))
const CrewPage = lazy(() => import('./pages-crew'))
const SyncPage = lazy(() => import('./pages-sync'))
const FlashHome = lazy(() => import('./pages-flash'))
const FlashDeckPage = lazy(() => import('./pages-flash').then(m => ({ default: m.FlashDeckPage })))
const ExamPage = lazy(() => import('./pages-quiz').then(m => ({ default: m.ExamPage })))

/**
 * Every route change scrolls to the top. On Back/Forward the browser then restores the saved scroll position once
 * the view transition finishes. In-page lesson jumps don't change the route, so they are unaffected.
 */
function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

/**
 * After an in-app route change, move keyboard focus to the new page's h1 so the next Tab starts at the top of the
 * page and a screen reader reads where it landed. A fresh visit (location key "default") keeps the browser's own
 * focus. A section link with ?lesson= is left to the section page, which focuses that lesson's heading, and
 * /crew?to=move to the crew page, which focuses the move card.
 */
function RouteFocus() {
  const { pathname, search, key } = useLocation()
  useEffect(() => {
    const params = new URLSearchParams(search)
    if (key === 'default' || params.has('lesson') || params.has('to')) return
    let frame = 0
    let tries = 0
    // a lazily loaded page may still be on its Suspense fallback: wait a few frames for its heading
    const go = () => {
      const h1 = document.querySelector<HTMLElement>('#main h1')
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.tabIndex = -1
        h1.focus({ preventScroll: true })
      } else if (tries++ < 120) frame = requestAnimationFrame(go)
      else document.getElementById('main')?.focus({ preventScroll: true })
    }
    go()
    return () => cancelAnimationFrame(frame)
    // only a new page moves focus; same-page query changes (TOC jumps, crew link handling) are handled where they happen
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
  return null
}

/** The way in to syncing, on every page: a button until this device is synced, then an account icon. */
function AccountLink() {
  const { link } = useSync()
  if (!syncAvailable()) return null
  if (!link)
    return (
      <NavLink to="/sync" className="signin-link">
        {googleAvailable() ? 'Sign in' : 'Sync'}
      </NavLink>
    )
  return (
    <NavLink to="/sync" className="account-link" aria-label="Your account (synced)" title="Your account">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" />
      </svg>
      <span className="account-tick" aria-hidden />
    </NavLink>
  )
}

function Header() {
  const p = useProgress()
  const passed = SECTIONS.filter(s => (p.best[s.id] ?? 0) >= PASS).length
  const due = useReviewSummary().due.length
  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="Knotical home">
        <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden>
          <circle cx="32" cy="32" r="30" fill="#0f3a5c" />
          <path d="M22 46 L34 10 L34 46 Z" fill="#f7fafb" />
          <path d="M36 16 L48 44 L36 44 Z" fill="#b0157a" />
          <path d="M14 48 h36 l-6 6 h-24 z" fill="#f7fafb" />
        </svg>
        <span>Knotical</span>
      </Link>
      <nav className="topnav">
        <NavLink to="/" end>
          Chart
        </NavLink>
        <NavLink to="/review">
          Review
          {due > 0 && (
            <span className="nav-badge">
              <span aria-hidden>{due > 99 ? '99+' : due}</span>
              <span className="sr-only"> ({due} due)</span>
            </span>
          )}
        </NavLink>
        <NavLink to="/cards">Cards</NavLink>
        <NavLink to="/exam" aria-label="Mock exam">
          <span className="nav-wide">Mock exam</span>
          <span className="nav-tight">Exam</span>
        </NavLink>
        <span className={`topscore${syncAvailable() ? ' has-account' : ''}`} title="Sections passed">
          {passed}/{SECTIONS.length}
        </span>
        <AccountLink />
      </nav>
    </header>
  )
}

/** Catches render and lazy-chunk errors for the routed page; navigating elsewhere clears the error. */
/**
 * Start fetching the content a route needs at the same time as the route's own code, instead of after it has run
 * (#295): a section or its quiz needs that section's file; the exam and the review deck need every section.
 * Both loads are cached, so the page's own call reuses the request.
 */
function prefetchContent(pathname: string) {
  const sec = /^\/s\/([^/]+)/.exec(pathname)
  if (sec) void loadSection(sec[1]).catch(() => {})
  else if (pathname === '/exam' || pathname === '/review') void loadSections().catch(() => {})
}

/**
 * Rendered beside the routes, inside their Suspense boundary, so its effect runs only once the first page's content
 * has committed: background loading of the other sections never competes with the page being opened.
 */
function AfterFirstPage() {
  useEffect(() => prefetchSectionsWhenIdle(), [])
  return null
}

function RoutedPages() {
  const { pathname } = useLocation()
  prefetchContent(pathname)
  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<div className="route-loading" role="status" aria-label="Loading"><span /></div>}>
        <Outlet />
        <AfterFirstPage />
      </Suspense>
    </ErrorBoundary>
  )
}

// Real route objects, not <Routes> inside the shell: React Router starts a view transition (#430) only for
// navigations made from inside a data route.
const ROUTES: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/s/:id', element: <SectionPage /> },
      { path: '/s/:id/quiz', element: <QuizPage /> },
      { path: '/review', element: <ReviewPage /> },
      { path: '/drill', element: <DrillPage /> },
      { path: '/drill/:skill', element: <DrillPage /> },
      { path: '/cards', element: <FlashHome /> },
      { path: '/cards/:id', element: <FlashDeckPage /> },
      { path: '/exam', element: <ExamPage /> },
      { path: '/crew', element: <CrewPage /> },
      { path: '/sync', element: <SyncPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]

function Shell() {
  return (
    <>
      <a href="#main" className="skip" onClick={e => {
        e.preventDefault()
        document.getElementById('main')?.focus()
      }}>
        Skip to content
      </a>
      <ScrollToTop />
      <RouteFocus />
      <Header />
      <main id="main" tabIndex={-1}>
        <RoutedPages />
      </main>
      <footer className="site-foot">
        <InstructorQuestionsLink />
        <MotionToggle />
      </footer>
      <PwaPrompts />
    </>
  )
}

export default function App() {
  // with the Pause animations switch on, framer-motion also skips the transform animations no widget checks for
  const paused = useMotionPaused()
  // a data router, because React Router's view transitions (#430) need one; the routes are the ROUTES table above.
  // Created on mount so it reads the address then.
  const [router] = useState(() => createHashRouter(ROUTES))
  return (
    <MotionConfig reducedMotion={paused ? 'always' : 'user'}>
      <RouterProvider router={router} />
    </MotionConfig>
  )
}
