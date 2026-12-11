import type { DeviceState, Finding } from '../types/contracts'
import { architectureProfiles, hardwareProfiles } from '../hardware/profiles'
import {
  adjacency,
  isPower,
  nonNegative,
  reachable,
  resistanceBetween,
  type Conductor,
  type Resistor,
} from './graph'
import { canPort, type ElectricalProject, type ElectricalSimulation } from './model'

const frameBits = 160
const highResistanceOhms = 2

export function canTermination(project: ElectricalProject): Resistor[] {
  const result: Resistor[] = []
  for (const device of project.devices) {
    if (device.kind === 'controller') {
      for (const { id, terminationOhms } of architectureProfiles[project.architecture].buses) {
        result.push({
          a: `${device.id}:${canPort(id, 'high')}`,
          b: `${device.id}:${canPort(id, 'low')}`,
          ohms: terminationOhms,
        })
      }
    }
    if (
      device.kind === 'terminator' ||
      (device.kind === 'pdh' && device.terminateCAN) ||
      (device.kind === 'pdp' && device.terminateCAN !== false)
    ) {
      result.push({
        a: `${device.id}:${canPort(1, 'high')}`,
        b: `${device.id}:${canPort(1, 'low')}`,
        ohms: 120,
      })
    }
  }
  return result
}

export function canConductors(conductors: Conductor[]): Conductor[] {
  return conductors.filter((edge) => !isPower(edge.aSignal) && !isPower(edge.bSignal))
}

export function analyzeCAN(
  project: ElectricalProject,
  conductors: Conductor[],
  states: Record<string, DeviceState>,
  findings: Finding[],
) {
  const controller = project.devices.find((device) => device.kind === 'controller')
  const buses: ElectricalSimulation['buses'] = []
  const busReadings: ElectricalSimulation['busReadings'] = {}
  const peripheral = project.devices.filter(
    (device) => device.kind !== 'controller' && Boolean(hardwareProfiles[device.kind].can),
  )
  const canWires = canConductors(conductors)
  const highGraph = adjacency(
    canWires.filter((edge) => edge.aSignal === 'high' && edge.bSignal === 'high'),
  )
  const lowGraph = adjacency(canWires.filter((edge) => edge.aSignal === 'low' && edge.bSignal === 'low'))
  const physicalGraph = adjacency(canWires)
  const resistors = canTermination(project)
  const canCircuit = [...canWires, ...resistors]
  const roots = controller
    ? architectureProfiles[project.architecture].buses.map((profile) => {
        const a = `${controller.id}:${canPort(profile.id, 'high')}`
        const b = `${controller.id}:${canPort(profile.id, 'low')}`
        return { profile, a, b, highs: reachable(highGraph, a), lows: reachable(lowGraph, b) }
      })
    : []

  for (const device of peripheral) {
    const high = `${device.id}:${canPort(1, 'high')}`
    const low = `${device.id}:${canPort(1, 'low')}`
    const highRoots = roots.filter((root) => root.highs.has(high))
    const lowRoots = roots.filter((root) => root.lows.has(low))
    const membership = highRoots.filter((root) => lowRoots.includes(root))
    if (membership.length === 1) {
      states[device.id].bus = membership[0].profile.id
      continue
    }
    if (membership.length > 1 || (highRoots.length > 0 && lowRoots.length > 0)) {
      findings.push({
        code: 'can-bus-mismatch',
        severity: 'error',
        device: device.id,
        message: `${device.name} does not have one matching controller interface for both CAN conductors.`,
      })
    } else if (highRoots.length > 0 || lowRoots.length > 0) {
      const broken = highRoots.length === 0 ? 'CAN High' : 'CAN Low'
      findings.push({
        code: 'can-open',
        severity: 'error',
        device: device.id,
        message: `${device.name} has no ${broken} path to its controller interface.`,
      })
    } else if (physicalGraph.has(high) || physicalGraph.has(low)) {
      findings.push({
        code: 'can-isolated',
        severity: 'warning',
        device: device.id,
        message: `${device.name} has a CAN connection but no matching conductor paths to a controller.`,
      })
    } else if (states[device.id].powered) {
      findings.push({
        code: 'can-missing',
        severity: 'warning',
        device: device.id,
        message: `${device.name} is powered without a CAN connection.`,
      })
    }
  }

  for (const root of roots) {
    const { profile, a, b, highs, lows } = root
    const { id, label } = profile
    const hasWires = physicalGraph.has(a) || physicalGraph.has(b)
    const highPhysical = reachable(physicalGraph, a)
    const lowPhysical = reachable(physicalGraph, b)
    const shorted = highPhysical.has(b)
    const bridges = roots.some((other) => other !== root && (highs.has(other.a) || lows.has(other.b)))
    const mixed = conductors.some(
      (edge) =>
        isPower(edge.aSignal) !== isPower(edge.bSignal) &&
        [edge.a, edge.b].some((node) => highPhysical.has(node) || lowPhysical.has(node)),
    )
    const badPair = canWires.some(
      (edge) => edge.aSignal !== edge.bSignal && (highPhysical.has(edge.a) || lowPhysical.has(edge.a)),
    )
    const terminationCount = resistors.filter((edge) => highs.has(edge.a) && lows.has(edge.b)).length
    const ohms = resistanceBetween(canCircuit, a, b)
    if (shorted)
      findings.push({
        code: 'can-short',
        severity: 'error',
        message: `${label} has a conductor path between CAN High and CAN Low.`,
      })
    else if (badPair)
      findings.push({
        code: 'can-reversed',
        severity: 'error',
        message: `${label} reaches a crossed CAN High/Low connection.`,
      })
    if (bridges)
      findings.push({
        code: 'can-bridged-buses',
        severity: 'error',
        message: `${label} is electrically tied to another controller CAN interface.`,
      })
    if (hasWires && !shorted && terminationCount !== 2)
      findings.push({
        code: 'can-termination',
        severity: 'warning',
        message: `${label} reaches ${terminationCount} termination resistor${terminationCount === 1 ? '' : 's'}. The training bus expects two 120 Ω endpoints.`,
      })
    const intersection =
      [...highs].some((node) => (highGraph.get(node)?.length ?? 0) > 2) ||
      [...lows].some((node) => (lowGraph.get(node)?.length ?? 0) > 2)
    const highEdges = canWires.filter((edge) => highs.has(edge.a) && highs.has(edge.b))
    const lowEdges = canWires.filter((edge) => lows.has(edge.a) && lows.has(edge.b))
    const loop = highEdges.length >= highs.size || lowEdges.length >= lows.size
    const resistive = [...highEdges, ...lowEdges].some((edge) => edge.ohms > highResistanceOhms)
    const terminationInMiddle = resistors.some(
      (edge) =>
        highs.has(edge.a) &&
        lows.has(edge.b) &&
        ((highGraph.get(edge.a)?.length ?? 0) > 1 || (lowGraph.get(edge.b)?.length ?? 0) > 1),
    )
    if (intersection || terminationInMiddle || loop)
      findings.push({
        code: 'can-topology',
        severity: 'warning',
        message: `${label} contains a junction, loop, or a terminator away from the end of the chain.`,
      })
    if (resistive)
      findings.push({
        code: 'can-resistive',
        severity: 'warning',
        message: `${label} reaches a conductor above the training model’s 2 Ω connection-quality threshold.`,
      })

    const members = peripheral.filter((device) => states[device.id].bus === id)
    const identities = new Map<string, string[]>()
    const invalidIds = new Set<string>()
    const busOperational = Boolean(
      controller && states[controller.id].powered && !shorted && !bridges && !mixed && !badPair,
    )
    let traffic = 0
    for (const device of members) {
      const can = hardwareProfiles[device.kind].can
      if (!can) continue
      if (!Number.isInteger(device.canId) || device.canId < 0 || device.canId > can.maxId) {
        invalidIds.add(device.id)
        findings.push({
          code: 'can-address',
          severity: 'error',
          device: device.id,
          message: `${device.name} needs a CAN ID from 0 to ${can.maxId} for this exercise.`,
        })
      }
      if (!states[device.id].powered) {
        if (project.energized)
          findings.push({
            code: 'can-no-device-power',
            severity: 'warning',
            device: device.id,
            message: `${device.name} has both CAN paths but is unpowered.`,
          })
        continue
      }
      if (busOperational)
        traffic += frameBits * nonNegative(device.messageRateHz ?? can.rateHz, can.rateHz)
      if (invalidIds.has(device.id)) continue
      const identity = `${can.type}:${can.manufacturer}:${device.canId}`
      const matches = identities.get(identity) ?? []
      matches.push(device.id)
      identities.set(identity, matches)
    }
    let hasConflict = false
    for (const matches of identities.values()) {
      if (matches.length > 1) {
        hasConflict = true
        findings.push({
          code: 'can-id-conflict',
          severity: 'error',
          device: matches[0],
          message: `${label} has a duplicate vendor, device type and CAN ID among ${matches.join(', ')}.`,
        })
      } else if (busOperational) states[matches[0]].discovered = true
    }
    const utilization = traffic / profile.bitRate
    if (utilization > 0.8)
      findings.push({
        code: 'can-traffic',
        severity: 'warning',
        message: `${label} has high estimated traffic demand. Increase message periods or distribute devices across buses.`,
      })
    const degraded =
      intersection ||
      terminationInMiddle ||
      loop ||
      resistive ||
      terminationCount !== 2 ||
      hasConflict ||
      utilization > 0.8 ||
      invalidIds.size > 0
    const health = !hasWires ? 'idle' : !busOperational ? 'offline' : degraded ? 'degraded' : 'healthy'
    buses.push({ id, ohms, devices: members.map((device) => device.id) })
    busReadings[id] = { label, utilization, terminationCount, health }
  }
  return { buses, busReadings }
}
