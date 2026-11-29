import { describe, expect, it } from 'vitest'
import { meta } from './meta'
import { sectionById } from './index'

describe('section meta', () => {
  it('Under sail opens with the preliminaries and cites their afloat items as well as 14–20', () => {
    expect(sectionById('undersail')!.lessons.map(l => l.id)).toEqual(['prelims', 'sails', 'cob', 'cob-return', 'aboard'])
    // afloat items 1–2 and 4 are the Section VIII preliminaries, 14–20 the Section X skills (#274: cited by item)
    expect(meta('undersail').standard).toBe('Afloat skills, items 1–2, 4 and 14–20')
    expect(meta('undersail').summary).not.toMatch(/reef/i)
  })

  it('summaries mention the lessons the issue found missing', () => {
    expect(meta('regs').summary).toMatch(/speed limits/i)
    expect(meta('weather').summary).toMatch(/fog/i)
    expect(meta('sailing').summary).toMatch(/by the lee/i)
    expect(meta('knots').summary).toMatch(/cleat/i)
  })
})
