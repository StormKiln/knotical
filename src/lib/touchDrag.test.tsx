// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { useTouchSafeDrag } from './touchDrag'

afterEach(cleanup)

function Probe({ act }: { act: (type: string) => void }) {
  const h = useTouchSafeDrag<HTMLDivElement>(e => act(e.type), '.knob')
  return (
    <div data-testid="pad" {...h}>
      <span className="knob" data-testid="knob" />
    </div>
  )
}

const setup = () => {
  const act = vi.fn()
  const r = render(<Probe act={act} />)
  return { act, pad: r.getByTestId('pad'), knob: r.getByTestId('knob') }
}
const ev = (pointerType: string, x: number, y: number, buttons = 1) => ({ pointerId: 1, pointerType, clientX: x, clientY: y, buttons })

describe('useTouchSafeDrag (#282)', () => {
  it('mouse acts on down and on every move', () => {
    const { act, pad } = setup()
    fireEvent.pointerDown(pad, ev('mouse', 10, 10))
    fireEvent.pointerMove(pad, ev('mouse', 10, 40))
    expect(act.mock.calls.map(c => c[0])).toEqual(['pointerdown', 'pointermove'])
  })

  it('a vertical touch swipe off the handle never acts (the page scrolls)', () => {
    const { act, pad } = setup()
    fireEvent.pointerDown(pad, ev('touch', 100, 300))
    fireEvent.pointerMove(pad, ev('touch', 102, 290))
    fireEvent.pointerMove(pad, ev('touch', 104, 200))
    fireEvent.pointerCancel(pad, ev('touch', 104, 200))
    fireEvent.pointerUp(pad, ev('touch', 104, 200))
    expect(act).not.toHaveBeenCalled()
  })

  it('a sideways touch drag acts once it is clearly sideways', () => {
    const { act, pad } = setup()
    fireEvent.pointerDown(pad, ev('touch', 100, 300))
    fireEvent.pointerMove(pad, ev('touch', 103, 301))
    expect(act).not.toHaveBeenCalled()
    fireEvent.pointerMove(pad, ev('touch', 130, 304))
    fireEvent.pointerMove(pad, ev('touch', 160, 330))
    expect(act.mock.calls.map(c => c[0])).toEqual(['pointermove', 'pointermove'])
  })

  it('a touch on the handle drags straight away, in any direction', () => {
    const { act, pad, knob } = setup()
    fireEvent.pointerDown(knob, ev('touch', 100, 300))
    fireEvent.pointerMove(pad, ev('touch', 100, 200))
    expect(act.mock.calls.map(c => c[0])).toEqual(['pointerdown', 'pointermove'])
  })

  it('a touch tap acts once, on lift', () => {
    const { act, pad } = setup()
    fireEvent.pointerDown(pad, ev('touch', 100, 300))
    expect(act).not.toHaveBeenCalled()
    fireEvent.pointerUp(pad, ev('touch', 101, 300))
    expect(act.mock.calls.map(c => c[0])).toEqual(['pointerup'])
  })
})
