import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { resolve } from '../quiz/helpers'

/**
 * Explanation citations (#360). A source is cited in one of three ways, so a student can tell what it points to:
 *   course slides   (Course slides, Section III Part B, slide 18)  or  (Course slides, slide 18) when the section is not known
 *   regulations     (Collision Regulations, Rule 12(a)(ii))  and  (Small Vessel Regulations, s. 208)
 *   the handout     (Handout, Section A Q6)  or  (Handout, p. 13), and “Handout, answer key”
 *   the course quiz Course quiz, Section IX;  the standard: Standard, afloat item 12
 * This test rejects the older forms in every question explanation.
 */
const OLD_FORMS: [string, RegExp][] = [
  ['a bare “(Rule N)”', /\(Rules? \d/],
  ['lower-case “course slide N”', /[Cc]ourse slides? \d/],
  ['“Section X slide N” without “Course slides,” in front', /(?<!Course (?:slides|quiz), )Section [IVX]+(?: Part [A-Z])?(?: deck)?,? slides? \d/],
  ['a bare “Slide N” or “(slide N)”', /(?:^|[(])[Ss]lides? \d/],
  ['a parenthetical “(Section X slides)”', /\(Section [IVX]+(?: Part [A-Z])?(?: deck)? slides\)/],
  ['“Small Vessel Regulations s. N” without a comma', /Small Vessel Regulations s\. /],
  ['“handout sample exam, Section A, question N”', /[Hh]andout sample exam, Section [A-Z], question/],
  ['“handout p. N” or “handout page N”', /\b[Hh]andout (?:p\.|page) \d/],
  ['“Section X quiz” or “Part A deck quiz” without “Course quiz,”', /(?<!Course quiz, )Section [IVX]+(?: Part [A-Z])? quiz|Part [A-Z] deck quiz/],
  ['“Afloat item N” without “Standard,”', /Afloat item \d/],
  ['“handout answer”', /[Hh]andout answer/],
]

/** Every explanation the banks can produce: fixed items once, generators several times. */
function explanations(): { where: string; text: string }[] {
  const out = new Map<string, string>()
  for (const s of SECTIONS)
    for (const item of s.bank.items)
      for (let i = 0; i < (typeof item === 'function' ? 6 : 1); i++) {
        const q = resolve(item)
        if (q.explain) out.set(`${s.id}: ${q.prompt.slice(0, 60)}`, q.explain)
      }
  return [...out].map(([where, text]) => ({ where, text }))
}

describe('explanation citations (#360)', () => {
  const all = explanations()
  it.each(OLD_FORMS)('no explanation uses %s', (_name, re) => {
    const bad = all.filter(e => re.test(e.text)).map(e => `${e.where} → …${e.text.slice(Math.max(0, e.text.search(re) - 20), e.text.search(re) + 50)}…`)
    expect(bad).toEqual([])
  })
  it('uses the new forms where it cites', () => {
    const joined = all.map(e => e.text).join('\n')
    expect(joined).toMatch(/\(Course slides, Section [IVX]+(?: Part [A-Z])?, slides? \d/)
    expect(joined).toMatch(/\(Collision Regulations, Rule \d/)
    expect(joined).toMatch(/Small Vessel Regulations, s\. \d/)
    expect(joined).toMatch(/Handout, Section [A-Z] Q\d/)
  })
})
