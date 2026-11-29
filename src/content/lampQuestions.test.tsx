// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LAMP_CHARACTERS, lampQ } from './lampQuestions'
import { blinkFrames, cyclePeriod, parseCharacter, segments } from '../visuals/lightRhythm'
import { Visual } from '../visuals/Visual'
import { Revealed } from '../visuals/reveal'
import type { MCQ } from '../quiz/types'

afterEach(cleanup)
const draw = (n = 300) => Array.from({ length: n }, () => lampQ() as MCQ)

describe('watch-the-light questions (#383)', () => {
  it('four distinct options; each wrong one differs from the right in exactly one property when the light has a period', () => {
    for (const q of draw()) {
      expect(new Set(q.options).size).toBe(4)
      const r = parseCharacter(q.options[q.answer])
      if (r.period === undefined) continue
      for (const [i, o] of q.options.entries()) {
        if (i === q.answer) continue
        const w = parseCharacter(o)
        const diffs = [`${r.cls}${r.groups}${r.plusLFl}` !== `${w.cls}${w.groups}${w.plusLFl}`, r.colour !== w.colour, r.period !== w.period].filter(Boolean).length
        expect(diffs, `${q.options[q.answer]} vs ${o}`).toBe(1)
      }
    }
  })

  it('never uses red and green as each other’s distractor, and every option parses', () => {
    for (const q of draw()) {
      const right = parseCharacter(q.options[q.answer])
      for (const o of q.options) {
        const w = parseCharacter(o)
        if (right.colour && w.colour && right.colour !== w.colour) expect([right.colour, w.colour]).toContain('W')
      }
    }
  })

  it('asks every kind of light and the explanation cites Chart No. 1', () => {
    const qs = draw(600)
    expect(new Set(qs.map(q => parseCharacter(q.options[q.answer]).cls)).size).toBe(6) // Fl, LFl, Q, IQ, Oc, Iso
    expect(new Set(qs.map(q => q.options[q.answer].split(' ')[0])).size).toBe(14) // and every group pattern
    expect(qs[0].explain).toMatch(/Chart No\. 1/)
  })

  it('no light flashes faster than 2 times a second, under WCAG 2.3.1’s limit of 3 (very quick lights stay out)', () => {
    for (const text of LAMP_CHARACTERS) {
      const c = parseCharacter(text)
      expect(c.cls).not.toBe('VQ')
      const segs = segments(c)
      const p = cyclePeriod(c)
      // the shortest time from the start of one flash to the start of the next, around the cycle
      let t = 0
      const starts: number[] = []
      for (const s of segs) {
        if (s.on) starts.push(t)
        t += s.s
      }
      const gaps = starts.map((x, i) => (i + 1 < starts.length ? starts[i + 1] : starts[0] + p) - x)
      if (starts.length > 1 || c.cls !== 'F') expect(Math.min(...gaps), text).toBeGreaterThanOrEqual(0.5 - 1e-9)
      expect(blinkFrames(c).length).toBeGreaterThan(0)
    }
  })

  it('the picture is a lamp with no period bar and a stopwatch; the bar slides in once answered', async () => {
    const user = userEvent.setup()
    const spec = { type: 'lightchar', char: 'Fl(2) R 6s', watch: true } as const
    const first = render(<Visual spec={spec} />)
    expect(screen.queryByText(/period 6 s/)).toBeNull()
    expect(screen.getByRole('button', { name: /pause the lamp/i })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /tap at the start of each cycle/i }))
    expect(screen.getByText('Tap again at the next cycle.')).toBeTruthy()
    // the text alternative names no class, so it doesn't give the answer away
    expect(first.container.querySelector('svg')?.getAttribute('aria-label')).not.toMatch(/flashing|Fl/i)
    first.unmount()
    render(
      <Revealed.Provider value>
        <Visual spec={spec} />
      </Revealed.Provider>,
    )
    expect(screen.getByText('period 6 s')).toBeTruthy()
  })

  it('under reduced motion the period bar is shown from the start with a note, never a steady lamp alone', async () => {
    vi.resetModules()
    vi.doMock('../lib/motion', () => ({ useReducedMotion: () => true }))
    const { LampWatch } = await import('../visuals/LampWatch')
    render(<LampWatch char="Fl(2) R 6s" />)
    expect(screen.getByText('period 6 s')).toBeTruthy()
    expect(screen.getByText(/period bar is shown instead/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /tap at the start/i })).toBeNull()
    vi.doUnmock('../lib/motion')
  })
})

describe('cardinal lights are white (buoys.ts)', () => {
  it('Q(3), Q(9) and Q(6)+LFl are never red, green or yellow, as answers or distractors, and Q(3) is 10 s', () => {
    for (const q of draw(600)) for (const o of q.options) if (/^Q\((3|9|6)\)/.test(o)) expect(o).toMatch(/ W( |$)/)
    expect(LAMP_CHARACTERS.filter(c => c.startsWith('Q(3)'))).toEqual(['Q(3) W 10s'])
    expect(LAMP_CHARACTERS.filter(c => /^Q\((3|9|6)\)/.test(c)).every(c => c.includes(' W '))).toBe(true)
  })
})

describe('stopwatch (#383)', () => {
  it('shows the seconds between two taps', async () => {
    const { Stopwatch } = await import('../visuals/LampWatch')
    let now = 1000
    const spy = vi.spyOn(performance, 'now').mockImplementation(() => now)
    const user = userEvent.setup()
    render(<Stopwatch />)
    const btn = screen.getByRole('button', { name: /tap at the start/i })
    await user.click(btn)
    now = 7200
    await user.click(btn)
    expect(screen.getByText('Last cycle 6.2 s')).toBeTruthy()
    spy.mockRestore()
  })
})

// the banks are big and CI is slow: only the two sections that hold light questions are drawn
describe('every watch-the-light question in the banks (#383)', { timeout: 120_000 }, () => {
  it('flashes at most 2 times a second (WCAG 2.3.1), never names the light in its prompt, and has the four options', async () => {
    const { SECTIONS } = await import('../content')
    let seen = 0
    for (const s of SECTIONS.filter(x => x.id === 'charts' || x.id === 'buoys'))
      for (const item of s.bank.items) {
        const draws = typeof item === 'function' ? Array.from({ length: 40 }, item) : [item]
        for (const q of draws) {
          if (q.visual?.type !== 'lightchar' || !q.visual.watch) continue
          seen++
          const c = parseCharacter(q.visual.char)
          expect(q.prompt, q.prompt).not.toContain(q.visual.char)
          expect(q.prompt).toMatch(/^Watch the light/)
          const p = cyclePeriod(c)
          let t = 0
          const starts: number[] = []
          for (const sg of segments(c)) {
            if (sg.on) starts.push(t)
            t += sg.s
          }
          const gaps = starts.map((x, i) => (i + 1 < starts.length ? starts[i + 1] : starts[0] + p) - x)
          if (c.cls !== 'F') expect(Math.min(...gaps), q.visual.char).toBeGreaterThanOrEqual(0.5 - 1e-9)
          if (q.kind === 'mcq') expect(new Set(q.options).size).toBe(4)
        }
      }
    expect(seen).toBeGreaterThan(20)
  })

  it('has watching versions of the IQ G and Oc(2+3) W 15s questions and of the cardinal-light question', async () => {
    const { SECTIONS } = await import('../content')
    const chars = new Set<string>()
    for (const s of SECTIONS.filter(x => x.id === 'charts' || x.id === 'buoys'))
      for (const item of s.bank.items) {
        const draws = typeof item === 'function' ? Array.from({ length: 60 }, item) : [item]
        for (const q of draws) if (q.visual?.type === 'lightchar' && q.visual.watch) chars.add(q.visual.char)
      }
    for (const c of ['IQ G', 'Oc(2+3) W 15s', 'Q W', 'Q(3) W 10s', 'Q(6)+LFl W 15s', 'Q(9) W 15s']) expect(chars.has(c), c).toBe(true)
  })
})
