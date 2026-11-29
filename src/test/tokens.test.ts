/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Design tokens (#285, #300): stylesheets use the :root scales instead of retyping values, so pages don't drift
 * apart again. SVG illustration palettes (scene colours) may still use literals, so colours are not checked here.
 */
const dir = fileURLToPath(new URL('..', import.meta.url))
const sheets = readdirSync(dir).filter(f => f.endsWith('.css'))
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const body = (file: string) => {
  const css = strip(readFileSync(dir + file, 'utf8'))
  // skip the :root block, where the tokens themselves are defined
  return file === 'styles.css' ? css.slice(css.indexOf('}') + 1) : css
}

describe.each(sheets)('%s', file => {
  const css = body(file)

  it('never uses port green (#1f8a4c, 4.2:1) as a text colour', () => {
    expect(css).not.toMatch(/(^|[^-])color:\s*var\(--port\)/m)
    expect(css).not.toMatch(/(^|[^-])color:\s*#1f8a4c/im)
  })

  it('takes border radii from the scale', () => {
    const bad = [...css.matchAll(/border(?:-[a-z]+)*-radius:\s*([^;]+);/g)].map(m => m[1]).filter(v => !v.includes('calc(') && /\b(?!2px\b)\d+px\b/.test(v))
    expect(bad).toEqual([])
  })

  it('has no half-pixel font sizes outside SVG text', () => {
    const rules = css.split('}').map(r => r.split('{'))
    const bad = rules.filter(([sel, decl]) => decl && !/\btext\s*$/.test(sel.trim()) && /font(?:-size)?:[^;]*\b\d+\.5px/.test(decl)).map(([sel]) => sel.trim())
    expect(bad).toEqual([])
  })
})

it('defines the token scales in :root', () => {
  const root = readFileSync(dir + 'styles.css', 'utf8').split('}')[0]
  for (const t of ['--r-xs', '--r-sm', '--r-md', '--r-lg', '--r-pill', '--fs-xs', '--fs-sm', '--fs-md', '--fs-body', '--measure', '--warn-bg', '--ok-bg', '--sel-bg', '--port-text']) expect(root, t).toContain(t + ':')
})
