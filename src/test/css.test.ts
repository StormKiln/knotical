/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Merge-conflict resolutions in the stylesheets have dropped a closing brace before, which silently nests every
 * later rule inside a media query (the home readiness dial rendered as a black disc). Check each stylesheet in
 * src/ balances its blocks and never starts a top-level rule while a block is still open.
 */
const dir = fileURLToPath(new URL('..', import.meta.url))
const sheets = readdirSync(dir).filter(f => f.endsWith('.css'))

it('finds the stylesheets', () => {
  expect(sheets).toContain('styles.css')
})

describe.each(sheets)('%s', file => {
  const raw = readFileSync(dir + file, 'utf8')
  const lines = raw.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).split('\n')

  it('is not empty', () => {
    expect(raw.length).toBeGreaterThan(100)
  })

  it('has balanced braces', () => {
    let depth = 0
    lines.forEach((line, i) => {
      for (const ch of line) {
        if (ch === '{') depth++
        else if (ch === '}') depth--
        expect(depth, `${file}:${i + 1} closes a block that was never opened`).toBeGreaterThanOrEqual(0)
      }
    })
    expect(depth, `${file} ends with ${depth} unclosed block(s)`).toBe(0)
  })

  it('never starts a top-level rule inside an open block', () => {
    let depth = 0
    lines.forEach((line, i) => {
      if (depth > 0 && /^[.#@:[*a-zA-Z]/.test(line)) expect.fail(`${file}:${i + 1} starts a top-level rule inside an open block: ${line.trim()}`)
      for (const ch of line) depth += ch === '{' ? 1 : ch === '}' ? -1 : 0
    })
  })
})
