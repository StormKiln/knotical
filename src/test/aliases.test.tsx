// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import SectionPage from '../pages-section'
import { SECTIONS, findLesson, sectionById } from '../content'
import { allCards } from '../flash/decks'
import type { BankItem } from '../quiz/types'

/** Every lesson id as it was before the long lessons were split (#272). Old links, tags and checks use these. */
const BEFORE_272: Record<string, string[]> = {
  parts: ['explore', 'sailtypes', 'headsailgear', 'sails', 'rigging'],
  sailing: ['directions', 'wind', 'circle', 'manoeuvres', 'bythelee'],
  gear: ['tc', 'recommended', 'pfd', 'stowage'],
  cold: ['shock', 'hypothermia', 'co'],
  hazards: ['fire', 'refuel', 'local', 'compass'],
  distress: ['rules', 'harness', 'flares', 'capsize'],
  lights: ['arcs', 'reading'],
  rules: ['conduct', 'giveway', 'sound'],
  regs: ['definitions', 'licensing', 'registration', 'acts', 'speed'],
  weather: ['sources', 'reading', 'wind', 'clouds', 'local', 'fog'],
  crew: ['duties', 'briefing', 'statistic', 'commands'],
  seamanship: ['reef', 'lee', 'emergencies'],
  charts: ['chart', 'symbols', 'position'],
  buoys: ['lateral', 'cardinal', 'special', 'ranges'],
  tides: ['tides', 'currents'],
  anchoring: ['where', 'types', 'scope', 'setting'],
  knots: ['knots', 'lines', 'docking'],
  radio: ['basics', 'mayday'],
  power: ['engine', 'manoeuvres'],
  undersail: ['sails', 'prelims', 'cob'],
}

const tagOf = (item: BankItem) => (typeof item === 'function' ? item() : item).lesson

beforeAll(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(cleanup)

describe('lesson ids after the split (#272)', () => {
  it('lists every section', () => expect(Object.keys(BEFORE_272).sort()).toEqual(SECTIONS.map(s => s.id).sort()))

  it.each(Object.entries(BEFORE_272).flatMap(([sec, ids]) => ids.map(id => [sec, id])))('old id %s/%s still resolves to a lesson', (sec, id) => {
    expect(findLesson(sectionById(sec)!, id), `${sec}?lesson=${id}`).toBeDefined()
  })

  it('every current id resolves to its own lesson, and no alias is also a lesson id', () => {
    for (const s of SECTIONS) {
      for (const l of s.lessons) expect(findLesson(s, l.id)).toBe(l)
      const ids = s.lessons.map(l => l.id)
      const aliases = s.lessons.flatMap(l => l.aliases ?? [])
      expect(aliases.filter(a => ids.includes(a)), s.id).toEqual([])
      expect(new Set([...ids, ...aliases]).size, s.id).toBe(ids.length + aliases.length)
    }
  })

  it('every bank item is tagged with a current lesson id', () => {
    for (const s of SECTIONS) {
      const ids = new Set(s.lessons.map(l => l.id))
      for (const item of s.bank.items) expect(ids.has(tagOf(item)!), `${s.id}: ${tagOf(item)}`).toBe(true)
    }
  })

  it('every lesson has questions for its check', () => {
    for (const s of SECTIONS) for (const l of s.lessons) expect(s.bank.items.some(i => tagOf(i) === l.id), `${s.id}/${l.id}`).toBe(true)
  })

  it('every flashcard points at a current lesson', () => {
    for (const c of allCards()) if (c.lesson) expect(sectionById(c.sec)!.lessons.some(l => l.id === c.lesson), `${c.sec}/${c.lesson}: ${c.term}`).toBe(true)
  })

  it('a ?lesson= link with an old id scrolls to the lesson that took it over', () => {
    const seen: string[] = []
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
      seen.push(this.id)
    })
    render(
      <MemoryRouter initialEntries={['/s/sailing?lesson=manoeuvres']}>
        <Routes>
          <Route path="/s/:id" element={<SectionPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(seen).toContain('lesson-tacking')
  })
})
