import { z } from 'zod'
import { hardwareProfiles } from '../../hardware/profiles'
import type { DeviceKind, Project } from '../../types/contracts'
export interface Placement {
  x: number
  y: number
  angle: 0 | 90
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
export function bounds(kind: DeviceKind, p: Placement) {
  const dims = hardwareProfiles[kind].dimensionsMm ?? footprints[kind],
    [w, h] = dims
  return { x: p.x, y: p.y, w: p.angle === 0 ? w : h, h: p.angle === 0 ? h : w }
}
export function defaultBoard(p: Project): Board {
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
    ...bounds(d.kind, board.placements[d.id]),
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
  angle: z.union([z.literal(0), z.literal(90)]),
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
