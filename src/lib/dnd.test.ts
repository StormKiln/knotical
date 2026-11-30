import { describe, expect, it, vi } from 'vitest'
import type { Active, Over } from '@dnd-kit/core'
import { quoted, sortAnnouncements, targetKeyboardCoordinates } from './dnd'

const ids = ['one', 'two', 'three']
const words = sortAnnouncements({ name: String, place: id => (id === undefined ? null : ids.indexOf(String(id)) + 1 || null), total: ids.length })
const at = (id: string) => ({ active: { id } as Active, over: { id } as Over })

describe('sort announcements (#434)', () => {
  it('say the item and its place in plain English', () => {
    expect(words.onDragStart({ active: at('two').active })).toBe('Picked up “two”, now position 2 of 3. Press the up or down arrow to move it, space to drop it, escape to cancel.')
    expect(words.onDragOver({ active: at('one').active, over: at('three').over })).toBe('“one” is over position 3 of 3.')
    expect(words.onDragEnd({ active: at('one').active, over: at('two').over })).toBe('“one” dropped at position 2 of 3.')
    expect(words.onDragCancel({ active: at('three').active })).toBe('Move cancelled. “three” is back at position 3 of 3.')
  })

  it('say when the item comes back to its own place', () => {
    expect(words.onDragOver({ active: at('two').active, over: at('two').over })).toBe('“two” is back at position 2 of 3.')
    expect(words.onDragOver({ active: at('two').active, over: null })).toBeUndefined()
  })
})

describe('quoted', () => {
  it('does not double the quotes of an item that already starts with one', () => {
    expect(quoted('two')).toBe('“two”')
    expect(quoted('“Ready”')).toBe('“Ready”')
    const w = sortAnnouncements({ name: String, place: () => 1, total: 1 })
    expect(w.onDragEnd({ active: { id: '“Ready”' } as Active, over: null })).toBe('“Ready” dropped at position 1 of 1.')
  })
})

describe('target keyboard coordinates (#434)', () => {
  const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height })
  const ctx = {
    active: { id: 'card' },
    collisionRect: rect(100, 0, 40, 20),
    droppableRects: new Map([['skipper', rect(0, 100, 200, 100)]]),
  }
  const run = (code: string) => {
    const preventDefault = vi.fn()
    const out = targetKeyboardCoordinates({ ArrowLeft: 'skipper' })({ code, preventDefault } as unknown as KeyboardEvent, { context: ctx, currentCoordinates: { x: 0, y: 0 } } as never)
    return { out, preventDefault }
  }

  it('centres the card on the named target', () => {
    const { out, preventDefault } = run('ArrowLeft')
    expect(out).toEqual({ x: 80, y: 140 })
    expect(preventDefault).toHaveBeenCalled()
  })

  it('ignores keys with no target', () => {
    expect(run('ArrowDown').out).toBeUndefined()
  })
})
