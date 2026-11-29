// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { hornListenQ, hornReverseQ } from './soundQuestions'
import { Visual } from '../visuals/Visual'
import { Revealed } from '../visuals/reveal'
import { signalFor } from '../lib/horn'
import type { MCQ } from '../quiz/types'
import type { VisualSpec } from '../visuals/spec'

afterEach(cleanup)
const draw = (f: () => unknown, n = 200) => Array.from({ length: n }, () => f() as MCQ)

describe('sound-signal questions (#382)', () => {
  it.each([
    ['listen', hornListenQ],
    ['reverse', hornReverseQ],
  ])('%s: four distinct options, the right one first, a horn picture of the right signal', (_, gen) => {
    const seen = new Set<string>()
    for (const q of draw(gen)) {
      expect(new Set(q.options).size).toBe(4)
      expect(q.visual?.type).toBe('horn')
      expect(q.explain).toMatch(/Rule 3[45]/)
      seen.add(q.options[q.answer])
    }
    expect(seen.size).toBe(11) // every signal gets asked
  })

  it('listening distractors come from the same Rule, so the situation in the prompt settles it', () => {
    const overtaking = /overtake/
    for (const q of draw(hornListenQ)) {
      const right = q.options[q.answer]
      const manoeuvre = /altering|astern|Doubt/.test(right)
      const overtake = overtaking.test(right) || /you may overtake/.test(right)
      expect(/fog/.test(q.prompt)).toBe(!manoeuvre && !overtake)
      expect(/narrow channel/.test(q.prompt)).toBe(overtake)
      if (!overtake) for (const o of q.options) expect(/altering|astern|Doubt/.test(o)).toBe(manoeuvre)
    }
  })

  it('reverse questions offer the pattern in words and glyphs', () => {
    for (const q of draw(hornReverseQ, 40)) for (const o of q.options) expect(o).toMatch(/●|▬|🔔/)
  })

  it('the listening picture has a Play button and hides the pattern until the question is answered', () => {
    const spec: VisualSpec = { type: 'horn', pattern: ['p', 's', 's'], mode: 'listen' }
    const { unmount } = render(<Visual spec={spec} />)
    expect(screen.getByRole('button', { name: /play the signal/i })).toBeTruthy()
    expect(screen.queryByText('one prolonged blast, two short blasts')).toBeNull()
    unmount()
    render(
      <Revealed.Provider value>
        <Visual spec={spec} />
      </Revealed.Provider>,
    )
    expect(screen.getByText('one prolonged blast, two short blasts')).toBeTruthy()
    expect(signalFor(['p', 's', 's'])).toBeTruthy()
  })

  it('an "after" picture shows nothing until answered, and never starts by itself', () => {
    const spec: VisualSpec = { type: 'horn', pattern: ['p'], mode: 'after' }
    const { container, unmount } = render(<Visual spec={spec} />)
    expect(container.textContent).toBe('')
    unmount()
    render(
      <Revealed.Provider value>
        <Visual spec={spec} />
      </Revealed.Provider>,
    )
    expect(screen.getByRole('button', { name: /hear the signal/i }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('per-option and set Play buttons (#382)', () => {
  it('the reverse question puts a Play button on every option, lettered as the options are', async () => {
    const { OptionPlays } = await import('../visuals/HornButton')
    const q = hornReverseQ() as MCQ
    expect(q.visual).toMatchObject({ type: 'horn', mode: 'options' })
    render(<OptionPlays options={q.options} />)
    expect(screen.getAllByRole('button')).toHaveLength(4)
    for (const l of ['A', 'B', 'C', 'D']) expect(screen.getByRole('button', { name: `Play ${l}` })).toBeTruthy()
  })

  it('patternFromGlyphs reads an option’s blasts back', async () => {
    const { patternFromGlyphs } = await import('../visuals/HornButton')
    expect(patternFromGlyphs('One prolonged blast, two short blasts (▬ ● ●)')).toEqual(['p', 's', 's'])
    expect(patternFromGlyphs('A bell rung rapidly for 5 seconds (🔔)')).toBe('bell')
    expect(patternFromGlyphs('A vessel at anchor')).toBeUndefined()
  })

  it('Rule 71’s match and distress 35 carry horn pictures; a continuous sounding is available', async () => {
    const { SECTIONS } = await import('../content')
    const visuals = (sec: string) => {
      const out: string[] = []
      for (const item of SECTIONS.find(s => s.id === sec)!.bank.items) {
        const q = typeof item === 'function' ? item() : item
        if (q.visual?.type === 'hornset') out.push(q.prompt)
      }
      return out
    }
    expect(visuals('rules').some(p => /manoeuvring signal/.test(p))).toBe(true)
    expect(visuals('distress').some(p => /recognized distress signals/.test(p))).toBe(true)
    const { hornSeconds, patternText } = await import('../lib/horn')
    expect(hornSeconds('continuous')).toBeGreaterThan(6)
    expect(patternText('continuous')).toMatch(/continuously/)
  })

  it('a hornset has one labelled Play button per signal', async () => {
    render(<Visual spec={{ type: 'hornset', patterns: ['continuous', ['s', 's', 's']] }} />)
    expect(screen.getByRole('button', { name: /play a horn sounded continuously/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /play three short blasts/i })).toBeTruthy()
  })
})
