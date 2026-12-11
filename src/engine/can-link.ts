export type FrameFormat = 'classic' | 'fd'

export const canLinkSources = {
  protocol: 'https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/',
  bosch: 'https://www.bosch-semiconductors.com/media/ip_modules/pdf_2/m_can/mcan_users_manual_v331.pdf',
  faultStates:
    'https://www.bosch-semiconductors.com/media/ip_modules/xs_can_r01d0_fmm_user_manual_v1-2.pdf',
  counters:
    'https://onlinedocs.microchip.com/oxy/GUID-B822915F-C375-4172-91BD-AB6F326EB783-en-US-1/GUID-92EF898E-482E-4A30-9958-06ECCF3B751B.html',
  recovery:
    'https://onlinedocs.microchip.com/oxy/GUID-199548F4-607C-436B-80C7-E4F280C1CAD2-en-US-10/GUID-A875371E-305C-4502-A375-80D40B5942C4.html',
  physical: 'https://www.ti.com/document-viewer/lit/html/SSZTCN3',
  systemcore:
    'https://downloads.limelightvision.io/documents/systemcore_motioncore_cable_specifications.pdf',
  testFd: 'https://github.com/LimelightVision/systemcore-os-public#alpha-17-and-beta-17',
  legacy: 'https://docs.wpilib.org/en/latest/docs/hardware/hardware-basics/can-wiring-basics.html',
  motioncore:
    'https://www.firstinspires.org/community-blog/control-system-update-first-tech-challenge-edition',
} as const

export interface LinkProfile {
  label: string
  formats: readonly FrameFormat[]
  dataRatesMbps: readonly number[]
  evidence: string
  source: keyof typeof canLinkSources
}

export const linkProfiles = {
  systemcore: {
    label: 'Systemcore native S0–S4',
    formats: ['classic'],
    dataRatesMbps: [1],
    evidence:
      'Limelight documents five bus harnesses. This planning profile uses Classical CAN only. Production FD modes and speeds remain to be verified.',
    source: 'systemcore',
  },
  systemcoreTest: {
    label: 'Systemcore S3/S4 · Alpha/Beta 17',
    formats: ['classic', 'fd'],
    dataRatesMbps: [1, 5],
    evidence:
      'Limelight reports a 5 Mbit/s FD test on S3 and S4 in the Alpha/Beta 17 notes. The two can share controller-side resources. This lab estimates one wire bus at a time.',
    source: 'testFd',
  },
  legacy: {
    label: 'roboRIO native',
    formats: ['classic'],
    dataRatesMbps: [1],
    evidence: 'The legacy native CAN profile exercises Classical CAN without an external adapter.',
    source: 'legacy',
  },
  motioncoreBridge: {
    label: 'Motioncore Bridge · pre-release',
    formats: ['fd'],
    dataRatesMbps: [1, 2, 5],
    evidence:
      'FIRST describes CAN FD between Systemcore and Motioncore. The selectable data rates are illustrative inputs. They do not specify hardware limits or Bridge configuration.',
    source: 'motioncore',
  },
  motioncoreDevice: {
    label: 'Motioncore device port · pre-release',
    formats: ['classic'],
    dataRatesMbps: [1],
    evidence:
      'FIRST describes 20 point-to-point 1 Mbit/s device ports. This profile represents one endpoint link and uses Classical CAN for the estimate.',
    source: 'motioncore',
  },
  genericFD: {
    label: 'Generic FD-capable network',
    formats: ['classic', 'fd'],
    dataRatesMbps: [1, 2, 4, 5, 8],
    evidence:
      'Example rates for comparing airtime only. Confirm the transceivers, installed software and physical design before selecting rates for a robot.',
    source: 'protocol',
  },
} as const satisfies Record<string, LinkProfile>

export type LinkProfileKey = keyof typeof linkProfiles
export interface StreamPlan {
  id: number
  name: string
  format: FrameFormat
  payloadBytes: number
  framesPerSecond: number
  switchRate: boolean
}

export interface LinkPlan {
  profile: LinkProfileKey
  dataRateMbps: number
  classicOnlyPeer: boolean
  streams: StreamPlan[]
}

const nominalMbps = 1
const fdLengths = [0, 1, 2, 3, 4, 5, 6, 7, 8, 12, 16, 20, 24, 32, 48, 64]
const classicLengths = fdLengths.slice(0, 9)

export function wirePayloadBytes(format: FrameFormat, payloadBytes: number): number | null {
  if (!Number.isInteger(payloadBytes) || payloadBytes < 0) return null
  const lengths = format === 'classic' ? classicLengths : fdLengths
  return lengths.find((length) => length >= payloadBytes) ?? null
}

export function estimateFrame(format: FrameFormat, payloadBytes: number, dataRateMbps: number) {
  const bytesOnWire = wirePayloadBytes(format, payloadBytes)
  if (bytesOnWire === null || !Number.isFinite(dataRateMbps) || dataRateMbps < 1) return null
  const payloadBits = 8 * bytesOnWire
  const stuff = (bits: number) => Math.ceil(bits * 0.05)
  if (format === 'classic') {
    const nominalBits = 67 + payloadBits + stuff(54 + payloadBits)
    return { bytesOnWire, nominalBits, dataBits: 0, microseconds: nominalBits / nominalMbps }
  }
  const crcBits = bytesOnWire <= 16 ? 17 : 21
  const nominalBits = 49 + stuff(36)
  const dataBits =
    5 + payloadBits + stuff(5 + payloadBits) + 4 + crcBits + Math.ceil((4 + crcBits) / 4) + 1
  return {
    bytesOnWire,
    nominalBits,
    dataBits,
    microseconds: nominalBits / nominalMbps + dataBits / dataRateMbps,
  }
}

export function estimateLink(plan: LinkPlan) {
  const profile: LinkProfile = linkProfiles[plan.profile]
  const streams = plan.streams.map((stream) => {
    const dataRateMbps = stream.format === 'fd' && stream.switchRate ? plan.dataRateMbps : nominalMbps
    const frame = estimateFrame(stream.format, stream.payloadBytes, dataRateMbps)
    const issues: string[] = []
    if (!profile.formats.includes(stream.format))
      issues.push('This profile does not support the selected format in the lab.')
    if (stream.format === 'fd' && plan.classicOnlyPeer)
      issues.push('An active Classical-only peer can reject FD frames on this wire bus.')
    if (!profile.dataRatesMbps.includes(dataRateMbps))
      issues.push('Choose an offered data rate for this link.')
    if (stream.format === 'classic' && stream.switchRate)
      issues.push('Rate switching is available only for FD frames.')
    if (!frame) issues.push('Enter a whole payload size within the selected format’s limit.')
    if (
      !Number.isFinite(stream.framesPerSecond) ||
      stream.framesPerSecond < 0 ||
      stream.framesPerSecond > 20_000
    ) {
      issues.push('Enter a frame rate from 0 to 20,000 frames per second.')
    }
    return {
      id: stream.id,
      frame,
      issues,
      demand:
        frame && issues.length === 0 ? (stream.framesPerSecond * frame.microseconds) / 1_000_000 : null,
    }
  })
  const demand = streams.reduce((sum, stream) => sum + (stream.demand ?? 0), 0)
  return {
    streams,
    demand,
    overloaded: demand > 1,
    complete: streams.every((stream) => stream.issues.length === 0),
  }
}

export type ErrorPhase = 'error-active' | 'error-passive' | 'bus-off'
export type CounterEvent = 'tx-bit' | 'tx-ack' | 'rx-error' | 'tx-ok' | 'rx-ok' | 'idle-group'

export const counterEvents: Record<CounterEvent, string> = {
  'tx-bit': 'Transmit bit fault (+8 TEC)',
  'tx-ack': 'Isolated missing ACK',
  'rx-error': 'Ordinary receive fault (+1 REC)',
  'tx-ok': 'Successful transmission',
  'rx-ok': 'Successful reception',
  'idle-group': 'Observe recovery groups (11 recessive bits each)',
}

export interface CanCounters {
  tec: number
  rec: number
  idleGroups: number
}
export const initialCounters: CanCounters = { tec: 0, rec: 0, idleGroups: 0 }

export function errorPhase({ tec, rec }: CanCounters): ErrorPhase {
  if (tec >= 256) return 'bus-off'
  return Math.max(tec, rec) >= 128 ? 'error-passive' : 'error-active'
}

export function applyCounterEvents(state: CanCounters, event: CounterEvent, count: number): CanCounters {
  const total = Number.isFinite(count) ? Math.max(0, Math.min(256, Math.trunc(count))) : 0
  let { tec, rec, idleGroups } = state
  for (let index = 0; index < total; index += 1) {
    const phase = errorPhase({ tec, rec, idleGroups })
    if (phase === 'bus-off') {
      if (event !== 'idle-group') continue
      idleGroups += 1
      if (idleGroups >= 128) {
        tec = 0
        rec = 0
        idleGroups = 0
      }
      continue
    }
    switch (event) {
      case 'tx-bit':
        tec = Math.min(256, tec + 8)
        break
      case 'tx-ack':
        if (phase === 'error-active') tec = Math.min(256, tec + 8)
        break
      case 'rx-error':
        rec = Math.min(255, rec + 1)
        break
      case 'tx-ok':
        tec = Math.max(0, tec - 1)
        break
      case 'rx-ok':
        rec = rec >= 128 ? 127 : Math.max(0, rec - 1)
        break
      case 'idle-group':
        break
    }
  }
  return { tec, rec, idleGroups }
}

export function differentialSample(dominant: boolean, commonOffsetV = 0) {
  const high = (dominant ? 3.5 : 2.5) + commonOffsetV
  const low = (dominant ? 1.5 : 2.5) + commonOffsetV
  return { high, low, differential: high - low }
}
