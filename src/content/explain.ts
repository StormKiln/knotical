import type { BankItem, Question } from '../quiz/types'

const run = (item: BankItem): Question => (typeof item === 'function' ? item() : item)

const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`)

/**
 * Give every item that `glossary(entries)` produced an explanation.
 * `glossary` returns one item per entry (in entry order) followed by matching rounds,
 * so item i explains entry i, and matching rounds explain each pair they show.
 * Items that already carry an explanation keep it.
 */
export function explainGlossary(items: BankItem[], entries: [string, string][]): BankItem[] {
  return items.map((item, i) => () => {
    const q = run(item)
    if (q.explain) return q
    if (i < entries.length) {
      const [term, def] = entries[i]
      return { ...q, explain: `${term}: ${sentence(def)}` }
    }
    if (q.kind === 'match') return { ...q, explain: q.pairs.map(([a, b]) => `${a}: ${sentence(b)}`).join(' ') }
    return q
  })
}
