import type { BankItem } from '../quiz/types'
import type { Section } from './types'
import { THIN } from './extraThin'
import { DEPTH } from './extraDepth'
import { MORE } from './extraMore'
import { SCENARIOS_SAFETY } from './scenarios-safety'
import { SCENARIOS_HANDLING } from './scenarios-handling'
import { CONDITIONS } from './scenarios-conditions'
import { SCENARIOS_NAV } from './scenarios-nav'
import { SCENARIOS_CHARTCREW } from './scenarios-chartcrew'
import { SCENARIOS_KNOTSREGS } from './scenarios-knotsregs'
import { SCENARIOS_SAILING } from './scenarios-sailing'
import { SCENARIOS_FINAL } from './scenarios-final'

/**
 * Extra bank items (#340, #343, #345), kept in their own files so the section files stay small: generators and
 * scenario, why, order and match items. A section file calls `extend` once, at its end, with the sections it defines.
 */
const BY_SECTION: Record<string, BankItem[]> = {}
for (const src of [THIN, DEPTH, MORE, SCENARIOS_SAFETY]) for (const [id, items] of Object.entries(src)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(SCENARIOS_HANDLING)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(CONDITIONS)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(SCENARIOS_NAV)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(SCENARIOS_CHARTCREW)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(SCENARIOS_KNOTSREGS)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(SCENARIOS_SAILING)) (BY_SECTION[id] ??= []).push(...items)
for (const [id, items] of Object.entries(SCENARIOS_FINAL)) (BY_SECTION[id] ??= []).push(...items)

export function extend(sections: Record<string, Section>) {
  for (const [id, s] of Object.entries(sections)) {
    const more = BY_SECTION[id]
    if (more && !s.bank.items.includes(more[0])) s.bank.items.push(...more)
  }
}

/** Every extra item, for tests. */
export const extraItems = (): BankItem[] => Object.values(BY_SECTION).flat()
