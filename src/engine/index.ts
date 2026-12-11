import type { Finding } from '../types/contracts'
import { seasonProfile } from '../hardware/profiles'
import { analyzeCAN, canConductors, canTermination } from './can'
import { graphProject, resistanceBetween } from './graph'
import type { ElectricalProject, ElectricalSimulation } from './model'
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
  const controllers = project.devices.filter((device) => device.kind === 'controller')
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
  const { nodes, conductors } = graphProject(project, [])
  const unit = mode === 'voltage' ? 'V' : 'Ω'
  if (!nodes.has(red) || !nodes.has(black))
    return { value: null, unit, note: 'Select two valid terminals.' }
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
  const { passive } = analyzePower(project, conductors, [])
  const value = resistanceBetween(
    [...passive, ...canConductors(conductors), ...canTermination(project)],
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
