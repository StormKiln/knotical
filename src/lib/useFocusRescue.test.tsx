// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { useFocusRescue } from './useFocusRescue'
import { KnotTying } from '../components/widgets/KnotTying'
import { AnchorSequence } from '../components/widgets/AnchorSequence'
import { COBManoeuvre } from '../components/widgets/COBManoeuvre'

afterEach(cleanup)

const flush = () => act(() => new Promise(r => setTimeout(r, 0)))

function Steps({ swap }: { swap: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  useFocusRescue(root)
  const [step, setStep] = useState(0)
  const last = step === 2
  return (
    <div ref={root}>
      <button type="button">Back</button>
      <button type="button" data-focus-fallback>
        Again
      </button>
      {swap && last ? null : (
        <button type="button" onClick={() => setStep(s => s + 1)} disabled={!swap && last}>
          Next
        </button>
      )}
    </div>
  )
}

describe('useFocusRescue', () => {
  for (const swap of [false, true])
    it(`moves focus to the fallback when the focused Next is ${swap ? 'removed' : 'disabled'}`, async () => {
      render(<Steps swap={swap} />)
      const next = screen.getByRole('button', { name: 'Next' })
      next.focus()
      await userEvent.keyboard('{Enter}')
      await flush()
      expect(document.activeElement).toBe(next)
      await userEvent.keyboard('{Enter}')
      await flush()
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Again' }))
    })

  it('leaves focus alone once it has moved outside the widget', async () => {
    render(
      <>
        <Steps swap />
        <button type="button">Elsewhere</button>
      </>,
    )
    screen.getByRole('button', { name: 'Next' }).focus()
    await userEvent.keyboard('{Enter}')
    screen.getByRole('button', { name: 'Elsewhere' }).focus()
    await flush()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Elsewhere' }))
  })
})

describe('step-throughs keep focus on the last step', () => {
  const pressNextUntilGone = async (name: string | RegExp) => {
    const next = screen.getAllByRole('button', { name })[0]
    next.focus()
    for (let i = 0; i < 20 && next.isConnected && !(next as HTMLButtonElement).disabled; i++) {
      await userEvent.keyboard('{Enter}')
      await flush()
    }
    const active = document.activeElement as HTMLElement
    expect(active).not.toBe(document.body)
    expect(active.matches(':disabled')).toBe(false)
    return active
  }

  it('knot tying lands on Play again', async () => {
    render(<KnotTying id="bowline" onRace={() => {}} />)
    expect((await pressNextUntilGone('Next →')).textContent).toBe('Play again')
  })

  it('anchoring sequence lands on Weigh anchor', async () => {
    render(<AnchorSequence />)
    expect((await pressNextUntilGone('Next step')).textContent).toBe('Weigh anchor')
  })

  it('crew-overboard manoeuvre lands on Start again', async () => {
    render(<COBManoeuvre />)
    expect((await pressNextUntilGone(/^Next$/)).textContent).toBe('Start again')
  })
})
