import { z } from 'zod'
import { simulate, type ElectricalDevice } from '../../engine'
import { evaluateModule, moduleMotors } from '../../hardware/moduleFit'
import type { Project } from '../../types/contracts'
import { actuators } from './capstoneModel'
import { analyzeBoard, type Board } from './layoutModel'

const choice = z.object({
  role: z.enum(['drive', 'steer']),
  motor: z.enum(moduleMotors),
  controller: z.enum(['integrated', 'max', 'flex']),
  accessory: z.enum(['none', 'solo', 'dock']),
  adaptation: z.enum(['standard', 'keyed', 'shaft-screw']),
})
const calibration = z.object({ zero: z.string(), sign: z.string() })
export const reviewSchema = z.object({
  hardware: z.object({ drive: choice.optional(), steer: choice.optional() }).default({}),
  encoders: z.record(z.string(), calibration).default({}),
  observedV: z.string().default(''),
})
export type Review = z.infer<typeof reviewSchema>

// Synthetic shaft readings at wheel-forward and after a +90° fixture movement.
export const encoderFixtures = [
  { id: 'encoder1', forward: 35, quarter: 125 },
  { id: 'encoder2', forward: 312, quarter: 222 },
  { id: 'encoder3', forward: 284, quarter: 14 },
  { id: 'encoder4', forward: 66, quarter: 336 },
]
export function calibratedDegrees(raw: number, settings?: z.infer<typeof calibration>) {
  if (!settings?.zero.trim() || !['1', '-1'].includes(settings.sign)) return null
  const zero = Number(settings.zero)
  if (!Number.isFinite(zero) || zero < 0 || zero >= 360) return null
  return (((Number(settings.sign) * (raw - zero)) % 360) + 360) % 360
}

export function reviewChecks(
  project: Project,
  review: Review,
  board: Board | null,
  notes: string,
  result = simulate(project),
) {
  const steerVoltage = result.states.steer2?.voltage
  return [
    {
      label: 'Drive and steering motor selections match this robot and its MK5i interfaces',
      pass: (['drive', 'steer'] as const).every((role) => {
        const selection = review.hardware[role]
        if (!selection || selection.role !== role) return false
        const fit = evaluateModule(selection)
        return (
          fit.mechanical &&
          fit.control &&
          selection.motor === (role === 'drive' ? 'Kraken X60' : 'NEO V1.1') &&
          selection.controller === (role === 'drive' ? 'integrated' : 'max')
        )
      }),
    },
    {
      label:
        'All ten motor controllers have an explicit low-load test limit within the 8 A exercise budget',
      pass: actuators.every((a) => {
        const d: ElectricalDevice | undefined = project.devices.find(
          (item) => item.id === a.id && item.kind === a.kind,
        )
        return d?.currentLimitA != null && d.currentLimitA >= a.loadA && d.currentLimitA <= 8
      }),
    },
    {
      label: 'Four discovered encoders read 0° at forward and +90° at the check position',
      pass: encoderFixtures.every(
        (f) =>
          result.states[f.id]?.discovered &&
          calibratedDegrees(f.forward, review.encoders[f.id]) === 0 &&
          calibratedDegrees(f.quarter, review.encoders[f.id]) === 90,
      ),
    },
    {
      label: 'Saved competition layout fits all installed devices with at least 8 mm planning clearance',
      pass:
        !!board &&
        board.clearance >= 8 &&
        project.devices.every((d) => !!board.placements[d.id]) &&
        analyzeBoard(project, board).findings.length === 0,
    },
    {
      label: 'Repair notes and repeated front-right steering supply measurement recorded',
      pass: Boolean(
        notes.trim() &&
        review.observedV.trim() &&
        project.energized &&
        result.states.steer2?.powered &&
        steerVoltage != null &&
        Math.abs(Number(review.observedV) - steerVoltage) <= 0.05,
      ),
    },
  ]
}
