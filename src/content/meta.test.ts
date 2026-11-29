import { describe, expect, it } from 'vitest'
import { meta } from './meta'
import { sectionById } from './index'

describe('section meta', () => {
  it('Under sail opens with the preliminaries and cites Section VIII as well as X', () => {
    expect(sectionById('undersail')!.lessons.map(l => l.id)).toEqual(['prelims', 'sails', 'cob'])
    expect(meta('undersail').standard).toMatch(/VIII/)
    expect(meta('undersail').standard).toMatch(/\bX\b/)
    expect(meta('undersail').summary).not.toMatch(/reef/i)
  })

  it('summaries mention the lessons the issue found missing', () => {
    expect(meta('regs').summary).toMatch(/speed limits/i)
    expect(meta('weather').summary).toMatch(/fog/i)
    expect(meta('sailing').summary).toMatch(/by the lee/i)
    expect(meta('knots').summary).toMatch(/cleat/i)
  })
})
