// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import CrewCommands from './CrewCommands'
import { buildDrill, OTHER_COMMANDS, sequenceBeats } from '../../lib/crewCommands'
import { COMMANDS } from '../../content/terms'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const transcript = () => within(screen.getByRole('list', { name: 'Transcript' })).getAllByRole('listitem').map(li => li.textContent ?? '')

describe('crew commands drill logic (#420)', () => {
  it('uses only the lesson’s wording: every tack and gybe call is a row of the commands table', () => {
    for (const mode of ['tack', 'gybe'] as const) {
      for (const round of [0, 1]) {
        const [cmd, res, alert] = sequenceBeats(mode, round)
        expect(COMMANDS.some(r => r[0] === cmd.text && r[1] === res.text && r[2] === alert.text), `${mode} ${round}`).toBe(true)
      }
    }
  })

  it('has one correct choice per question, among four distinct options, in every round', () => {
    for (const mode of ['tack', 'gybe', 'other'] as const) {
      for (let round = 0; round < 5; round++) {
        for (const qn of buildDrill(mode, round)) {
          expect(qn.options).toHaveLength(4)
          expect(new Set(qn.options).size).toBe(4)
          expect(qn.options.filter(o => o === qn.answer.text)).toHaveLength(1)
        }
      }
    }
  })

  it('asks response, alert, then the trim call for a tack and a gybe', () => {
    expect(buildDrill('tack').map(x => x.answer.text)).toEqual(['“Ready”', '“Helm’s a-lee”', '“Trim for close-hauled”'])
    expect(buildDrill('gybe').map(x => x.answer.text)).toEqual(['“Ready”', '“Gybe-ho”', '“Trim for broad reach”'])
    expect(buildDrill('other')).toHaveLength(OTHER_COMMANDS.length)
  })

  it('labels every call by the table’s columns, with “Trim for …” as a command', () => {
    expect(sequenceBeats('tack', 0).map(b => b.kind)).toEqual(['command', 'response', 'alert', 'command'])
  })

  it('has the jib trimmer and the main trimmer each answer “Ready” in a gybe, as the gybing lesson does', () => {
    expect(buildDrill('gybe')[0].lines.map(b => b.text)).toEqual(['“Ready”', '“Ready”'])
    expect(buildDrill('tack')[0].lines.map(b => b.text)).toEqual(['“Ready”'])
  })
})

describe('crew commands drill component (#420)', () => {
  it('works with sound off: the transcript grows as the student answers the whole tack', async () => {
    const u = userEvent.setup()
    render(<CrewCommands />)
    expect(screen.queryByRole('button', { name: /^Sound/ })).toBeNull() // no speech in jsdom
    expect(transcript()).toHaveLength(1)
    await u.click(screen.getByRole('button', { name: '“Ready”' }))
    await u.click(screen.getByRole('button', { name: '“Helm’s a-lee”' }))
    await u.click(screen.getByRole('button', { name: '“Trim for close-hauled”' }))
    expect(transcript().map(t => t.replace(/^[A-Za-z ]+(?=“)/, ''))).toEqual(['“Ready about”', '“Ready”', '“Helm’s a-lee”', '“Trim for close-hauled”'])
    expect(screen.getByText(/3 of 3 right the first time/)).toBeTruthy()
  })

  it('rejects a wrong choice, keeps the question, and counts it as a miss', async () => {
    const u = userEvent.setup()
    render(<CrewCommands />)
    await u.click(screen.getByRole('button', { name: '“Gybe-ho”' }))
    expect(screen.getByText(/Not that one/)).toBeTruthy()
    // the wrong pick keeps focus (aria-disabled, not disabled), and pressing it again is a no-op
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '“Gybe-ho”' }))
    await u.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: '“Gybe-ho”' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText(/1 of 3/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: '“Ready”' }))
    expect(screen.getByText(/2 of 3/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: '“Helm’s a-lee”' }))
    await u.click(screen.getByRole('button', { name: '“Trim for close-hauled”' }))
    expect(screen.getByText(/2 of 3 right the first time/)).toBeTruthy()
  })

  it('counts a question missed once, however many wrong choices it took', async () => {
    const u = userEvent.setup()
    render(<CrewCommands />)
    await u.click(screen.getByRole('button', { name: '“Gybe-ho”' }))
    await u.click(screen.getByRole('button', { name: '“Helm’s a-lee”' }))
    await u.click(screen.getByRole('button', { name: '“Ready”' }))
    await u.click(screen.getByRole('button', { name: '“Helm’s a-lee”' }))
    await u.click(screen.getByRole('button', { name: '“Trim for close-hauled”' }))
    expect(screen.getByText(/2 of 3 right the first time/)).toBeTruthy()
  })

  it('shows both “Ready” answers in the gybe transcript', async () => {
    const u = userEvent.setup()
    render(<CrewCommands />)
    await u.click(screen.getByRole('radio', { name: 'Gybing' }))
    await u.click(screen.getByRole('button', { name: '“Ready”' }))
    expect(transcript().map(t => t.replace(/^[A-Za-z ]+(?=“)/, ''))).toEqual(['“Ready to gybe”', '“Ready”', '“Ready”'])
  })

  it('drills the gybe, then the commands that have no spoken response, and starts again with the other opening call', async () => {
    const u = userEvent.setup()
    render(<CrewCommands />)
    await u.click(screen.getByRole('radio', { name: 'Gybing' }))
    expect(transcript()[0]).toContain('“Ready to gybe”')
    await u.click(screen.getByRole('radio', { name: 'Other commands' }))
    expect(transcript()[0]).toContain('“Head up”')
    await u.click(screen.getByRole('button', { name: 'Turn towards the wind' }))
    expect(transcript().at(-1)).toContain('“Bear away”')
    for (const does of ['Turn away from the wind', 'Let the sheets out', 'Pull the sheets in']) await u.click(screen.getByRole('button', { name: does }))
    await u.click(screen.getByRole('button', { name: 'Drill again' }))
    expect(transcript()[0]).toContain('“Bear away”')
  })

  it('speaks each call when sound is on, and stops speaking when it is turned off', async () => {
    const spoken: string[] = []
    const cancel = vi.fn()
    class Utt {
      rate = 1
      lang = ''
      onend: (() => void) | null = null
      onerror: (() => void) | null = null
      text: string
      constructor(text: string) {
        this.text = text
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', Utt)
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel, speak: (u: Utt) => spoken.push(u.text) } })
    const u = userEvent.setup()
    render(<CrewCommands />)
    await u.click(screen.getByRole('button', { name: 'Sound', pressed: false }))
    expect(spoken).toEqual(['Ready about'])
    await u.click(screen.getByRole('button', { name: '“Ready”' }))
    expect(spoken).toEqual(['Ready about', 'Ready'])
    await u.click(screen.getByRole('button', { name: 'Sound', pressed: true }))
    expect(cancel).toHaveBeenCalled()
    delete (window as { speechSynthesis?: unknown }).speechSynthesis
  })

  it('moves focus off the choices after a right answer, so a second Enter can’t answer the next question', async () => {
    const u = userEvent.setup()
    render(<CrewCommands />)
    screen.getByRole('button', { name: '“Ready”' }).focus()
    await u.keyboard('{Enter}')
    expect(document.activeElement).toBe(screen.getByText('Pick the alert that comes next.', { exact: false }))
    screen.getByRole('button', { name: '“Helm’s a-lee”' }).focus()
    // “Helm’s a-lee” is also a wrong choice for the next question: pressing Enter twice must not count a miss
    await u.keyboard('{Enter}{Enter}')
    expect(screen.queryByText(/Not that one/)).toBeNull()
    await u.click(screen.getByRole('button', { name: '“Trim for close-hauled”' }))
    expect(screen.getByText(/3 of 3 right the first time/)).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByText(/3 of 3 right the first time/).closest('p'))
    await u.click(screen.getByRole('button', { name: 'Drill again' }))
    expect(document.activeElement).toBe(screen.getByText('Pick the crew’s response.', { exact: false }))
  })

  it('has no axe violations', async () => {
    const u = userEvent.setup()
    const { container } = render(<CrewCommands />)
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    expect(await run()).toEqual([])
    await u.click(screen.getByRole('button', { name: '“Gybe-ho”' }))
    expect(await run()).toEqual([])
  })
})
