/**
 * A minimum rendered size for SVG labels on phones (#286).
 *
 * Figures draw text in viewBox units, so on a 360px phone a 12-unit label in a 900-unit-wide chart renders at about
 * 4.5px. On narrow screens this sets an inline `font-size` on each SVG `<text>` that would render below the floor,
 * just big enough to reach it (rendered size = font-size × the text's screen scale). Wider screens are untouched.
 *
 * A figure can lower its floor for incidental captions with `data-label-floor="9"` on the `<svg>` or on any
 * ancestor of the text, or opt out with `data-label-floor="0"`.
 */

export const LABEL_FLOOR = 11
/** at and below this viewport width the floor applies */
export const FLOOR_MAX_WIDTH = 700

const ORIG = 'data-lf-orig'

/** The font size (in the text's own units) that makes `text` render at least `floor` px, or null if it already does. */
export function flooredSize(size: number, scale: number, floor: number): number | null {
  if (!(scale > 0) || !(size > 0) || floor <= 0) return null
  return size * scale >= floor ? null : Math.ceil((floor / scale) * 10) / 10
}

function floorFor(t: Element): number {
  const host = t.closest('[data-label-floor]')
  return host ? Number(host.getAttribute('data-label-floor')) : LABEL_FLOOR
}

function reset(t: SVGTextElement) {
  t.style.removeProperty('translate')
  if (!t.hasAttribute(ORIG)) return
  const orig = t.getAttribute(ORIG)!
  if (orig) t.style.fontSize = orig
  else t.style.removeProperty('font-size')
  t.removeAttribute(ORIG)
}

function apply(t: SVGTextElement) {
  reset(t)
  const floor = floorFor(t)
  if (!floor) return
  const m = t.getScreenCTM()
  const scale = m ? Math.hypot(m.a, m.b) : 0
  const size = parseFloat(getComputedStyle(t).fontSize)
  const next = flooredSize(size, scale, floor)
  if (next === null) return
  t.setAttribute(ORIG, t.style.fontSize)
  t.style.fontSize = `${next}px`
  // a label that grew past the edge of its drawing is nudged back inside, rather than clipped
  const svg = t.ownerSVGElement
  if (!svg) return
  const box = svg.getBoundingClientRect()
  const r = t.getBoundingClientRect()
  const dx = nudge(r.left, r.right, box.left, box.right)
  const dy = nudge(r.top, r.bottom, box.top, box.bottom)
  if (dx || dy) t.style.translate = `${dx / scale}px ${dy / scale}px`
}

/** How far to move [lo, hi] so it sits inside [min, max] (0 when it already does or can't fit). */
export function nudge(lo: number, hi: number, min: number, max: number): number {
  if (hi - lo > max - min) return 0
  if (lo < min) return min - lo
  if (hi > max) return max - hi
  return 0
}

/** Applies the floor under `root` now and keeps it applied as figures mount, change and resize. Returns a cleanup. */
export function installLabelFloor(root: HTMLElement, win: Window = window): () => void {
  const mq = win.matchMedia(`(max-width: ${FLOOR_MAX_WIDTH}px)`)
  const svgs = new Set<SVGSVGElement>()
  const ro = new ResizeObserver(entries => {
    for (const e of entries) run(e.target as SVGSVGElement)
  })
  const run = (svg: SVGSVGElement) => {
    for (const t of svg.querySelectorAll('text')) (mq.matches ? apply : reset)(t)
  }
  const track = (svg: SVGSVGElement) => {
    if (svgs.has(svg)) return run(svg)
    svgs.add(svg)
    ro.observe(svg)
  }
  const scan = (n: ParentNode) => {
    if (n instanceof SVGSVGElement) track(n)
    else if (n instanceof SVGTextElement && n.ownerSVGElement) {
      if (mq.matches) apply(n)
    } else if (n instanceof SVGElement && n.ownerSVGElement) run(n.ownerSVGElement)
    else for (const s of n.querySelectorAll?.('svg') ?? []) track(s)
  }
  let queued = new Set<ParentNode>()
  let raf = 0
  const flush = () => {
    raf = 0
    const q = queued
    queued = new Set()
    for (const n of q) if ((n as Node).isConnected) scan(n)
    for (const s of svgs) if (!s.isConnected) {
      ro.unobserve(s)
      svgs.delete(s)
    }
  }
  const mo = new MutationObserver(ms => {
    for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) queued.add(n as ParentNode)
    if (queued.size && !raf) raf = win.requestAnimationFrame(flush)
  })
  mo.observe(root, { childList: true, subtree: true })
  scan(root)
  const onMq = () => svgs.forEach(run)
  mq.addEventListener('change', onMq)
  return () => {
    mo.disconnect()
    ro.disconnect()
    mq.removeEventListener('change', onMq)
    if (raf) win.cancelAnimationFrame(raf)
  }
}
