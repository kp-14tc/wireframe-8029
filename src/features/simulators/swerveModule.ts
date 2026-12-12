import { corners, mountSlot } from '../../hardware/mk5iLayout'
import type { Device, Project, SwerveCorner } from '../../types/contracts'
import { makeDevice } from '../../engine/model'

export type LibraryKind = Device['kind'] | 'mk5i'

// Keep the three actual CAN devices in the electrical graph. The shared ID is mechanical.
export function makeMk5i(
  project: Project,
  groupId: string,
  x: number,
  y: number,
  corner?: SwerveCorner,
): Device[] {
  if (project.devices.length > 97) return []
  const used = new Set(
    project.devices.filter((d) => d.kind === 'talon' || d.kind === 'cancoder').map((d) => d.canId),
  )
  const ids = Array.from({ length: 63 }, (_, i) => (i + 1) % 63).filter((id) => !used.has(id))
  if (ids.length < 3) return []
  const number = new Set(project.devices.flatMap((d) => (d.mk5i ? [d.mk5i.id] : []))).size + 1
  return (
    [
      ['drive', 'talon', 'Drive X60'],
      ['steer', 'talon', 'Steer X60'],
      ['encoder', 'cancoder', 'CANcoder'],
    ] as const
  ).map(([role, kind, label], i) => {
    const angle = corners[corner ?? 'fl'].angle
    const at = mountSlot(role, angle)
    return {
      ...makeDevice(kind, groupId + '-' + role, x + at.x, y + at.y),
      name: `MK5i ${number} · ${label}`,
      canId: ids[i],
      rotation: role === 'drive' ? (((angle + 270) % 360) as 0 | 90 | 180 | 270) : angle,
      mk5i: { id: groupId, role, corner },
    }
  })
}

export function movedPositions(devices: Device[], id: string, position: { x: number; y: number }) {
  const dragged = devices.find((device) => device.id === id)
  if (!dragged?.mk5i) return { [id]: position }
  return Object.fromEntries(
    devices
      .filter((d) => d.mk5i?.id === dragged.mk5i?.id)
      .map((d) => [
        d.id,
        {
          x: d.x + (position.x - dragged.x),
          y: d.y + (position.y - dragged.y),
        },
      ]),
  )
}
