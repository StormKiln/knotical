import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
  type Over,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useRef } from 'react'

/**
 * Shared bits for drag-to-sort with @dnd-kit (#434): sensors that cover mouse, pen, finger and keyboard, and
 * screen-reader announcements in plain English.
 */

/** Mouse and pen only. A finger goes through the TouchSensor, which can wait for a press-and-hold so a swipe still scrolls. */
export class MousePenSensor extends PointerSensor {
  static activators = [
    {
      eventName: 'onPointerDown' as const,
      handler: ({ nativeEvent: e }: { nativeEvent: PointerEvent }) => e.pointerType !== 'touch' && e.isPrimary && e.button === 0,
    },
  ]
}

export interface DndSensorOptions {
  /** Where the finger may start. `handle`: a dedicated grip, drags after a few px. `surface`: the whole card, drags after a short press-and-hold so a swipe over it scrolls the page. */
  touch: 'handle' | 'surface'
  /** Keyboard movement: the sortable list default, or a custom getter that jumps between drop targets. */
  keyboard?: KeyboardCoordinateGetter
}

export function useDndSensors({ touch, keyboard = sortableKeyboardCoordinates }: DndSensorOptions) {
  return useSensors(
    useSensor(MousePenSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: touch === 'handle' ? { distance: 4 } : { delay: 160, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboard }),
  )
}

/** Finger or mouse: the drop target under the pointer. Keyboard (no pointer): the target the dragged card overlaps. */
export const pointerOrRectCollision: CollisionDetection = args => (args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args))

/**
 * Keyboard getter for a card dropped on a few named targets: each arrow key jumps the card straight onto the
 * target named for it, so there is no hunting with 25 px nudges. Keys not in the map do nothing.
 */
export function targetKeyboardCoordinates(byKey: Partial<Record<string, UniqueIdentifier>>): KeyboardCoordinateGetter {
  return (event, { context: { active, collisionRect, droppableRects } }) => {
    const id = byKey[event.code]
    if (id === undefined) return undefined
    event.preventDefault()
    const rect = droppableRects.get(id)
    if (!active || !collisionRect || !rect) return undefined
    return {
      x: rect.left + (rect.width - collisionRect.width) / 2,
      y: rect.top + (rect.height - collisionRect.height) / 2,
    }
  }
}

type Arguments = { active: Active; over: Over | null }

export interface SortWords {
  /** what is being moved, e.g. a step of a procedure */
  name: (id: UniqueIdentifier) => string
  /** 1-based places in the list as it is now, or null if it is not a place */
  place: (id: UniqueIdentifier | undefined) => number | null
  total: number
}

/** Wrap in curly quotes, unless the text already starts with a quote mark (items like “Ready” would read ““Ready””). */
export const quoted = (t: string) => (/^[“"‘']/.test(t) ? t : `“${t}”`)

/** Plain-English words for each step of moving an item in a vertical sortable list. */
export function sortAnnouncements({ name, place, total }: SortWords) {
  const at = (id: UniqueIdentifier | undefined) => {
    const p = place(id)
    return p === null ? '' : `position ${p} of ${total}`
  }
  return {
    onDragStart: ({ active }: Pick<Arguments, 'active'>) => `Picked up ${quoted(name(active.id))}, now ${at(active.id)}. Press the up or down arrow to move it, space to drop it, escape to cancel.`,
    onDragOver: ({ active, over }: Arguments) => (!over ? undefined : over.id === active.id ? `${quoted(name(active.id))} is back at ${at(active.id)}.` : `${quoted(name(active.id))} is over ${at(over.id)}.`),
    onDragEnd: ({ active, over }: Arguments) => `${quoted(name(active.id))} dropped at ${at(over?.id ?? active.id)}.`,
    onDragCancel: ({ active }: Pick<Arguments, 'active'>) => `Move cancelled. ${quoted(name(active.id))} is back at ${at(active.id)}.`,
  }
}

/** For a DndContext whose moves are said in the component's own live region: dnd-kit's region then stays empty, so there is one voice, not two. */
export const QUIET: Announcements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
}

/**
 * DndContext handlers that pass each step of a sort to `say` (the list's own live region, which the arrow buttons
 * also use), with `accessibility={{ announcements: QUIET }}` (#434). Being over its own place right after the
 * pick-up stays quiet, so it does not talk over “picked up”; coming back to it later is said.
 */
export function useSortSpeech(words: SortWords, say: (text: string) => void) {
  const moved = useRef(false)
  const w = sortAnnouncements(words)
  return {
    onDragStart: (e: Pick<Arguments, 'active'>) => {
      moved.current = false
      say(w.onDragStart(e))
    },
    onDragOver: (e: Arguments) => {
      if (!e.over || (e.over.id === e.active.id && !moved.current)) return
      moved.current = true
      say(w.onDragOver(e) ?? '')
    },
    onDragEnd: (e: Arguments) => say(w.onDragEnd(e)),
    onDragCancel: (e: Pick<Arguments, 'active'>) => say(w.onDragCancel(e)),
  }
}
