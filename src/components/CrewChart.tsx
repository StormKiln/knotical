import { motion } from 'framer-motion'
import { useReducedMotion } from '../lib/motion'
import { SECTION_META as SECTIONS } from '../content/meta'
import { PASS } from '../lib/progress'

/**
 * One sailor's chart, read-only and compact: a buoy per section, filling with their best score.
 * Green and red alternate as on the home chart; a lit top means the section is passed.
 */
export function CrewChart({ best, highlight }: { best: Record<string, number>; highlight?: string }) {
  const reduce = useReducedMotion()
  return (
    <ul className="crewchart" aria-label="Best score per section">
      {SECTIONS.map((s, i) => {
        const v = best[s.id]
        const passed = (v ?? 0) >= PASS
        const green = i % 2 === 0
        const fill = green ? 'var(--port)' : 'var(--stbd)'
        const h = v === undefined ? 0 : Math.max(3, Math.round((v / 100) * 30))
        return (
          <li key={s.id} className={`cc-cell${s.id === highlight ? ' hl' : ''}${passed ? ' passed' : ''}`} title={`${s.short}: ${v === undefined ? 'not tried' : `${v}%`}`}>
            <svg viewBox="0 0 28 40" width="28" height="40" aria-hidden>
              <rect x="4" y="4" width="20" height="30" rx="3" fill="#fff" stroke={fill} strokeWidth="1.5" strokeDasharray={v === undefined ? '3 2' : undefined} />
              <motion.rect
                x="5"
                width="18"
                rx="2"
                fill={fill}
                opacity={passed ? 1 : 0.55}
                initial={reduce ? false : { y: 33, height: 0 }}
                animate={{ y: 33 - h, height: h }}
                transition={{ duration: 0.6, delay: 0.03 * i, ease: 'easeOut' }}
              />
              {passed && <circle cx="14" cy="2.5" r="2.5" fill="var(--yellow)" stroke="var(--navy)" strokeWidth=".6" />}
              <path d="M2 37 Q8 34.5 14 37 T26 37" fill="none" stroke="var(--contour)" strokeWidth="1.4" />
            </svg>
            <span className="cc-n" aria-hidden>
              {i + 1}
            </span>
            <span className="cc-pct" aria-hidden>
              {v === undefined ? '–' : `${v}`}
            </span>
            <span className="sr-only">
              {s.short}: {v === undefined ? 'not tried' : `${v}%${passed ? ', passed' : ''}`}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
