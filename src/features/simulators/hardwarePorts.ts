import type { Architecture, DeviceKind } from '../../types/contracts'
import { branchProfiles, legacyPdpBranches } from '../../hardware/profiles'

type Side = 'left' | 'right' | 'top' | 'bottom'
export interface HardwarePort {
  x: number
  y: number
  side: Side
  diameter: number
}
type Ports = Record<string, HardwarePort>
export const faceWidth = 180
const tallFaces: Partial<Record<DeviceKind, number>> = {
  battery: 100,
  breaker: 116,
  pdh: 202,
  pdp: 181,
  spark: 172,
  talon: 116,
}
export const faceHeight = (kind: DeviceKind) => tallFaces[kind] ?? 80
const port = (x: number, y: number, side: Side, diameter = 8): HardwarePort => ({ x, y, side, diameter })

// In this face orientation both distribution units count upwards down the left bank,
// then back up the right bank. Project channel keys differ from the printed numbers.
function distributionPorts(hub: boolean): Ports {
  const pins: Ports = hub
    ? {
        pos: port(112, 182, 'bottom'),
        neg: port(135, 182, 'bottom'),
        'can1-high': port(62, 185, 'bottom', 7),
        'can1-low': port(71, 185, 'bottom', 7),
      }
    : {
        pos: port(79, 164, 'bottom'),
        neg: port(55, 164, 'bottom'),
        'can1-high': port(136, 155, 'right', 7),
        'can1-low': port(136, 164, 'right', 7),
      }
  const bank = hub ? branchProfiles : legacyPdpBranches
  for (const { channel, physicalChannel } of bank) {
    const half = hub ? 10 : 8
    if (typeof physicalChannel === 'number' && physicalChannel < 2 * half) {
      const left = physicalChannel >= half
      const row = left ? physicalChannel - half : half - 1 - physicalChannel
      const y = (hub ? 19 : 30) + row * (hub ? 12.7 : 14.4)
      const x = left ? 35 : 145
      const side = left ? 'left' : 'right'
      pins['out' + channel] = port(x, y + (left ? 3.1 : -3.1), side, 5.4)
      pins['return' + channel] = port(x, y + (left ? -3.1 : 3.1), side, 5.4)
    } else if (hub && typeof physicalChannel === 'number') {
      const y = 149 + (physicalChannel - 20) * 8
      pins['out' + channel] = port(44, y, 'left', 6)
      pins['return' + channel] = port(34, y, 'left', 6)
    }
  }
  if (!hub) {
    // Separate RIO, VRM and PCM taps on the six-position fused output block.
    for (const [index, channel] of [17, 18, 19].entries()) {
      const x = 67 + index * 16
      pins['out' + channel] = port(x, 15, 'top', 6)
      pins['return' + channel] = port(x + 7.5, 15, 'top', 6)
    }
  }
  return pins
}
const controllers: Record<Architecture, Ports> = {
  systemcore: {
    pos: port(46, 14, 'top', 5.5),
    neg: port(53, 14, 'top', 5.5),
    ...Object.fromEntries(
      Array.from({ length: 5 }, (_, i) => [
        ['can' + (i + 1) + '-high', port(80 + i * 15, 16, 'top', 5.5)],
        ['can' + (i + 1) + '-low', port(87 + i * 15, 16, 'top', 5.5)],
      ]).flat(),
    ),
  },
  rio1: rioPorts(),
  rio2: rioPorts(),
}
function rioPorts(): Ports {
  return {
    pos: port(65, 10, 'top', 6),
    neg: port(65, 18, 'top', 6),
    'can1-high': port(52, 14, 'left', 6),
    'can1-low': port(52, 22, 'left', 6),
  }
}

const sensorPorts = {
  pos: port(57, 73, 'bottom'),
  neg: port(76, 73, 'bottom'),
  'can1-high': port(104, 73, 'bottom'),
  'can1-low': port(123, 73, 'bottom'),
}
const neoPorts = {
  'phase-a': port(163, 20, 'right'),
  'phase-b': port(163, 34, 'right'),
  'phase-c': port(163, 48, 'right'),
  encoder: port(154, 68, 'right', 9),
}
const components: Record<Exclude<DeviceKind, 'controller'>, Ports> = {
  pdh: distributionPorts(true),
  pdp: distributionPorts(false),
  battery: { pos: port(116, 15, 'top'), neg: port(47, 16, 'top') },
  breaker: { in: port(108, 17, 'top', 10), out: port(71, 100, 'bottom', 10) },
  terminator: { 'can1-high': port(18, 40, 'left'), 'can1-low': port(163, 40, 'right') },
  spark: {
    pos: port(85, 164, 'bottom', 7),
    neg: port(115, 164, 'bottom', 7),
    'phase-a': port(73, 8, 'top', 7),
    'phase-b': port(94, 8, 'top', 7),
    'phase-c': port(115, 8, 'top', 7),
    encoder: port(69, 31, 'top', 9),
    'can1-high': port(26, 136, 'left', 6),
    'can1-low': port(26, 147, 'left', 6),
  },
  talon: {
    pos: port(115, 83, 'right', 11),
    neg: port(65, 83, 'left', 11),
    'can1-high': port(80, 93, 'bottom', 7),
    'can1-low': port(100, 93, 'bottom', 7),
  },
  neo: neoPorts,
  neo550: neoPorts,
  camera: { pos: port(135, 28, 'right'), neg: port(135, 41, 'right') },
  radio: { pos: port(116, 56, 'bottom', 6), neg: port(124, 56, 'bottom', 6) },
  vision: { pos: port(140, 25, 'right', 7), neg: port(140, 36, 'right', 7) },
  cancoder: sensorPorts,
  pigeon2: sensorPorts,
}
export function hardwarePorts(kind: DeviceKind, architecture: Architecture) {
  return kind === 'controller' ? controllers[architecture] : components[kind]
}
const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }
export function orientPort(p: HardwarePort, height: number, rotated?: boolean): HardwarePort {
  return rotated ? { ...p, x: faceWidth - p.x, y: height - p.y, side: opposite[p.side] } : p
}
