import { z } from 'zod'
export const motors = {
  neo: {
    label: 'REV SPARK Flex · NEO Vortex',
    rpm: 6784,
    noLoadA: 3.6,
    stallA: 211,
    stallNm: 3.6,
    source: 'https://docs.revrobotics.com/brushless/neo/vortex',
  },
  neo11: {
    label: 'REV SPARK MAX · NEO V1.1',
    rpm: 5676,
    noLoadA: 1.8,
    stallA: 105,
    stallNm: 2.6,
    source: 'https://docs.revrobotics.com/brushless/neo/v1.1',
  },
  neo550: {
    label: 'REV SPARK MAX · NEO 550',
    rpm: 11000,
    noLoadA: 1.4,
    stallA: 100,
    stallNm: 0.97,
    source: 'https://docs.revrobotics.com/brushless/neo/550',
  },
  kraken: {
    label: 'CTRE Talon FX · Kraken X60',
    rpm: 6000,
    noLoadA: 2,
    stallA: 366,
    stallNm: 7.09,
    source:
      'https://docs.wcproducts.com/welcome/electronics/kraken-x60/kraken-x60-motor/overview-and-features/motor-performance',
  },
}
export type MotorChoice = keyof typeof motors
export type Control = 'duty' | 'position' | 'velocity'
export interface MotorConfig {
  motor: MotorChoice
  limit: number
  invert: boolean
  reverseSensor: boolean
  offset: number
  neutral: 'coast' | 'brake'
  sensor: 'relative' | 'absolute'
}
export const initialMotorConfig: MotorConfig = {
  motor: 'neo',
  limit: 55,
  invert: false,
  reverseSensor: false,
  offset: 0,
  neutral: 'coast',
  sensor: 'relative',
}
const savedConfig = z
  .object({
    motor: z.enum(['neo', 'neo11', 'neo550', 'kraken']),
    limit: z.number().min(0).max(350),
    invert: z.boolean(),
    reverseSensor: z.boolean(),
    offset: z.number().min(-180).max(180),
    neutral: z.enum(['coast', 'brake']),
    sensor: z.enum(['relative', 'absolute']),
  })
  .partial()
export function loadMotorConfig(value: unknown): MotorConfig {
  const saved = savedConfig.safeParse(value)
  return saved.success ? { ...initialMotorConfig, ...saved.data } : initialMotorConfig
}

export const stepSeconds = 0.05
export const wrapDegrees = (angle: number) => (((angle % 360) + 540) % 360) - 180

// Invert the same voltage/speed relationship used by motorPoint. Feedback
// corrects the remaining speed error at each 50 ms observation.
export function feedbackDuty(
  motor: (typeof motors)[MotorChoice],
  rpm: number,
  voltage: number,
  load: number,
) {
  if (!voltage || !rpm) return 0
  const resistance = 12 / motor.stallA
  const current = motor.noLoadA + (load * (motor.stallA - motor.noLoadA)) / motor.stallNm
  const backEmf = (Math.abs(rpm) * (12 - motor.noLoadA * resistance)) / motor.rpm
  return (Math.sign(rpm) * (backEmf + current * resistance)) / voltage
}
export function bound(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
export function motorPoint(
  motor: (typeof motors)[MotorChoice],
  voltage: number,
  duty: number,
  loadNm: number,
  limitA: number,
) {
  const resistance = 12 / motor.stallA
  const torqueConstant = motor.stallNm / (motor.stallA - motor.noLoadA)
  const backEmf = (12 - motor.noLoadA * resistance) / motor.rpm
  const availableV = Math.abs(duty) * voltage
  const requested = motor.noLoadA + loadNm / torqueConstant
  const current = Math.min(availableV / resistance, requested, limitA)
  const moving = current >= requested && availableV > 0
  const speed = moving ? Math.max(0, (availableV - current * resistance) / backEmf) * Math.sign(duty) : 0
  const torque = current > motor.noLoadA ? (current - motor.noLoadA) * torqueConstant : 0
  const effectiveDuty = voltage ? (moving ? Math.abs(duty) : (current * resistance) / voltage) : 0
  return {
    speed,
    torque,
    current,
    supply: current * effectiveDuty,
    heat: current ** 2 * resistance,
    stalled: !moving && Math.abs(duty) > 0.02,
  }
}
