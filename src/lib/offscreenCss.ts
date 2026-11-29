/**
 * Pauses the CSS keyframe loops (bobbing buoys, drifting clouds, flickering flares…) inside pictures that are
 * scrolled out of view (#297). Every <svg> in the app is watched; one well off-screen gets `data-offscreen`, and
 * src/offscreen.css sets `animation-play-state: paused` inside it. They resume where they were on the way back.
 */
const MARGIN = '200px 0px'

export function pauseOffscreenCss(root: HTMLElement) {
  if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return
  const io = new IntersectionObserver(
    entries => {
      for (const e of entries) e.target.toggleAttribute('data-offscreen', !e.isIntersecting)
    },
    { rootMargin: MARGIN },
  )
  const seen = new WeakSet<Element>()
  const scan = () => {
    // outermost pictures only: an svg nested in another is paused with it
    for (const svg of root.querySelectorAll('svg:not(svg svg)')) {
      if (seen.has(svg)) continue
      seen.add(svg)
      io.observe(svg)
    }
  }
  let queued = false
  new MutationObserver(() => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      scan()
    })
  }).observe(root, { childList: true, subtree: true })
  scan()
}
