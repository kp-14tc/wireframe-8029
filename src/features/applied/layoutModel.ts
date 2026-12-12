import {
  mk5iCenter,
  mk5iEnvelopeMm,
  corners,
  moduleFacing,
  mountingCenter,
} from '../../hardware/mk5iLayout'
import { deviceAngle, turnedSize, nextTurn } from '../../hardware/orientation'
import { systemcoreFootprint } from '../../hardware/systemcoreLayout'
import { z } from 'zod'
import { hardwareProfiles } from '../../hardware/profiles'
import type { DeviceKind, Device, Project, QuarterTurn, SwerveCorner } from '../../types/contracts'
export interface Placement {
  x: number
  y: number
  angle: QuarterTurn
}
export interface Board {
  width: number
  height: number
  clearance: number
  placements: Record<string, Placement>
}
const footprints: Record<DeviceKind, [number, number]> = {
  cancoder: [40, 40],
  pigeon2: [45, 45],
  vision: [80, 48],
  neo: [65, 60],
  neo550: [56, 35],
  camera: [65, 45],
  rsl: [40, 40],
  radio: [120, 65],
  battery: [180, 80],
  breaker: [75, 44],
  pdh: [225.425, 111.125],
  pdp: [193, 121],
  controller: [145, 80],
  spark: [70, 35],
  talon: [85, 60],
  terminator: [34, 18],
}
export function bounds(
  device: DeviceKind | Device,
  p: Placement,
  architecture: Project['architecture'] = 'systemcore',
) {
  const kind = typeof device === 'string' ? device : device.kind
  const dims =
    kind === 'controller' && architecture === 'systemcore'
      ? systemcoreFootprint
      : typeof device !== 'string' && device.mk5i && kind === 'talon'
        ? [60, 60]
        : (hardwareProfiles[kind].dimensionsMm ?? footprints[kind])
  const { width: w, height: h } = turnedSize(dims[0], dims[1], p.angle)
  return { x: p.x, y: p.y, w, h }
}

export function moduleCorner(d: Device) {
  return (
    d.mk5i?.corner ?? (Object.keys(corners) as SwerveCorner[]).find((c) => d.mk5i?.id === 'mk5i-' + c)
  )
}
export function moduleOutline(p: Project, board: Board, id: string) {
  const members = p.devices
    .filter((d) => d.mk5i?.id === id)
    .map((d) => {
      const b = bounds(d, board.placements[d.id], p.architecture)
      return { ...d, x: b.x + b.w / 2, y: b.y + b.h / 2 }
    })
  const anchor = members.find((d) => d.mk5i?.role === 'encoder') ?? members[0]
  if (!anchor) return null
  const angle = moduleFacing(members)
  const center = mountingCenter(anchor.mk5i!.role, angle)
  return { x: anchor.x - center.x, y: anchor.y - center.y, angle }
}
export function turnBoardModule(p: Project, board: Board, id: string): Board {
  const box = moduleOutline(p, board, id)
  if (!box) return board
  const cx = box.x + mk5iEnvelopeMm / 2,
    cy = box.y + mk5iEnvelopeMm / 2
  const placements = { ...board.placements }
  for (const d of p.devices.filter((d) => d.mk5i?.id === id)) {
    const pos = placements[d.id],
      angle = nextTurn(pos.angle)
    const a = bounds(d, pos),
      b = bounds(d, { ...pos, angle })
    placements[d.id] = {
      angle,
      x: cx - (pos.y + a.h / 2 - cy) - b.w / 2,
      y: cy + (pos.x + a.w / 2 - cx) - b.h / 2,
    }
  }
  return { ...board, placements }
}
function chassisBoard(p: Project): Board {
  const width = 750,
    height = 750,
    clearance = 8
  const placements: Board['placements'] = {}
  const modules = new Map(
    p.devices.flatMap((d) => (d.mk5i ? [[d.mk5i.id, moduleCorner(d)] as const] : [])),
  )
  const freeCorners = (Object.keys(corners) as SwerveCorner[]).filter(
    (c) => ![...modules.values()].includes(c),
  )
  const origins = new Map<string, { x: number; y: number; corner: SwerveCorner }>()
  let extraSlots = 0
  function serviceSlot() {
    const i = extraSlots++
    return { x: 12 + (i % 3) * 245, y: height + 12 + Math.floor(i / 3) * 240 }
  }
  const occupied = new Set<SwerveCorner>()
  for (const [id, preferred] of modules) {
    const corner = preferred && !occupied.has(preferred) ? preferred : freeCorners.shift()
    if (corner) {
      occupied.add(corner)
      origins.set(id, {
        x: corner.endsWith('r') ? width - 12 - mk5iEnvelopeMm : 12,
        y: corner.startsWith('r') ? height - 12 - mk5iEnvelopeMm : 12,
        corner,
      })
    } else {
      origins.set(id, { ...serviceSlot(), corner: 'fl' })
    }
  }
  const electronics: Record<string, [number, number]> = {
    battery: [265, 30],
    breaker: [463, 50],
    pdh: [262, 200],
    controller: [300, 394],
    imu: [235, 570],
    rsl: [460, 440],
    radio: [365, 560],
    'end-1': [230, 705],
    'end-2': [485, 705],
  }
  for (const d of p.devices) {
    const angle = deviceAngle(d),
      size = bounds(d, { x: 0, y: 0, angle }, p.architecture)
    if (d.mk5i) {
      const { x, y, corner } = origins.get(d.mk5i.id)!
      const center = mk5iCenter(d.mk5i.role, corner)
      const facing = moduleFacing(p.devices.filter((member) => member.mk5i?.id === d.mk5i!.id))
      const mountedAngle = ((angle + corners[corner].angle - facing + 360) % 360) as QuarterTurn
      placements[d.id] = {
        x: x + center.x - size.w / 2,
        y: y + center.y - size.h / 2,
        angle: mountedAngle,
      }
    } else if (electronics[d.id]) {
      const [x, y] = electronics[d.id]
      placements[d.id] = { x, y, angle }
    } else {
      placements[d.id] = { ...serviceSlot(), angle }
    }
  }
  return { width, height: height + Math.ceil(extraSlots / 3) * 240, clearance, placements }
}

export function defaultBoard(p: Project): Board {
  if (p.devices.some((d) => d.mk5i)) return chassisBoard(p)
  const cols = 3,
    rows = Math.ceil(p.devices.length / cols)
  return {
    width: 750,
    height: Math.max(390, rows * 130),
    clearance: 8,
    placements: Object.fromEntries(
      p.devices.map((d, i) => [
        d.id,
        { x: 12 + (i % cols) * 245, y: 12 + Math.floor(i / cols) * 130, angle: 0 },
      ]),
    ),
  }
}
export function analyzeBoard(p: Project, board: Board) {
  const boxes = p.devices.map((d) => ({
    id: d.id,
    name: d.name,
    ...bounds(d, board.placements[d.id], p.architecture),
  }))
  const findings: string[] = []
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i],
      c = board.clearance
    if (a.x < c || a.y < c || a.x + a.w + c > board.width || a.y + a.h + c > board.height)
      findings.push(a.name + ' encroaches on the board boundary or service margin.')
    for (const b of boxes.slice(i + 1))
      if (a.x < b.x + b.w + c && a.x + a.w + c > b.x && a.y < b.y + b.h + c && a.y + a.h + c > b.y)
        findings.push(a.name + ' and ' + b.name + ' overlap or lack the selected clearance.')
  }
  const centers = new Map(boxes.map((b) => [b.id, [b.x + b.w / 2, b.y + b.h / 2]]))
  const routes = p.wires.flatMap((w) => {
    const a = centers.get(w.a.split(':')[0]),
      b = centers.get(w.b.split(':')[0])
    return a && b ? [{ id: w.id, a, b, mm: Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) }] : []
  })
  return { boxes, findings, routes, length: routes.reduce((sum, r) => sum + r.mm, 0) }
}

const position = z.object({
  x: z.number(),
  y: z.number(),
  angle: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
})
export const boardSchema = z.object({
  width: z.number().min(100).max(3000),
  height: z.number().min(100).max(3000),
  clearance: z.number().min(0).max(100),
  placements: z.record(z.string(), position),
})

export function layoutKey(project: Project, capstone = false) {
  return (
    (capstone ? 'capstone-' : '') +
    'layout-' +
    project.architecture +
    '-' +
    project.devices
      .map((d) => d.id + ':' + d.kind)
      .sort()
      .join('|')
  )
}
