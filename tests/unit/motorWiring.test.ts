import { expect, it } from 'vitest'
import { makeDevice, measure, simulate, terminals } from '../../src/engine'
import {
  appendWire,
  makeReferenceBench,
  validateProject,
} from '../../src/features/simulators/benchModel'
import { makeMk5i, movedPositions } from '../../src/features/simulators/swerveModule'
import type { Project } from '../../src/types/contracts'

it.each(['neo', 'neo550'] as const)(
  'checks %s against a single powered driver and isolates motor wiring from CAN',
  (kind) => {
    const base = makeReferenceBench()
    const motor = makeDevice(kind, 'motor', 50, 50)
    let p: Project = { ...base, devices: [...base.devices, motor] }
    for (const pin of terminals(motor, p.architecture))
      p = appendWire(p, 'motor:' + pin.id, 'spark:' + pin.id)
    const result = simulate(p)
    expect(result.states.motor).toMatchObject({ powered: true, discovered: false, bus: null })
    expect(result.currentA).toBeCloseTo(simulate(base).currentA, 6)
    expect(result.buses).toEqual(simulate(base).buses)
    expect(
      measure({ ...p, energized: false }, 'continuity', 'motor:phase-a', 'spark:phase-a').value,
    ).toBeLessThan(1)
    expect(simulate({ ...p, energized: false }).states.motor.powered).toBe(false)
    expect(validateProject(p)).toEqual(p)
    for (const badEnd of ['spark:phase-b', 'spark:can1-high', 'battery:pos']) {
      const bad = {
        ...p,
        wires: p.wires.map((w) => (w.a === 'motor:phase-a' ? { ...w, b: badEnd } : w)),
      }
      const badResult = simulate(bad)
      expect(badResult.states.motor.powered).toBe(false)
      expect(badResult.findings.map((f) => f.code)).toContain('mixed-signal')
      if (badEnd === 'spark:can1-high') expect(badResult.states.spark.discovered).toBe(false)
    }
    expect(
      simulate({ ...p, wires: p.wires.filter((w) => w.a !== 'motor:encoder') }).findings.map(
        (f) => f.code,
      ),
    ).toContain('neo-harness')
  },
)

it('adds repeated MK5i modules as independent CAN devices and translates a module as one edit', () => {
  const base = makeReferenceBench()
  const first = makeMk5i(base, 'mk5i-one', 50, 75)
  const second = makeMk5i({ ...base, devices: [...base.devices, ...first] }, 'mk5i-two', 450, 75)
  const project = {
    ...base,
    devices: [...base.devices, ...first, ...second, makeDevice('camera', 'cam', 0, 0)],
  }
  expect(first.map((d) => [d.kind, d.mk5i?.role])).toEqual([
    ['talon', 'drive'],
    ['talon', 'steer'],
    ['cancoder', 'encoder'],
  ])
  expect(new Set([...first, ...second].map((d) => d.canId)).size).toBe(6)
  expect(validateProject(project)).toEqual(project)
  const delta = movedPositions(project.devices, first[1].id, { x: first[1].x + 50, y: first[1].y - 20 })
  expect(Object.keys(delta).sort()).toEqual(first.map((d) => d.id).sort())
  for (const d of first) expect(delta[d.id]).toEqual({ x: d.x + 50, y: d.y - 20 })
})
