import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SECTION_META } from '../content/meta'
import { COLD_SURVIVAL, COMMANDS, DIVE_FLAGS, FOG_TERMS, LOCAL_HAZARDS, REFUEL_STEPS, SAFE_RULES } from '../content/terms'
import { EMERGENCIES, followUp } from '../content/seamanship'
import { SECTIONS } from '../content'
import { seenFrom } from '../visuals/NavLights'
import { tackOf } from '../visuals/sailing'
import { Visual } from '../visuals/Visual'
import { BACK_LIMIT, NO_PICTURE_SECTIONS, allCards, deckFor, deckSize, defaultSize, drawCards, sectionDeck, sizeOptions, splitBack } from './decks'
import { cardId, isCardId } from '../quiz/itemId'

describe('decks', () => {
  it('every section has a deck', () => {
    for (const s of SECTION_META) expect(sectionDeck(s.id).length, s.id).toBeGreaterThan(0)
  })
  it('card ids are unique across all decks and well formed', () => {
    const ids = allCards().map(c => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const c of allCards()) {
      expect(isCardId(c.id)).toBe(true)
      expect(c.id.startsWith(`${c.sec}:card:`)).toBe(true)
      expect(c.term.trim()).not.toBe('')
      expect(c.meaning.trim()).not.toBe('')
    }
  })
  it('ids follow the term, not the wording of the meaning', () => {
    expect(cardId('knots', 'Bowline')).toBe(cardId('knots', 'bowline '))
    expect(cardId('knots', 'Bowline')).not.toBe(cardId('buoys', 'Bowline'))
  })
  it('builds seamanship from the emergency data, with the first action as the meaning', () => {
    const d = sectionDeck('seamanship')
    expect(d.filter(c => c.lesson === 'emergencies')).toHaveLength(EMERGENCIES.length)
    expect(d[0]).toMatchObject({ term: EMERGENCIES[0].what, meaning: EMERGENCIES[0].first, more: followUp(EMERGENCIES[0]) })
  })
  it('crew cards come from commands that have a response', () => {
    const withResponse = COMMANDS.filter(c => c[1]).map(c => c[0])
    for (const t of withResponse) expect(sectionDeck('crew').some(c => c.term === t && c.meaning.includes('Response'))).toBe(true)
  })
  it('picture cards reuse the existing visuals', () => {
    expect(sectionDeck('buoys').every(c => c.picture?.type === 'visual')).toBe(true)
    expect(sectionDeck('charts').filter(c => c.picture).length).toBeGreaterThan(10)
    expect(sectionDeck('parts').some(c => c.picture?.type === 'part')).toBe(true)
    expect(sectionDeck('knots').some(c => c.picture?.type === 'visual' && c.picture.spec.type === 'docklines')).toBe(true)
  })
  it('deckFor resolves sections and "all"', () => {
    expect(deckFor('all')).toHaveLength(allCards().length)
    expect(deckFor('nope')).toBeUndefined()
    expect(deckSize('buoys')).toBe(sectionDeck('buoys').length)
  })
})

describe('deck size and drawing', () => {
  it('offers sizes that fit, ending with the whole deck', () => {
    expect(sizeOptions(64)).toEqual([10, 20, 40, 64])
    expect(sizeOptions(15)).toEqual([10, 15])
    expect(sizeOptions(5)).toEqual([5])
    expect(defaultSize(64)).toBe(20)
    expect(defaultSize(5)).toBe(5)
  })
  const cards = sectionDeck('parts')
  it('draws the requested number of distinct cards', () => {
    const d = drawCards(cards, 10)
    expect(d).toHaveLength(10)
    expect(new Set(d.map(c => c.id)).size).toBe(10)
  })
  it('puts cards missed last time first, up to half the session (#376)', () => {
    const missed = new Set(cards.slice(0, 5).map(c => c.id))
    const lastOk = (id: string) => (missed.has(id) ? false : undefined)
    const d = drawCards(cards, 6, lastOk)
    expect(d.filter(c => missed.has(c.id))).toHaveLength(3)
    expect(drawCards(cards, 4, lastOk).filter(c => missed.has(c.id))).toHaveLength(2)
  })
  it('a long not-yet list cannot crowd out new cards (#376)', () => {
    const missed = new Set(cards.slice(0, 40).map(c => c.id))
    const d = drawCards(cards, 20, id => (missed.has(id) ? false : undefined))
    expect(d.filter(c => missed.has(c.id))).toHaveLength(10)
    expect(d.filter(c => !missed.has(c.id))).toHaveLength(10)
  })
  it('prefers unseen cards, then the longest ago (#376)', () => {
    const seenAt = new Map(cards.slice(0, cards.length - 5).map((c, i) => [c.id, 1000 + i]))
    const lastSeen = (id: string) => seenAt.get(id)
    const lastOk = (id: string) => (seenAt.has(id) ? true : undefined)
    const unseen = cards.slice(-5).map(c => c.id)
    const d = drawCards(cards, 8, lastOk, lastSeen)
    for (const id of unseen) expect(d.some(c => c.id === id)).toBe(true)
    // the other three are the three seen longest ago
    const oldest = cards.slice(0, 3).map(c => c.id)
    for (const id of oldest) expect(d.some(c => c.id === id)).toBe(true)
  })
  it('degrades to a plain random draw with no history (#376)', () => {
    const d = drawCards(cards, 10, () => undefined, () => undefined)
    expect(new Set(d.map(c => c.id)).size).toBe(10)
  })
})

describe('Section III safety cards (#177)', () => {
  it('carry the new term lists, each tagged with the lesson that teaches it', () => {
    const has = (sec: string, rows: [string, string][], lesson: string) => {
      for (const [term] of rows) expect(sectionDeck(sec).find(c => c.term === term)?.lesson, `${sec} ${term}`).toBe(lesson)
    }
    has('cold', COLD_SURVIVAL, 'shock')
    has('distress', SAFE_RULES, 'rules')
    has('hazards', REFUEL_STEPS, 'refuel')
    has('hazards', LOCAL_HAZARDS, 'local')
    has('hazards', DIVE_FLAGS, 'local')
    expect(REFUEL_STEPS).toHaveLength(13)
  })
})

describe('Section V fog cards (#215)', () => {
  it('carry the fog terms in the fog lesson, and the hazard table’s fog row only once', () => {
    for (const [term] of FOG_TERMS) expect(sectionDeck('weather').find(c => c.term === term)?.lesson, term).toBe('fog')
    expect(sectionDeck('weather').filter(c => c.term === 'Fog')).toHaveLength(1)
  })
})

describe('no tiny decks (#276)', () => {
  it.each(SECTION_META.map(s => s.id))('%s has at least 10 cards', id => expect(deckSize(id)).toBeGreaterThanOrEqual(10))

  it('the new cards for the smallest decks are tagged with the lesson that teaches them', () => {
    const lessonOf = (sec: string, term: string) => sectionDeck(sec).find(c => c.term === term)?.lesson
    expect(lessonOf('undersail', 'Spotter')).toBe('cob')
    expect(lessonOf('undersail', 'Boarding ladder')).toBe('aboard')
    expect(lessonOf('power', 'Flooded engine')).toBe('engine')
    expect(lessonOf('anchoring', 'Scope')).toBe('scope')
    expect(lessonOf('tides', 'Current table')).toBe('currents')
  })
})

describe('every card belongs to a lesson (#342)', () => {
  /** Lessons that may have no card, with the reason. Empty: every lesson has at least one. */
  const NO_CARD_LESSONS: Record<string, string> = {}

  it('tags every card with a lesson of its own section', () => {
    for (const sec of SECTIONS) {
      const ids = new Set(sec.lessons.map(l => l.id))
      for (const c of sectionDeck(sec.id)) expect(ids.has(c.lesson ?? ''), `${sec.id}: “${c.term}” has lesson ${String(c.lesson)}`).toBe(true)
    }
  })
  it('gives every lesson at least one card, or a documented exemption', () => {
    for (const sec of SECTIONS)
      for (const l of sec.lessons) {
        const key = `${sec.id}/${l.id}`
        const n = sectionDeck(sec.id).filter(c => c.lesson === l.id).length
        if (key in NO_CARD_LESSONS) expect(n, `${key} is exempt (${NO_CARD_LESSONS[key]}) but has cards: drop the exemption`).toBe(0)
        else expect(n, `${key} has no card`).toBeGreaterThan(0)
      }
  })
  it('keeps the term-list cards in the lesson that teaches them', () => {
    const lessonOf = (sec: string, term: string) => sectionDeck(sec).find(c => c.term === term)?.lesson
    expect(lessonOf('sailing', 'Tacking')).toBe('tacking')
    expect(lessonOf('sailing', 'Points of sail')).toBe('circle')
    expect(lessonOf('parts', 'Hull')).toBe('explore')
    expect(lessonOf('parts', 'Roller furling')).toBe('headsailgear')
    expect(lessonOf('parts', 'Standing rigging')).toBe('rigging')
    expect(lessonOf('rules', 'Rule 5: Lookout')).toBe('conduct')
    expect(lessonOf('regs', 'Capacity plate')).toBe('definitions')
    expect(lessonOf('regs', 'Small Vessel Regulations')).toBe('acts')
    expect(lessonOf('weather', 'Thunderstorms')).toBe('thunderstorms')
  })
})

describe('card wording (#361)', () => {
  it('keeps every back, and its “more” line, within the limit', () => {
    for (const c of allCards()) {
      expect(c.meaning.length, `${c.sec}: “${c.term}” back`).toBeLessThanOrEqual(BACK_LIMIT)
      expect((c.more ?? '').length, `${c.sec}: “${c.term}” more`).toBeLessThanOrEqual(BACK_LIMIT)
    }
  })
  it('splits a long back at a sentence end and keeps all of its words', () => {
    const long = `${'A short opening sentence. '.repeat(3)}${'Then a second part that goes on and on. '.repeat(5)}`.trim()
    const { head, rest } = splitBack(long)
    expect(head.length).toBeLessThanOrEqual(BACK_LIMIT)
    expect(rest).not.toBe('')
    expect(`${head} ${rest}`).toBe(long)
    expect(splitBack('Short.')).toEqual({ head: 'Short.', rest: '' })
  })
  it('puts the detail of a long card on its “more” line', () => {
    const tricolour = sectionDeck('lights').find(c => c.term === 'Tricolour')!
    expect(tricolour.meaning.length).toBeLessThanOrEqual(BACK_LIMIT)
    expect(tricolour.more).toMatch(/never with a masthead light/)
  })
  it('gives every front a context label, not the generic “Term”', () => {
    for (const c of allCards()) expect(c.termLabel?.trim(), `${c.sec}: “${c.term}”`).toBeTruthy()
  })
  it('has no term that appears in two sections, so the mixed deck never shows a twin', () => {
    const seen = new Map<string, string>()
    for (const c of allCards()) {
      const k = c.term.trim().toLowerCase()
      expect(seen.get(k) ?? c.sec, `“${c.term}” is in ${seen.get(k)} and ${c.sec}`).toBe(c.sec)
      seen.set(k, c.sec)
    }
  })
  it('tells the knots deck’s spring line from the parts deck’s', () => {
    expect(sectionDeck('knots').some(c => c.term === 'Spring line')).toBe(false)
    expect(sectionDeck('knots').some(c => c.term === 'Spring line (handout diagram)')).toBe(true)
    expect(sectionDeck('parts').some(c => c.term === 'Spring line')).toBe(true)
  })
})

describe('picture cards (#341)', () => {
  const cards = allCards()
  it('gives every section a picture card, except those listed with a reason', () => {
    for (const sec of SECTIONS) {
      const n = sectionDeck(sec.id).filter(c => c.picture).length
      if (sec.id in NO_PICTURE_SECTIONS) expect(n, `${sec.id} is listed as having none`).toBe(0)
      else expect(n, `${sec.id} has no picture card`).toBeGreaterThan(0)
    }
  })
  it('asks a question about every picture that stands in for the term', () => {
    for (const c of cards.filter(c => c.picture && c.pictureSide !== 'back' && !(c.picture.type === 'visual' && c.picture.spec.type === 'horn'))) expect(c.ask, `${c.sec}: “${c.term}”`).toBeTruthy()
  })
  it('never shows the answer on the front: the picture stands in for the term, so it must not print it', () => {
    for (const c of cards.filter(c => c.picture?.type === 'visual' && c.pictureSide !== 'back' && c.picture.spec.type !== 'horn')) {
      if (c.picture?.type !== 'visual') continue
      const shown = renderToStaticMarkup(createElement(Visual, { spec: c.picture.spec }))
        .replace(/<[^>]+>/g, ' ')
        .toLowerCase()
      const labels = (renderToStaticMarkup(createElement(Visual, { spec: c.picture.spec })).match(/aria-label="[^"]*"/g) ?? []).join(' ').toLowerCase()
      for (const text of [shown, labels]) expect(text.includes(c.term.toLowerCase()), `${c.sec}: “${c.term}” appears in its own picture`).toBe(false)
    }
  })
  it('draws the sailing cards on the tack and point they name', () => {
    const spec = (t: string) => {
      const p = sectionDeck('sailing').find(c => c.term === t)?.picture
      return p?.type === 'visual' ? p.spec : undefined
    }
    const heading = (t: string) => {
      const s = spec(t)
      return s?.type === 'pos' ? s.heading : NaN
    }
    expect(tackOf(heading('Port tack'))).toBe('port')
    expect(tackOf(heading('Starboard tack'))).toBe('starboard')
    expect(heading('In irons')).toBe(0)
    expect(heading('Running')).toBe(180)
  })
  it('shows each light card’s lamps the way the card describes them', () => {
    const lamps = (t: string) => {
      const p = sectionDeck('lights').find(c => c.term === t)?.picture
      if (p?.type !== 'visual' || p.spec.type !== 'lights') return []
      return seenFrom(p.spec.vessel, p.spec.aspect).map(l => l.id)
    }
    expect(lamps('Red and green together')).toEqual(expect.arrayContaining(['red', 'green']))
    expect(lamps('Green only')).toContain('green')
    expect(lamps('Green only')).not.toContain('red')
    expect(lamps('Red only')).toContain('red')
    expect(lamps('Red only')).not.toContain('green')
    expect(lamps('Single white light')).not.toContain('red')
    expect(lamps('Single white light')).not.toContain('green')
  })
  it('draws the five who-gives-way cards with two boats converging, wind from the top', () => {
    const terms = ['Sail, opposite tacks (Rule 12)', 'Sail, same tack (Rule 12)', 'Overtaking (Rule 13)', 'Head-on, power (Rule 14)', 'Crossing, power (Rule 15)']
    for (const t of terms) {
      const p = sectionDeck('rules').find(c => c.term === t)?.picture
      expect(p?.type === 'visual' && p.spec.type === 'row', t).toBe(true)
      if (p?.type === 'visual' && p.spec.type === 'row') expect(p.spec.scenario.boats.map(b => b.label)).toEqual(['A', 'B'])
    }
  })
})
