import type { ReactNode } from 'react'
import type { Bank } from '../quiz/types'

export interface Lesson {
  id: string
  title: string
  body: ReactNode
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
