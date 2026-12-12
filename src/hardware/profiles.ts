import type { Architecture, DeviceKind } from '../types/contracts'

export const hardwareSources = {
  first2027: 'https://www.firstinspires.org/community-blog/2026-systemcore-on-sale-date-update',
  production: 'https://www.firstinspires.org/community-blog/2026-systemcore-pricing-and-availability',
  connectors:
    'https://www.firstinspires.org/community-blog/control-system-update-first-tech-challenge-edition',
  systemcoreCables:
    'https://downloads.limelightvision.io/documents/systemcore_motioncore_cable_specifications.pdf',
  systemcore:
    'https://docs.wpilib.org/en/latest/docs/software/systemcore-info/systemcore-introduction.html',
  testing: 'https://github.com/wpilibsuite/SystemCoreTesting',
  phoenix: 'https://github.com/wpilibsuite/SystemcoreTesting/blob/main/CTR-Phoenix.md',
  rev: 'https://github.com/wpilibsuite/SystemcoreTesting/blob/main/REV.md',
  legacy: 'https://firstfrc.blob.core.windows.net/frc2026/Manual/HTML/2026GameManual.htm',
  rio1: 'https://download.ni.com/support/manuals/374661a.pdf',
  brownouts: 'https://docs.wpilib.org/en/latest/docs/software/roborio-info/roborio-brownouts.html',
  wiring: 'https://docs.wpilib.org/en/latest/docs/hardware/hardware-basics/can-wiring-basics.html',
  address: 'https://docs.wpilib.org/en/latest/docs/software/can-devices/can-addressing.html',
  control:
    'https://docs.wpilib.org/en/stable/docs/getting-started/getting-started-frc-control-system/control-system-hardware.html',
  pdh: 'https://docs.revrobotics.com/ion-control/pdh/specs',
  pdp: 'https://ctre.download/files/user-manual/PDP%20User%27s%20Guide.pdf',
  pdhChannels: 'https://docs.revrobotics.com/ion-control/pdh/troubleshooting',
  pdhBreakers: 'https://docs.revrobotics.com/ion-control/pdh/specs/rev-ato-auto-resetting-breakers',
  atoDatasheet: 'https://www.revrobotics.com/content/docs/REV-11-1860-1863-DS.pdf',
  spark: 'https://docs.revrobotics.com/brushless/spark-max/specs',
  neo550: 'https://docs.revrobotics.com/brushless/neo/550',
  neo: 'https://docs.revrobotics.com/brushless/neo/v1.1',
  sparkWiring: 'https://docs.revrobotics.com/brushless/spark-max/gs/wiring',
  mk5i: 'https://www.swervedrivespecialties.com/products/mk5i-swerve-module',
  sparkCAN: 'https://docs.revrobotics.com/brushless/spark-max/control-interfaces',
  talon: 'https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/talonfx/index.html',
  kraken: 'https://store.ctr-electronics.com/products/kraken-x60',
  cancoder: 'https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/cancoder/index.html',
  cancoderSpecs: 'https://store.ctr-electronics.com/products/cancoder?variant=45815971184813',
  pigeon2Guide: 'https://ctre.download/files/user-manual/Pigeon2%20User%27s%20Guide.pdf',
  pigeon2Revisions: 'https://store.ctr-electronics.com/blogs/news/pigeon-2-0-hardware-update',
  radio: 'https://frc-radio.vivid-hosting.net/overview/wiring-your-radio',
  vision: 'https://docs.limelightvision.io/docs/docs-limelight/getting-started/limelight-3g',
} as const

type SourceId = keyof typeof hardwareSources

export interface BusProfile {
  id: number
  label: string
  terminationOhms: number
  protocol: string
  bitRate: number
}

export interface ArchitectureProfile {
  label: string
  revision: string
  manufacturer: string
  powerConnector: string
  canConnector: string
  stockSoftware: string
  modeledMinimumV: number
  brownoutV?: number
  buses: BusProfile[]
  io: string
  networking: string
  verification: string
  sources: SourceId[]
}

const classicCAN = { terminationOhms: 120, protocol: 'Classical CAN', bitRate: 1_000_000 }
const rioBus = [{ id: 1, label: 'Native CAN', ...classicCAN }]

export const architectureProfiles: Record<Architecture, ArchitectureProfile> = {
  systemcore: {
    label: 'Limelight Systemcore',
    revision: 'Production transition, December 2026',
    manufacturer: 'Limelight Vision',
    powerConnector: 'Bridge / Power (Molex Micro-Fit+). Model exposes supply and return only.',
    canConnector: '2-pin Molex SL, logical CAN-H and CAN-L',
    stockSoftware:
      'WPILib 2027 pre-release test matrix. Confirm the installed image and vendor library versions together.',
    modeledMinimumV: 5,
    buses: Array.from({ length: 5 }, (_, index) => ({
      id: index + 1,
      label: `S${index}`,
      ...classicCAN,
      protocol: 'Classical CAN training model',
    })),
    io: 'Six documented Smart I/O positions, analog input and digital/PWM functions. Check revision-specific bias and pinout.',
    networking: 'Ethernet and USB, with local Wi-Fi used on documented test images for setup.',
    verification:
      'Limelight documents five CAN harnesses. S0–S4 numbering follows test software. The 5 V simulation cutoff and built-in 120 Ω per model bus are teaching assumptions pending production confirmation.',
    sources: [
      'first2027',
      'production',
      'connectors',
      'systemcoreCables',
      'systemcore',
      'testing',
      'phoenix',
      'rev',
    ],
  },
  rio2: {
    label: 'roboRIO 2.0',
    revision: 'NI roboRIO 2.0, 2026 legacy profile',
    manufacturer: 'NI',
    powerConnector: 'Two-position power input',
    canConnector: 'Two-position CAN terminal',
    stockSoftware: '2026_v1.2 or later for the 2026 season under R701',
    modeledMinimumV: 4.5,
    brownoutV: 6.75,
    buses: rioBus,
    io: 'Dedicated DIO, analog, PWM, serial and expansion interfaces',
    networking: 'Ethernet and USB',
    verification:
      'WPILib documents the default 6.75 V output-disable threshold. The model uses 4.5 V as the blackout threshold for training and does not model staged recovery.',
    sources: ['legacy', 'brownouts', 'wiring', 'control'],
  },
  rio1: {
    label: 'roboRIO 1.0',
    revision: 'NI roboRIO, 2026 legacy profile',
    manufacturer: 'NI',
    powerConnector: 'Two-position power input',
    canConnector: 'Two-position CAN terminal',
    stockSoftware: '2026_v1.2 or later for the 2026 season under R701',
    modeledMinimumV: 4.5,
    brownoutV: 6.3,
    buses: rioBus,
    io: 'Dedicated DIO, analog, PWM, serial and expansion interfaces',
    networking: 'Ethernet and USB',
    verification:
      'NI specifies 7–16 V supply. WPILib documents a fixed 6.3 V output-disable threshold and possible blackout below 4.5 V.',
    sources: ['legacy', 'rio1', 'brownouts', 'wiring'],
  },
}

export interface HardwareProfile {
  label: string
  manufacturer: string
  nominalLoadA: number
  minimumV?: number
  maximumV?: number
  dimensionsMm?: readonly [number, number, number]
  can?: { manufacturer: string; type: string; rateHz: number; maxId: number }
  description: string
  sources: SourceId[]
}

export const hardwareProfiles: Record<DeviceKind, HardwareProfile> = {
  battery: {
    label: '12 V FRC battery',
    manufacturer: 'Representative SLA battery',
    nominalLoadA: 0,
    description: 'Single source with adjustable open-circuit voltage and series resistance.',
    sources: ['control'],
  },
  breaker: {
    label: 'Main breaker',
    manufacturer: 'Representative 120 A main breaker',
    nominalLoadA: 0,
    description: 'Manually opened series contact in the positive feed. Current rating is nominal.',
    sources: ['control'],
  },
  pdh: {
    label: 'REV PDH',
    manufacturer: 'REV Robotics',
    nominalLoadA: 0.15,
    minimumV: 4.7,
    maximumV: 18,
    dimensionsMm: [225.425, 111.125, 39.7002],
    can: { manufacturer: 'REV', type: 'power distribution', rateHz: 30, maxId: 62 },
    description:
      'The compact bench exposes four channels. The full bank exposes 20 high-current, three low-current and one switchable channel. The device has a selectable 120 Ω CAN terminator.',
    sources: ['pdh', 'pdhChannels', 'pdhBreakers', 'atoDatasheet'],
  },
  pdp: {
    label: 'CTRE PDP',
    manufacturer: 'CTR Electronics',
    nominalLoadA: 0.15,
    minimumV: 5.5,
    maximumV: 16,
    dimensionsMm: [192.6844, 120.5992, 36.1188],
    can: { manufacturer: 'CTRE', type: 'power distribution', rateHz: 30, maxId: 62 },
    description:
      'Original 16-channel PDP with a 10 A roboRIO fuse, a shared 20 A VRM/PCM fuse, and a 120 Ω CAN end jumper.',
    sources: ['pdp', 'wiring', 'legacy'],
  },
  controller: {
    label: 'Robot controller',
    manufacturer: 'Architecture dependent',
    nominalLoadA: 1.2,
    description: 'Provides a CAN interface and draws current as a lumped electrical load.',
    sources: ['systemcore', 'control'],
  },
  spark: {
    label: 'SPARK MAX',
    manufacturer: 'REV Robotics',
    nominalLoadA: 18,
    minimumV: 5.5,
    maximumV: 24,
    dimensionsMm: [70, 35, 25.5],
    can: { manufacturer: 'REV', type: 'motor controller', rateHz: 100, maxId: 62 },
    description:
      'External motor controller. The power lab combines its supply draw with the attached mechanism load.',
    sources: ['spark', 'sparkCAN'],
  },
  talon: {
    label: 'Kraken X60 / Talon FX',
    manufacturer: 'WestCoast Products / CTR Electronics',
    nominalLoadA: 25,
    minimumV: 6,
    maximumV: 24,
    can: { manufacturer: 'CTRE', type: 'motor controller', rateHz: 100, maxId: 62 },
    description: 'Kraken X60 has an integrated Talon FX. Modeled as a single powered CAN device.',
    sources: ['talon', 'kraken', 'phoenix'],
  },
  terminator: {
    label: '120 Ω terminator',
    manufacturer: 'Generic',
    nominalLoadA: 0,
    description: 'Passive resistance between CAN High and CAN Low.',
    sources: ['wiring'],
  },
  rsl: {
    label: 'Robot signal light',
    manufacturer: 'Representative FRC RSL',
    nominalLoadA: 0,
    description:
      'Two-wire lamp harness from the dedicated controller output. The workbench checks the connection and controller power.',
    sources: ['control', 'systemcoreCables'],
  },
  radio: {
    label: 'VH-109 radio',
    manufacturer: 'Vivid-Hosting',
    nominalLoadA: 0.75,
    maximumV: 19,
    description:
      'Represents the 12 V DC power input. Its virtual 5.5 V cutoff is a training assumption. Power over Ethernet and wireless networking are outside this circuit model.',
    sources: ['radio'],
  },
  vision: {
    label: 'Limelight 3G',
    manufacturer: 'Limelight Vision',
    nominalLoadA: 0.3,
    minimumV: 4.1,
    maximumV: 16,
    dimensionsMm: [80.11, 48.11, 29.46],
    description:
      'Represents the standard 4.1–16 V DC-powered variant. The red-button variant has a different maximum input rating.',
    sources: ['vision'],
  },
  cancoder: {
    label: 'CANcoder',
    manufacturer: 'CTR Electronics',
    nominalLoadA: 0.06,
    minimumV: 6,
    maximumV: 16,
    can: { manufacturer: 'CTRE', type: 'encoder', rateHz: 50, maxId: 62 },
    description:
      'The wired CANcoder has red and black power leads and two CAN pairs. Each pair has a yellow H and a green L. Either pair can connect to the previous device and the other to the next. The simulator models discovery but does not estimate shaft position.',
    sources: ['cancoder', 'cancoderSpecs', 'address'],
  },
  neo: {
    label: 'REV NEO V1.1',
    manufacturer: 'REV Robotics',
    nominalLoadA: 0,
    description:
      'Sensored brushless motor. Connect A, B, C and the six-pin encoder cable to the same SPARK MAX. The controller carries the simulated branch load.',
    sources: ['neo', 'sparkWiring'],
  },
  neo550: {
    label: 'REV NEO 550',
    manufacturer: 'REV Robotics',
    nominalLoadA: 0,
    description:
      'Compact sensored brushless motor. Match the three phases and six-pin encoder cable to one SPARK MAX. Branch draw is set on that controller.',
    sources: ['neo550', 'sparkWiring'],
  },
  camera: {
    label: 'Generic DC camera',
    manufacturer: 'Configurable training device',
    nominalLoadA: 0.3,
    description:
      'Externally powered 12 V camera. Set the branch draw for the camera you want to represent. This generic model exposes its DC input only.',
    sources: [],
  },
  pigeon2: {
    label: 'Pigeon 2.0',
    manufacturer: 'CTR Electronics',
    nominalLoadA: 0.04,
    minimumV: 6,
    maximumV: 28,
    dimensionsMm: [44.958, 44.958, 12.954],
    can: { manufacturer: 'CTRE', type: 'gyro', rateHz: 50, maxId: 62 },
    description:
      'Powered CAN IMU with 22 AWG power leads. The workbench checks power and discovery. CTRE’s original and vS revisions use different firmware.',
    sources: ['pigeon2Guide', 'pigeon2Revisions', 'address'],
  },
}

export const seasonProfile = {
  year: 2027,
  legalMainController: 'systemcore',
  source: hardwareSources.first2027,
  scope:
    'Announced main robot controller requirement only. Overall 2027 inspection is outside this profile.',
} as const

export const branchProfiles = [
  {
    channel: 1,
    physicalChannel: 20,
    label: 'Low-current',
    maxRatingA: 15,
    defaultRatingA: 10,
    bareAWG: [14, 26],
  },
  ...Array.from({ length: 20 }, (_, physicalChannel) => ({
    channel: physicalChannel + 2,
    physicalChannel,
    label: 'High-current',
    maxRatingA: 40,
    defaultRatingA: 40,
    bareAWG: [8, 24],
  })),
  {
    channel: 22,
    physicalChannel: 21,
    label: 'Low-current',
    maxRatingA: 15,
    defaultRatingA: 10,
    bareAWG: [14, 26],
  },
  {
    channel: 23,
    physicalChannel: 22,
    label: 'Low-current',
    maxRatingA: 15,
    defaultRatingA: 10,
    bareAWG: [14, 26],
  },
  {
    channel: 24,
    physicalChannel: 23,
    label: 'Switchable low-current',
    maxRatingA: 15,
    defaultRatingA: 10,
    bareAWG: [14, 26],
  },
]

export interface DistributionBranchProfile {
  channel: number
  physicalChannel: string | number
  label: string
  maxRatingA: number
  defaultRatingA: number
  bareAWG?: number[]
  fixedProtection?: boolean
}

export const legacyPdpBranches: DistributionBranchProfile[] = [
  ...Array.from({ length: 16 }, (_, physicalChannel) => {
    const maxRatingA = physicalChannel < 4 || physicalChannel >= 12 ? 40 : 30
    return {
      channel: physicalChannel + 1,
      physicalChannel,
      label: `${maxRatingA} A maximum`,
      maxRatingA,
      defaultRatingA: maxRatingA,
    }
  }),
  {
    channel: 17,
    physicalChannel: 'roboRIO',
    label: 'roboRIO fuse',
    maxRatingA: 10,
    defaultRatingA: 10,
    bareAWG: [16, 24],
    fixedProtection: true,
  },
  {
    channel: 18,
    physicalChannel: 'VRM / PCM',
    label: 'Shared VRM/PCM fuse',
    maxRatingA: 20,
    defaultRatingA: 20,
    bareAWG: [16, 24],
    fixedProtection: true,
  },
]
