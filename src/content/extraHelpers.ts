import type { Match, Order, Question } from '../quiz/types'
import { inLesson } from '../quiz/helpers'
import type { BankItem } from '../quiz/types'

/** An order question; `requires` lists [a, b] index pairs (items[a] before items[b]) where only those steps are constrained. */
export const ord = (prompt: string, items: string[], explain: string, requires?: [number, number][], key?: string): Order => ({ kind: 'order', prompt, items, explain, requires, key })

/** A match question; the right-hand entries must all differ. */
export const mt = (prompt: string, pairs: [string, string][], explain: string, key?: string): Match => ({ kind: 'match', prompt, pairs, explain, key })

/** Tag a block of items for one lesson of a section. */
export const lesson = (id: string, items: (BankItem | Question)[]): BankItem[] => inLesson(id, items as BankItem[])

export const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
