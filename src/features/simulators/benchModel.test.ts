import { describe, expect, it } from 'vitest'
import { makeDevice, makeProject, measure, simulate } from '../../engine'
import { appendWire, makeReferenceBench, switchArchitecture, validateProject } from './benchModel'
import { captureObservation, causes, createCase, gradeCase } from './scenarios'
import type { Cause } from './scenarios'

describe('workbench project import', () => {
  it('accepts a serialized reference robot', () => {
    const reference = makeProject()
    expect(validateProject(JSON.parse(JSON.stringify(reference)))).toEqual(reference)
  })

  it('rejects malformed extension properties and reserved IDs', () => {
    const reference = makeProject()
    for (const patch of [
      { id: '__proto__' },
      { id: 'constructor' },
      { branchBank: {} },
      { branchProtection: '40' },
      { currentLimitA: '25' },
      { messageRateHz: -100 },
    ]) {
      const malformed = {
        ...reference,
        devices: reference.devices.map((device, index) => (index ? device : { ...device, ...patch })),
      }
      expect(validateProject(malformed)).toBeNull()
    }
  })

  it('uses device kind when suggesting a main conductor gauge and preserves a renamed controller', () => {
    const empty = makeProject('rio2', 'empty')
    const devices = [
      makeDevice('battery', 'battery-123', 0, 0),
      makeDevice('breaker', 'breaker-123', 100, 0),
      { ...makeDevice('controller', 'controller-123', 150, 0), name: 'Drive controller' },
    ]
    const wired = appendWire({ ...empty, devices }, 'battery-123:pos', 'breaker-123:in')
    expect(wired.wires[0].awg).toBe(6)
    expect(switchArchitecture(wired, 'systemcore').devices.at(-1)?.name).toBe('Drive controller')
    expect(
      switchArchitecture(makeProject('rio2'), 'systemcore').devices.find(
        (device) => device.kind === 'controller',
      )?.name,
    ).toBe('Limelight Systemcore')
  })

  it('rejects references to absent terminals and duplicate wiring', () => {
    const reference = makeProject()
    const wire = reference.wires[0]
    expect(
      validateProject({ ...reference, wires: [...reference.wires, { ...wire, id: 'duplicate' }] }),
    ).toBeNull()
    expect(
      validateProject({
        ...reference,
        wires: [...reference.wires, { ...wire, id: 'phantom', a: 'battery:can1-low' }],
      }),
    ).toBeNull()
    expect(appendWire(reference, wire.b, wire.a)).toBe(reference)
  })
})

describe('seeded troubleshooting', () => {
  it.each(Object.keys(causes) as Cause[])('creates an observable and repairable %s case', (cause) => {
    const caseData = createCase(cause, 8029)
    expect(caseData.initial).toEqual(createCase(cause, 8029).initial)
    expect(caseData.verify(caseData.initial)).toBe(false)
    const repaired =
      cause === 'identity'
        ? {
            ...caseData.initial,
            devices: caseData.initial.devices.map((device) =>
              device.id === 'spark-spare' ? { ...device, canId: 3 } : device,
            ),
          }
        : cause === 'impact'
          ? {
              ...caseData.initial,
              wires: caseData.initial.wires.map((wire) => ({ ...wire, id: `replacement-${wire.id}` })),
            }
          : makeReferenceBench()
    expect(caseData.verify(repaired)).toBe(true)
    const faulty = caseData.underImpact?.(caseData.initial) ?? caseData.initial
    expect(simulate(faulty)).not.toEqual(simulate(repaired))
  })

  it('grades circuit repair and evidence independently', () => {
    const caseData = createCase('breaker', 8029)
    const evidence = {
      mode: 'continuity' as const,
      red: 'breaker:in',
      black: 'breaker:out',
      value: null,
      unit: 'Ω',
      note: 'Open',
    }
    expect(gradeCase(caseData, caseData.initial, 'breaker', [evidence], 'isolate')).toMatchObject({
      repaired: false,
      passed: false,
    })
    expect(gradeCase(caseData, makeProject(), 'breaker', [], 'isolate')).toMatchObject({
      repaired: true,
      evidence: false,
      passed: false,
    })
    expect(gradeCase(caseData, makeProject(), 'breaker', [evidence], 'isolate').passed).toBe(true)
  })
})

describe('case-specific evidence', () => {
  it('captures a same-family CAN conflict instead of inferring an ID conflict across vendors', () => {
    const data = createCase('identity', 8029)
    const snapshot = captureObservation(data.initial, 'rest')
    expect(data.reviewEvidence?.([], [snapshot])).toBe(true)
    expect(snapshot.devices.spark).toMatchObject({ powered: true, discovered: false, bus: 1 })
    expect(snapshot.devices.talon.discovered).toBe(true)
  })

  it('requires both energized-rest and energized-jolt observations for the damaged segment', () => {
    const data = createCase('impact', 8029)
    const atRest = captureObservation(data.initial, 'rest')
    const impacted = captureObservation(data.underImpact!(data.initial), 'impact')
    expect(data.reviewEvidence?.([], [atRest])).toBe(false)
    expect(data.reviewEvidence?.([], [impacted])).toBe(false)
    expect(data.reviewEvidence?.([], [atRest, impacted])).toBe(true)
  })

  it('detects both a power and a communication fault from different probe pairs', () => {
    const data = createCase('multiple', 8029)
    const missing = data.initial.devices.find(
      (device) =>
        (device.kind === 'spark' || device.kind === 'talon') &&
        !simulate(data.initial).states[device.id]?.powered,
    )!
    const voltage = { mode: 'voltage' as const, red: `${missing.id}:pos`, black: `${missing.id}:neg` }
    const resistance = {
      mode: 'resistance' as const,
      red: 'controller:can1-high',
      black: 'controller:can1-low',
    }
    const first = { ...voltage, ...measure(data.initial, voltage.mode, voltage.red, voltage.black) }
    const second = {
      ...resistance,
      ...measure(
        { ...data.initial, energized: false },
        resistance.mode,
        resistance.red,
        resistance.black,
      ),
    }
    expect(data.reviewEvidence?.([first], [])).toBe(false)
    expect(data.reviewEvidence?.([second], [])).toBe(false)
    expect(data.reviewEvidence?.([first, second], [])).toBe(true)
  })
})
