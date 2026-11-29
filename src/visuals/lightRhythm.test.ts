import { describe, expect, it } from 'vitest'
import { blinkFrames, cyclePeriod, describe as say, family, format, lightDark, LONG_FLASH, nationalForm, parseCharacter, segments, spellOut } from './lightRhythm'

const sum = (xs: { s: number }[]) => xs.reduce((a, x) => a + x.s, 0)
/** count the light spells of one period */
const flashesIn = (t: string) => segments(parseCharacter(t)).filter(s => s.on).length
/** count the dark spells (eclipses) of one period */
const eclipsesIn = (t: string) => segments(parseCharacter(t)).filter(s => !s.on).length

/** Every class on the deck's slides 13–14 (Chart 1, 10.1–10.6), with realistic periods. */
const CHART1 = ['F R', 'Oc W 4s', 'Oc(2) R 8s', 'Oc(2+3) W 15s', 'Iso W 4s', 'Fl G 4s', 'Fl(3) R 10s', 'Fl(2+1) G 6s', 'Fl(2+1) R 10s', 'LFl W 10s', 'Q W', 'Q(3) W 10s', 'IQ G', 'VQ W', 'Q(6)+LFl W 15s', 'VQ(6)+LFl W 10s', 'Q(9) W 15s', 'Mo(A) W 6s', 'Fl(2) W 5s']

describe('parseCharacter', () => {
  it('reads class, groups, colour and period', () => {
    expect(parseCharacter('Oc(2) R 8s')).toEqual({ cls: 'Oc', groups: [2], plusLFl: false, colour: 'R', period: 8 })
    expect(parseCharacter('Fl(2+1) G 6s')).toMatchObject({ cls: 'Fl', groups: [2, 1], colour: 'G', period: 6 })
    expect(parseCharacter('Oc(2+3)')).toMatchObject({ cls: 'Oc', groups: [2, 3] })
    expect(parseCharacter('Q(6)+LFl W 15s')).toMatchObject({ cls: 'Q', groups: [6], plusLFl: true, period: 15 })
    expect(parseCharacter('Mo(A) W 6s')).toMatchObject({ cls: 'Mo', morse: 'A', period: 6 })
    expect(parseCharacter('F R')).toMatchObject({ cls: 'F', colour: 'R' })
    expect(parseCharacter('LFl W 10s')).toMatchObject({ cls: 'LFl', period: 10 })
    expect(parseCharacter('IQ')).toMatchObject({ cls: 'IQ' })
    expect(parseCharacter('F R').period).toBeUndefined()
    expect(parseCharacter('IQ').colour).toBeUndefined()
  })

  it('reads the national forms Canadian charts may print', () => {
    expect(format(parseCharacter('GpFl(3) R 10s'))).toBe('Fl(3) R 10s')
    expect(format(parseCharacter('Occ G 4s'))).toBe('Oc G 4s')
    expect(format(parseCharacter('GpOcc(2) W 8s'))).toBe('Oc(2) W 8s')
    expect(format(parseCharacter('E Int W 6s'))).toBe('Iso W 6s')
    expect(format(parseCharacter('QkFl G'))).toBe('Q G')
    expect(format(parseCharacter('Int Qk Fl R'))).toBe('IQ R')
  })

  it('gives the national form back', () => {
    expect(nationalForm(parseCharacter('Fl(3)'))).toBe('GpFl(3)')
    expect(nationalForm(parseCharacter('Oc'))).toBe('Occ')
    expect(nationalForm(parseCharacter('Oc(2)'))).toBe('GpOcc(2)')
    expect(nationalForm(parseCharacter('Iso'))).toBe('E Int')
    expect(nationalForm(parseCharacter('Q'))).toBe('QkFl')
    expect(nationalForm(parseCharacter('IQ'))).toBe('Int Qk Fl')
    expect(nationalForm(parseCharacter('Fl(2+1)'))).toBeUndefined()
  })

  it('round-trips every Chart 1 example', () => {
    for (const t of CHART1) expect(format(parseCharacter(t))).toBe(t)
  })

  it('rejects nonsense', () => {
    expect(() => parseCharacter('Blink R')).toThrow()
    expect(() => parseCharacter('Fl X 4s')).toThrow()
  })
})

describe('segments', () => {
  it('fill exactly one period', () => {
    for (const t of CHART1) {
      const c = parseCharacter(t)
      expect(sum(segments(c)), t).toBeCloseTo(cyclePeriod(c), 6)
      expect(segments(c).every(s => s.s > 0), t).toBe(true)
    }
  })

  it('alternate light and dark', () => {
    for (const t of CHART1) {
      const segs = segments(parseCharacter(t))
      for (let i = 1; i < segs.length; i++) expect(segs[i].on, t).not.toBe(segs[i - 1].on)
    }
  })

  it('show less light than dark for every flashing and quick class', () => {
    for (const t of ['Fl G 4s', 'Fl(3) R 10s', 'Fl(2+1) G 6s', 'LFl W 10s', 'Q W', 'Q(3) W 10s', 'IQ G', 'VQ W', 'Q(6)+LFl W 15s', 'Q(9) W 15s', 'Mo(A) W 6s']) {
      const { light, dark } = lightDark(parseCharacter(t))
      expect(light, t).toBeLessThan(dark)
      expect(family(parseCharacter(t)), t).toBe('flashing')
    }
  })

  it('show more light than dark for occulting', () => {
    for (const t of ['Oc W 4s', 'Oc(2) R 8s', 'Oc(2+3) W 15s']) {
      const { light, dark } = lightDark(parseCharacter(t))
      expect(light, t).toBeGreaterThan(dark)
      expect(family(parseCharacter(t)), t).toBe('occulting')
    }
  })

  it('show equal light and dark for isophase', () => {
    const { light, dark } = lightDark(parseCharacter('Iso W 4s'))
    expect(light).toBeCloseTo(dark, 9)
    expect(family(parseCharacter('E Int G 6s'))).toBe('isophase')
  })

  it('keep a fixed light on all the time', () => {
    expect(segments(parseCharacter('F R'))).toEqual([{ on: true, s: 1 }])
    expect(family(parseCharacter('F R'))).toBe('fixed')
  })

  it('give a long flash 2 s or more', () => {
    for (const t of ['LFl W 10s', 'Q(6)+LFl W 15s', 'VQ(6)+LFl W 10s']) {
      const segs = segments(parseCharacter(t))
      expect(Math.max(...segs.filter(s => s.on).map(s => s.s)), t).toBeGreaterThanOrEqual(LONG_FLASH)
    }
    // and an ordinary flash is shorter than that
    expect(Math.max(...segments(parseCharacter('Fl G 4s')).filter(s => s.on).map(s => s.s))).toBeLessThan(LONG_FLASH)
  })

  it('count the groups right', () => {
    expect(flashesIn('Fl G 4s')).toBe(1)
    expect(flashesIn('Fl(3) R 10s')).toBe(3)
    expect(flashesIn('Fl(2+1) G 6s')).toBe(3)
    expect(flashesIn('Q(3) W 10s')).toBe(3)
    expect(flashesIn('Q(6)+LFl W 15s')).toBe(7)
    expect(flashesIn('Q(9) W 15s')).toBe(9)
    expect(flashesIn('Mo(A) W 6s')).toBe(2)
    expect(eclipsesIn('Oc W 4s')).toBe(1)
    expect(eclipsesIn('Oc(2) R 8s')).toBe(2)
    expect(eclipsesIn('Oc(2+3) W 15s')).toBe(5)
  })

  it('separate the groups of a composite by more than the gaps inside a group', () => {
    const segs = segments(parseCharacter('Fl(2+1) G 10s'))
    const darks = segs.filter(s => !s.on).map(s => s.s)
    // inside the pair, between the pair and the single, then the long closing eclipse
    expect(darks[0]).toBeLessThan(darks[1])
    expect(darks[1]).toBeLessThan(darks[2])
    const oc = segments(parseCharacter('Oc(2+3) W 15s')).filter(s => s.on).map(s => s.s)
    expect(oc[0]).toBeLessThan(oc[1])
  })

  it('flash quick lights 50–79 times a minute', () => {
    const c = parseCharacter('Q W')
    expect(60 / cyclePeriod(c)).toBeGreaterThanOrEqual(50)
    expect(60 / cyclePeriod(c)).toBeLessThanOrEqual(79)
    const q3 = segments(parseCharacter('Q(3) W 10s'))
    // flash plus the eclipse after it: one quick cycle
    expect(60 / (q3[0].s + q3[1].s)).toBeGreaterThanOrEqual(50)
  })

  it('interrupt an IQ with a dark spell longer than its quick rhythm', () => {
    const segs = segments(parseCharacter('IQ G'))
    expect(segs[segs.length - 1].on).toBe(false)
    expect(segs[segs.length - 1].s).toBeGreaterThan(2)
  })
})

describe('describe', () => {
  it('spells out the rhythm', () => {
    expect(say(parseCharacter('Oc(2) R 8s'))).toBe('Group occulting, group of 2, red, every 8 seconds')
    expect(say(parseCharacter('Fl(2+1) G 6s'))).toBe('Composite group flashing, groups of 2 and 1, green, every 6 seconds')
    expect(say(parseCharacter('Q(6)+LFl W 15s'))).toBe('Group quick, group of 6 then a long flash, white, every 15 seconds')
    expect(say(parseCharacter('Iso W 4s'))).toBe('Isophase, white, every 4 seconds')
    expect(say(parseCharacter('F R'))).toBe('Fixed, red')
    expect(say(parseCharacter('IQ G'))).toBe('Interrupted quick flashing, green')
  })
})

describe('blinkFrames', () => {
  it('run from 0 to 1 in order, bright on light spells', () => {
    for (const t of CHART1) {
      const f = blinkFrames(parseCharacter(t))
      expect(f[0].offset, t).toBe(0)
      expect(f[f.length - 1].offset, t).toBe(1)
      for (let i = 1; i < f.length; i++) expect(f[i].offset, t).toBeGreaterThanOrEqual(f[i - 1].offset)
    }
    expect(blinkFrames(parseCharacter('Fl G 4s'))[0].opacity).toBe(1)
    expect(blinkFrames(parseCharacter('Oc G 4s'))[0].opacity).toBeLessThan(1)
  })
})

describe('spellOut', () => {
  it('lists the spells without naming the class', () => {
    expect(spellOut(parseCharacter('Oc(2) R 8s'))).toBe('Red. Dark 1 s, light 1 s, dark 1 s, light 5 s, then repeats (period 8 s)')
    expect(spellOut(parseCharacter('F G'))).toBe('Green. Light all the time, never dark')
    expect(spellOut(parseCharacter('Q W'))).toBe('White. Light 0.3 s, dark 0.7 s, then repeats (cycle 1 s)')
  })
})
