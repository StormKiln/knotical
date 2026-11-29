import { describe, expect, it } from 'vitest'
import { pickCurrent } from './currentLesson'

describe('pickCurrent', () => {
  const order = ['a', 'b', 'c']
  it('takes the first lesson in document order that crosses the band', () => {
    expect(pickCurrent(order, new Set(['c', 'b']), null)).toBe('b')
  })
  it('keeps the previous lesson in the gap between two lessons', () => {
    expect(pickCurrent(order, new Set(), 'b')).toBe('b')
  })
  it('is null before any lesson reaches the band', () => {
    expect(pickCurrent(order, new Set(), null)).toBeNull()
  })
})
