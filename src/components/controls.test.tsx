// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { StepDots } from './StepDots'
import { BuoyGallery } from './widgets/Navigation'
import { EngineChecklist } from './widgets/Seamanship'

afterEach(cleanup)

describe('tabs (#308): buoy gallery and engine checklist', () => {
  it.each([
    ['Engine checklist stage', () => render(<EngineChecklist />)],
    ['Buoy types', () => render(<BuoyGallery kinds={['port', 'starboard', 'fairway']} />)],
  ])('%s: one Tab stop, arrow keys select, content is a labelled tabpanel', async (name, mount) => {
    const u = userEvent.setup()
    mount()
    const list = screen.getByRole('tablist', { name })
    const tabs = within(list).getAllByRole('tab')
    expect(tabs.filter(t => t.tabIndex === 0)).toHaveLength(1)
    tabs[0].focus()
    await u.keyboard('{ArrowRight}')
    expect(tabs[1].getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tabs[1])
    expect(tabs[1].tabIndex).toBe(0)
    const panel = screen.getByRole('tabpanel')
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[1].id)
    expect(tabs[1].getAttribute('aria-controls')).toBe(panel.id)
    await u.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(tabs[tabs.length - 1].getAttribute('aria-selected')).toBe('true')
  })
})

describe('StepDots (#283)', () => {
  function Steps({ mode }: { mode?: 'step' | 'pick' }) {
    const [i, setI] = useState(1)
    return <StepDots label="Steps" mode={mode} current={i} onPick={setI} items={['a', 'b', 'c'].map((k, j) => ({ key: k, n: j + 1, label: `Step ${j + 1}` }))} />
  }

  it('marks the current step and the ones before it done', async () => {
    const u = userEvent.setup()
    render(<Steps />)
    const [a, b, c] = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('button')
    expect(b.getAttribute('aria-current')).toBe('step')
    expect(a.className).toContain('done')
    expect(c.className).not.toContain('done')
    await u.click(c)
    expect(c.getAttribute('aria-current')).toBe('step')
    expect(b.className).toContain('done')
  })

  it('in pick mode, is a set of pressed buttons with no order', () => {
    render(<Steps mode="pick" />)
    const [a, b] = screen.getAllByRole('button')
    expect(b.getAttribute('aria-pressed')).toBe('true')
    expect(a.getAttribute('aria-pressed')).toBe('false')
    expect(a.className).not.toContain('done')
    expect(b.hasAttribute('aria-current')).toBe(false)
  })
})
