import type { DeviceState, Finding } from '../types/contracts'
import { architectureProfiles, hardwareProfiles } from '../hardware/profiles'
import {
  adjacency,
  isPower,
  nonNegative,
  reachable,
  resistanceFloor,
  solveNodes,
  type Conductor,
  type Resistor,
} from './graph'
import {
  isNeo,
  distributionBranches,
  isDistribution,
  type ElectricalDevice,
  type ElectricalProject,
  type ElectricalSimulation,
  type TripWindow,
} from './model'

const nominalV = 12
const mainRatingA = 120
const closedContactOhms = 0.001

export function atoTripWindow(currentA: number, ratingA: number): TripWindow | null {
  if (![10, 20, 30, 40].includes(ratingA)) return null
  const ratio = currentA / ratingA
  if (ratio < 1.35 || ratio > 2) return null
  // REV 1860–1863 datasheet points. Interpolate time on a log scale without extrapolating.
  const progress = (ratio - 1.35) / (2 - 1.35)
  const interpolate = (lowerRatioSeconds: number, upperRatioSeconds: number) =>
    lowerRatioSeconds * (upperRatioSeconds / lowerRatioSeconds) ** progress
  return { minimum: interpolate(30, 5), typical: interpolate(70, 18), maximum: interpolate(1800, 60) }
}

export function deviceLoad(device: ElectricalDevice): Resistor | null {
  if (['battery', 'breaker', 'terminator', 'rsl', 'neo', 'neo550'].includes(device.kind)) return null
  const requestedA = nonNegative(device.loadA)
  const loadA = Math.min(requestedA, nonNegative(device.currentLimitA ?? requestedA, requestedA))
  return loadA > 0 ? { a: `${device.id}:pos`, b: `${device.id}:neg`, ohms: nominalV / loadA } : null
}

export function powerContacts(project: ElectricalProject) {
  const breakers: { deviceId: string; contact: Resistor }[] = []
  const branches: (Omit<ElectricalSimulation['branches'][number], 'currentA' | 'tripWindowSeconds'> & {
    contact: Resistor
    bareAWG?: number[]
    isPdp: boolean
  })[] = []
  const returns: Resistor[] = []
  const sharedFeeds: Resistor[] = []
  for (const device of project.devices) {
    if (device.kind === 'breaker' && !device.breakerOpen) {
      breakers.push({
        deviceId: device.id,
        contact: { a: `${device.id}:in`, b: `${device.id}:out`, ohms: closedContactOhms },
      })
    }
    if (!isDistribution(device.kind)) continue
    const isPdp = device.kind === 'pdp'
    for (const {
      channel,
      physicalChannel,
      label,
      maxRatingA,
      defaultRatingA,
      bareAWG,
      fixedProtection,
    } of distributionBranches(device)) {
      const protection = device.branchProtection?.[channel]
      branches.push({
        deviceId: device.id,
        channel,
        physicalChannel,
        label,
        maxRatingA,
        bareAWG,
        fixedProtection,
        isPdp,
        ratingA: fixedProtection
          ? defaultRatingA
          : nonNegative(protection?.ratingA ?? defaultRatingA, defaultRatingA),
        open: protection?.open ?? false,
        contact: { a: `${device.id}:pos`, b: `${device.id}:out${channel}`, ohms: closedContactOhms },
      })
      returns.push({
        a: `${device.id}:neg`,
        b: `${device.id}:return${channel}`,
        ohms: closedContactOhms,
      })
    }
    if (isPdp) {
      sharedFeeds.push({ a: `${device.id}:out18`, b: `${device.id}:out19`, ohms: closedContactOhms })
      returns.push({ a: `${device.id}:neg`, b: `${device.id}:return19`, ohms: closedContactOhms })
    }
  }
  return { breakers, branches, returns, sharedFeeds }
}

function signedCurrent(edge: Resistor, volts: Map<string, number>): number {
  const a = volts.get(edge.a)
  const b = volts.get(edge.b)
  if (a === undefined || b === undefined) return 0
  return (a - b) / edge.ohms
}

function inputState(
  device: ElectricalDevice,
  project: ElectricalProject,
  volts: Map<string, number>,
  positive: Set<string>,
  negative: Set<string>,
  reversed: boolean,
  findings: Finding[],
): DeviceState {
  const a = `${device.id}:pos`
  const b = `${device.id}:neg`
  const positiveV = volts.get(a)
  const returnV = volts.get(b)
  const voltage = positiveV === undefined || returnV === undefined ? null : positiveV - returnV
  const validPolarity = positive.has(a) && negative.has(b)
  if (reversed) {
    findings.push({
      code: 'reversed-polarity',
      severity: 'error',
      device: device.id,
      message: `${device.name} has supply and return reversed.`,
    })
  } else {
    if (!positive.has(a))
      findings.push({
        code: 'missing-positive',
        severity: 'error',
        device: device.id,
        message: `${device.name} has no positive feed from the battery.`,
      })
    if (!negative.has(b))
      findings.push({
        code: 'missing-return',
        severity: 'error',
        device: device.id,
        message: `${device.name} has no return path to the battery.`,
      })
  }
  const profile = hardwareProfiles[device.kind]
  const architecture = architectureProfiles[project.architecture]
  const minimumV =
    device.kind === 'controller' ? architecture.modeledMinimumV : (profile.minimumV ?? 5.5)
  const overVoltage = voltage !== null && profile.maximumV !== undefined && voltage > profile.maximumV
  const powered = Boolean(
    project.energized && validPolarity && voltage !== null && voltage >= minimumV && !overVoltage,
  )
  if (overVoltage)
    findings.push({
      code: 'overvoltage',
      severity: 'error',
      device: device.id,
      message: `${device.name} exceeds its documented operating voltage range.`,
    })
  if (project.energized && validPolarity && voltage !== null && voltage < minimumV) {
    findings.push({
      code: 'supply-low',
      severity: 'error',
      device: device.id,
      message: `${device.name} is below the modeled operating voltage.`,
    })
  }
  if (
    device.kind === 'controller' &&
    project.energized &&
    validPolarity &&
    voltage !== null &&
    architecture.brownoutV !== undefined &&
    voltage < architecture.brownoutV
  ) {
    findings.push({
      code: 'brownout',
      severity: 'warning',
      device: device.id,
      message: `${device.name} input is below its documented output-disable threshold (${architecture.brownoutV} V).`,
    })
  }
  return { voltage, powered, discovered: false, bus: null }
}

export function analyzePower(project: ElectricalProject, conductors: Conductor[], findings: Finding[]) {
  const batteries = project.devices.filter((device) => device.kind === 'battery')
  const battery = batteries[0]
  if (batteries.length > 1)
    findings.push({
      code: 'multiple-batteries',
      severity: 'error',
      message: 'The model supports one battery. Additional battery terminals do not supply power.',
    })
  if (project.energized && !battery)
    findings.push({
      code: 'missing-battery',
      severity: 'error',
      message: 'Connect a battery to energize the project.',
    })
  const pos = battery ? `${battery.id}:pos` : ''
  const neg = battery ? `${battery.id}:neg` : ''
  const wires = conductors.filter((edge) => isPower(edge.aSignal) && isPower(edge.bSignal))
  const { breakers, branches, returns, sharedFeeds } = powerContacts(project)
  const branchFeeds = [
    ...sharedFeeds,
    ...branches.filter((branch) => !branch.open).map((branch) => branch.contact),
  ]
  const positiveContacts = [...breakers.map((breaker) => breaker.contact), ...branchFeeds]
  const passive = [...wires, ...positiveContacts, ...returns]
  const neighbors = adjacency(passive)
  const fromPositive = battery ? reachable(neighbors, pos) : new Set<string>()
  const fromNegative = battery ? reachable(neighbors, neg) : new Set<string>()
  if (fromPositive.has(neg))
    findings.push({
      code: 'power-short',
      severity: 'error',
      message: 'A conductor path connects battery positive directly to battery return.',
    })
  const withoutBreaker = reachable(adjacency([...wires, ...branchFeeds]), pos)
  if (
    battery &&
    project.devices.some(
      (device) => isDistribution(device.kind) && withoutBreaker.has(`${device.id}:pos`),
    )
  ) {
    findings.push({
      code: 'breaker-bypass',
      severity: 'warning',
      message:
        'A direct path feeds the distribution device without passing through a modeled main breaker.',
    })
  }
  const positive = battery
    ? reachable(
        adjacency([
          ...wires.filter((edge) => edge.aSignal === 'positive' && edge.bSignal === 'positive'),
          ...positiveContacts,
        ]),
        pos,
      )
    : new Set<string>()
  const negative = battery
    ? reachable(
        adjacency([
          ...wires.filter((edge) => edge.aSignal === 'negative' && edge.bSignal === 'negative'),
          ...returns,
        ]),
        neg,
      )
    : new Set<string>()
  const loads = new Map<string, Resistor>()
  const reversed = new Set<string>()
  for (const device of project.devices) {
    const load = deviceLoad(device)
    const a = `${device.id}:pos`
    const b = `${device.id}:neg`
    if (fromNegative.has(a) && fromPositive.has(b) && !fromPositive.has(a) && !fromNegative.has(b))
      reversed.add(device.id)
    if (load && !reversed.has(device.id)) loads.set(device.id, load)
  }
  const batteryV = project.energized ? nonNegative(project.batteryV) : 0
  const sourceResistance = Math.max(resistanceFloor, nonNegative(project.internalOhms))
  const internalNode = '\0battery-source'
  const volts = battery
    ? solveNodes(
        [...passive, ...loads.values(), { a: internalNode, b: pos, ohms: sourceResistance }],
        new Map([
          [internalNode, batteryV],
          [neg, 0],
        ]),
      )
    : new Map<string, number>()
  const loadedV = volts.get(pos) ?? 0
  const currentA = Math.max(0, (batteryV - loadedV) / sourceResistance)
  const states = Object.create(null) as Record<string, DeviceState>
  for (const device of project.devices) {
    if (
      device.kind === 'battery' ||
      device.kind === 'breaker' ||
      device.kind === 'terminator' ||
      device.kind === 'rsl' ||
      isNeo(device.kind)
    ) {
      const voltage =
        device.id === battery?.id
          ? loadedV
          : device.kind === 'breaker'
            ? (volts.get(`${device.id}:out`) ?? null)
            : null
      states[device.id] = {
        voltage,
        powered: project.energized && voltage !== null && voltage > 0,
        discovered: false,
        bus: null,
      }
      continue
    }
    states[device.id] = inputState(
      device,
      project,
      volts,
      positive,
      negative,
      reversed.has(device.id),
      findings,
    )
  }
  const wireReadings: ElectricalSimulation['wireReadings'] = Object.fromEntries(
    wires.map((edge) => {
      const amps = Math.abs(signedCurrent(edge, volts))
      return [edge.wire.id, { currentA: amps, dropV: amps * edge.ohms, watts: amps ** 2 * edge.ohms }]
    }),
  )
  const loadReadings: ElectricalSimulation['loadReadings'] = Object.fromEntries(
    Array.from(loads, ([id, edge]) => {
      const amps = Math.abs(signedCurrent(edge, volts))
      return [id, { currentA: amps, watts: amps ** 2 * edge.ohms }]
    }),
  )
  for (const { contact, deviceId } of breakers) {
    if (Math.abs(signedCurrent(contact, volts)) > mainRatingA)
      findings.push({
        code: 'main-overload',
        severity: 'warning',
        device: deviceId,
        message:
          'Main breaker current is above 120 A nominal. This snapshot does not predict when it will open.',
      })
  }
  const branchReadings = branches.map(
    ({
      contact,
      ratingA,
      open,
      deviceId,
      channel,
      physicalChannel,
      label,
      maxRatingA,
      bareAWG,
      isPdp,
      fixedProtection,
    }) => {
      const currentA = open ? 0 : Math.abs(signedCurrent(contact, volts))
      const tripWindowSeconds = !isPdp && maxRatingA === 40 ? atoTripWindow(currentA, ratingA) : null
      const branchName = `${isPdp ? 'PDP' : 'PDH'} channel ${physicalChannel}`
      if (ratingA <= 0 || ratingA > maxRatingA)
        findings.push({
          code: 'branch-protection',
          severity: 'warning',
          device: deviceId,
          message: `${branchName} protection is outside the modeled channel's rating.`,
        })
      if (currentA > ratingA)
        findings.push({
          code: 'branch-overload',
          severity: 'warning',
          device: deviceId,
          message: `${branchName} exceeds its ${ratingA} A protection rating. Open it manually to model a protection fault.`,
        })
      const branchTerminals = [contact.b, `${deviceId}:return${channel}`]
      if (isPdp && channel === 18) branchTerminals.push(`${deviceId}:out19`, `${deviceId}:return19`)
      for (const { wire } of wires.filter((edge) =>
        [edge.a, edge.b].some((node) => branchTerminals.includes(node)),
      )) {
        if (bareAWG && (wire.awg < bareAWG[0] || wire.awg > bareAWG[1]))
          findings.push({
            code: isPdp ? 'pdp-terminal-gauge' : 'pdh-terminal-gauge',
            severity: 'warning',
            device: deviceId,
            message: `${wire.awg} AWG is outside the bare-wire connector range for ${branchName}.`,
          })
      }
      return {
        deviceId,
        channel,
        physicalChannel,
        label,
        maxRatingA,
        ratingA,
        open,
        ...(fixedProtection ? { fixedProtection } : {}),
        currentA,
        tripWindowSeconds,
      }
    },
  )
  return {
    states,
    currentA,
    loadedV,
    volts,
    wireReadings,
    loadReadings,
    branches: branchReadings,
    passive,
  }
}
