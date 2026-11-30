import { describe, expect, it } from 'vitest'
import { clipType } from './recorder'

describe('clipType', () => {
  it('prefers the recorder type, then the first chunk, and never guesses', () => {
    expect(clipType('audio/webm;codecs=opus', [new Blob(['x'], { type: 'audio/mp4' })])).toBe('audio/webm;codecs=opus')
    expect(clipType('', [new Blob(['x'], { type: 'audio/mp4' })])).toBe('audio/mp4')
    expect(clipType(undefined, [new Blob(['x'])])).toBe('')
    expect(clipType('', [])).toBe('')
  })
})
