// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelSpeech, speak, speechSupported, splitSentences } from './speech'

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

  it('queues long text as sentence utterances, maps offsets, and ends once after the last', () => {
    const spoken: FakeUtterance[] = []
    const synth = { cancel: vi.fn(), speak: vi.fn((u: FakeUtterance) => spoken.push(u)) }
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
    const text = 'Mayday Mayday. This is yacht Blue! Position north of the buoy'
    const onEnd = vi.fn()
    const onWord = vi.fn()
    const stop = speak(text, { onEnd, onWord })
    expect(spoken.map(u => u.text).join('')).toBe(text)
    expect(spoken).toHaveLength(3)
    spoken[1].onboundary?.({ name: 'word', charIndex: 8 })
    expect(onWord).toHaveBeenLastCalledWith(text.indexOf('yacht'))
    spoken[0].onend?.()
    spoken[1].onend?.()
    expect(onEnd).not.toHaveBeenCalled()
    spoken[2].onend?.()
    expect(onEnd).toHaveBeenCalledTimes(1)
    stop()
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('cancel stops every queued sentence and ends once', () => {
    const spoken: FakeUtterance[] = []
    const synth = { cancel: vi.fn(), speak: vi.fn((u: FakeUtterance) => spoken.push(u)) }
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
    const onEnd = vi.fn()
    const stop = speak('One. Two. Three.', { onEnd })
    synth.cancel.mockClear()
    stop()
    expect(synth.cancel).toHaveBeenCalledTimes(1)
    spoken.forEach(u => u.onerror?.())
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('splitSentences keeps offsets and handles text without terminators', () => {
    expect(splitSentences('Over. Out')).toEqual([{ text: 'Over. ', offset: 0 }, { text: 'Out', offset: 6 }])
    expect(splitSentences('')).toEqual([])
    expect(splitSentences('One\nTwo')).toEqual([{ text: 'One\n', offset: 0 }, { text: 'Two', offset: 4 }])
  })

  it('does not split inside decimals, times or abbreviations', () => {
    const whole = (t: string) => splitSentences(t).map(c => c.text)
    expect(whole('My position is 45.42 N, 75.70 W. We are sinking. Over.')).toEqual(['My position is 45.42 N, 75.70 W. We are sinking. ', 'Over.'])
    expect(whole('Leaving at 14:00. Back by 18:30.')).toEqual(['Leaving at 14:00. ', 'Back by 18:30.'])
    expect(whole('A boat, e.g. a sloop, i.e. one mast. Over.')).toEqual(['A boat, e.g. a sloop, i.e. one mast. ', 'Over.'])
    expect(whole('Approx. 2 miles off St. Joseph Pt. at 9 a.m. today. Over.')).toEqual(['Approx. 2 miles off St. Joseph Pt. at 9 a.m. today. ', 'Over.'])
    expect(whole('“Ready?” “Ready!” Go.')).toEqual(['“Ready?” ', '“Ready!” ', 'Go.'])
  })

  it('splits the full Mayday script on its sentences only', async () => {
    const { maydaySpoken } = await import('./mayday')
    const text = maydaySpoken('Knotty Buoy', '45.4 N 75.7 W, e.g. off Britannia Pt.', 'taking on water', 2.5, '8.5 m white sloop')
    const parts = splitSentences(text)
    expect(parts.map(c => c.text).join('')).toBe(text)
    parts.forEach(c => expect(text.slice(c.offset, c.offset + c.text.length)).toBe(c.text))
    expect(parts.some(c => /\d\.\s*$/.test(c.text) && /^\d/.test(text.slice(c.offset + c.text.length)))).toBe(false)
    expect(parts.map(c => c.text.trim())).toContain('2 people on board.')
  })
})
