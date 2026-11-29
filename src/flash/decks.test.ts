import { describe, expect, it } from 'vitest'
import { SECTION_META } from '../content/meta'
import { COLD_SURVIVAL, COMMANDS, DIVE_FLAGS, FOG_TERMS, LOCAL_HAZARDS, REFUEL_STEPS, SAFE_RULES } from '../content/terms'
import { EMERGENCIES, followUp } from '../content/seamanship'
import { allCards, deckFor, deckSize, defaultSize, drawCards, sectionDeck, sizeOptions } from './decks'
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
    expect(d).toHaveLength(EMERGENCIES.length)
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
