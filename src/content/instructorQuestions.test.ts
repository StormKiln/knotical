import { describe, expect, it } from 'vitest'
import { SECTIONS, findLesson } from './index'
import { INSTRUCTOR_QUESTION_COUNT } from './instructorQuestionCount'
import { CATEGORIES, COURSE_SECTIONS, INSTRUCTOR_QUESTIONS, inCategory, questionsForLesson, sortQuestions } from './instructorQuestions'

describe('instructor questions data', () => {
  it('has unique, link-safe ids', () => {
    const ids = INSTRUCTOR_QUESTIONS.map(q => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('gives every entry a valid category and section, and the text a student needs', () => {
    const cats = new Set(CATEGORIES.map(c => c.id))
    for (const q of INSTRUCTOR_QUESTIONS) {
      expect(cats.has(q.category), q.id).toBe(true)
      expect(COURSE_SECTIONS.includes(q.section), q.id).toBe(true)
      for (const f of [q.course, q.rule, q.app, q.question]) expect(f.trim().length, q.id).toBeGreaterThan(5)
      expect(q.question.trim().endsWith('?') || /unless you say otherwise|confirm or correct/i.test(q.question), `${q.id}: a question`).toBe(true)
    }
  })

  it('puts every entry in exactly one tab, and every tab has entries', () => {
    expect(CATEGORIES.reduce((n, c) => n + inCategory(c.id).length, 0)).toBe(INSTRUCTOR_QUESTIONS.length)
    for (const c of CATEGORIES) expect(inCategory(c.id).length, c.id).toBeGreaterThan(0)
  })

  it('links only lessons that exist', () => {
    for (const q of INSTRUCTOR_QUESTIONS)
      for (const key of q.lessons ?? []) {
        const [sec, lesson] = key.split(':')
        const s = SECTIONS.find(x => x.id === sec)
        expect(s, `${q.id}: ${key}`).toBeDefined()
        expect(findLesson(s!, lesson), `${q.id}: ${key}`).toBeDefined()
      }
  })

  it('sorts by section, then slide', () => {
    const list = sortQuestions(INSTRUCTOR_QUESTIONS)
    for (let i = 1; i < list.length; i++) {
      expect(COURSE_SECTIONS.indexOf(list[i].section), list[i].id).toBeGreaterThanOrEqual(COURSE_SECTIONS.indexOf(list[i - 1].section))
    }
    const iii = list.filter(q => q.section === 'III' && q.source?.includes('Part B') && q.slide)
    const nums = iii.map(q => Number(/\d+/.exec(q.slide!)![0]))
    expect(nums).toEqual([...nums].sort((a, b) => a - b))
  })

  it('finds the entries that affect a lesson', () => {
    expect(questionsForLesson('gear:tc').length).toBeGreaterThan(0)
    expect(questionsForLesson('nope:none')).toEqual([])
  })

  it('keeps the footer count in step with the list', () => {
    expect(INSTRUCTOR_QUESTION_COUNT).toBe(INSTRUCTOR_QUESTIONS.length)
  })

  it('is written for students: no issue numbers, pull requests or app internals', () => {
    const text = JSON.stringify(INSTRUCTOR_QUESTIONS)
    expect(text).not.toMatch(/#\d{2,3}\b/)
    expect(text).not.toMatch(/\bDeck \d|\bPR\b|pull request|\bGitHub|\bthe bank\b|\bmc\b|\.tsx?\b/i)
    expect(text).not.toMatch(/@|https?:/)
  })

  it('cites a source for every regulation entry', () => {
    for (const q of INSTRUCTOR_QUESTIONS.filter(x => x.category === 'regulations')) expect(q.cite, q.id).toBeTruthy()
  })
})
