import { mountSlot, mountingCenter, moduleFacing, mk5iScale } from '../../hardware/mk5iLayout'
import { deviceAngle, turnedPoint, turnedSide, nextTurn, turnedSize } from '../../hardware/orientation'
import type { Architecture, Device, QuarterTurn } from '../../types/contracts'
import { diagramTerminals, type BenchDevice } from './benchModel'
import { faceHeight, faceWidth, faceWindow, hardwarePorts, orientPort } from './hardwarePorts'
import { labelStrip, type Contact, type Point } from './wireRouting'

export const schematicWidth = 182
export const schematicHeight = (pins: number) => 54 + 24 * Math.ceil(pins / 2)
export function schematicPin(index: number) {
  return {
    x: index % 2 ? schematicWidth : 0,
    y: 54 + 24 * Math.floor(index / 2) + 6,
    side: index % 2 ? ('right' as const) : ('left' as const),
  }
}
function portraitWidth(d: Device) {
  if (d.mk5i) return faceWidth * mk5iScale * (d.mk5i.role === 'encoder' ? 32 / 50 : 60 / 98)
  if (d.kind === 'breaker') return 218
  if (d.kind === 'battery' || d.kind === 'pdh' || d.kind === 'pdp') return 224
  return 248
}
export function portraitGeometry(d: Device, architecture: Architecture, angle = deviceAngle(d)) {
  const h = faceHeight(d.kind),
    scale = portraitWidth(d) / faceWidth
  const size = faceWindow(d.kind, angle, !!d.mk5i)
  const sides = Object.values(hardwarePorts(d.kind, architecture)).map(
    (p) => orientPort(p, h, angle).side,
  )
  const top = sides.filter((s) => s === 'bottom').length > sides.filter((s) => s === 'top').length
  return {
    width: size.width * scale,
    height: size.height * scale,
    offset: top ? labelStrip : 0,
    labelSide: top ? ('top' as const) : ('bottom' as const),
  }
}
export function rotationEdit(d: BenchDevice, arch: Architecture, realistic: boolean) {
  const current = deviceAngle(d),
    rotation = nextTurn(current)
  if (d.mk5i) return { rotation, rotated: undefined, x: d.x, y: d.y }
  const h = schematicHeight(diagramTerminals(d, arch).length)
  const box = (a: QuarterTurn) =>
    realistic ? portraitGeometry(d, arch, a) : { ...turnedSize(schematicWidth, h, a), offset: 0 }
  const before = box(current),
    after = box(rotation)
  return {
    rotation,
    rotated: undefined,
    x: d.x + (before.width - after.width) / 2,
    y: d.y + before.offset - after.offset + (before.height - after.height) / 2,
  }
}

export function workspaceModules(devices: BenchDevice[]) {
  const groups = new Map<string, BenchDevice[]>()
  for (const d of devices)
    if (d.mk5i) {
      const members = groups.get(d.mk5i.id)
      if (members) members.push(d)
      else groups.set(d.mk5i.id, [d])
    }
  return new Map(
    Array.from(groups, ([id, members]) => {
      const angle = moduleFacing(members)
      const anchor = members.find((d) => d.mk5i!.role === 'encoder') ?? members[0]
      const slot = mountSlot(anchor.mk5i!.role, angle)
      return [id, { x: anchor.x - slot.x, y: anchor.y - slot.y, angle, members }]
    }),
  )
}
export function mountedPosition(
  d: BenchDevice,
  frame: { x: number; y: number; angle: QuarterTurn },
  arch: Architecture,
  realistic: boolean,
) {
  const role = d.mk5i!.role,
    local = mountingCenter(role, frame.angle),
    angle = deviceAngle(d)
  const axis = { x: frame.x + local.x * mk5iScale, y: frame.y + local.y * mk5iScale }
  if (!realistic) {
    const size = turnedSize(schematicWidth, schematicHeight(diagramTerminals(d, arch).length), angle)
    return { x: axis.x - size.width / 2, y: axis.y - size.height / 2 }
  }
  const face = portraitGeometry(d, arch),
    crop = faceWindow(d.kind, angle, true)
  const pivot = turnedPoint(
    role === 'encoder' ? 89 : 90,
    role === 'encoder' ? 40 : 55,
    faceWidth,
    faceHeight(d.kind),
    angle,
  )
  const scale = face.width / crop.width
  return { x: axis.x - (pivot.x - crop.x) * scale, y: axis.y - (pivot.y - crop.y) * scale - face.offset }
}
export function rotateModule(devices: BenchDevice[], group: string) {
  const frame = workspaceModules(devices).get(group)
  if (!frame) return devices
  return devices.map((d) => {
    if (d.mk5i?.id !== group) return d
    const slot = mountSlot(d.mk5i.role, nextTurn(frame.angle))
    return {
      ...d,
      x: frame.x + slot.x,
      y: frame.y + slot.y,
      rotation: nextTurn(deviceAngle(d)),
      rotated: undefined,
    }
  })
}

// Draw wires from the same terminal centres as the handles. This also allows
// planning the complete board before React Flow has measured its first node.
export function wiringBoard(
  devices: BenchDevice[],
  architecture: Architecture,
  realistic: boolean,
  moving: Record<string, Point> = {},
) {
  const modules = workspaceModules(devices)
  const contacts = new Map<string, Contact>()
  const boxes = devices.map((device) => {
    const angle = deviceAngle(device)
    const origin = device.mk5i
      ? mountedPosition(device, modules.get(device.mk5i.id)!, architecture, realistic)
      : device
    const drag = moving[device.id]
    const left = origin.x + (drag ? drag.x - device.x : 0)
    const top = origin.y + (drag ? drag.y - device.y : 0)
    const pins = diagramTerminals(device, architecture)
    if (realistic) {
      const face = portraitGeometry(device, architecture)
      const crop = faceWindow(device.kind, angle, !!device.mk5i)
      const scale = face.width / crop.width
      const ports = hardwarePorts(device.kind, architecture)
      for (const pin of pins) {
        const p = orientPort(
          ports[pin.id],
          faceHeight(device.kind),
          angle,
          device.mk5i?.role === 'encoder',
        )
        contacts.set(device.id + ':' + pin.id, {
          device: device.id,
          x: left + (p.x - crop.x) * scale,
          y: top + face.offset + (p.y - crop.y) * scale,
          side: p.side,
        })
      }
      return {
        id: device.id,
        left,
        top,
        right: left + face.width,
        bottom: top + face.height + labelStrip,
        labelSide: face.labelSide,
      }
    }
    const height = schematicHeight(pins.length)
    const size = turnedSize(schematicWidth, height, angle)
    for (const [i, pin] of pins.entries()) {
      const base = schematicPin(i)
      const p = turnedPoint(base.x, base.y, schematicWidth, height, angle)
      contacts.set(device.id + ':' + pin.id, {
        device: device.id,
        x: left + p.x,
        y: top + p.y,
        side: turnedSide(base.side, angle),
      })
    }
    return { id: device.id, left, top, right: left + size.width, bottom: top + size.height }
  })
  return { boxes, contacts, modules }
}
