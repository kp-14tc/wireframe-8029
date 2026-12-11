import { describe, expect, it } from 'vitest'
import { conductorOhms, makeDevice, makeProject, measure, simulate, terminals } from '../../src/engine'
import type { ElectricalProject } from '../../src/engine'
import type { Wire } from '../../src/types/contracts'
import { atoTripWindow } from '../../src/engine/power'

function wire(id: string, a: string, b: string, extraOhms = 0): Wire {
  return { id, a, b, awg: 22, lengthM: 0, extraOhms }
}

const codes = (project: ElectricalProject) => simulate(project).findings.map((finding) => finding.code)

function remove(project: ElectricalProject, id: string) {
  project.wires = project.wires.filter((edge) => edge.id !== id)
}

function addCANPair(project: ElectricalProject, name: string, a: string, b: string) {
  for (const signal of ['high', 'low'])
    project.wires.push(wire(`${name}-${signal}`, `${a}-${signal}`, `${b}-${signal}`))
}

describe('power distribution', () => {
  it('powers and discovers the intact reference devices on each architecture', () => {
    for (const architecture of ['systemcore', 'rio2', 'rio1'] as const) {
      const project = makeProject(architecture)
      const result = simulate(project)
      for (const id of ['spark', 'talon', 'pdh']) {
        expect(result.states[id].powered).toBe(true)
        expect(result.states[id].discovered).toBe(true)
      }
      expect(result.states.controller.powered).toBe(true)
      expect(result.currentA).toBeGreaterThan(40)
      expect(result.loadedV).toBeCloseTo(project.batteryV - result.currentA * project.internalOhms, 9)
      expect(result.states.talon.voltage).toBeLessThan(result.loadedV)
      expect(result.buses[0].ohms).toBeCloseTo(60, 1)
      expect(result.buses).toHaveLength(architecture === 'systemcore' ? 5 : 1)
      expect(result.findings.filter((entry) => entry.severity !== 'info')).toHaveLength(0)
    }
  })

  it('starts an empty default project de-energized', () => {
    const project = makeProject(undefined, 'empty')
    expect(project.architecture).toBe('systemcore')
    expect(project.energized).toBe(false)
    expect(simulate(project)).toMatchObject({
      states: {},
      currentA: 0,
      loadedV: 0,
      buses: [],
      findings: [],
    })
  })

  it('solves KCL across parallel branches including both conductor drops and wire heating', () => {
    const project = makeProject(undefined, 'empty')
    project.energized = true
    project.batteryV = 12
    project.internalOhms = 0.2
    project.devices = [
      makeDevice('battery', 'battery', 0, 0),
      { ...makeDevice('spark', 'motor', 0, 0), loadA: 12 },
      { ...makeDevice('spark', 'other', 0, 0), loadA: 6 },
    ]
    project.wires = [
      wire('a+', 'battery:pos', 'motor:pos', 0.1),
      wire('a-', 'battery:neg', 'motor:neg', 0.1),
      wire('b+', 'battery:pos', 'other:pos', 0.15),
      wire('b-', 'battery:neg', 'other:neg', 0.15),
    ]
    const result = simulate(project)
    const equivalentR = 1 / (1 / 1.2 + 1 / 2.3)
    const currentA = 12 / (equivalentR + 0.2)
    const portV = 12 - currentA * 0.2
    const branchA = portV / 1.2
    expect(result.currentA).toBeCloseTo(currentA, 8)
    expect(result.loadReadings.motor.currentA).toBeCloseTo(branchA, 8)
    expect(result.loadReadings.other.currentA).toBeCloseTo(portV / 2.3, 8)
    expect(result.states.motor.voltage).toBeCloseTo(branchA, 8)
    expect(result.wireReadings['a-'].watts).toBeCloseTo(branchA ** 2 * 0.1, 8)
    expect(result.wireReadings['a-'].dropV).toBeCloseTo(branchA * 0.1, 8)
    expect(measure(project, 'voltage', 'motor:neg', 'battery:neg').value).toBeCloseTo(branchA * 0.1, 8)
    expect(measure(project, 'voltage', 'motor:neg', 'motor:pos').value).toBeCloseTo(-branchA, 8)
  })

  it('identifies an open return and stops current in only the affected branch', () => {
    const project = makeProject()
    const beforeA = simulate(project).currentA
    remove(project, 'spark-return')
    const result = simulate(project)
    expect(result.states.spark.powered).toBe(false)
    expect(result.states.spark.discovered).toBe(false)
    expect(result.states.talon.powered).toBe(true)
    expect(result.findings).toContainEqual(
      expect.objectContaining({ code: 'missing-return', device: 'spark' }),
    )
    expect(result.loadReadings.spark.currentA).toBeCloseTo(0, 8)
    expect(result.currentA).toBeLessThan(beforeA)
  })

  it('detects reverse polarity and a direct short with separate findings', () => {
    const reversed = makeProject()
    for (const edge of reversed.wires) {
      if (edge.id === 'spark-feed') edge.b = 'spark:neg'
      if (edge.id === 'spark-return') edge.a = 'spark:pos'
    }
    expect(codes(reversed)).toContain('reversed-polarity')
    expect(codes(reversed)).not.toContain('power-short')
    expect(simulate(reversed).states.spark.voltage).toBeLessThan(0)
    const shorted = makeProject()
    shorted.wires.push(wire('short', 'pdh:pos', 'pdh:neg', 0.001))
    expect(codes(shorted)).toContain('power-short')
    expect(simulate(shorted).currentA).toBeGreaterThan(120)
    expect(simulate(shorted).states.controller.powered).toBe(false)
  })

  it('distinguishes sag at the battery and a high-resistance branch from current limiting', () => {
    const project = makeProject('rio2')
    const healthy = simulate(project)
    project.internalOhms = 0.26
    const sagging = simulate(project)
    expect(sagging.loadedV).toBeLessThan(healthy.loadedV)
    expect(sagging.findings).toContainEqual(
      expect.objectContaining({ code: 'brownout', device: 'controller' }),
    )
    project.internalOhms = 0.012
    const feed = project.wires.find((edge) => edge.id === 'talon-feed')!
    feed.extraOhms = 0.18
    const localDrop = simulate(project)
    expect(localDrop.loadedV).toBeGreaterThan(sagging.loadedV)
    expect(localDrop.states.talon.voltage).toBeLessThan(localDrop.states.spark.voltage!)
    expect(localDrop.wireReadings['talon-feed'].watts).toBeGreaterThan(10)
    const talon = project.devices.find((device) => device.id === 'talon')!
    talon.currentLimitA = 5
    const limited = simulate(project)
    expect(limited.currentA).toBeLessThan(localDrop.currentA)
    expect(limited.states.talon.voltage).toBeGreaterThan(localDrop.states.talon.voltage!)
  })

  it('exposes physical PDH channels and preserves virtual open protection until reset', () => {
    const project = makeProject()
    const pdh = project.devices.find((device) => device.id === 'pdh')!
    pdh.branchBank = 'all'
    expect(terminals(pdh, 'systemcore')).toContainEqual(
      expect.objectContaining({ id: 'out24', label: 'PDH 23 +' }),
    )
    expect(simulate(project).branches).toHaveLength(24)
    pdh.branchProtection = { 2: { ratingA: 5 } }
    expect(codes(project)).toContain('branch-overload')
    expect(simulate(project).states.spark.powered).toBe(true)
    pdh.branchProtection[2] = { ratingA: 5, open: true }
    expect(simulate(project).branches.find((branch) => branch.channel === 2)).toMatchObject({
      physicalChannel: 0,
      open: true,
      currentA: 0,
    })
    expect(simulate(project).states.spark.powered).toBe(false)
    expect(simulate(project).states.talon.powered).toBe(true)
  })

  it('increases conductor resistance with length, AWG number and added contact resistance', () => {
    const short = { ...wire('w', 'a', 'b'), awg: 12, lengthM: 1 }
    expect(conductorOhms({ ...short, lengthM: 2 })).toBeCloseTo(conductorOhms(short) * 2, 9)
    expect(conductorOhms({ ...short, awg: 22 })).toBeGreaterThan(conductorOhms(short))
    expect(conductorOhms({ ...short, extraOhms: 0.2 })).toBeCloseTo(conductorOhms(short) + 0.2, 9)
  })

  it('interpolates the documented ATO time points without extrapolating or opening a branch instantly', () => {
    expect(atoTripWindow(54, 40)).toEqual({ minimum: 30, typical: 70, maximum: 1800 })
    expect(atoTripWindow(80, 40)?.typical).toBeCloseTo(18, 9)
    expect(atoTripWindow(64, 40)?.typical).toBeLessThan(70)
    expect(atoTripWindow(39, 40)).toBeNull()
    expect(atoTripWindow(90, 40)).toBeNull()
    const project = makeProject()
    project.devices.find((device) => device.id === 'pdh')!.branchProtection = { 2: { ratingA: 10 } }
    const branch = simulate(project).branches.find((entry) => entry.channel === 2)!
    expect(branch.open).toBe(false)
    expect(branch.tripWindowSeconds?.typical).toBeGreaterThan(18)
  })
})

describe('CAN topology and meter', () => {
  it('finds each probe location’s termination after a conductor break', () => {
    const project = makeProject()
    project.energized = false
    remove(project, 'spark-talon-low')
    expect(simulate(project).buses[0].devices).toEqual(['spark'])
    expect(
      measure(project, 'resistance', 'controller:can1-high', 'controller:can1-low').value,
    ).toBeCloseTo(120, 6)
    expect(
      measure(project, 'resistance', 'terminator:can1-high', 'terminator:can1-low').value,
    ).toBeCloseTo(120, 6)
    expect(codes(project)).toContain('can-open')
    const restored = makeProject()
    restored.energized = false
    expect(measure(restored, 'resistance', 'talon:can1-high', 'talon:can1-low').value).toBeCloseTo(60, 1)
  })

  it('does not merge addresses from different manufacturers or different buses', () => {
    const project = makeProject()
    project.devices.find((device) => device.id === 'talon')!.canId = 1
    const duplicate = { ...makeDevice('spark', 'duplicate', 0, 0), canId: 1 }
    project.devices.push(duplicate)
    project.wires.push(
      wire('duplicate-pos', 'pdh:out4', 'duplicate:pos'),
      wire('duplicate-neg', 'pdh:return4', 'duplicate:neg'),
    )
    expect(simulate(project).states.talon.discovered).toBe(true)
    addCANPair(project, 'second', 'controller:can2', 'duplicate:can1')
    expect(simulate(project).states.duplicate).toMatchObject({ bus: 2, discovered: true })
    expect(codes(project)).not.toContain('can-id-conflict')
    remove(project, 'second-high')
    remove(project, 'second-low')
    addCANPair(project, 'second', 'talon:can1', 'duplicate:can1')
    const result = simulate(project)
    expect(result.findings.map((finding) => finding.code)).toContain('can-id-conflict')
    expect(result.states.spark.discovered).toBe(false)
    expect(result.states.duplicate.discovered).toBe(false)
    expect(result.states.talon.discovered).toBe(true)
  })

  it('reduces CAN resistance and blocks discovery when High and Low are shorted', () => {
    const project = makeProject()
    project.wires.push(wire('can-short', 'talon:can1-high', 'talon:can1-low', 0.001))
    const result = simulate(project)
    expect(result.buses[0].ohms).toBeLessThan(0.15)
    expect(result.busReadings[1].health).toBe('offline')
    expect(result.states.spark.discovered).toBe(false)
    expect(result.states.spark.powered).toBe(true)
    expect(codes(project)).toContain('can-short')
  })

  it('identifies bridged controller interfaces and mismatched CAN pairs', () => {
    const project = makeProject()
    project.wires.push(wire('bridge', 'controller:can1-high', 'controller:can2-high'))
    expect(codes(project)).toContain('can-bridged-buses')
    expect(simulate(project).states.spark.discovered).toBe(false)
    remove(project, 'bridge')
    project.wires.find((edge) => edge.id === 'controller-spark-high')!.a = 'controller:can2-high'
    expect(codes(project)).toContain('can-bus-mismatch')
    expect(simulate(project).states.spark.bus).toBeNull()
  })

  it('treats adjustable PDH termination as passive and tracks estimated frame demand', () => {
    const project = makeProject()
    const pdh = project.devices.find((device) => device.id === 'pdh')!
    pdh.terminateCAN = true
    const result = simulate(project)
    expect(result.busReadings[1]).toMatchObject({ terminationCount: 3, health: 'degraded' })
    expect(result.buses[0].ohms).toBeCloseTo(40, 0)
    const spark = project.devices.find((device) => device.id === 'spark')!
    spark.messageRateHz = 2500
    expect(simulate(project).busReadings[1].utilization).toBeGreaterThan(
      result.busReadings[1].utilization,
    )
  })

  it('rejects powered resistance and continuity and models open passive circuits when off', () => {
    const project = makeProject()
    expect(measure(project, 'resistance', 'pdh:can1-high', 'pdh:can1-low')).toMatchObject({
      value: null,
      note: expect.stringMatching(/de-energize/i),
    })
    expect(measure(project, 'continuity', 'battery:pos', 'pdh:pos').value).toBeNull()
    project.energized = false
    expect(measure(project, 'continuity', 'battery:pos', 'pdh:pos').value).toBeLessThan(0.01)
    project.devices.find((device) => device.id === 'breaker')!.breakerOpen = true
    expect(measure(project, 'continuity', 'battery:pos', 'pdh:pos')).toMatchObject({
      value: null,
      note: expect.stringMatching(/open circuit/i),
    })
    expect(measure(project, 'voltage', 'battery:pos', 'battery:neg').value).toBe(0)
  })
})
