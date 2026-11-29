/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SECTION_META } from './meta'
import { FILE_OF, loadSection, loadSections, loadedSection, loadedSections } from './load'

describe('on-demand section loading (#295)', () => {
  it('knows the file of every section in the course', () => {
    expect(Object.keys(FILE_OF).sort()).toEqual(SECTION_META.map(m => m.id).sort())
  })

  it('loads each section by id and registers it', async () => {
    for (const m of SECTION_META) {
      const s = await loadSection(m.id)
      expect(s?.id, m.id).toBe(m.id)
      expect(loadedSection(m.id)).toBe(s)
    }
    expect(await loadSection('no-such-section')).toBeUndefined()
  })

  it('loads every section in course order', async () => {
    const all = await loadSections()
    expect(all.map(s => s.id)).toEqual(SECTION_META.map(m => m.id))
    expect(loadedSections()).toEqual(all)
  })

  it('app code never imports content/index, which would pull every section into the page', () => {
    const src = fileURLToPath(new URL('..', import.meta.url))
    const files: string[] = []
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = d + '/' + f
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !p.endsWith('content/index.ts')) files.push(p)
      }
    }
    walk(src.replace(/\/$/, ''))
    const imports = (p: string) => /from '(\.\.?\/)+content(\/index)?'|from '\.(\/index)?'/.test(readFileSync(p, 'utf8'))
    const bad = files.filter(imports)
    expect(bad.map(p => p.slice(p.indexOf('src/')))).toEqual([])
  })
})
