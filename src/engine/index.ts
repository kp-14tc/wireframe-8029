import type { Finding } from '../types/contracts'
import { seasonProfile } from '../hardware/profiles'
import { analyzeCAN, canConductors, canTermination } from './can'
import { graphProject, isPower, isCAN, resistanceBetween } from './graph'
import type { ElectricalProject, ElectricalSimulation } from './model'
import { isHarness, isNeo, motorTerminals } from './model'
import { analyzePower } from './power'

export {
  architectureProfiles,
  branchProfiles,
  hardwareProfiles,
  hardwareSources,
  seasonProfile,
} from '../hardware/profiles'
export { conductorOhms } from './graph'
export { architectureLabels, makeDevice, makeProject, terminals } from './model'
export type { ElectricalDevice, ElectricalProject, ElectricalSimulation } from './model'

export function simulate(project: ElectricalProject): ElectricalSimulation {
  const findings: Finding[] = []
  const { conductors } = graphProject(project, findings)
  const { states, currentA, loadedV, wireReadings, loadReadings, branches } = analyzePower(
    project,
    conductors,
    findings,
  )
  const { buses, busReadings } = analyzeCAN(project, conductors, states, findings)
  // NEO wiring is checked at the controller outputs. Its load is already included at the SPARK input.
  for (const motor of project.devices.filter((d) => isNeo(d.kind))) {
    const drivers = motorTerminals.map((pin) => {
      const address = motor.id + ':' + pin.id
      const attached = conductors.filter((w) => w.a === address || w.b === address)
      if (attached.length !== 1) return undefined
      const wire = attached[0]
      const remote = wire.a === address ? wire.b : wire.a
      const [driverId, terminalId] = remote.split(':')
      const shared = conductors.some((w) => w !== wire && (w.a === remote || w.b === remote))
      return !shared && terminalId === pin.id
        ? project.devices.find((d) => d.id === driverId && d.kind === 'spark')
        : undefined
    })
    const driver = drivers[0]
    if (driver && drivers.every((d) => d === driver))
      states[motor.id].powered = states[driver.id].powered
    else
      findings.push({
        code: 'neo-harness',
        severity: 'warning',
        device: motor.id,
        message:
          motor.name + ' needs matching A, B and C phase leads and an encoder cable to one SPARK MAX.',
      })
  }
  const controllers = project.devices.filter((device) => device.kind === 'controller')
  for (const d of project.devices.filter((d) => d.kind === 'rsl' || d.kind === 'radio')) {
    const lamp = d.kind === 'rsl'
    const peer = controllers.find((c) =>
      project.wires.some((wire) => {
        const pins = [wire.a, wire.b]
        return (
          pins.includes(c.id + (lamp ? ':rsl' : ':ethernet')) &&
          (lamp
            ? pins.includes(d.id + ':rsl')
            : ['aux1', 'aux2'].some((p) => pins.includes(d.id + ':' + p)))
        )
      }),
    )
    if (lamp) states[d.id].powered = !!peer && states[peer.id].powered
    if (!peer && (lamp || controllers.length))
      findings.push({
        code: lamp ? 'missing-rsl' : 'missing-radio-link',
        device: d.id,
        severity: 'warning',
        message: lamp
          ? d.name + ' needs a harness to the controller RSL output.'
          : d.name + ' needs a data-only AUX Ethernet link to the controller.',
      })
  }
  if (controllers.length > 1)
    findings.push({
      code: 'multiple-controllers',
      severity: 'error',
      message: 'This simulator uses the first robot controller as its CAN reference.',
    })
  if (controllers.length > 0 && project.architecture !== seasonProfile.legalMainController)
    findings.push({
      code: 'rule-main-controller',
      severity: 'info',
      message:
        '2027 season rule: FIRST specifies Systemcore as the sole main controller at official FRC competitions.',
    })
  return {
    states,
    findings,
    currentA,
    loadedV,
    buses,
    wireReadings,
    loadReadings,
    branches,
    busReadings,
  }
}

type MeterMode = 'voltage' | 'resistance' | 'continuity'

export function measure(
  project: ElectricalProject,
  mode: MeterMode,
  red: string,
  black: string,
): { value: number | null; unit: string; note: string } {
  const { nodes, conductors, electricalNode } = graphProject(project, [])
  const unit = mode === 'voltage' ? 'V' : 'Ω'
  if (!nodes.has(red) || !nodes.has(black))
    return { value: null, unit, note: 'Select two valid terminals.' }
  red = electricalNode(red)
  black = electricalNode(black)
  if ([red, black].some((a) => isHarness(nodes.get(a)!.signal)))
    return {
      value: null,
      unit,
      note: 'This connector represents a complete cable. Select an individual electrical terminal for a meter reading.',
    }
  if (mode === 'voltage') {
    if (red === black) return { value: 0, unit, note: 'Both probes are at the same terminal.' }
    const { volts } = analyzePower(project, conductors, [])
    const redVoltage = volts.get(red)
    const blackVoltage = volts.get(black)
    if (redVoltage === undefined || blackVoltage === undefined) {
      return { value: null, unit, note: 'A probe is floating or outside the modeled DC power network.' }
    }
    return {
      value: redVoltage - blackVoltage,
      unit,
      note: 'DC potential at red probe minus black probe.',
    }
  }
  if (project.energized)
    return {
      value: null,
      unit,
      note: 'De-energize the project before testing resistance or continuity.',
    }
  if ([red, black].some((a) => nodes.get(a)?.signal === 'encoder'))
    return {
      value: null,
      unit,
      note: 'The encoder connector represents a six-conductor cable. Individual sensor pins are outside the meter model.',
    }
  const phaseLeads = conductors.filter(
    (w) =>
      w.aSignal === w.bSignal && !isCAN(w.aSignal) && !isPower(w.aSignal) && w.aSignal !== 'encoder',
  )
  const { passive } = analyzePower(project, conductors, [])
  const value = resistanceBetween(
    [...passive, ...phaseLeads, ...canConductors(conductors), ...canTermination(project)],
    red,
    black,
  )
  if (value === null) return { value, unit, note: 'Open circuit at these probe locations.' }
  const note =
    mode === 'continuity'
      ? value < 30
        ? 'Continuity: below the virtual meter’s 30 Ω beep threshold.'
        : 'No beep: at or above the virtual meter’s 30 Ω threshold.'
      : 'Equivalent resistance at the two probe locations.'
  return { value, unit, note }
}
