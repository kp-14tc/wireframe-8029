import { describe, expect, it } from 'vitest'
import { motorPoint, motors } from './motorModel'

describe('linear motor operating point', () => {
  for (const [profile, motor] of Object.entries(motors)) {
    it(`recovers nominal no-load and locked-rotor values for ${profile}`, () => {
      const free = motorPoint(motor, 12, 1, 0, 500)
      const locked = motorPoint(motor, 12, 1, motor.stallNm + 0.1, 500)
      expect(free.speed).toBeCloseTo(motor.rpm, 4)
      expect(free.current).toBeCloseTo(motor.noLoadA, 4)
      expect(free.torque).toBe(0)
      expect(locked.speed).toBe(0)
      expect(locked.current).toBeCloseTo(motor.stallA, 4)
      expect(locked.torque).toBeCloseTo(motor.stallNm, 4)
    })
  }

  it.each([
    ['neo11', 5676, 1.8, 105, 2.6],
    ['neo550', 11000, 1.4, 100, 0.97],
  ] as const)(
    'matches the REV standalone motor specifications for %s',
    (key, rpm, freeA, lockedA, lockedNm) => {
      const motor = motors[key]
      expect(motor.label).toContain('SPARK MAX')
      const free = motorPoint(motor, 12, 1, 0, 400)
      expect(free.speed).toBeCloseTo(rpm, 4)
      expect(free.current).toBeCloseTo(freeA, 4)
      const stalled = motorPoint(motor, 12, 1, 10, 400)
      expect(stalled.current).toBeCloseTo(lockedA, 4)
      expect(stalled.torque).toBeCloseTo(lockedNm, 4)
    },
  )

  it('separates winding current and source current under partial duty', () => {
    const point = motorPoint(motors.neo, 12, 0.5, 0.3, 60)
    expect(point.speed).toBeGreaterThan(0)
    expect(point.supply).toBeCloseTo(point.current * 0.5)
    expect(point.heat).toBeGreaterThan(0)
  })

  it('delivers limited torque and lower supply current without fictitious shaft motion', () => {
    const point = motorPoint(motors.neo, 12, 1, 2, 25)
    expect(point.stalled).toBe(true)
    expect(point.speed).toBe(0)
    expect(point.current).toBe(25)
    expect(point.supply).toBeLessThan(point.current)
  })
})
