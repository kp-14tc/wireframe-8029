import { blocksCommissioning } from '../../engine/commissioning'
import { makeDevice, makeProject, simulate } from '../../engine'
import type { ElectricalProject } from '../../engine/model'
import type { DeviceKind, Project, Wire } from '../../types/contracts'

const moduleNames = ['Front left', 'Front right', 'Rear left', 'Rear right']
export const actuators = [
  ...moduleNames.flatMap((name, i) => [
    {
      id: 'drive' + (i + 1),
      name: name + ' drive · Kraken X60',
      kind: 'talon' as DeviceKind,
      bus: 1,
      loadA: 6,
    },
    {
      id: 'steer' + (i + 1),
      name: name + ' steering · SPARK MAX',
      kind: 'spark' as DeviceKind,
      bus: 2,
      loadA: 2,
    },
  ]),
  { id: 'intake', name: 'Intake · SPARK MAX', kind: 'spark' as DeviceKind, bus: 2, loadA: 3 },
  { id: 'elevator', name: 'Elevator · Talon FX', kind: 'talon' as DeviceKind, bus: 1, loadA: 4 },
]
export function competitionProject(faulted = true): ElectricalProject {
  const p = makeProject('systemcore')
  p.name = 'Competition robot · integration assessment'
  p.devices = p.devices.filter((d) => ['controller', 'breaker', 'battery', 'pdh'].includes(d.id))
  p.wires = p.wires.filter((w) =>
    [w.a, w.b].every((a) => p.devices.some((d) => d.id === a.split(':')[0])),
  )
  const pdh = p.devices.find((d) => d.kind === 'pdh')!
  Object.assign(pdh, { branchBank: 'all' })
  const wire = (id: string, a: string, b: string, awg = 22): Wire => ({
    id,
    a,
    b,
    awg,
    lengthM: 0.45,
    extraOhms: 0,
  })
  const trunks: Record<number, { id: string; port: number; through?: boolean }[]> = {
    1: [{ id: 'controller', port: 1 }],
    2: [{ id: 'controller', port: 2 }],
  }
  actuators.forEach((d, i) => {
    const device = makeDevice(d.kind, d.id, 1100 + (i % 2) * 260, 80 + Math.floor(i / 2) * 245)
    p.devices.push({ ...device, name: d.name, loadA: d.loadA, canId: i + 1 })
    p.wires.push(
      wire(d.id + '-power', 'pdh:out' + (i + 2), d.id + ':pos', 12),
      wire(d.id + '-return', d.id + ':neg', 'pdh:return' + (i + 2), 12),
    )
    trunks[d.bus].push({ id: d.id, port: 1 })
  })
  for (let i = 0; i < 4; i++) {
    const id = 'encoder' + (i + 1),
      chan = 12 + i
    p.devices.push({
      ...makeDevice('cancoder', id, 1640, 80 + i * 245),
      name: moduleNames[i] + ' absolute encoder',
      canId: 20 + i,
    })
    p.wires.push(
      wire(id + '-power', 'pdh:out' + chan, id + ':pos', 22),
      wire(id + '-return', id + ':neg', 'pdh:return' + chan, 22),
    )
    trunks[2].push({ id, port: 1, through: true })
  }
  for (const [id, chan] of [
    ['radio', 22],
    ['vision', 23],
  ] as const) {
    p.devices.push(makeDevice(id, id, 520, 550 + (chan - 22) * 185))
    p.wires.push(
      wire(id + '-power', 'pdh:out' + chan, id + ':pos', 18),
      wire(id + '-return', id + ':neg', 'pdh:return' + chan, 18),
    )
  }
  trunks[1].push({ id: 'pdh', port: 1 })
  for (const bus of [1, 2]) {
    const end = makeDevice('terminator', 'end' + bus, 1800, bus * 350)
    end.name = 'S' + (bus - 1) + ' far-end resistor'
    p.devices.push(end)
    trunks[bus].push({ id: end.id, port: 1 })
    trunks[bus].slice(1).forEach((to, index) => {
      const from = trunks[bus][index]
      for (const signal of ['high', 'low'])
        p.wires.push(
          wire(
            's' + bus + '-' + to.id + '-' + signal,
            from.id + (from.through ? ':can-thru' : ':can' + from.port) + '-' + signal,
            to.id + ':can' + to.port + '-' + signal,
          ),
        )
    })
  }
  if (faulted) {
    p.wires = p.wires.filter((w) => w.id !== 'steer2-return' && w.id !== 's1-drive3-low')
    p.devices.find((d) => d.id === 'drive4')!.canId = p.devices.find((d) => d.id === 'drive1')!.canId
  }
  return p
}
export function acceptance(p: Project, simulated = simulate(p)) {
  const present = actuators.every((a) => p.devices.some((d) => d.id === a.id && d.kind === a.kind))
  const pdh = p.devices.find((d) => d.kind === 'pdh')
  function attached(address: string) {
    return p.wires.filter((w) => w.a === address || w.b === address)
  }
  const dedicatedFeeds =
    !!pdh &&
    actuators.every((a) => {
      const address = a.id + ':pos'
      const wires = attached(address)
      if (wires.length !== 1) return false
      const wire = wires[0]
      const remote = wire.a === address ? wire.b : wire.a
      const branch = simulated.branches.find(
        (b) => b.deviceId === pdh.id && remote === pdh.id + ':out' + b.channel,
      )
      return !!branch && !branch.open && attached(remote).length === 1
    })
  const core = p.devices.find((d) => d.kind === 'controller')
  return [
    {
      label: 'Systemcore and all ten motion controllers installed',
      pass: p.architecture === 'systemcore' && !!core && present,
    },
    {
      label: 'Controller and all ten motion branches powered',
      pass:
        !!core &&
        simulated.states[core.id]?.powered === true &&
        actuators.every((a) => simulated.states[a.id]?.powered === true),
    },
    {
      label: 'One dedicated protected positive feed per actuator',
      pass: dedicatedFeeds,
    },
    {
      label: 'Drive and elevator devices discovered on S0, steering and intake on S1',
      pass: actuators.every(
        (a) => simulated.states[a.id]?.discovered && simulated.states[a.id]?.bus === a.bus,
      ),
    },
    {
      label: 'Four absolute encoders discovered on S1 and radio and vision supplies live',
      pass:
        [1, 2, 3, 4].every(
          (i) =>
            p.devices.some((d) => d.id === 'encoder' + i && d.kind === 'cancoder') &&
            simulated.states['encoder' + i]?.discovered &&
            simulated.states['encoder' + i]?.bus === 2,
        ) &&
        ['radio', 'vision'].every(
          (id) => p.devices.some((d) => d.id === id && d.kind === id) && simulated.states[id]?.powered,
        ),
    },
    {
      label: 'Two independently terminated, healthy CAN networks',
      pass: [1, 2].every(
        (i) =>
          simulated.busReadings[i]?.health === 'healthy' &&
          Math.abs((simulated.buses.find((b) => b.id === i)?.ohms ?? 0) - 60) < 2,
      ),
    },
    {
      label: 'Main feed passes through the breaker and branch protection is within the model ratings',
      pass:
        p.devices.some((d) => d.kind === 'breaker') &&
        !!pdh &&
        !simulated.findings.some(
          (f) => f.code === 'breaker-bypass' || f.code === 'pdh-terminal-gauge',
        ) &&
        simulated.branches.every(
          (b) => b.ratingA > 0 && b.ratingA <= b.maxRatingA && b.currentA <= b.ratingA,
        ),
    },
    {
      label: 'Electrical checks pass, including terminal gauge and branch protection',
      pass: !simulated.findings.some(blocksCommissioning),
    },
  ]
}
