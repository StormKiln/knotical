import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SECTIONS } from '../content'
import { REG_TOPICS, VESSEL_TOPICS } from '../content/termTopics'
import { VESSEL_TERMS } from '../content/terms'
import { seedRandom } from '../test/seed'
import { aliasesOf, normalize } from './grade'
import { glossary, maskTerm, pickDistractors, resolve } from './helpers'
import type { Question } from './types'

beforeEach(() => {
  seedRandom(21)
})
afterEach(() => vi.restoreAllMocks())

/** Every draw of every glossary generator in the real banks (their keys say which style they are). */
function glossaryDraws(draws: number): { sec: string; q: Question }[] {
  const out: { sec: string; q: Question }[] = []
  for (const s of SECTIONS)
    for (const item of s.bank.items) {
      if (typeof item !== 'function') continue
      for (let i = 0; i < draws; i++) {
        const q = resolve(item)
        if (q.key && /^(g0|g1|g3|tf):/.test(q.key)) out.push({ sec: s.id, q })
      }
    }
  return out
}

const words = (s: string) => new Set(normalize(s).split(' ').filter(w => w.length >= 4).map(w => w.replace(/s$/, '')))

describe('the prompt does not contain the answer (#354)', () => {
  it('no typed glossary prompt contains an accepted answer, or one the shared table accepts', () => {
    let fills = 0
    for (const { sec, q } of glossaryDraws(8)) {
      if (q.kind !== 'fill') continue
      fills++
      const prompt = ` ${normalize(q.prompt)} `
      for (const a of [...(q.accept ?? []), ...(q.accept ?? []).flatMap(aliasesOf)].map(normalize).filter(a => a.length > 2)) expect(prompt.includes(` ${a} `), `${sec}: “${a}” is in “${q.prompt}”`).toBe(false)
    }
    expect(fills).toBeGreaterThan(300)
  })

  it('hides the term and its spellings in the definition', () => {
    expect(maskTerm('The stay from the masthead to the bow. Usually the gudgeons are on the transom.', ['Gudgeon'])).toBe('The stay from the masthead to the bow. Usually the … are on the transom.')
    expect(maskTerm('Reefing means reducing the size of the mainsail.', ['Reefing'])).toBe('… means reducing the size of the mainsail.')
    expect(maskTerm('Away from the wind; also called downwind or lee.', ['Leeward', 'downwind', 'lee'])).toBe('Away from the wind; also called … or ….')
    // a long name hides its distinctive words only, so the stem still reads
    expect(maskTerm('Turning the bow away from the wind.', ['Bearing away'])).toBe('Turning the bow away from the wind.')
    // generic category words stay, so a cloud is still "a cloud" and a weather term still "weather"
    expect(maskTerm('A heap cloud that can bring weather if it stays small.', ['Cumulus cloud'])).toBe('A heap cloud that can bring weather if it stays small.')
    expect(maskTerm('Turning the bow away from the wind.', ['Bearing away'], true)).toBe('Turning the bow away from the wind.')
    // the shared alias table is hidden only as a whole phrase
    expect(maskTerm('The floor of the cockpit.', ['Sole'])).toBe('The floor of the cockpit.')
    expect(maskTerm('Sailing with the wind roughly across the boat, a close, beam or broad reach.', ['Reaching'])).toBe('Sailing with the wind roughly across the boat, a close, beam or broad ….')
  })
})

describe('the key does not share words with the stem more than the wrong answers do (#353)', () => {
  it('over every glossary draw in the banks', () => {
    let key = 0
    let wrong = 0
    let n = 0
    for (const { q } of glossaryDraws(8)) {
      if (q.kind !== 'mcq' || !q.key) continue
      const stem = words(q.key.startsWith('g0') ? q.prompt.split('\n').slice(1).join(' ') : q.prompt)
      const shares = (o: string) => [...words(o)].some(w => stem.has(w))
      n++
      key += shares(q.options[q.answer]) ? 1 : 0
      wrong += q.options.filter((o, i) => i !== q.answer && shares(o)).length / (q.options.length - 1)
    }
    expect(n).toBeGreaterThan(500)
    expect(key / n).toBeLessThan(0.08) // 36–38% before
    expect(key / n).toBeLessThanOrEqual((wrong / n) * 1.2 + 0.02)
  })

  it('wrong answers that share a word with the stem come last, unless every option does', () => {
    const entry: [string, string] = ['Cleat', 'A fitting that holds a line fast.']
    const others: [string, string][] = [['Fairlead', 'Guides a cleat line'], ['Winch', 'Drum that hauls in a line under load'], ['Shackle', 'A U-shaped link'], ['Block', 'A pulley that changes a line’s direction']]
    for (let r = 0; r < 50; r++) expect(pickDistractors(entry, others, 3, 1, { avoid: words('Cleat') })).not.toContain('Guides a cleat line')
    // when all of them share, nothing is held back
    const all: [string, string][] = others.map(([t, d]) => [t, `${d} like a cleat`])
    expect(pickDistractors(entry, all, 3, 1, { avoid: words('Cleat') })).toHaveLength(3)
  })
})

describe('Section C true/false statements come from the same topic (#363)', () => {
  const groups = [['Capacity plate', 'Compliance notice', 'Conformity label', 'Recommended gross load capacity', 'Recommended safe limit of engine power']]
  it('a false vessel statement is the definition of a topic-mate whenever one is available', () => {
    const items = glossary(VESSEL_TERMS, { noun: 'term', fillable: false, groups, topics: VESSEL_TOPICS })
    const defStart = (t: string) => VESSEL_TERMS.find(e => e[0] === t)![1].slice(1, 25).toLowerCase()
    VESSEL_TERMS.forEach(([term], i) => {
      const mates = VESSEL_TOPICS.filter(g => g.includes(term)).flat().filter(t => t !== term && !groups.some(g => g.includes(t) && g.includes(term)))
      if (!mates.length) return
      let wrong = 0
      let fromMates = 0
      for (let r = 0; r < 200; r++) {
        const q = resolve(items[i])
        if (q.kind !== 'tf' || q.answer) continue
        wrong++
        if (mates.some(t => q.prompt.toLowerCase().includes(defStart(t)))) fromMates++
      }
      if (wrong >= 5) expect(fromMates / wrong, term).toBeGreaterThan(0.8)
    })
  })
  it('the registration glossary pairs tonnage with registration, and the licence with the tender', () => {
    expect(REG_TOPICS.some(g => g.includes('Registration') && g.includes('Gross tonnage'))).toBe(true)
    expect(REG_TOPICS.some(g => g.includes('Pleasure craft licence') && g.includes('Tender'))).toBe(true)
  })
  it('a long definition is cut to its first sentence in a true/false statement, so it is not a reading task', () => {
    for (const { q } of glossaryDraws(6)) if (q.kind === 'tf') expect(q.prompt.length, q.prompt).toBeLessThan(300)
    const [item] = glossary([['Hull', 'The main body of the boat: the watertight shell that keeps the water out and lets it float. Every other part is attached to it, directly or indirectly.'], ['Keel', 'The weighted fin under the hull.'], ['Mast', 'The tall spar that holds up the sails.']], { fillable: false })
    for (let i = 0; i < 40; i++) {
      const q = resolve(item)
      if (q.kind === 'tf' && q.answer) expect(q.prompt).not.toContain('Every other part')
    }
  })
})

describe('one style across generated and hand-written items (#359)', () => {
  it('no true/false prompt leads with “True or false:” and every explanation opens with the verdict', () => {
    for (const s of SECTIONS)
      for (const item of s.bank.items) {
        for (const q of [resolve(item), resolve(item)]) {
          if (q.kind !== 'tf') continue
          expect(q.prompt, `${s.id}: ${q.prompt}`).not.toMatch(/^true or false/i)
          if (q.explain) expect(q.explain, `${s.id}: ${q.prompt}`).toMatch(/^(True|False)\b/)
        }
      }
  })
  it('no multiple-choice option ends with a full stop', () => {
    for (const s of SECTIONS)
      for (const item of s.bank.items)
        for (const q of [resolve(item), resolve(item)]) {
          if (q.kind === 'mcq' || q.kind === 'multi') for (const o of q.options) expect(o, `${s.id}: ${q.prompt}`).not.toMatch(/[^.]\.$/)
        }
  })
  it('a multiple-choice stem that quotes a description quotes it every time', () => {
    for (const s of SECTIONS)
      for (const item of s.bank.items)
        for (const q of [resolve(item), resolve(item)]) if (q.kind === 'mcq' && /^Which (anchor is this|knot or hitch would you use for this)\?./s.test(q.prompt)) expect(q.prompt, `${s.id}: ${q.prompt}`).toMatch(/\n“.*”$/s)
  })
  it('a one-word answer has one generic hint', () => {
    for (const s of SECTIONS) for (const item of s.bank.items) if (typeof item !== 'function' && item.kind === 'fill') expect(['One word', 'Type one word', 'Name it', 'Type the missing word'], `${s.id}: ${item.prompt}`).not.toContain(item.placeholder)
  })
  it('blanks are five underscores', () => {
    for (const s of SECTIONS) for (const item of s.bank.items) if (typeof item !== 'function' && item.kind === 'fill') expect(item.prompt, `${s.id}: ${item.prompt}`).not.toMatch(/(?<!_)_{2,4}(?!_)/)
  })
})

describe('glossary stems vary (#378)', () => {
  const g = glossary(
    [
      ['Gooseneck', 'The fitting that joins the boom to the mast.'],
      ['Halyard', 'A line used to raise a sail.'],
      ['Fairlead', 'A fitting that guides a line along the deck.'],
      ['Cleat', 'A horn-shaped fitting to make a line fast.'],
      ['Winch', 'A drum that hauls in a line under load.'],
    ],
    { noun: 'part' },
  )
  const openings = (key: string, kind: string) => {
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) {
      const q = resolve(g[0])
      if (q.kind === kind && (q.key ?? '').startsWith(key)) seen.add(q.prompt.replace(/“[^”]*”/g, '“…”').replace('Gooseneck', 'T'))
    }
    return seen.size
  }
  it('has several wordings for each style', () => {
    expect(openings('g0', 'mcq')).toBeGreaterThanOrEqual(4)
    expect(openings('g1', 'mcq')).toBeGreaterThanOrEqual(4)
    expect(openings('tf', 'tf')).toBeGreaterThanOrEqual(3)
    expect(openings('g3', 'fill')).toBeGreaterThanOrEqual(4)
  })
  it('no opening dominates the glossary items of the real banks', () => {
    const count: Record<string, number> = {}
    let n = 0
    for (const { q } of glossaryDraws(6)) {
      const open = normalize(q.prompt.replace(/^“[^”]*”/, '')).split(' ').slice(0, 2).join(' ')
      count[open] = (count[open] ?? 0) + 1
      n++
    }
    const top = Math.max(...Object.values(count))
    expect(top / n, JSON.stringify(Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 4))).toBeLessThan(0.2)
    expect(Object.keys(count).length).toBeGreaterThan(20)
  })
  it('keeps one identity per term and style, whatever the wording', () => {
    const keys = new Set<string>()
    for (let i = 0; i < 300; i++) {
      const q = resolve(g[1])
      if (q.kind === 'mcq' && q.key?.startsWith('g0')) keys.add(q.key)
    }
    expect(keys.size).toBe(1)
  })
})
