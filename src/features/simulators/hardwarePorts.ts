import { canCenters, faceOffset } from '../../hardware/systemcoreLayout'
import { encoderMount } from '../../hardware/mk5iLayout'
import type { Architecture, DeviceKind, QuarterTurn } from '../../types/contracts'
import { branchProfiles, legacyPdpBranches } from '../../hardware/profiles'

import { turnedPoint, turnedSide, type Side } from '../../hardware/orientation'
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
        pos: port(111, 188, 'bottom'),
        neg: port(128, 188, 'bottom'),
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
      const x = left ? (hub ? 49 : 35) : hub ? 131 : 145
      const side = left ? 'left' : 'right'
      pins['out' + channel] = port(x, y + (left ? 3.1 : -3.1), side, 5.4)
      pins['return' + channel] = port(x, y + (left ? -3.1 : 3.1), side, 5.4)
    } else if (hub && typeof physicalChannel === 'number') {
      const y = 149 + (physicalChannel - 20) * 8
      pins['out' + channel] = port(46, y - 1.95, 'left', 3.5)
      pins['return' + channel] = port(46, y + 1.95, 'left', 3.5)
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
// Separate pair handles sideways for routing. They represent conductors, not a pinout.
function controllerPort(x: number, y: number, side: Side = 'top', size = 5.5) {
  return port(x + faceOffset.x, y + faceOffset.y, side, size)
}
const controllers: Record<Architecture, Ports> = {
  systemcore: {
    ethernet: controllerPort(125, 29.5, 'right', 10),
    rsl: controllerPort(8, 57.5, 'bottom', 6),
    pos: controllerPort(26.6, 10),
    neg: controllerPort(32.6, 10),
    ...Object.fromEntries(
      canCenters.flatMap((x, i) => [
        ['can' + (i + 1) + '-high', controllerPort(x - 3, 7.2)],
        ['can' + (i + 1) + '-low', controllerPort(x + 3, 7.2)],
      ]),
    ),
  },
  rio1: rioPorts(),
  rio2: rioPorts(),
}
function rioPorts(): Ports {
  return {
    ethernet: port(106.5, 13, 'top', 8),
    rsl: port(76.5, 12, 'top', 6),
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
  rsl: { rsl: port(90, 69, 'bottom', 9) },
  radio: {
    aux1: port(58, 55, 'bottom', 9),
    aux2: port(88, 55, 'bottom', 9),
    pos: port(116, 56, 'bottom', 6),
    neg: port(124, 56, 'bottom', 6),
  },
  vision: {
    ethernet: port(46, 37, 'left', 9),
    pos: port(140, 25, 'right', 7),
    neg: port(140, 36, 'right', 7),
  },
  cancoder: {
    pos: port(56, 73, 'bottom'),
    neg: port(67, 73, 'bottom'),
    'can1-high': port(82, 73, 'bottom'),
    'can1-low': port(94, 73, 'bottom'),
    'can-thru-high': port(110, 73, 'bottom'),
    'can-thru-low': port(122, 73, 'bottom'),
  },
  pigeon2: sensorPorts,
}
export function hardwarePorts(kind: DeviceKind, architecture: Architecture) {
  return kind === 'controller' ? controllers[architecture] : components[kind]
}
// The mounted encoder's lead edge follows the MK5i plate diagonal.
export function orientPort(
  p: HardwarePort,
  height: number,
  angle: QuarterTurn,
  mountedEncoder = false,
): HardwarePort {
  let { x, y } = p
  if (mountedEncoder) {
    const dx = x - encoderMount.x,
      dy = y - encoderMount.y
    const radians = (encoderMount.degrees * Math.PI) / 180
    x = encoderMount.x + dx * Math.cos(radians) - dy * Math.sin(radians)
    y = encoderMount.y + dx * Math.sin(radians) + dy * Math.cos(radians)
  }
  return { ...p, ...turnedPoint(x, y, faceWidth, height, angle), side: turnedSide(p.side, angle) }
}

// A mounted portrait is cropped to the hardware so its face and pick area
// have the same physical scale as the module.
export function faceWindow(kind: DeviceKind, angle: QuarterTurn, mounted = false) {
  const h = faceHeight(kind)
  let x = 0,
    w = faceWidth,
    bottom = h
  if (mounted && kind === 'talon') {
    x = 39
    w = 102
  }
  if (mounted && kind === 'cancoder') {
    x = 52
    w = 92
    bottom = 98
  }
  const a = turnedPoint(x, 0, faceWidth, h, angle),
    b = turnedPoint(x + w, bottom, faceWidth, h, angle)
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}
