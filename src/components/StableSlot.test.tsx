// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { StableSlot } from './StableSlot'
import { Segmented } from './ui'

afterEach(cleanup)

describe('StableSlot', () => {
  it('renders the real content once for assistive tech and hides every sizer', () => {
    render(
      <StableSlot sizes={['Short', 'A much longer description'].map(t => <p key={t}>{t}</p>)}>
        <p>Short</p>
      </StableSlot>,
    )
    expect(screen.getAllByText('Short')).toHaveLength(2)
    expect(screen.getAllByText('Short', { ignore: '[aria-hidden="true"] *' })).toHaveLength(1)
    for (const s of document.querySelectorAll('.stable-sizer')) expect(s.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('Segmented', () => {
  it('can be shown but disabled', () => {
    render(<Segmented label="Mode" value="a" disabled onChange={() => {}} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />)
    expect(screen.getByRole('radiogroup').getAttribute('aria-disabled')).toBe('true')
    for (const r of screen.getAllByRole('radio')) expect((r as HTMLButtonElement).disabled).toBe(true)
  })
})
