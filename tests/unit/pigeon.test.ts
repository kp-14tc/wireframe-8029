import { describe, expect, it } from 'vitest'
import { makeDevice, makeProject, simulate } from '../../src/engine'
import { documentProject } from '../../src/features/applied/exports'
import { bounds } from '../../src/features/applied/layoutModel'
import { appendWire, deviceKinds, validateProject } from '../../src/features/simulators/benchModel'
import type { Project } from '../../src/types/contracts'

function fixture(): Project {
  const base = makeProject()
  let project: Project = {
    ...base,
    devices: [...base.devices, { ...makeDevice('pigeon2', 'imu', 0, 0), canId: 2 }],
    wires: base.wires.filter((edge) => !edge.id.startsWith('talon-pdh-')),
  }
  for (const [a, b] of [
    ['pdh:out4', 'imu:pos'],
    ['imu:neg', 'pdh:return4'],
    ['talon:can1-high', 'imu:can1-high'],
    ['talon:can1-low', 'imu:can1-low'],
    ['imu:can1-high', 'pdh:can1-high'],
    ['imu:can1-low', 'pdh:can1-low'],
  ])
    project = appendWire(project, a, b)
  return project
}

describe('auxiliary Pigeon 2.0 IMU', () => {
  it('uses the same terminal workbench routes for addition, saved projects, drawing and export', () => {
    const project = fixture()
    expect(deviceKinds).toContainEqual(expect.objectContaining({ kind: 'pigeon2', group: 'Network' }))
    expect(validateProject(JSON.parse(JSON.stringify(project)))).toEqual(project)
    expect(project.wires.find((edge) => edge.b === 'imu:pos')?.awg).toBe(22)
    expect(bounds('pigeon2', { x: 10, y: 20, angle: 0 })).toMatchObject({ w: 44.958, h: 44.958 })
    expect(documentProject(project)).toContain('"Pigeon 2.0","imu","pigeon2","2","S0","true"')
  })

  it('follows power and bus paths and keeps its identity distinct from the Talon with the same ID', () => {
    const project = fixture()
    const result = simulate(project)
    expect(result.states.imu).toMatchObject({ powered: true, discovered: true, bus: 1 })
    expect(result.states.talon.discovered).toBe(true)
    expect(result.loadReadings.imu.currentA).toBeCloseTo(0.04, 3)
    const openReturn = simulate({
      ...project,
      wires: project.wires.filter((edge) => edge.a !== 'imu:neg'),
    })
    expect(openReturn.states.imu).toMatchObject({ powered: false, discovered: false, bus: 1 })
    expect(openReturn.states.talon.discovered).toBe(true)
    const openCan = simulate({
      ...project,
      wires: project.wires.filter((edge) => edge.b !== 'imu:can1-low'),
    })
    expect(openCan.states.imu).toMatchObject({ powered: true, discovered: false, bus: null })
  })
})
