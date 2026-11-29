/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { SECTIONS, sectionById } from '../content'
import { ExamVsToday } from '../components/ui'

const src = fileURLToPath(new URL('..', import.meta.url))
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !f.includes('.test.') ? [p] : []
  })

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ')
const lessonText = (sec: string, lesson: string) => text(renderToStaticMarkup(<MemoryRouter>{sectionById(sec)!.lessons.find(l => l.id === lesson)!.body}</MemoryRouter>))

describe('source names (#274)', () => {
  it('cites the course slides as their PDFs are titled: “Section IV Part B slides”, “Section IV quiz”', () => {
    const hits = files(src).flatMap(p =>
      readFileSync(p, 'utf8')
        .split('\n')
        .flatMap((l, i) => (/Deck [IVX]+|Section [IVX]+( Part [A-Z])? (deck quiz|course slides)/.test(l) ? [`${p.slice(src.length)}:${i + 1}`] : [])),
    )
    expect(hits).toEqual([])
  })

  it('cites the Sail Canada standard by item, never by “Section”', () => {
    for (const s of SECTIONS) expect(s.standard, s.id).not.toMatch(/Section/)
    expect(files(src).filter(p => /standard’s Section/.test(readFileSync(p, 'utf8')))).toEqual([])
  })

  it('weather/wind gives the strong wind warning’s exam answer once', () => {
    expect(lessonText('weather', 'wind').match(/22–33/g)).toHaveLength(1)
  })

  it('the shared box heads its columns “On the exam” and “On the water today”', () => {
    const html = renderToStaticMarkup(<ExamVsToday topic="Strong wind warning" exam="22–33 knots" today="20–33 knots" />)
    expect(html).toContain('On the exam')
    expect(html).toContain('On the water today')
    expect(html).toContain('22–33 knots')
    expect(html).toContain('20–33 knots')
  })

  it('every “course vs today” note in the lessons uses the shared box', () => {
    const all = ['parts', 'cold', 'regs', 'weather', 'buoys', 'anchoring', 'knots', 'undersail'].flatMap(id => sectionById(id)!.lessons.map(l => renderToStaticMarkup(<MemoryRouter>{l.body}</MemoryRouter>))).join('')
    expect(all.match(/callout-examtoday/g)!.length).toBeGreaterThanOrEqual(10)
    for (const gone of ['Where the handout and the regulations differ', 'What the rules say today', 'Strong wind warning: write 22–33 on the exam', 'Treading water: the slides and current advice', 'Names differ', 'Course wording']) expect(all).not.toContain(`callout-title">${gone}<`)
  })
})
