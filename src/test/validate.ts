import { PARTS } from '../content/parts'
import { gradeSet, setCentre, gradeFill, gradeLabel, gradeList, gradeMatch, gradeMulti, gradeOrder, gradeTf, gradeText, listBlanks, normalize } from '../quiz/grade'
import type { Question } from '../quiz/types'

export /** Returns problem codes for a resolved question; empty means the question is sound. */
function problems(q: Question): string[] {
  const out: string[] = []
  if (!q.prompt?.trim()) out.push('empty-prompt')
  if (/undefined|NaN|\[object|null\b/.test(q.prompt)) out.push('broken-prompt-text')
  if (q.explain !== undefined && !q.explain.trim()) out.push('empty-explain')
  const dup = (xs: string[]) => new Set(xs.map(normalize)).size !== xs.length
  switch (q.kind) {
    case 'mcq':
      if (q.options.length < 2) out.push('too-few-options')
      if (q.options.some(o => !o?.trim())) out.push('blank-option')
      if (dup(q.options)) out.push('duplicate-options')
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) out.push('answer-out-of-range')
      if (q.options.some(o => /^(all|none|both) of (the|these)/i.test(o.trim()))) out.push('positional-option')
      break
    case 'multi': {
      if (q.options.length < 3) out.push('too-few-options')
      if (q.options.some(o => !o?.trim())) out.push('blank-option')
      if (dup(q.options)) out.push('duplicate-options')
      if (q.answers.length === 0) out.push('no-correct-answer')
      if (new Set(q.answers).size !== q.answers.length) out.push('duplicate-answer-index')
      if (q.answers.some(a => !Number.isInteger(a) || a < 0 || a >= q.options.length)) out.push('answer-out-of-range')
      if (q.answers.length >= q.options.length) out.push('every-option-correct')
      if (!gradeMulti(q.answers, new Set(q.answers))) out.push('answer-fails-grader')
      break
    }
    case 'match': {
      if (q.pairs.length < 2) out.push('too-few-pairs')
      if (dup(q.pairs.map(p => p[0]))) out.push('duplicate-left')
      if (dup(q.pairs.map(p => p[1]))) out.push('duplicate-right')
      const rights = q.pairs.map(p => p[1])
      if (!gradeMatch(q, rights, Object.fromEntries(rights.map((_, i) => [i, i])))) out.push('answer-fails-grader')
      break
    }
    case 'order':
      if (q.items.length < 2) out.push('too-few-items')
      if (dup(q.items)) out.push('duplicate-items')
      if (!gradeOrder(q.items, [...q.items])) out.push('answer-fails-grader')
      break
    case 'fill':
      if (!q.numeric && !(q.accept?.length && q.accept.every(a => normalize(a)))) out.push('no-accepted-answer')
      if (q.numeric && !Number.isFinite(q.numeric.value)) out.push('bad-numeric-value')
      if (q.accept?.some(a => !gradeFill(q, a))) out.push('accepted-answer-fails-grader')
      if (q.numeric && !gradeFill(q, String(q.numeric.value))) out.push('answer-fails-grader')
      break
    case 'hotspot':
      if (!PARTS.some(p => p.id === q.target)) out.push('unknown-hotspot-target')
      break
    case 'label': {
      // the lights diagram has exactly four arcs to name (#171)
      if (q.pins.length < (q.diagram === 'lights' ? 4 : 5)) out.push('too-few-pins')
      if (q.pins.some(p => !p.accept.length || p.accept.some(a => !normalize(a)))) out.push('pin-without-answer')
      if (dup(q.pins.map(p => p.accept[0]))) out.push('duplicate-pin-answers')
      const names = q.pins.map(p => p.accept[0])
      if (q.bank.length < q.pins.length + 3 && q.bank.length > 0) out.push('word-bank-without-extras')
      if (names.some(n => !q.bank.includes(n))) out.push('word-bank-missing-answer')
      if (dup(q.bank)) out.push('duplicate-bank-words')
      // an extra that any pin accepts would mark a right answer wrong
      if (q.bank.some(w => !names.includes(w) && q.pins.some(p => gradeText(p.accept, w)))) out.push('extra-is-an-answer')
      if (gradeLabel(q, names).credit !== 1) out.push('answer-fails-grader')
      if (!q.key) out.push('label-without-key')
      break
    }
    case 'list': {
      if (q.answers.length < 2) out.push('too-few-blanks')
      if (q.answers.some(a => !a.length || a.some(x => !normalize(x)))) out.push('blank-without-answer')
      if (dup(q.answers.map(a => a[0]))) out.push('duplicate-blank-answers')
      // two blanks sharing an accepted spelling make the question ambiguous
      const sets = q.answers.map(a => new Set(a.map(normalize)))
      if (sets.some((s, i) => sets.some((t, j) => j > i && [...s].some(x => t.has(x))))) out.push('overlapping-aliases')
      if (q.pick !== undefined && (q.pick < 2 || q.pick >= q.answers.length)) out.push('pick-out-of-range')
      if (gradeList(q, q.answers.map(a => a[0]).slice(0, listBlanks(q))).credit !== 1) out.push('answer-fails-grader')
      if (gradeList(q, q.answers.map(a => a[a.length - 1]).reverse().slice(0, listBlanks(q))).credit !== 1) out.push('answer-fails-grader')
      break
    }
    case 'set':
      if (!q.answer?.trim()) out.push('set-without-answer')
      if (!Number.isFinite(q.start) || !Number.isFinite(q.target.min) || !Number.isFinite(q.target.max)) out.push('set-bad-number')
      else {
        if (!gradeSet(q, setCentre(q))) out.push('answer-fails-grader')
        if (gradeSet(q, q.start)) out.push('set-starts-on-answer')
      }
      break
    case 'tf':
      if (typeof q.answer !== 'boolean') out.push('tf-not-boolean')
      if (!gradeTf(q.answer, q.answer ? 0 : 1)) out.push('answer-fails-grader')
      break
  }
  return out
}

