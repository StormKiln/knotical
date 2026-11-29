// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { pauseOffscreenCss } from './offscreenCss'

afterEach(() => vi.unstubAllGlobals())

it('marks outermost pictures off-screen and back, including ones added later (#297)', async () => {
  let fire: (e: { target: Element; isIntersecting: boolean }[]) => void = () => {}
  const watched: Element[] = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: typeof fire) {
        fire = cb
      }
      observe(el: Element) {
        watched.push(el)
      }
      unobserve() {}
      disconnect() {}
    },
  )
  const root = document.createElement('div')
  root.innerHTML = '<svg id="a"><svg id="inner"></svg></svg>'
  document.body.append(root)
  pauseOffscreenCss(root)
  expect(watched.map(e => e.id)).toEqual(['a'])
  const a = root.querySelector('#a')!
  fire([{ target: a, isIntersecting: false }])
  expect(a.hasAttribute('data-offscreen')).toBe(true)
  fire([{ target: a, isIntersecting: true }])
  expect(a.hasAttribute('data-offscreen')).toBe(false)
  root.insertAdjacentHTML('beforeend', '<p><svg id="b"></svg></p>')
  await new Promise(r => setTimeout(r, 0))
  expect(watched.map(e => e.id)).toEqual(['a', 'b'])
})
