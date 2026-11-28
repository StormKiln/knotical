// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FogFormation from './Fog'

afterEach(cleanup)

describe('fog formation explainer (#215)', () => {
  it('shows radiation fog on a calm, clear night and none when the wind blows', async () => {
    const u = userEvent.setup()
    render(<FogFormation />)
    expect(screen.getByRole('tab', { name: 'Radiation fog', selected: true })).toBeTruthy()
    await u.click(screen.getByRole('button', { name: /Before dawn/ }))
    expect(screen.getByText(/Fog fills the valley floor/)).toBeTruthy()
    expect(screen.getAllByText('saturated: fog').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByRole('slider', { name: /Wind/ }), { target: { value: '10' } })
    expect(screen.getByText(/The wind stirs warmer air down/)).toBeTruthy()
    fireEvent.change(screen.getByRole('slider', { name: /Wind/ }), { target: { value: '0' } })
    await u.click(screen.getByRole('button', { name: 'Cloudy' }))
    expect(screen.getByText(/Cloud cover acts like a blanket/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Clear' }))
    await u.click(screen.getByRole('button', { name: /Morning/ }))
    expect(screen.getByText(/lingers on the water/)).toBeTruthy()
  })

  it('shows advection fog only over water colder than the dew point, and only with wind', async () => {
    const u = userEvent.setup()
    render(<FogFormation />)
    await u.click(screen.getByRole('tab', { name: 'Advection fog' }))
    expect(screen.getByText(/a fog bank forms there/)).toBeTruthy()
    fireEvent.change(screen.getByRole('slider', { name: /Water temperature/ }), { target: { value: '18' } })
    expect(screen.getByText(/not to its dew point/)).toBeTruthy()
    fireEvent.change(screen.getByRole('slider', { name: /Water temperature/ }), { target: { value: '8' } })
    fireEvent.change(screen.getByRole('slider', { name: /Wind/ }), { target: { value: '0' } })
    expect(screen.getByText(/no wind, no advection fog/)).toBeTruthy()
  })

  it('moves between the tabs with the arrow keys', async () => {
    const u = userEvent.setup()
    render(<FogFormation />)
    screen.getByRole('tab', { name: 'Radiation fog' }).focus()
    await u.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Advection fog', selected: true })).toBe(document.activeElement)
    await u.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Steam fog', selected: true })).toBeTruthy()
    expect(screen.getByText(/very cold air over much warmer water/)).toBeTruthy()
    await u.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Radiation fog', selected: true })).toBeTruthy()
  })
})
