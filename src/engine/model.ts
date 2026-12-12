import type {
  Architecture,
  Signal,
  Device,
  DeviceKind,
  Project,
  Simulation,
  Terminal,
  Wire,
} from '../types/contracts'
import {
  architectureProfiles,
  branchProfiles,
  hardwareProfiles,
  legacyPdpBranches,
  type DistributionBranchProfile,
} from '../hardware/profiles'

export interface ElectricalDevice extends Device {
  breakerOpen?: boolean
  branchBank?: 'all'
  branchProtection?: Partial<Record<number, { ratingA: number; open?: boolean }>>
  currentLimitA?: number
  terminateCAN?: boolean
  messageRateHz?: number
}

export interface ElectricalProject extends Project {
  devices: ElectricalDevice[]
}

export interface TripWindow {
  minimum: number
  typical: number
  maximum: number
}

export interface ElectricalSimulation extends Simulation {
  wireReadings: Record<string, { currentA: number; dropV: number; watts: number }>
  loadReadings: Record<string, { currentA: number; watts: number }>
  branches: {
    deviceId: string
    channel: number
    physicalChannel: string | number
    label: string
    maxRatingA: number
    currentA: number
    ratingA: number
    open: boolean
    fixedProtection?: boolean
    tripWindowSeconds: TripWindow | null
  }[]
  busReadings: Record<
    number,
    {
      label: string
      utilization: number
      terminationCount: number
      health: 'idle' | 'healthy' | 'degraded' | 'offline'
    }
  >
}

export const architectureLabels: Record<Architecture, string> = {
  systemcore: architectureProfiles.systemcore.label,
  rio2: architectureProfiles.rio2.label,
  rio1: architectureProfiles.rio1.label,
}

export const canPort = (bus: number, signal: 'high' | 'low') => `can${bus}-${signal}`

function canPair(bus: number, label = 'CAN', prefix = 'can' + bus): Terminal[] {
  return [
    { id: prefix + '-high', label: `${label} H`, signal: 'high', bus },
    { id: prefix + '-low', label: `${label} L`, signal: 'low', bus },
  ]
}

const supply: Terminal[] = [
  { id: 'pos', label: '+ Supply', signal: 'positive' },
  { id: 'neg', label: '− Return', signal: 'negative' },
]

export function isDistribution(kind: DeviceKind): kind is 'pdh' | 'pdp' {
  return kind === 'pdh' || kind === 'pdp'
}

export function distributionBranches(device: ElectricalDevice): DistributionBranchProfile[] {
  if (device.kind === 'pdp') return legacyPdpBranches
  if (device.kind !== 'pdh') return []
  return device.branchBank === 'all' ? branchProfiles : branchProfiles.slice(0, 4)
}

export const isNeo = (kind: DeviceKind) => kind === 'neo' || kind === 'neo550'

export const motorTerminals: Terminal[] = [
  { id: 'phase-a', label: 'Phase A', signal: 'phaseA' },
  { id: 'phase-b', label: 'Phase B', signal: 'phaseB' },
  { id: 'phase-c', label: 'Phase C', signal: 'phaseC' },
  { id: 'encoder', label: 'Encoder · 6 pin', signal: 'encoder' },
]

export const isHarness = (signal: Signal) => signal === 'ethernet' || signal === 'rsl'
const ethernet: Terminal = { id: 'ethernet', label: 'Ethernet', signal: 'ethernet' }
const rsl: Terminal = { id: 'rsl', label: 'RSL · 2 pin', signal: 'rsl' }

export function terminals(device: ElectricalDevice, architecture: Architecture): Terminal[] {
  switch (device.kind) {
    case 'battery':
    case 'camera':
      return supply
    case 'vision':
      return [...supply, ethernet]
    case 'radio':
      return [
        ...supply,
        ...['aux1', 'aux2'].map((id): Terminal => ({
          id,
          label: id.toUpperCase() + ' · Ethernet',
          signal: 'ethernet',
        })),
      ]
    case 'rsl':
      return [rsl]
    case 'breaker':
      return [
        { id: 'in', label: 'Battery +', signal: 'positive' },
        { id: 'out', label: 'Load +', signal: 'positive' },
      ]
    case 'pdh':
    case 'pdp': {
      const model = device.kind === 'pdh' ? 'PDH' : 'PDP'
      return [
        ...supply,
        ...distributionBranches(device).flatMap(({ channel, physicalChannel }) => {
          const portLabel = `${model} ${channel === 18 && device.kind === 'pdp' ? 'VRM' : physicalChannel}`
          return [
            { id: `out${channel}`, label: `${portLabel} +`, signal: 'positive' as const },
            { id: `return${channel}`, label: `${portLabel} −`, signal: 'negative' as const },
          ]
        }),
        ...(device.kind === 'pdp'
          ? [
              { id: 'out19', label: 'PDP PCM +', signal: 'positive' as const },
              { id: 'return19', label: 'PDP PCM −', signal: 'negative' as const },
            ]
          : []),
        ...canPair(1),
      ]
    }
    case 'controller':
      return [
        ...supply,
        ...architectureProfiles[architecture].buses.flatMap((bus) => canPair(bus.id, bus.label)),
        ethernet,
        rsl,
      ]
    case 'terminator':
      return canPair(1)
    case 'neo550':
    case 'neo':
      return motorTerminals
    case 'spark':
      return [...supply, ...canPair(1), ...motorTerminals]
    case 'cancoder':
      return [...supply, ...canPair(1, 'CAN A'), ...canPair(1, 'CAN B', 'can-thru')]
    case 'talon':
    case 'pigeon2':
      return [...supply, ...canPair(1)]
  }
}

export function makeDevice(kind: DeviceKind, id: string, x: number, y: number): ElectricalDevice {
  return {
    id,
    kind,
    name: hardwareProfiles[kind].label,
    x,
    y,
    canId: isDistribution(kind) || kind === 'controller' ? 0 : 1,
    loadA: hardwareProfiles[kind].nominalLoadA,
    ...(kind === 'pdp' ? { terminateCAN: true } : {}),
  }
}

export function makeProject(
  architecture: Architecture = 'systemcore',
  preset: 'reference' | 'empty' = 'reference',
): ElectricalProject {
  const empty: ElectricalProject = {
    version: 1,
    name: 'Untitled wiring project',
    architecture,
    energized: false,
    batteryV: 12.7,
    internalOhms: 0.012,
    devices: [],
    wires: [],
  }
  if (preset === 'empty') return empty

  const devices: ElectricalDevice[] = [
    makeDevice('battery', 'battery', 20, 115),
    makeDevice('breaker', 'breaker', 250, 25),
    makeDevice('pdh', 'pdh', 475, 105),
    { ...makeDevice('controller', 'controller', 770, 0), name: architectureLabels[architecture] },
    { ...makeDevice('spark', 'spark', 770, 270), canId: 1 },
    { ...makeDevice('talon', 'talon', 1040, 270), canId: 2 },
    makeDevice('terminator', 'terminator', 1040, 30),
  ]
  const wire = (id: string, a: string, b: string, awg: number, lengthM: number): Wire => ({
    id,
    a,
    b,
    awg,
    lengthM,
    extraOhms: 0,
  })
  const canWires = (from: string, to: string) =>
    (['high', 'low'] as const).map((signal) =>
      wire(
        `${from}-${to}-${signal}`,
        `${from}:${canPort(1, signal)}`,
        `${to}:${canPort(1, signal)}`,
        22,
        0.35,
      ),
    )
  return {
    ...empty,
    name: 'Reference robot',
    energized: true,
    devices,
    wires: [
      wire('battery-feed', 'battery:pos', 'breaker:in', 6, 0.35),
      wire('breaker-feed', 'breaker:out', 'pdh:pos', 6, 0.35),
      wire('main-return', 'pdh:neg', 'battery:neg', 6, 0.65),
      ...(['controller', 'spark', 'talon'] as const).flatMap((id, index) => {
        const awg = id === 'controller' ? 18 : 12
        return [
          wire(`${id}-feed`, `pdh:out${index + 1}`, `${id}:pos`, awg, 0.6),
          wire(`${id}-return`, `${id}:neg`, `pdh:return${index + 1}`, awg, 0.6),
        ]
      }),
      ...canWires('controller', 'spark'),
      ...canWires('spark', 'talon'),
      ...canWires('talon', 'pdh'),
      ...canWires('pdh', 'terminator'),
    ],
  }
}
