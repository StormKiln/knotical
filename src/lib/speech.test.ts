// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelSpeech, speak, speechSupported } from './speech'

class FakeUtterance {
  rate = 1
  lang = ''
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  onboundary: ((e: { name: string; charIndex: number }) => void) | null = null
  text: string
  constructor(text: string) {
    this.text = text
  }
}

describe('speech', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    // @ts-expect-error test cleanup
    delete window.speechSynthesis
  })

  it('reports no support and still calls onEnd where speech is missing', () => {
    expect(speechSupported()).toBe(false)
    const onEnd = vi.fn()
    speak('Mayday', { onEnd })
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(() => cancelSpeech()).not.toThrow()
  })

  it('speaks once, interrupting earlier speech, and the stop function ends it once', () => {
    const spoken: FakeUtterance[] = []
    const synth = { cancel: vi.fn(), speak: vi.fn((u: FakeUtterance) => spoken.push(u)) }
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
    const onEnd = vi.fn()
    const onWord = vi.fn()
    const stop = speak('Mayday Mayday Mayday', { rate: 0.85, onEnd, onWord })
    expect(synth.cancel).toHaveBeenCalledTimes(1)
    expect(spoken[0].text).toBe('Mayday Mayday Mayday')
    expect(spoken[0].rate).toBe(0.85)
    spoken[0].onboundary?.({ name: 'word', charIndex: 7 })
    spoken[0].onboundary?.({ name: 'sentence', charIndex: 0 })
    expect(onWord).toHaveBeenCalledExactlyOnceWith(7)
    stop()
    spoken[0].onend?.()
    expect(onEnd).toHaveBeenCalledTimes(1)
  })
})
