import { corners } from '../../hardware/mk5iLayout'
import { readStored } from '../../app/storage'
import { makeDevice } from '../../engine/model'
import type { Wire } from '../../types/contracts'
import { makeReferenceBench, validateProject } from './benchModel'
import { makeMk5i } from './swerveModule'

export function makeMk5iRobot() {
  return starter(false)
}

// Reserve vertical channels between the two columns of electronics and
// outside them. Only the canvas uses these coordinates, not the panel plan.
function starter(previousLayout: boolean) {
  const right = previousLayout ? 740 : 848
  const leftModule = previousLayout ? 0 : -60
  const rightModule = previousLayout ? 1012 : 1207
  const project = makeReferenceBench()
  project.name = 'SDS MK5i · four-module swerve robot'
  const positions: Record<string, [number, number]> = {
    battery: [440, 100],
    breaker: [440, previousLayout ? 300 : 344],
    controller: [440, 590],
    pdh: [right, previousLayout ? 230 : 252],
  }
  project.devices = project.devices.filter((d) => Object.hasOwn(positions, d.id))
  for (const d of project.devices) [d.x, d.y] = positions[d.id]
  const pdh = project.devices.find((d) => d.id === 'pdh')!
  pdh.branchBank = 'all'
  const protection: NonNullable<typeof pdh.branchProtection> = {}
  pdh.branchProtection = protection
  // Retain the main breaker circuit and the controller's dedicated branch.
  project.wires = project.wires.filter((w) =>
    [w.a, w.b].every((pin) => Object.hasOwn(positions, pin.split(':')[0])),
  )
  const wire = (id: string, a: string, b: string, awg: number, lengthM: number): Wire => ({
    id,
    a,
    b,
    awg,
    lengthM,
    extraOhms: 0,
  })
  function supply(id: string, channel: number, awg: number, ratingA: number) {
    protection[channel] = { ratingA }
    project.wires.push(
      wire(id + '-feed', 'pdh:out' + channel, id + ':pos', awg, 0.7),
      wire(id + '-return', id + ':neg', 'pdh:return' + channel, awg, 0.7),
    )
  }

  project.devices.push(makeDevice('radio', 'radio', right, 1020), {
    ...makeDevice('pigeon2', 'imu', 440, previousLayout ? 840 : 870),
    canId: 20,
  })
  supply('radio', 22, 18, 10)
  supply('imu', 23, 22, 5)

  const trunks: string[][] = [['pdh'], ['imu']]
  // Channel keys 2–21 correspond to printed PDH channels 0–19.
  for (const [key, corner, x, y, bus, channel] of [
    ['fl', 'Front left', leftModule, 0, 0, 12],
    ['fr', 'Front right', rightModule, 0, 1, 2],
    ['rl', 'Rear left', leftModule, 1012, 0, 15],
    ['rr', 'Rear right', rightModule, 1012, 1, 5],
  ] as const) {
    const members = makeMk5i(project, 'mk5i-' + key, x, y, key)
    for (const [i, device] of members.entries()) {
      const role = device.mk5i!.role
      device.name =
        corner +
        ' · ' +
        { drive: 'Drive Kraken X60', steer: 'Steer Kraken X60', encoder: 'CANcoder' }[role]
      if (role !== 'encoder') device.loadA = role === 'drive' ? 6 : 2
      project.devices.push(device)
      supply(device.id, channel + i, role === 'encoder' ? 22 : 12, role === 'encoder' ? 5 : 40)
      trunks[bus].push(device.id)
    }
  }
  trunks.forEach((chain, index) => {
    const bus = index + 1
    const end = makeDevice('terminator', 'end-' + bus, index === 0 ? 440 : right, 1210)
    end.name = (index === 0 ? 'Left' : 'Right') + ' CAN terminator'
    project.devices.push(end)
    let from = 'controller:can' + bus
    for (const id of [...chain, end.id]) {
      const to = id + ':can1'
      for (const signal of ['high', 'low'])
        project.wires.push(
          wire('bus' + bus + '-' + id + '-' + signal, from + '-' + signal, to + '-' + signal, 22, 0.35),
        )
      from = project.devices.find((d) => d.id === id)?.kind === 'cancoder' ? id + ':can-thru' : to
    }
  })
  project.devices.push(makeDevice('rsl', 'rsl', right, previousLayout ? 770 : 42))
  project.wires.push(
    wire('radio-ethernet', 'controller:ethernet', 'radio:aux1', 24, 0.65),
    wire('signal-light-harness', 'controller:rsl', 'rsl:rsl', 22, 0.55),
  )
  return project
}

export const workbenchPresetKey = 'workbench-mk5i-default'
export function generalWorkbenchDraft() {
  const draft = validateProject(readStored('workbench-draft', null))
  if (!draft) return makeMk5iRobot()
  // Upgrade only an untouched copy of the old starter on first opening this release.
  if (
    !readStored(workbenchPresetKey, false) &&
    draft.name === 'Reference robot' &&
    JSON.stringify(draft) === JSON.stringify(validateProject(makeReferenceBench()))
  )
    return makeMk5iRobot()
  // Refresh only complete, untouched copies of a prior starter. Custom
  // placements, imported bends and edited electrical properties win.
  if (draft.name === 'SDS MK5i · four-module swerve robot') {
    const next = starter(true)
    const matches = (candidate: typeof next) =>
      JSON.stringify(draft) === JSON.stringify(validateProject(candidate))
    if (matches(next)) return makeMk5iRobot()
    if (draft.wires.some((w) => w.a.includes(':can-thru-') || w.b.includes(':can-thru-'))) return draft
    const oldWires = next.wires.map((w) => ({ ...w, a: w.a.replace(':can-thru-', ':can1-') }))
    if (draft.devices.some((d) => d.id === 'rsl'))
      return matches({ ...next, wires: oldWires }) || matches({ ...makeMk5iRobot(), wires: oldWires })
        ? makeMk5iRobot()
        : draft
    const prior = {
      ...next,
      devices: next.devices
        .filter((d) => d.id !== 'rsl')
        .map((d) => (d.mk5i?.corner ? { ...d, rotation: corners[d.mk5i.corner].angle } : d)),
      wires: oldWires.filter((w) => w.id !== 'radio-ethernet' && w.id !== 'signal-light-harness'),
    }
    if (matches(prior)) return makeMk5iRobot()
    const oldPositions: Record<string, number[]> = {
      battery: [525, 25],
      breaker: [525, 225],
      controller: [525, 445],
      pdh: [815, 70],
      radio: [815, 800],
      imu: [525, 680],
      'end-1': [120, 870],
      'end-2': [1245, 870],
    }
    const previous = {
      ...prior,
      devices: prior.devices.map((d) => {
        if (!d.mk5i) {
          const [x, y] = oldPositions[d.id]
          return { ...d, x, y }
        }
        const { role, id, corner } = d.mk5i
        const [dx, dy] = { drive: [0, 0], steer: [250, 0], encoder: [125, 205] }[role]
        return {
          ...d,
          rotation: undefined,
          mk5i: { id, role },
          x: (corner!.endsWith('r') ? 1140 : 0) + dx,
          y: (corner!.startsWith('r') ? 490 : 35) + dy,
        }
      }),
    }
    if (matches(previous)) return makeMk5iRobot()
  }
  return draft
}
