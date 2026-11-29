import { useEffect, type RefObject } from 'react'

/**
 * Keeps keyboard focus inside a step-through widget when the control that had it goes away.
 *
 * When the focused button inside `ref` becomes `disabled` or is removed (Next on the last step turning into
 * "Play again" / "Start again" / "Weigh anchor"), focus would otherwise drop to `<body>`. This moves it to the
 * first enabled element matching `prefer`, else the first enabled button in the widget.
 * It only steps in when focus has nowhere else to be: focus that moved somewhere real is left alone.
 */
export function useFocusRescue(ref: RefObject<HTMLElement | null>, prefer = '[data-focus-fallback]') {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let last: HTMLElement | null = null
    const onFocusIn = (e: FocusEvent) => {
      last = e.target instanceof HTMLElement ? e.target : null
    }
    // focus leaving on purpose (Tab out, or a click on the page) ends the watch; a button that was disabled or
    // removed while focused is still "last" when the observer below runs
    const onFocusOut = (e: FocusEvent) => {
      const was = e.target
      if (e.relatedTarget instanceof Node && !root.contains(e.relatedTarget)) last = null
      else if (!e.relatedTarget)
        window.setTimeout(() => {
          if (last === was && was instanceof HTMLElement && was.isConnected && !was.matches(':disabled') && document.activeElement !== was) last = null
        })
    }
    const usable = (el: Element | null): el is HTMLElement => el instanceof HTMLElement && !el.matches(':disabled') && el.isConnected
    const rescue = () => {
      const was = last
      if (!was) return
      const gone = !was.isConnected || was.matches(':disabled')
      if (!gone) return
      const active = document.activeElement
      if (active && active !== document.body && active !== was) return
      const target = [...root.querySelectorAll(prefer)].find(usable) ?? [...root.querySelectorAll('button')].find(usable)
      if (!target) return
      last = target
      target.focus()
    }
    const observer = new MutationObserver(rescue)
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] })
    root.addEventListener('focusin', onFocusIn)
    root.addEventListener('focusout', onFocusOut)
    return () => {
      observer.disconnect()
      root.removeEventListener('focusin', onFocusIn)
      root.removeEventListener('focusout', onFocusOut)
    }
  }, [ref, prefer])
}
