import { simulate } from '../../engine'
import { validateProject } from '../simulators/benchModel'

export const wiringAssessmentId = 'independent-two-bus-build'

export function gradeWiringAssessment(input: unknown): { criterion: string; passed: boolean }[] {
  const project = validateProject(input)
  if (!project) return [{ criterion: 'A valid workbench project exists.', passed: false }]
  const result = simulate(project)
  const find = (kind: 'battery' | 'breaker' | 'pdh' | 'controller' | 'spark' | 'talon') =>
    project.devices.filter((device) => device.kind === kind)
  const [controller] = find('controller')
  const [pdh] = find('pdh')
  const [battery] = find('battery')
  const [breaker] = find('breaker')
  const spark = find('spark').find((device) => device.canId === 17)
  const talon = find('talon').find((device) => device.canId === 24)

  function wired(a: string, b: string) {
    return project!.wires.some(
      (wire) => (wire.a === a && wire.b === b) || (wire.a === b && wire.b === a),
    )
  }
  const mainPath = Boolean(
    battery &&
    breaker &&
    pdh &&
    wired(`${battery.id}:pos`, `${breaker.id}:in`) &&
    wired(`${breaker.id}:out`, `${pdh.id}:pos`) &&
    wired(`${pdh.id}:neg`, `${battery.id}:neg`),
  )
  const branches = [controller, spark, talon].map(
    (device) =>
      device &&
      pdh &&
      result.branches.find(
        (branch) =>
          branch.deviceId === pdh.id &&
          !branch.open &&
          wired(`${pdh.id}:out${branch.channel}`, `${device.id}:pos`) &&
          wired(`${pdh.id}:return${branch.channel}`, `${device.id}:neg`),
      )?.channel,
  )
  const separateBranches =
    branches.every((channel) => channel !== undefined) && new Set(branches).size === 3
  const discoveredOn = (device: typeof spark, bus: number) =>
    Boolean(device && result.states[device.id]?.discovered && result.states[device.id].bus === bus)
  const invalidPowerWarnings = new Set([
    'breaker-bypass',
    'branch-overload',
    'branch-protection',
    'pdh-terminal-gauge',
    'main-overload',
  ])

  return [
    {
      criterion: 'One battery, main breaker, PDH, and Systemcore with the main path complete.',
      passed:
        project.architecture === 'systemcore' &&
        ['battery', 'breaker', 'pdh', 'controller'].every(
          (kind) => project.devices.filter((device) => device.kind === kind).length === 1,
        ) &&
        mainPath,
    },
    {
      criterion: 'Systemcore and both required motors have separate powered branch pairs.',
      passed:
        project.energized &&
        separateBranches &&
        [controller, spark, talon].every((device) => device && result.states[device.id]?.powered),
    },
    { criterion: 'SPARK MAX ID 17 is discovered on the first CAN bus.', passed: discoveredOn(spark, 1) },
    { criterion: 'Talon FX ID 24 is discovered on the second CAN bus.', passed: discoveredOn(talon, 2) },
    {
      criterion: 'Each bus has healthy modeled topology and endpoint termination.',
      passed: [1, 2].every((bus) => result.busReadings[bus]?.health === 'healthy'),
    },
    {
      criterion: 'Model reports no errors or invalid power protection.',
      passed: !result.findings.some(
        (item) => item.severity === 'error' || invalidPowerWarnings.has(item.code),
      ),
    },
  ]
}
