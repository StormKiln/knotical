import { useEffect, useState } from 'react'

/**
 * Pick the lesson the student is reading from the set of lessons crossing the reading band: the first one in
 * document order. With none in the band (the gap between two lessons) the previous answer stands.
 */
export function pickCurrent(order: readonly string[], inBand: ReadonlySet<string>, prev: string | null): string | null {
  return order.find(id => inBand.has(id)) ?? prev
}

/**
 * Track which `.lesson` section (by DOM id) is in view: one IntersectionObserver whose band runs from just under
 * the sticky bars to 30% down the viewport. Returns null until a lesson reaches the band. Without
 * IntersectionObserver (old browsers, jsdom) it stays null and the TOC simply shows no highlight.
 */
export function useCurrentLesson(ids: readonly string[]): string | null {
  const key = ids.join('|')
  // remembered with the lesson set it belongs to, so moving to another section starts with no highlight
  const [state, setState] = useState<{ key: string; id: string | null }>({ key, id: null })
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const els = ids.map(id => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    const inBand = new Set<string>()
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target.id)
          else inBand.delete(e.target.id)
        }
        setState(prev => ({ key, id: pickCurrent(ids, inBand, prev.key === key ? prev.id : null) }))
      },
      { rootMargin: '-120px 0px -70% 0px' },
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
    // ids is captured through its joined key so a new array with the same lessons doesn't re-subscribe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state.key === key ? state.id : null
}
