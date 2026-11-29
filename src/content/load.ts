import { use } from 'react'
import { SECTION_META } from './meta'
import type { Section } from './types'

/**
 * Section content, loaded on demand (#295). The app imports sections from here, never from ./index (which pulls in
 * every section file and is for tests and scripts): a section page downloads and runs only its own content file.
 * The exam, the review deck and the results screen need every bank and wait for all of them (useSections).
 * Offline, the service worker precache holds every chunk, so loading still works after one visit.
 */
type SectionFile = Record<string, unknown>
const FILES: Record<string, () => Promise<SectionFile>> = {
  A: () => import('./sectionsA'),
  B: () => import('./sectionsB'),
  C: () => import('./sectionsC'),
  D: () => import('./sectionsD'),
  E: () => import('./sectionsE'),
}
/** Which file holds each section (its export is named by the section id). A test checks every meta id is here. */
export const FILE_OF: Record<string, keyof typeof FILES> = {
  parts: 'A',
  sailing: 'A',
  gear: 'A',
  cold: 'B',
  hazards: 'B',
  distress: 'B',
  lights: 'C',
  rules: 'C',
  regs: 'C',
  weather: 'C',
  crew: 'D',
  seamanship: 'D',
  charts: 'D',
  buoys: 'D',
  tides: 'E',
  anchoring: 'E',
  knots: 'E',
  radio: 'E',
  power: 'E',
  undersail: 'E',
}

const loaded = new Map<string, Section>()

/** Record a section as loaded, so code that runs later (history ids, review lookups) can find it synchronously. */
export function registerSection(s: Section) {
  loaded.set(s.id, s)
}

/** The loaded sections, in course order. A question's own section is always among them. */
export const loadedSections = (): Section[] => SECTION_META.map(m => loaded.get(m.id)).filter((s): s is Section => !!s)

/** A loaded section by id, or undefined if it is not loaded (or does not exist). */
export const loadedSection = (id: string): Section | undefined => loaded.get(id)

const pending = new Map<string, Promise<Section | undefined>>()

/** Load one section's content; undefined for an unknown id. The same promise is returned until it settles. */
export function loadSection(id: string): Promise<Section | undefined> {
  let p = pending.get(id)
  if (!p) {
    const file = FILE_OF[id]
    p = file
      ? FILES[file]().then(
          m => {
            const s = m[id] as Section | undefined
            if (s) registerSection(s)
            return s
          },
          err => {
            pending.delete(id) // let a later visit retry (offline, then back online)
            throw err
          },
        )
      : Promise.resolve(undefined)
    pending.set(id, p)
  }
  return p
}

let every: Promise<Section[]> | undefined
/** Load every section, in course order. */
export function loadSections(): Promise<Section[]> {
  every ??= Promise.all(SECTION_META.map(m => loadSection(m.id))).then(
    all => all.filter((s): s is Section => !!s),
    err => {
      every = undefined
      throw err
    },
  )
  return every
}

/** A section's content, suspending the component until it has loaded; undefined for an unknown id. */
export const useSection = (id: string): Section | undefined => (loaded.has(id) ? loaded.get(id) : use(loadSection(id)))

/** Every section, suspending until all are loaded. */
export const useSections = (): Section[] => {
  const all = loadedSections()
  return all.length === SECTION_META.length ? all : use(loadSections())
}

let prefetching = false
/**
 * Once the first page has painted and the browser is idle, load every section in the background, so moving to
 * another section, the exam or the review deck is instant (the first page is never held up by this).
 */
export function prefetchSectionsWhenIdle(delayMs = 3000) {
  if (prefetching || typeof window === 'undefined') return
  prefetching = true
  const run = () => void loadSections().catch(() => {})
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  window.setTimeout(() => (idle ? idle(run, { timeout: 5000 }) : run()), delayMs)
}
