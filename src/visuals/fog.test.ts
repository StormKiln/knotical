import { describe, expect, it } from 'vitest'
import {
  ADVECTION_DEW_POINT,
  NIGHT_DEW_POINT,
  NIGHT_HOURS,
  SUNRISE,
  advectedTemp,
  advectionStatus,
  clock,
  fogBankStart,
  fogDensity,
  fogForms,
  humidity,
  landTemp,
  radiationFog,
  radiationStatus,
  saturated,
  saturation,
  waterTemp,
} from './fog'

const calmClear = { wind: 0, sky: 'clear' } as const

describe('the temperature-vs-dew-point model (#215)', () => {
  it('warm air can hold more water vapour than cold air', () => {
    for (let t = -10; t < 35; t += 5) expect(saturation(t + 5)).toBeGreaterThan(saturation(t))
    expect(saturation(20) / saturation(10)).toBeGreaterThan(1.8)
  })

  it('air at its dew point is saturated (100% humidity), and fog needs the air at or below it', () => {
    expect(humidity(12, 12)).toBeCloseTo(1)
    expect(humidity(20, 12)).toBeLessThan(0.65)
    expect(saturated(12, 12)).toBe(true)
    expect(saturated(13, 12)).toBe(false)
    expect(fogDensity(13, 12)).toBe(0)
    expect(fogDensity(11, 12)).toBe(1)
  })
})

describe('radiation fog', () => {
  it('forms on a clear, calm night once the ground has chilled the air to its dew point, before sunrise', () => {
    const h = fogForms(calmClear)!
    expect(h).toBeGreaterThan(4)
    expect(h).toBeLessThan(SUNRISE)
    expect(landTemp(h, calmClear)).toBeCloseTo(NIGHT_DEW_POINT)
    expect(radiationFog(h - 0.5, calmClear).land).toBe(0)
    expect(radiationFog(SUNRISE, calmClear).land).toBeGreaterThan(0.8)
  })

  it('does not form under cloud, or when the wind mixes the air', () => {
    expect(fogForms({ wind: 0, sky: 'cloudy' })).toBeNull()
    for (const wind of [7, 10, 15]) expect(fogForms({ wind, sky: 'clear' }), `${wind} kn`).toBeNull()
    expect(fogForms({ wind: 3, sky: 'clear' })).not.toBeNull()
    for (let h = 0; h <= NIGHT_HOURS; h += 0.5) {
      expect(radiationFog(h, { wind: 12, sky: 'clear' })).toEqual({ land: 0, water: 0 })
      expect(radiationFog(h, { wind: 0, sky: 'cloudy' })).toEqual({ land: 0, water: 0 })
    }
    expect(radiationStatus(4, { wind: 0, sky: 'cloudy' })).toMatch(/blanket/)
    expect(radiationStatus(8, { wind: 12, sky: 'clear' })).toMatch(/wind stirs/)
  })

  it('burns off the land after sunrise but lingers over the cold water', () => {
    const later = SUNRISE + 1.5
    const f = radiationFog(later, calmClear)
    expect(f.land).toBe(0)
    expect(f.water).toBeGreaterThan(0)
    expect(waterTemp(later, calmClear)).toBeLessThan(landTemp(later, calmClear))
    expect(radiationStatus(later, calmClear)).toMatch(/lingers on the water/)
    expect(radiationFog(NIGHT_HOURS, calmClear)).toEqual({ land: 0, water: 0 })
  })

  it('labels the clock from 20:00 to 09:00', () => {
    expect(clock(0)).toBe('20:00')
    expect(clock(6.5)).toBe('02:30')
    expect(clock(SUNRISE)).toBe('06:00')
    expect(clock(NIGHT_HOURS)).toBe('09:00')
  })
})

describe('advection fog', () => {
  it('forms only where warm, moist air crosses water colder than its dew point, and only with wind', () => {
    expect(fogBankStart(8, 10)).not.toBeNull()
    expect(fogBankStart(ADVECTION_DEW_POINT + 2, 10)).toBeNull()
    expect(fogBankStart(8, 0)).toBeNull()
    const start = fogBankStart(8, 10)!
    expect(advectedTemp(start, 8)).toBeCloseTo(ADVECTION_DEW_POINT)
    expect(advectedTemp(start - 0.5, 8)).toBeGreaterThan(ADVECTION_DEW_POINT)
    expect(advectedTemp(start + 0.5, 8)).toBeLessThan(ADVECTION_DEW_POINT)
  })

  it('starts closer to shore over colder water', () => {
    expect(fogBankStart(4, 10)!).toBeLessThan(fogBankStart(12, 10)!)
  })

  it('explains each case', () => {
    expect(advectionStatus(8, 0)).toMatch(/no wind/)
    expect(advectionStatus(18, 10)).toMatch(/not to its dew point/)
    expect(advectionStatus(8, 10)).toMatch(/fog bank forms/)
  })
})
