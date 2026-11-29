import type { ReactNode } from 'react'
import type { Bank } from '../quiz/types'

export interface Lesson {
  id: string
  title: string
  body: ReactNode
  /**
   * Ids this lesson used to have, before a long lesson was split or renamed (#272). `?lesson=<alias>` links,
   * question lesson tags and lesson checks recorded under an alias all resolve to this lesson.
   */
  aliases?: string[]
}

export interface Section {
  id: string
  title: string
  /** short label for the chart */
  short: string
  summary: string
  /** where this lives in the Sail Canada standard */
  standard: string
  lessons: Lesson[]
  bank: Bank
}
