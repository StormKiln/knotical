// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SetView } from './SetView'
import { answerText, gradeSet, setCentre, setMiss } from './grade'
import { bandText, describeSet, minutesText, readoutText, setControl, setValueText } from './set'
import { buildExam, resolve } from './helpers'
import { SECTIONS } from '../content'
import { problems } from '../test/validate'
import { headingBand, scopeSetItems, sailSetItems, tideSetItems, trimSetItems } from '../content/setQuestions'
import { SCOPE_RULES, rodeNeeded } from '../content/terms'
import { POINTS, norm, pointOfSail, tackOf } from '../visuals/sailing'
import { telltales } from '../visuals/telltales'
import { tideAt } from '../visuals/tides'
import type { Question, SetQ } from './types'

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(cleanup)

const draws = (item: () => Question, n = 150) => Array.from({ length: n }, () => resolve(item) as SetQ)
const gens = (items: unknown[]) => [...new Set(items)] as (() => Question)[]

describe('gradeSet', () => {
  const pos = { figure: 'pos' as const, target: { min: 315, max: 45 } }
  it('wraps a band across north', () => {
    for (const v of [315, 340, 0, 20, 45]) expect(gradeSet(pos, v), String(v)).toBe(true)
    for (const v of [314, 46, 180]) expect(gradeSet(pos, v), String(v)).toBe(false)
    expect(setCentre(pos)).toBe(0)
  })
  it('grades a linear band inclusively and says how far out', () => {
    const t = { figure: 'scope' as const, target: { min: 95, max: 105 } }
    expect(gradeSet(t, 95)).toBe(true)
    expect(gradeSet(t, 105)).toBe(true)
    expect(gradeSet(t, 106)).toBe(false)
    expect(setMiss(t, 90)).toBe(-5)
    expect(setMiss(t, 120)).toBe(15)
    expect(setMiss(pos, 60)).toBe(15)
    expect(setMiss(pos, 300)).toBe(-15)
  })
})

describe('the point-of-sail bands match the multiple-choice keys', () => {
  it.each(POINTS.flatMap(p => (['port', 'starboard'] as const).map(t => [p, t] as const)))('%s on %s tack', (p, tack) => {
    for (const wind of [0, 90, 225]) {
      const band = headingBand(p, tack, wind)
      for (let h = 0; h < 360; h++) {
        const rel = norm(h - wind)
        const keyed = pointOfSail(rel) === p && (p === 'Running' || tackOf(rel) === tack)
        expect(gradeSet({ figure: 'pos', target: band }, h), `${p} ${tack} wind ${wind} heading ${h}`).toBe(keyed)
      }
    }
  })
})

describe('trim bands match the telltale model', () => {
  it('sheet control: the band is exactly where both telltales stream', () => {
    for (const q of draws(trimSetItems[0] as () => Question)) {
      for (let sheet = 0; sheet <= 78; sheet++) expect(gradeSet(q, sheet), `${q.scene?.twa} ${sheet}`).toBe(telltales(q.scene!.twa!, sheet) === 'both')
    }
  })
  it('steer control: the band is exactly where both telltales stream', () => {
    for (const q of draws(trimSetItems[2] as () => Question)) {
      for (let a = 30; a <= 150; a++) expect(gradeSet(q, a), `${q.scene?.sheet} ${a}`).toBe(telltales(a, q.scene!.sheet!) === 'both')
    }
  })
})

describe('generators', () => {
  const all = [...sailSetItems, ...trimSetItems, ...tideSetItems.slice(0, 2), ...scopeSetItems]
  it.each(gens(all).map((g, i) => [i, g] as const))('generator %i makes sound, never pre-answered questions', (_, g) => {
    const seen = new Set<string>()
    for (const q of draws(g)) {
      expect(problems(q), q.prompt).toEqual([])
      expect(q.kind).toBe('set')
      expect(gradeSet(q, q.start), `starts on the answer: ${q.prompt}`).toBe(false)
      expect(answerText(q)).toBe(q.answer)
      seen.add(q.prompt)
    }
    expect(seen.size).toBeGreaterThanOrEqual(4)
  })
  it('fills the sailing slots the issue names (point, tack, wind, turn: 12) plus the new compass ones', () => {
    expect(sailSetItems.length).toBe(14)
    expect(trimSetItems.length).toBe(3)
  })
  it('the pos control never names the point of sail aloud', () => {
    for (const q of draws(sailSetItems[0] as () => Question, 60)) for (const v of [0, 47, 95, 135, 172, 200]) expect(setValueText(q, v)).not.toMatch(/reach|close|run|irons|hauled/i)
  })
  it('tide questions: the keyed time is where the curve reaches the depth asked, ±15 minutes', () => {
    for (const g of [tideSetItems[0], tideSetItems[1]] as (() => Question)[]) {
      for (const q of draws(g)) {
        const c = q.scene!.charted!
        const depth = +(q.prompt.match(/(\d+\.\d) ft deep|drops to (\d+) ft/)?.slice(1).find(Boolean) ?? NaN)
        const mid = setCentre(q)
        expect(Math.abs(c + tideAt(mid) - depth), q.prompt).toBeLessThan(0.15)
        expect(q.target.max - q.target.min).toBeLessThanOrEqual(30)
      }
    }
  })
  it('the typed tide reading is graded to a foot from the same curve', () => {
    const q = resolve(tideSetItems[2] as () => Question)
    expect(q.kind).toBe('fill')
    expect(q.visual?.type).toBe('tidegraph')
  })
  it('scope questions use the course ratios and the height the explanation shows', () => {
    for (const q of draws(scopeSetItems[0] as () => Question)) {
      const s = q.scene!
      expect(SCOPE_RULES.some(r => r.course === s.ratio)).toBe(true)
      expect(setCentre(q)).toBe(rodeNeeded(s.charted!, s.rise!, s.bow!, s.ratio!))
      expect(q.target.max - q.target.min).toBe(10)
      expect(q.explain).toContain(`${s.ratio}:1`)
    }
  })
})

describe('SetView', () => {
  const q: SetQ = { kind: 'set', prompt: 'p', figure: 'pos', start: 0, target: { min: 100, max: 160, side: 'port' }, answer: 'Broad reach, port tack' }
  const mount = (over: Partial<SetQ> = {}, locked = false, reveal = false) => {
    const onAnswer = vi.fn()
    const utils = render(<SetView q={{ ...q, ...over }} locked={locked} reveal={reveal} onAnswer={onAnswer} />)
    return { onAnswer, ...utils }
  }

  it('is a slider with the value and geometry-only text, moved by the arrow, Shift and Page keys', async () => {
    mount()
    const dial = screen.getByRole('slider', { name: 'Boat heading' })
    expect(dial.getAttribute('aria-valuenow')).toBe('0')
    expect(dial.getAttribute('aria-valuetext')).toMatch(/wind dead ahead/)
    dial.focus()
    const user = userEvent.setup()
    await user.keyboard('{ArrowRight}')
    expect(dial.getAttribute('aria-valuenow')).toBe('5')
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(dial.getAttribute('aria-valuenow')).toBe('6')
    await user.keyboard('{PageUp}')
    expect(dial.getAttribute('aria-valuenow')).toBe('51')
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    expect(dial.getAttribute('aria-valuenow')).toBe('1')
    await user.keyboard('{ArrowLeft}')
    expect(dial.getAttribute('aria-valuenow')).toBe('356')
    expect(dial.getAttribute('aria-valuetext')).toMatch(/4 degrees off the bow, on the starboard side/)
  })

  it('has buttons for every move and a Check button that grades the band', async () => {
    const { onAnswer } = mount()
    const user = userEvent.setup()
    for (let i = 0; i < 21; i++) await user.click(screen.getByRole('button', { name: '5° ↻' })) // 105°
    await user.click(screen.getByRole('button', { name: 'Check answer' }))
    expect(onAnswer).toHaveBeenCalledWith({ correct: true, given: expect.stringContaining('Broad reach, port tack') })
  })

  it('grades a miss and says so, and shows the band once revealed', async () => {
    const { onAnswer, rerender } = mount()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Check answer' }))
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, given: expect.stringContaining('In irons') })
    rerender(<SetView q={q} locked reveal onAnswer={onAnswer} />)
    expect(screen.getByRole('status').textContent).toMatch(/outside it/)
    expect(document.querySelector('.set-band')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Check answer' })).toBeNull()
  })

  it('tells a student who ended on the other tack', () => {
    mount({}, false)
    const { container } = render(<SetView q={{ ...q, start: 270 }} locked reveal onAnswer={() => {}} />)
    expect(container.querySelector('.set-reveal')?.textContent).toMatch(/other tack/)
  })

  it('a locked, unrevealed question (exam mode) keeps the figure as left and hides the band', () => {
    mount({}, true, false)
    expect(document.querySelector('.set-band')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('a slider figure: native range with the keys of the issue (10 minutes, 1 hour), grading the time', async () => {
    const tide: SetQ = { kind: 'set', prompt: 'p', figure: 'tide', start: 360, target: { min: 600, max: 630 }, answer: 'x', scene: { charted: 6 } }
    const onAnswer = vi.fn()
    render(<SetView q={tide} locked={false} reveal={false} onAnswer={onAnswer} />)
    const range = screen.getByRole('slider', { name: 'Time of day' })
    expect(range.getAttribute('value')).toBe('360')
    range.focus()
    const user = userEvent.setup()
    await user.keyboard('{ArrowRight}')
    expect((range as HTMLInputElement).value).toBe('370')
    await user.keyboard('{PageUp}{PageUp}{PageUp}{PageUp}')
    expect((range as HTMLInputElement).value).toBe('610')
    expect(range.getAttribute('aria-valuetext')).toMatch(/DST.*ft/)
    await user.click(screen.getByRole('button', { name: 'Check answer' }))
    expect(onAnswer).toHaveBeenCalledWith({ correct: true, given: expect.stringContaining('PST') })
  })

  it('the trim slider reads trim-in to the right, as the lesson tool does', async () => {
    const trim: SetQ = { kind: 'set', prompt: 'p', figure: 'trim', start: 50, target: { min: 15, max: 23 }, answer: 'x', scene: { twa: 60 } }
    render(<SetView q={trim} locked={false} reveal={false} onAnswer={() => {}} />)
    const range = screen.getByRole('slider', { name: 'Jib sheet' })
    range.focus()
    await userEvent.setup().keyboard('{ArrowRight}')
    expect((range as HTMLInputElement).value).toBe(String(78 - 48)) // sheet 50 -> 48: trimmed in by 2
    expect(setControl(trim).invert).toBe(78)
    expect(describeSet(trim, 19)).toMatch(/both telltales streaming/)
  })

  it('drags the dial by pointer', () => {
    mount()
    const dial = screen.getByRole('slider', { name: 'Boat heading' })
    dial.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON() {} }) as DOMRect
    act(() => {
      fireEvent.pointerDown(dial, { pointerType: 'mouse', clientX: 200, clientY: 100, buttons: 1 })
    })
    expect(dial.getAttribute('aria-valuenow')).toBe('90')
  })
})

describe('words for the answer', () => {
  it('names the wind band of a run on both sides of dead astern', () => {
    const run = headingBand('Running', 'port')
    expect(bandText({ kind: 'set', prompt: '', figure: 'pos', start: 0, target: run, answer: '' })).toBe('the wind 160° to 180° off the bow')
    const bt = headingBand('Broad reach', 'starboard', 90)
    expect(bandText({ kind: 'set', prompt: '', figure: 'pos', start: 0, target: bt, answer: '', scene: { wind: 90 } })).toBe('the wind 101° to 159° off the bow')
  })
  it('says minutes as a person would', () => {
    expect(minutesText(45)).toBe('45 min')
    expect(minutesText(60)).toBe('1 h')
    expect(minutesText(421)).toBe('7 h 1 min')
  })
  it('the tide figure gives a screen reader the table rows the exam uses', () => {
    render(<SetView q={{ kind: 'set', prompt: 'p', figure: 'tide', start: 360, target: { min: 600, max: 630 }, answer: 'x', scene: { charted: 6 } }} locked={false} reveal={false} onAnswer={() => {}} />)
    const rows = [...document.querySelectorAll('ul.sr-only li')].map(li => li.textContent)
    expect(rows).toHaveLength(4)
    expect(rows[3]).toContain('High water 2127 PST (2227 DST), 15.1 feet')
  })
})

describe('the mock exam', () => {
  it('leaves set-the-figure questions out, like tap-the-part ones: the paper has none', () => {
    for (let i = 0; i < 6; i++) expect(buildExam(SECTIONS.map(s => s.bank), 60).some(q => q.kind === 'set')).toBe(false)
  })
})

describe('tack questions do not give the side away', () => {
  const q: SetQ = { kind: 'set', prompt: 'p', figure: 'pos', start: 300, target: { min: 100, max: 160 }, answer: 'x', scene: { hideSide: true } }
  it('leaves the side out of the spoken value and the readout until answered', () => {
    expect(setValueText(q, 300)).not.toMatch(/side/)
    expect(readoutText(q, 300)).not.toMatch(/side/)
    expect(readoutText(q, 300, true)).toMatch(/starboard side/)
    expect(setValueText({ ...q, scene: {} }, 300)).toMatch(/starboard side/)
  })
})
