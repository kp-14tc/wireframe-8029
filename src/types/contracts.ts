export type Architecture = 'systemcore' | 'rio2' | 'rio1'
export type DeviceKind =
  | 'battery'
  | 'breaker'
  | 'pdh'
  | 'pdp'
  | 'controller'
  | 'spark'
  | 'talon'
  | 'terminator'
  | 'rsl'
  | 'radio'
  | 'vision'
  | 'cancoder'
  | 'pigeon2'
  | 'neo'
  | 'neo550'
  | 'camera'
export type Signal =
  | 'positive'
  | 'negative'
  | 'high'
  | 'low'
  | 'phaseA'
  | 'phaseB'
  | 'phaseC'
  | 'encoder'
  | 'ethernet'
  | 'rsl'
export interface Terminal {
  id: string
  label: string
  signal: Signal
  bus?: number
}
export type QuarterTurn = 0 | 90 | 180 | 270
export type SwerveCorner = 'fl' | 'fr' | 'rl' | 'rr'
export interface Device {
  rotation?: QuarterTurn
  /** Old project files stored a half-turn as a boolean. */
  rotated?: boolean
  id: string
  kind: DeviceKind
  name: string
  x: number
  y: number
  canId: number
  loadA: number
  mk5i?: { id: string; corner?: SwerveCorner; role: 'drive' | 'steer' | 'encoder' }
}
export interface RoutePin {
  x: number
  y: number
  through?: string[]
}
export interface Wire {
  route?: RoutePin[]
  id: string
  a: string
  b: string
  lengthM: number
  awg: number
  extraOhms: number
}
export interface Project {
  version: 1
  name: string
  architecture: Architecture
  devices: Device[]
  wires: Wire[]
  energized: boolean
  batteryV: number
  internalOhms: number
}
export interface Finding {
  code: string
  severity: 'error' | 'warning' | 'info'
  message: string
  device?: string
}
export interface DeviceState {
  powered: boolean
  discovered: boolean
  voltage: number | null
  bus: number | null
}
export interface Simulation {
  states: Record<string, DeviceState>
  findings: Finding[]
  currentA: number
  loadedV: number
  buses: { id: number; ohms: number | null; devices: string[] }[]
}
export interface Source {
  id: string
  title: string
  org: string
  url: string
  claims: string[]
  revision: string
  season: string
  checked: string
  status: string
  firmware?: string
  software?: string
  product?: string
}
export interface Question {
  prompt: string
  choices: string[]
  answer: number
  explanation: string
}
export interface Lesson {
  id: string
  unit: number
  title: string
  goal: string
  minutes: number
  sections: { title: string; body: string }[]
  exercise: string
  lab?: string
  sources: string[]
  check: Question
}
export interface Unit {
  id: number
  title: string
  summary: string
}
export interface Attempt {
  lesson: string
  passed: boolean
  date: string
  mode: 'lesson' | 'practice' | 'placement' | 'lab'
  assessment?: string
  question?: string
  hints?: number
  firstTry?: boolean
}
