import type { Lesson, Section } from './types'

/** The lesson with this id, or the one that lists it among its `aliases` (an old id from before a split). */
export const findLesson = (s: Section, id: string): Lesson | undefined => s.lessons.find(l => l.id === id) ?? s.lessons.find(l => l.aliases?.includes(id))

/** A lesson's current id and its old ones, for reading progress recorded under either. */
export const lessonIds = (l: Lesson): string[] => [l.id, ...(l.aliases ?? [])]
