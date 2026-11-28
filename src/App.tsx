import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { ExamPage, Home, NotFound, QuizPage, SectionPage } from './pages'
import { SECTIONS } from './content'
import { PASS, useProgress } from './lib/progress'

function Header() {
  const p = useProgress()
  const passed = SECTIONS.filter(s => (p.best[s.id] ?? 0) >= PASS).length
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
        <NavLink to="/exam">Mock exam</NavLink>
        <span className="topscore" title="Sections passed">
          {passed}/{SECTIONS.length}
        </span>
      </nav>
    </header>
  )
}

export default function App() {
  return (
    <HashRouter>
      <a href="#main" className="skip" onClick={e => {
        e.preventDefault()
        document.getElementById('main')?.focus()
      }}>
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:id" element={<SectionPage />} />
          <Route path="/s/:id/quiz" element={<QuizPage />} />
          <Route path="/exam" element={<ExamPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </HashRouter>
  )
}
