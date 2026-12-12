import { isHarness } from '../../engine/model'
import { maxRoutePins } from './wireRouting'
import { z } from 'zod'
import { architectureLabels, makeProject, terminals } from '../../engine'
import type { ElectricalDevice, ElectricalSimulation } from '../../engine'
import type { Architecture, DeviceKind, Project, Signal, Wire } from '../../types/contracts'

export const connectorLabels = {
  none: 'Unspecified',
  bare: 'Bare wire',
  sl: 'Molex SL',
  microfit: 'Molex Micro-Fit+',
  ring: 'Ring terminal',
}
type Connector = keyof typeof connectorLabels
export type BenchWire = Wire & { connectorA?: Connector; connectorB?: Connector }
export type BenchDevice = ElectricalDevice

export function diagramTerminals(device: BenchDevice, architecture: Architecture) {
  return terminals(device, architecture)
}

export const deviceKinds: { kind: DeviceKind; name: string; group: string; description: string }[] = [
  {
    kind: 'rsl',
    name: 'Robot signal light',
    group: 'Control',
    description: 'Amber status lamp with controller harness',
  },
  { kind: 'battery', name: '12 V battery', group: 'Power', description: 'Robot power source' },
  { kind: 'breaker', name: 'Main breaker', group: 'Power', description: 'Main power disconnect' },
  { kind: 'pdh', name: 'REV PDH', group: 'Power', description: 'Power distribution hub' },
  { kind: 'pdp', name: 'CTRE PDP', group: 'Power', description: 'Original legacy distribution panel' },
  {
    kind: 'controller',
    name: 'Robot controller',
    group: 'Control',
    description: 'Controller for the selected architecture',
  },
  { kind: 'spark', name: 'SPARK MAX', group: 'Motion', description: 'REV motor controller' },
  {
    kind: 'neo550',
    name: 'REV NEO 550',
    group: 'Motion',
    description: 'Compact sensored brushless motor for SPARK MAX',
  },
  {
    kind: 'neo',
    name: 'REV NEO V1.1',
    group: 'Motion',
    description: 'External brushless motor for SPARK MAX',
  },
  {
    kind: 'camera',
    name: 'Generic DC camera',
    group: 'Network',
    description: 'Configurable externally powered camera',
  },
  {
    kind: 'talon',
    name: 'Kraken X60 / Talon FX',
    group: 'Motion',
    description: 'CTRE motor controller',
  },
  {
    kind: 'radio',
    name: 'VH-109 radio',
    group: 'Network',
    description: 'DC-powered radio with two data-only AUX Ethernet jacks',
  },
  {
    kind: 'vision',
    name: 'Limelight 3G',
    group: 'Network',
    description: 'Vision coprocessor with Ethernet and separate DC power',
  },
  { kind: 'cancoder', name: 'CANcoder', group: 'Network', description: 'CAN absolute encoder' },
  { kind: 'pigeon2', name: 'Pigeon 2.0', group: 'Network', description: 'Powered CAN inertial sensor' },
  {
    kind: 'terminator',
    name: 'CAN terminator',
    group: 'Network',
    description: '120 Ω across CAN High and Low',
  },
]

export const signalStyle: Record<
  Signal,
  { label: string; short: string; color: string; dash?: string }
> = {
  ethernet: { label: 'Ethernet patch cable', short: 'ETH', color: '#70bfff', dash: '14 3' },
  rsl: { label: 'Signal light harness', short: 'RSL', color: '#ffa766', dash: '5 2 1 2' },
  positive: { label: 'DC positive', short: '+', color: '#fc726e' },
  negative: { label: 'DC return', short: '−', color: '#a2aebb', dash: '3 4' },
  high: { label: 'CAN High', short: 'H', color: '#ffd16d', dash: '9 4' },
  phaseA: { color: '#f48175', label: 'Motor phase A', short: 'A' },
  phaseB: { color: '#99a6ad', label: 'Motor phase B', short: 'B', dash: '6 2' },
  phaseC: { color: '#e3e5de', label: 'Motor phase C', short: 'C', dash: '8 2 2 2' },
  encoder: { color: '#bf9ad9', label: 'Encoder cable', short: 'ENC', dash: '4 3' },
  low: { label: 'CAN Low', short: 'L', color: '#51d8a5', dash: '10 4 2 4' },
}

export function makeReferenceBench(architecture: Architecture = 'systemcore') {
  const project = makeProject(architecture)
  const layout: Partial<Record<DeviceKind, { x: number; y: number }>> = {
    battery: { x: 15, y: 90 },
    breaker: { x: 15, y: 253 },
    terminator: { x: 15, y: 420 },
    pdh: { x: 285, y: 128 },
    talon: { x: 285, y: 420 },
    controller: { x: 555, y: 15 },
    spark: { x: 555, y: 306 },
  }
  return {
    ...project,
    devices: project.devices.map((device) => ({ ...device, ...layout[device.kind] })),
  }
}

export function splitAddress(address: string) {
  const [deviceId, terminalId] = address.split(':')
  return { deviceId, terminalId }
}

export function terminalOptions(project: Project) {
  return project.devices.flatMap((device) =>
    terminals(device, project.architecture).map((terminal) => ({
      address: `${device.id}:${terminal.id}`,
      label: `${device.name} · ${terminal.label}`,
      signal: terminal.signal,
    })),
  )
}

export function describeAddress(project: Project, address: string) {
  const { deviceId, terminalId } = splitAddress(address)
  const device = project.devices.find((item) => item.id === deviceId)
  if (!device) return address
  const terminal = terminals(device, project.architecture).find((item) => item.id === terminalId)
  return `${device.name} · ${terminal?.label ?? terminalId}`
}

export function connects(a: string, b: string, wire: Wire) {
  return (wire.a === a && wire.b === b) || (wire.a === b && wire.b === a)
}

export function canConnect(project: Project, a: string, b: string, ignore?: string) {
  if (a === b || !a || !b) return false
  function endpoint(address: string) {
    const { deviceId, terminalId } = splitAddress(address)
    const device = project.devices.find((d) => d.id === deviceId)
    const terminal = device && terminals(device, project.architecture).find((t) => t.id === terminalId)
    return device && terminal ? { device, terminal } : null
  }
  const first = endpoint(a),
    second = endpoint(b)
  if (!first || !second) return false
  const signal = first.terminal.signal
  if (isHarness(signal) || isHarness(second.terminal.signal)) {
    if (signal !== second.terminal.signal || first.device.id === second.device.id) return false
    if (signal === 'rsl' && first.device.kind === second.device.kind) return false
    return !project.wires.some(
      (w) => w.id !== ignore && [w.a, w.b].some((pin) => pin === a || pin === b),
    )
  }
  return !project.wires.some((wire) => wire.id !== ignore && connects(a, b, wire))
}

export function appendWire(project: Project, a: string, b: string): Project {
  if (!canConnect(project, a, b)) return project
  const pins = terminalOptions(project)
  const signal = pins.find((item) => item.address === a)?.signal
  if (!signal || !pins.some((item) => item.address === b)) return project
  const isCan = signal === 'high' || signal === 'low'
  const devices = [a, b].map((address) =>
    project.devices.find((device) => device.id === splitAddress(address).deviceId),
  )
  const isMain = devices.some((device) => device?.kind === 'battery' || device?.kind === 'breaker')
  const isController = devices.some((device) => device?.kind === 'controller')
  const isPigeonLead = devices.some((device) => device?.kind === 'pigeon2')
  const isPdpAux = [a, b].some(
    (address, index) => devices[index]?.kind === 'pdp' && /:(out|return)1[789]$/.test(address),
  )
  return {
    ...project,
    wires: [
      ...project.wires,
      {
        id: crypto.randomUUID(),
        a,
        b,
        lengthM: 0.5,
        awg:
          isCan || signal === 'encoder'
            ? 22
            : isMain
              ? 6
              : isPigeonLead
                ? 22
                : isController || isPdpAux
                  ? 18
                  : 12,
        extraOhms: 0,
      },
    ],
  }
}

const idSchema = z
  .string()
  .max(80)
  .regex(/^[\w-]+$/)
  .refine((id) => !Object.hasOwn(Object.prototype, id) && id !== 'prototype')

const deviceSchema = z.object({
  id: idSchema,
  kind: z.enum([
    'battery',
    'breaker',
    'pdh',
    'pdp',
    'controller',
    'spark',
    'talon',
    'terminator',
    'rsl',
    'radio',
    'vision',
    'cancoder',
    'pigeon2',
    'neo',
    'neo550',
    'camera',
  ]),
  name: z.string().max(120),
  x: z.number().min(-25000).max(25000),
  y: z.number().min(-25000).max(25000),
  canId: z.number().int().min(0).max(62),
  loadA: z.number().min(0).max(500),
  mk5i: z
    .object({
      id: idSchema,
      corner: z.enum(['fl', 'fr', 'rl', 'rr']).optional(),
      role: z.enum(['drive', 'steer', 'encoder']),
    })
    .optional(),
  breakerOpen: z.boolean().optional(),
  currentLimitA: z.number().min(0).max(500).optional(),
  terminateCAN: z.boolean().optional(),
  branchBank: z.literal('all').optional(),
  rotated: z.boolean().optional(),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
  messageRateHz: z.number().min(0).max(10000).optional(),
  branchProtection: z
    .record(
      z.string().regex(/^(?:[1-9]|1[0-9]|2[0-4])$/),
      z.object({
        ratingA: z.number().min(0).max(40),
        open: z.boolean().optional(),
      }),
    )
    .optional(),
})
const wireSchema = z.object({
  route: z
    .array(
      z.object({
        x: z.number().min(-50000).max(50000),
        y: z.number().min(-50000).max(50000),
        through: z.array(idSchema).max(100).optional(),
      }),
    )
    .max(maxRoutePins)
    .optional(),
  id: idSchema,
  a: z.string().max(150),
  b: z.string().max(150),
  lengthM: z.number().min(0).max(100),
  awg: z.number().int().min(0).max(40),
  extraOhms: z.number().min(0).max(10),
  connectorA: z.enum(['none', 'bare', 'sl', 'microfit', 'ring']).optional(),
  connectorB: z.enum(['none', 'bare', 'sl', 'microfit', 'ring']).optional(),
})
const projectSchema = z.object({
  version: z.literal(1),
  name: z.string().max(120),
  architecture: z.enum(['systemcore', 'rio2', 'rio1']),
  devices: z.array(deviceSchema).max(100),
  wires: z.array(wireSchema).max(300),
  energized: z.boolean(),
  batteryV: z.number().min(0).max(26),
  internalOhms: z.number().min(0).max(2),
})

export function validateProject(input: unknown): Project | null {
  const parsed = projectSchema.safeParse(input)
  if (!parsed.success) return null
  const project = parsed.data as Project
  const ids = new Set(project.devices.map((device) => device.id))
  const wireIds = new Set(project.wires.map((wire) => wire.id))
  if (ids.size !== project.devices.length || wireIds.size !== project.wires.length) return null
  const addresses = new Map(
    terminalOptions(project).map((terminal) => [terminal.address, terminal.signal]),
  )
  const pairs = new Set<string>()
  for (const wire of project.wires) {
    const pair = [wire.a, wire.b].sort().join('|')
    if (!addresses.has(wire.a) || !addresses.has(wire.b) || wire.a === wire.b || pairs.has(pair))
      return null
    if (
      [wire.a, wire.b].some((pin) => isHarness(addresses.get(pin)!)) &&
      !canConnect(project, wire.a, wire.b, wire.id)
    )
      return null
    pairs.add(pair)
  }
  return project
}

export function switchArchitecture(project: Project, architecture: Architecture): Project {
  const next = { ...project, architecture, energized: false }
  const addresses = new Set(terminalOptions(next).map((terminal) => terminal.address))
  return {
    ...next,
    devices: next.devices.map((device) => {
      const defaultName =
        device.name === architectureLabels[project.architecture] || device.name === 'Robot controller'
      return device.kind === 'controller' && defaultName
        ? { ...device, name: architectureLabels[architecture] }
        : device
    }),
    wires: next.wires.filter((wire) => addresses.has(wire.a) && addresses.has(wire.b)),
  }
}

export function downloadProject(project: Project) {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'wireFrame8029-project'
  }.json`
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function fixed(value: number | null | undefined, digits = 2) {
  return value == null ? '—' : Number.isFinite(value) ? value.toFixed(digits) : 'OL'
}

export function breakerTripEstimate(
  window: ElectricalSimulation['branches'][number]['tripWindowSeconds'],
) {
  if (!window) return null
  return `About ${fixed(window.typical, 1)} s typical, ${fixed(window.minimum, 1)}–${fixed(window.maximum, 1)} s estimated band`
}
