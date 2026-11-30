// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { MaydayBuilder } from './Seamanship'
import { MaydayPractice } from './MaydayPractice'

const tracks = [{ stop: vi.fn() }]
let getUserMedia: ReturnType<typeof vi.fn>
const created: FakeRecorder[] = []

class FakeRecorder {
  state = 'inactive'
  mimeType = 'audio/webm'
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor() {
    created.push(this)
  }
  start() {
    this.state = 'recording'
  }
  stop() {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob(['x']) })
    this.onstop?.()
  }
}

const mockRecording = () => {
  getUserMedia = vi.fn(async () => ({ getTracks: () => tracks }))
  vi.stubGlobal('MediaRecorder', FakeRecorder)
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
}

const fakeSynth = () => {
  const synth = { speak: vi.fn(), cancel: vi.fn() }
  vi.stubGlobal('SpeechSynthesisUtterance', class { rate = 1; lang = ''; text: string; constructor(t: string) { this.text = t } })
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
  return synth
}

beforeEach(() => {
  created.length = 0
  tracks[0].stop.mockClear()
  URL.createObjectURL = vi.fn(() => 'blob:mock')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  // @ts-expect-error test cleanup
  delete window.speechSynthesis
  Reflect.deleteProperty(navigator, 'mediaDevices')
})

describe('Mayday practice (#427)', () => {
  it('shows only the script where neither speech nor recording exists', () => {
    render(<MaydayBuilder />)
    expect(screen.queryByRole('button', { name: /read it aloud/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /record/i })).toBeNull()
    expect(screen.getByText(/We require immediate assistance/)).toBeTruthy()
  })

  it('reads the script aloud at radio pace and stops on request', async () => {
    const synth = fakeSynth()
    const user = userEvent.setup()
    render(<MaydayBuilder />)
    await user.click(screen.getByRole('button', { name: /read it aloud/i }))
    // long scripts are queued a sentence at a time (Chrome cuts a long utterance off without an end event)
    expect(synth.speak.mock.calls.length).toBeGreaterThan(1)
    const u = synth.speak.mock.calls[0][0]
    expect(u.rate).toBeLessThan(1)
    expect(synth.speak.mock.calls.map(c => c[0].text).join('')).toMatch(/^Mayday, Mayday, Mayday\. This is Knotty Buoy/)
    await user.click(screen.getByRole('button', { name: /stop reading/i }))
    expect(synth.cancel).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /read it aloud/i })).toBeTruthy()
  })

  it('asks for the microphone only on the button press, then records, plays back and cleans up', async () => {
    mockRecording()
    const user = userEvent.setup()
    const { unmount } = render(<MaydayPractice text="Mayday" />)
    expect(getUserMedia).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /record yourself/i }))
    await waitFor(() => expect(screen.getByRole('button', { name: /stop recording/i })).toBeTruthy(), { timeout: 5000 })
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true })
    await user.click(screen.getByRole('button', { name: /stop recording/i }))
    await waitFor(() => expect(screen.getByLabelText(/your recording/i).getAttribute('src')).toBe('blob:mock'), { timeout: 5000 })
    expect(tracks[0].stop).toHaveBeenCalled()
    expect(screen.getByText(/nothing is uploaded|stays on this device/i)).toBeTruthy()
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock')
  })

  it('revokes the old clip when recording again or deleting', async () => {
    mockRecording()
    const user = userEvent.setup()
    render(<MaydayPractice text="Mayday" />)
    await user.click(screen.getByRole('button', { name: /record yourself/i }))
    await waitFor(() => screen.getByRole('button', { name: /stop recording/i }), { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: /stop recording/i }))
    await waitFor(() => screen.getByRole('button', { name: /delete recording/i }), { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: /delete recording/i }))
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock')
    expect(screen.queryByLabelText(/your recording/i)).toBeNull()
    // the Delete button is gone: focus goes back to Record, not to the page
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /record yourself/i }))
  })

  it('keeps Safari\'s audio/mp4 clip type instead of guessing webm', async () => {
    mockRecording()
    vi.stubGlobal('MediaRecorder', class extends FakeRecorder {
      mimeType = ''
      stop() {
        this.state = 'inactive'
        this.ondataavailable?.({ data: new Blob(['x'], { type: 'audio/mp4' }) })
        this.onstop?.()
      }
    })
    const user = userEvent.setup()
    render(<MaydayPractice text="Mayday" />)
    await user.click(screen.getByRole('button', { name: /record yourself/i }))
    await waitFor(() => screen.getByRole('button', { name: /stop recording/i }), { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: /stop recording/i }))
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled(), { timeout: 5000 })
    expect((vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob).type).toBe('audio/mp4')
  })

  it('reports an error, not an empty clip, when nothing was captured', async () => {
    mockRecording()
    vi.stubGlobal('MediaRecorder', class extends FakeRecorder {
      stop() {
        this.state = 'inactive'
        this.onstop?.()
      }
    })
    const user = userEvent.setup()
    render(<MaydayPractice text="Mayday" />)
    await user.click(screen.getByRole('button', { name: /record yourself/i }))
    await waitFor(() => screen.getByRole('button', { name: /stop recording/i }), { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: /stop recording/i }))
    await waitFor(() => expect(screen.getByText(/recording did not work/i)).toBeTruthy(), { timeout: 5000 })
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    expect(tracks[0].stop).toHaveBeenCalled()
  })

  it('says so, and still works silently, when the microphone is blocked', async () => {
    mockRecording()
    getUserMedia.mockRejectedValueOnce(new DOMException('no', 'NotAllowedError'))
    const user = userEvent.setup()
    render(<MaydayPractice text="Mayday" />)
    await user.click(screen.getByRole('button', { name: /record yourself/i }))
    await waitFor(() => expect(screen.getByText(/microphone is blocked/i)).toBeTruthy(), { timeout: 5000 })
    expect(screen.getByRole('button', { name: /record yourself/i })).toBeTruthy()
  })

  it('stops the microphone if the page closes while the permission prompt is open', async () => {
    mockRecording()
    let grant: (s: unknown) => void = () => {}
    getUserMedia.mockImplementationOnce(() => new Promise(r => (grant = r)))
    const user = userEvent.setup()
    const { unmount } = render(<MaydayPractice text="Mayday" />)
    await user.click(screen.getByRole('button', { name: /record yourself/i }))
    unmount()
    grant({ getTracks: () => tracks })
    await waitFor(() => expect(tracks[0].stop).toHaveBeenCalled(), { timeout: 5000 })
    expect(created.length).toBe(0)
  })

  it('has no axe violations with everything available', async () => {
    mockRecording()
    fakeSynth()
    const { container } = render(<MaydayBuilder />)
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => v.id)).toEqual([])
  })
})
