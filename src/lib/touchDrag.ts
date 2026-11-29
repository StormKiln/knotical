import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'

/** How far (px) a finger moves before we decide whether it is a scroll or a drag. */
export const TOUCH_SLOP = 8

interface Touch {
  id: number
  x: number
  y: number
  /** true once this touch is driving the widget; false while it might still be a scroll */
  live: boolean
}

/**
 * Pointer handlers for a big draggable figure (dial, graph) that must not trap page scrolling on a phone.
 * Pair it with `touch-action: pan-y` on the figure so a vertical swipe scrolls the page.
 *
 * - Mouse and pen: `act` runs on pointerdown and on every move with the button held, as before.
 * - Touch on the handle (`handle` selector, inside the element `root` points at): drags straight away, in any
 *   direction. Browsers ignore `touch-action` on SVG shapes, so a non-passive touchstart listener on `root`
 *   stops the page scrolling for a touch that starts on the handle.
 * - Touch anywhere else: nothing happens until the finger moves. A mostly sideways move drives the widget;
 *   a mostly vertical one is left to the browser as a scroll. A tap with no movement acts once on lift.
 *
 * `act` gets the raw React event; it is called with pointerdown, pointermove and pointerup events.
 */
export function useTouchSafeDrag<E extends Element>(act: (e: PointerEvent<E>) => void, handle?: string, root?: RefObject<Element | null>) {
  const t = useRef<Touch | null>(null)
  useEffect(() => {
    const el = root?.current
    if (!el || !handle) return
    const hold = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(handle)) e.preventDefault()
    }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [root, handle])
  return {
    onPointerDown(e: PointerEvent<E>) {
      if (e.pointerType !== 'touch') {
        act(e)
        return
      }
      const onHandle = !!handle && e.target instanceof Element && !!e.target.closest(handle)
      t.current = { id: e.pointerId, x: e.clientX, y: e.clientY, live: onHandle }
      if (onHandle) act(e)
    },
    onPointerMove(e: PointerEvent<E>) {
      if (e.pointerType !== 'touch') {
        act(e)
        return
      }
      const s = t.current
      if (!s || s.id !== e.pointerId) return
      if (!s.live) {
        const dx = Math.abs(e.clientX - s.x)
        const dy = Math.abs(e.clientY - s.y)
        if (dx < TOUCH_SLOP && dy < TOUCH_SLOP) return
        if (dy >= dx) {
          // a scroll: the browser takes it (and sends pointercancel); leave the widget alone
          t.current = null
          return
        }
        s.live = true
      }
      act(e)
    },
    onPointerUp(e: PointerEvent<E>) {
      const s = t.current
      t.current = null
      // a tap that never moved: act once where the finger lifted
      if (e.pointerType === 'touch' && s && s.id === e.pointerId && !s.live) act(e)
    },
    onPointerCancel() {
      t.current = null
    },
  }
}
