// SDS MK5i Layout Drawing, Rev 1: 7.45 in across the housing in each direction.
// The wheel/encoder and motor centers are approximate plan-view locations.
import { turnedPoint } from './orientation'
import type { QuarterTurn, SwerveCorner } from '../types/contracts'
export const mk5iEnvelopeMm = 7.45 * 25.4
export const corners: Record<SwerveCorner, { name: string; angle: QuarterTurn }> = {
  fl: { name: 'Front left', angle: 0 },
  fr: { name: 'Front right', angle: 90 },
  rr: { name: 'Rear right', angle: 180 },
  rl: { name: 'Rear left', angle: 270 },
}
type Role = 'drive' | 'steer' | 'encoder'
// Rotate the CANcoder about its shaft in hardware portrait coordinates.
export const encoderMount = { x: 89, y: 40, degrees: -45 }
export const wheelAxis = { x: 66, y: 66 }
export const mk5iScale = 2.2
export function mountingCenter(role: Role, angle: QuarterTurn) {
  const [x, y] = { drive: [159, 55], steer: [55, 159], encoder: [wheelAxis.x, wheelAxis.y] }[role]
  return turnedPoint(x, y, mk5iEnvelopeMm, mk5iEnvelopeMm, angle)
}

export function moduleFacing(
  members: { x: number; y: number; mk5i?: { role: string; corner?: SwerveCorner } }[],
): QuarterTurn {
  const drive = members.find((d) => d.mk5i?.role === 'drive'),
    encoder = members.find((d) => d.mk5i?.role === 'encoder')
  if (!drive || !encoder) {
    const steer = members.find((d) => d.mk5i?.role === 'steer')
    if (steer && encoder)
      return ((moduleFacing([{ ...steer, mk5i: { role: 'drive' } }, encoder]) + 270) %
        360) as QuarterTurn
    if (drive && steer) {
      const dx = drive.x - steer.x,
        dy = drive.y - steer.y
      return dx >= 0 ? (dy <= 0 ? 0 : 90) : dy >= 0 ? 180 : 270
    }
    return corners[members[0]?.mk5i?.corner ?? 'fl'].angle
  }
  const dx = drive.x - encoder.x,
    dy = drive.y - encoder.y
  return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 0 : 180) : dy >= 0 ? 90 : 270
}

export function mk5iCenter(role: Role, corner: SwerveCorner) {
  return mountingCenter(role, corners[corner].angle)
}

// Persisted workbench coordinates use these three placement slots. Their
// positions identify the plate even when individual motor faces are clocked.
export function mountSlot(role: Role, angle: QuarterTurn) {
  const [x, y] = { drive: [202, 0], steer: [0, 202], encoder: [0, 0] }[role]
  return turnedPoint(x, y, 202, 202, angle)
}
