import { describe, expect, it } from 'vitest'
import { makeDevice, measure, simulate, terminals } from '../../src/engine'
import { reviewRules } from '../../src/engine/rules/season'
import { appendWire, validateProject } from '../../src/features/simulators/benchModel'
import { legacyPdpRobot } from '../../src/engine/legacyProject'

describe('original CTRE PDP', () => {
  it('exposes all channels and discovers the powered legacy robot with its end jumper installed', () => {
    const project = legacyPdpRobot()
    const result = simulate(project)
    expect(
      terminals(
        project.devices.find((device) => device.kind === 'pdp')!,
        'rio2',
      ),
    ).toHaveLength(42)
    expect(validateProject(JSON.parse(JSON.stringify(project)))).toEqual(project)
    expect(result.states.pdp).toMatchObject({ powered: true, discovered: true, bus: 1 })
    expect(result.states.controller.powered).toBe(true)
    expect(result.branches).toHaveLength(18)
    expect(result.branches[4]).toMatchObject({
      physicalChannel: 4,
      maxRatingA: 30,
      tripWindowSeconds: null,
    })
    expect(result.branches[12]).toMatchObject({
      physicalChannel: 12,
      maxRatingA: 40,
      tripWindowSeconds: null,
    })
    expect(result.branches[16]).toMatchObject({
      physicalChannel: 'roboRIO',
      ratingA: 10,
      fixedProtection: true,
    })
    expect(result.buses[0].ohms).toBeCloseTo(60, 1)
    const checks = reviewRules(project, 2026)
    expect(checks.find((check) => check.rule.includes('R609 · main architecture'))?.state).toBe(
      'Matches documented scope',
    )
    expect(checks.find((check) => check.rule.includes('R615'))?.state).toBe('Matches documented scope')
    project.devices.find((device) => device.kind === 'pdp')!.terminateCAN = false
    expect(
      measure(
        { ...project, energized: false },
        'resistance',
        'controller:can1-high',
        'controller:can1-low',
      ).value,
    ).toBeCloseTo(120, 6)
  })

  it('measures both VRM/PCM loads through one fuse and preserves the independent roboRIO pair', () => {
    const p = legacyPdpRobot()
    p.devices.push(makeDevice('radio', 'aux1', 0, 0), makeDevice('vision', 'aux2', 0, 0))
    const project = [18, 19].reduce((current, channel, index) => {
      const load = `aux${index + 1}`
      return appendWire(
        appendWire(current, `pdp:out${channel}`, `${load}:pos`),
        `pdp:return${channel}`,
        `${load}:neg`,
      )
    }, p)
    let result = simulate(project)
    expect(result.states.aux1.powered && result.states.aux2.powered).toBe(true)
    expect(result.branches[17].currentA).toBeCloseTo(
      result.loadReadings.aux1.currentA + result.loadReadings.aux2.currentA,
      6,
    )
    result = simulate({
      ...project,
      devices: project.devices.map((device) =>
        device.kind === 'pdp'
          ? { ...device, branchProtection: { 18: { ratingA: 3, open: true } } }
          : device,
      ),
    })
    expect(result.branches[17]).toMatchObject({ ratingA: 20, currentA: 0, open: true })
    expect(result.states.aux1.powered || result.states.aux2.powered).toBe(false)
    expect(result.states.controller.powered).toBe(true)
  })
})
