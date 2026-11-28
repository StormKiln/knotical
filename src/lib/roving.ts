import { useState, type KeyboardEvent } from 'react'

/**
 * Roving tabindex and arrow-key movement for a `role="radiogroup"` of `role="radio"` buttons.
 * Only one radio is a Tab stop; Arrow keys (and Home/End) move focus, wrapping at the ends.
 * With `selectOnMove` (the standard radio pattern) the radio that gains focus is also activated;
 * quizzes leave it off, because activating an option there submits the answer.
 */
export function useRovingRadios(selected: number, selectOnMove: boolean) {
  const [focused, setFocused] = useState<number | null>(null)
  const current = focused ?? Math.max(selected, 0)
  return {
    group: {
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
        if (!(e.key in keys) && e.key !== 'Home' && e.key !== 'End') return
        const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)')]
        const at = radios.indexOf(document.activeElement as HTMLElement)
        if (at === -1 || radios.length === 0) return
        e.preventDefault()
        const to = e.key === 'Home' ? 0 : e.key === 'End' ? radios.length - 1 : (at + keys[e.key] + radios.length) % radios.length
        radios[to].focus()
        if (selectOnMove) radios[to].click()
      },
    },
    item: (i: number) => ({
      tabIndex: i === current ? 0 : -1,
      onFocus: () => setFocused(i),
    }),
  }
}
