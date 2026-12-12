import { turnedSize } from '../../src/hardware/orientation'
import { expect, it } from 'vitest'
import { makeDevice, terminals } from '../../src/engine'
import { hardwareProfiles } from '../../src/hardware/profiles'
import {
  hardwarePorts,
  orientPort,
  faceWidth,
  faceHeight,
} from '../../src/features/simulators/hardwarePorts'
import type { DeviceKind } from '../../src/types/contracts'

it('gives each modeled terminal a distinct physical contact in all four orientations', () => {
  for (const architecture of ['systemcore', 'rio1', 'rio2'] as const) {
    for (const kind of Object.keys(hardwareProfiles) as DeviceKind[]) {
      const device = { ...makeDevice(kind, kind, 0, 0), branchBank: 'all' as const }
      const ports = hardwarePorts(kind, architecture)
      expect(Object.keys(ports).sort()).toEqual(
        terminals(device, architecture)
          .map((pin) => pin.id)
          .sort(),
      )
      for (const angle of [0, 90, 180, 270] as const) {
        const size = turnedSize(faceWidth, faceHeight(kind), angle)
        const placed = Object.values(ports).map((p) => orientPort(p, faceHeight(kind), angle))
        for (const [i, p] of placed.entries()) {
          expect(p.x).toBeGreaterThan(p.diameter / 2)
          expect(p.x + p.diameter / 2).toBeLessThan(size.width)
          expect(p.y).toBeGreaterThan(p.diameter / 2)
          expect(p.y + p.diameter / 2).toBeLessThan(size.height)
          for (const q of placed.slice(i + 1)) {
            expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y))).toBeGreaterThanOrEqual(
              (p.diameter + q.diameter) / 2,
            )
          }
        }
      }
    }
  }
})
