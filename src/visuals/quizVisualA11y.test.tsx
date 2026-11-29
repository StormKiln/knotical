// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SECTIONS } from '../content'
import { normalize } from '../quiz/grade'
import type { Question } from '../quiz/types'
import { Visual } from './Visual'
import { BUOYS } from '../content/buoys'
import { BUOY_LOOKS } from './Buoy'
import { DOCK_LINES } from './DockLines'

/** Pictures whose label is a fixed legend naming every possible answer, so it gives none away. */
const LEGENDS = new Set(['firetriangle'])

vi.mock('framer-motion', async orig => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }))
afterEach(cleanup)

/** Every accessible name inside a rendered quiz picture. */
const namesIn = (el: HTMLElement) => [...el.querySelectorAll('[aria-label]')].filter(n => !n.closest('[aria-hidden="true"]')).map(n => n.getAttribute('aria-label') ?? '')

/** Multiple-choice picture questions from every bank, generators drawn several times. */
function pictureQuestions(): { sec: string; q: Question }[] {
  const out: { sec: string; q: Question }[] = []
  for (const s of SECTIONS)
    for (const item of s.bank.items) {
      const draws = typeof item === 'function' ? Array.from({ length: 12 }, item) : [item]
      for (const q of draws) if (q.visual && (q.kind === 'mcq' || q.kind === 'fill' || q.kind === 'list')) out.push({ sec: s.id, q })
    }
  return out
}

const answersOf = (q: Question): string[] =>
  q.kind === 'mcq' ? [q.options[q.answer]] : q.kind === 'fill' ? (q.accept ?? []).slice(0, 1) : q.kind === 'list' ? q.answers.map(a => a[0]) : []
const wrongOf = (q: Question): string[] => (q.kind === 'mcq' ? q.options.filter((_, i) => i !== q.answer) : [])

describe('quiz pictures don’t announce the answer (#250)', () => {
  it('no picture’s accessible name contains its question’s correct answer', () => {
    const leaks: string[] = []
    for (const { sec, q } of pictureQuestions()) {
      if (LEGENDS.has(q.visual!.type)) continue
      const { container, unmount } = render(
        <MemoryRouter>
          <Visual spec={q.visual!} />
        </MemoryRouter>,
      )
      const names = namesIn(container).map(normalize)
      unmount()
      for (const a of answersOf(q)) {
        const ans = normalize(a)
        if (ans.length < 4) continue
        // a label that names every option (e.g. a legend) gives nothing away
        const hit = names.find(n => n.includes(ans) && !wrongOf(q).some(w => n.includes(normalize(w))))
        if (hit) leaks.push(`${sec}: “${q.prompt}” → “${a}” in “${hit}”`)
      }
    }
    expect([...new Set(leaks)]).toEqual([])
  })

  it('every buoy and dock line has a description in words that doesn’t name it', () => {
    for (const [k, b] of Object.entries(BUOYS)) {
      expect(BUOY_LOOKS[k], k).toBeTruthy()
      expect(normalize(BUOY_LOOKS[k]), k).not.toContain(normalize(b.name))
    }
    for (const l of DOCK_LINES) expect(normalize(l.look), l.id).not.toContain(normalize(l.name))
  })

  it('a highlighted dock line is described by where it runs, and the picture has no unlabelled buttons', () => {
    const { container } = render(<Visual spec={{ type: 'docklines', highlight: 'spring', layout: 'bowin' }} />)
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toMatch(/Highlighted: the line running from a cleat near the middle of the boat/)
    expect(container.querySelector('[role="button"]')).toBeNull()
  })
})
