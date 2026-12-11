import { makeDevice, measure, simulate } from '../../engine'
import type { ElectricalDevice } from '../../engine'
import type { Project, Wire } from '../../types/contracts'
import { makeReferenceBench } from './benchModel'
import type { MeterReading } from './WorkbenchPanels'

const causes = {
  breaker: 'Open main breaker contact',
  branch: 'Open return conductor on a load branch',
  contact: 'High-resistance main positive connection',
  canOpen: 'Open CAN conductor',
  termination: 'Excessive CAN termination',
  canSplit: 'CAN conductors split between controller interfaces',
  battery: 'Elevated battery internal resistance',
  identity: 'Duplicate manufacturer, device type, and CAN number on one bus',
  endTermination: 'Missing far-end CAN termination',
  returnContact: 'High resistance in one branch return',
  limit: 'Overly restrictive mechanism current limit',
  branchBreaker: 'Open PDH branch protection',
  differentialShort: 'CAN High shorted to CAN Low',
  differentialSwap: 'CAN High and CAN Low crossed',
  multiple: 'Open branch return and a broken CAN conductor',
  impact: 'A damaged CAN conductor opens during a jolt',
} as const
export { causes }
export type Cause = keyof typeof causes

export const scenarioNames: Record<Cause, string> = {
  breaker: 'Dead at inspection',
  branch: 'Missing mechanism',
  contact: 'Voltage dip under load',
  canOpen: 'Missing downstream devices',
  termination: 'Communication warning',
  canSplit: 'A bus that will not discover',
  battery: 'Shutdown during a combined move',
  identity: 'Two devices missing after an addition',
  endTermination: 'Degraded bus after a harness swap',
  returnContact: 'One branch drops voltage',
  limit: 'A powered mechanism lacks output',
  branchBreaker: 'A single protected branch is dark',
  differentialShort: 'All CAN devices disappear',
  differentialSwap: 'Harness replacement, then silence',
  multiple: 'Conflicting symptoms after service',
  impact: 'Communications drop after a jolt',
}

export interface Case {
  initial: Project
  cause: Cause
  difficulty: string
  symptom: string
  hint: string
  explanation: string
  correction: string
  relevant?: (reading: MeterReading) => boolean
  reviewEvidence?: (readings: MeterReading[], observations: CaseObservation[]) => boolean
  underImpact?: (project: Project) => Project
  verify: (project: Project) => boolean
}

export interface CaseObservation {
  phase: 'rest' | 'impact'
  energized: boolean
  devices: Record<
    string,
    {
      name: string
      canId: number
      powered: boolean
      discovered: boolean
      bus: number | null
      voltage: number | null
      currentA: number
    }
  >
}

export function captureObservation(project: Project, phase: CaseObservation['phase']): CaseObservation {
  const simulation = simulate(project)
  return {
    phase,
    energized: project.energized,
    devices: Object.fromEntries(
      project.devices.map((device) => {
        const state = simulation.states[device.id]
        return [
          device.id,
          {
            name: device.name,
            canId: device.canId,
            powered: state?.powered ?? false,
            discovered: state?.discovered ?? false,
            bus: state?.bus ?? null,
            voltage: state?.voltage ?? null,
            currentA: simulation.loadReadings[device.id]?.currentA ?? 0,
          },
        ]
      }),
    ),
  }
}

function addParallelMotor(project: Project) {
  const extra = { ...makeDevice('spark', 'spark-spare', 555, 430), name: 'Intake SPARK MAX', canId: 3 }
  const makeWire = (id: string, a: string, b: string, awg: number): Wire => ({
    id,
    a,
    b,
    awg,
    lengthM: 0.5,
    extraOhms: 0,
  })
  return {
    ...project,
    devices: [...project.devices, extra],
    wires: [
      ...project.wires.filter((wire) => !wire.id.startsWith('talon-pdh-')),
      makeWire('spare-feed', 'pdh:out4', 'spark-spare:pos', 12),
      makeWire('spare-return', 'spark-spare:neg', 'pdh:return4', 12),
      ...(['high', 'low'] as const).flatMap((signal) => [
        makeWire(`talon-spare-${signal}`, `talon:can1-${signal}`, `spark-spare:can1-${signal}`, 22),
        makeWire(`spare-pdh-${signal}`, `spark-spare:can1-${signal}`, `pdh:can1-${signal}`, 22),
      ]),
    ],
  }
}

function samePair(reading: MeterReading, a: string, b: string) {
  return (reading.red === a && reading.black === b) || (reading.red === b && reading.black === a)
}

function alterDevice(project: Project, id: string, change: Partial<ElectricalDevice>) {
  return {
    ...project,
    devices: project.devices.map((device) => (device.id === id ? { ...device, ...change } : device)),
  }
}

export function createCase(cause: Cause, seed: number): Case {
  let hash = (Math.trunc(seed) + 0x6d2b79f5) | 0
  hash = Math.imul(hash ^ (hash >>> 15), hash | 1)
  hash ^= hash + Math.imul(hash ^ (hash >>> 7), hash | 61)
  const random = ((hash ^ (hash >>> 14)) >>> 0) / 4294967296
  const reference = { ...makeReferenceBench(), name: scenarioNames[cause] }
  const target = random < 0.5 ? 'spark' : 'talon'
  const motorName = reference.devices.find((device) => device.id === target)?.name ?? target
  const baseline = simulate(reference)
  const polarity = random < 0.5 ? 'high' : 'low'
  const targetChannel = target === 'spark' ? 2 : 3
  const targetVoltage = baseline.states[target]?.voltage ?? 10
  const targetCurrent = baseline.loadReadings[target]?.currentA ?? 10
  const returnWire = reference.wires.find((wire) => wire.id === `${target}-return`)!
  const absentSupply = (reading: MeterReading) =>
    reading.mode === 'voltage' &&
    samePair(reading, `${target}:pos`, `${target}:neg`) &&
    (reading.value == null || Math.abs(reading.value) < 1)
  const missingTerminator = (reading: MeterReading) =>
    busResistance(reading) && (reading.value ?? 0) > 95
  const intactBus = (project: Project) => {
    const simulation = simulate(project)
    return (
      simulation.busReadings[1]?.health === 'healthy' &&
      ['spark', 'talon', 'pdh'].every((id) => simulation.states[id]?.discovered)
    )
  }
  const powerRestored = (project: Project) => {
    const simulation = simulate(project)
    return (
      ['controller', 'spark', 'talon', 'pdh'].every((id) => simulation.states[id]?.powered) &&
      simulation.currentA >= baseline.currentA * 0.94 &&
      !simulation.findings.some((finding) => finding.severity === 'error')
    )
  }
  const busResistance = (reading: MeterReading) =>
    reading.mode === 'resistance' && samePair(reading, 'controller:can1-high', 'controller:can1-low')

  switch (cause) {
    case 'breaker':
      return {
        cause,
        difficulty: 'Foundations',
        initial: alterDevice(reference, 'breaker', { breakerOpen: true }),
        symptom:
          'The robot controller, distribution hub, and both motor controllers are dark. The battery was recently charged.',
        hint: 'Compare the two sides of the main breaker to battery return, or isolate power and test across its contact.',
        explanation:
          'The battery still has potential at its terminals. The open main contact separates the positive feed from the distribution hub.',
        correction:
          'Restore the modeled breaker contact, then confirm that the controller and both branches have voltage and draw current. On a robot, investigate why the breaker opened before restoring power.',
        relevant: (reading) =>
          ((reading.mode === 'continuity' || reading.mode === 'resistance') &&
            samePair(reading, 'breaker:in', 'breaker:out') &&
            (reading.value == null || reading.value > 30)) ||
          (reading.mode === 'voltage' &&
            samePair(reading, 'breaker:in', 'breaker:out') &&
            Math.abs(reading.value ?? 0) > 5),
        verify: powerRestored,
      }
    case 'branch':
      return {
        cause,
        difficulty: 'Foundations',
        initial: {
          ...reference,
          wires: reference.wires.filter((wire) => wire.id !== `${target}-return`),
        },
        symptom: `${motorName} is dark and missing from discovery. The controller and the other motor controller remain online.`,
        hint: 'A CAN device needs its own DC power. Test the suspect device supply, then trace the return independently.',
        explanation:
          'The device loses the return path and drops out of discovery despite having both CAN conductors.',
        correction: `Reconnect ${motorName} return to its allocated PDH branch. With power restored, verify supply voltage and device discovery.`,
        relevant: (reading) =>
          absentSupply(reading) ||
          (reading.mode === 'continuity' &&
            samePair(reading, `${target}:neg`, 'battery:neg') &&
            (reading.value == null || reading.value > 30)),
        verify: (project) =>
          powerRestored(project) && Boolean(simulate(project).states[target]?.discovered),
      }
    case 'contact': {
      const amount = 0.09 + random * 0.08
      return {
        cause,
        difficulty: 'Intermediate',
        initial: {
          ...reference,
          wires: reference.wires.map((wire) =>
            wire.id === 'battery-feed' ? { ...wire, extraOhms: amount } : wire,
          ),
        },
        symptom:
          'Battery post voltage remains comparatively strong under load, but the controller and both drive branches report reduced supply.',
        hint: 'Measure across each suspect connection while the load is present. A voltage drop across a single conductor localizes resistance.',
        explanation:
          'A resistive positive connection drops voltage in proportion to load current and dissipates heat proportional to current squared.',
        correction:
          'Remove the added contact resistance in the wire inspector or replace the conductor. Recheck voltage across the connection and at the controller under the same load.',
        relevant: (reading) =>
          reading.mode === 'voltage' &&
          samePair(reading, 'battery:pos', 'breaker:in') &&
          Math.abs(reading.value ?? 0) > 1,
        verify: (project) =>
          powerRestored(project) &&
          Math.abs(measure(project, 'voltage', 'battery:pos', 'breaker:in').value ?? Infinity) < 0.15,
      }
    }
    case 'canOpen': {
      const signal = polarity
      const failed = reference.wires.find((wire) => wire.id === `spark-talon-${signal}`)
      return {
        cause,
        difficulty: 'Intermediate',
        initial: { ...reference, wires: reference.wires.filter((wire) => wire !== failed) },
        symptom:
          'All devices are powered. The first motor controller appears in discovery, while the downstream motor controller and PDH do not.',
        hint: 'De-energize, then trace the two conductors separately. Measure resistance across the bus at the controller to see whether the far-end termination is reachable.',
        explanation: `A break in CAN ${signal === 'high' ? 'High' : 'Low'} isolates one side of the downstream pair. When the remote terminator becomes unreachable, the controller-side meter sees roughly one 120 Ω termination.`,
        correction:
          'Restore the broken conductor between the motor controllers. Check approximately 60 Ω with power isolated and confirm discovery after re-energizing.',
        relevant: (reading) =>
          (busResistance(reading) && (reading.value ?? 0) > 95) ||
          (reading.mode === 'continuity' &&
            !!failed &&
            samePair(reading, failed.a, failed.b) &&
            (reading.value == null || reading.value > 30)),
        verify: intactBus,
      }
    }
    case 'termination':
      return {
        cause,
        difficulty: 'Intermediate',
        initial: alterDevice(reference, 'pdh', { terminateCAN: true }),
        symptom:
          'All expected devices appear online. A training diagnostic flags the CAN link as degraded.',
        hint: 'Isolate power and compare bus resistance at the controller to the expected parallel equivalent for two termination resistors.',
        explanation:
          'The PDH termination adds a third resistor to an already terminated chain, dropping the equivalent to approximately 40 Ω.',
        correction:
          'Leave two terminators at the ends of the chain. With power isolated, recheck the equivalent resistance before restoring power and checking discovery.',
        relevant: (reading) =>
          busResistance(reading) && (reading.value ?? 0) > 35 && (reading.value ?? 0) < 45,
        verify: intactBus,
      }
    case 'canSplit': {
      const bus = random < 0.5 ? 2 : 3
      return {
        cause,
        difficulty: 'Advanced',
        initial: {
          ...reference,
          wires: reference.wires.map((wire) =>
            wire.id === 'controller-spark-low' ? { ...wire, a: `controller:can${bus}-low` } : wire,
          ),
        },
        symptom:
          'The controller powers up, and the entire external CAN chain is supplied. Neither interface discovers the expected devices.',
        hint: 'Verify both labeled controller ports. A signal pair belongs on one interface even when adjacent connectors look identical.',
        explanation:
          'CAN High reaches the first controller interface, while CAN Low reaches a different interface. No peripheral has a complete pair on either interface.',
        correction:
          'Move the Low conductor back to the same interface as High and verify controller-side termination and device discovery.',
        relevant: (reading) =>
          (busResistance(reading) && (reading.value ?? 0) > 95) ||
          (reading.mode === 'continuity' &&
            samePair(reading, 'spark:can1-low', `controller:can${bus}-low`) &&
            (reading.value ?? Infinity) < 1),
        verify: intactBus,
      }
    }
    case 'battery':
      return {
        cause,
        difficulty: 'Advanced',
        initial: { ...reference, internalOhms: 0.24 + random * 0.1 },
        symptom:
          'The battery had a normal reading at rest. Voltage falls at the battery posts when both mechanisms draw current, and modules stop responding under the combined load.',
        hint: 'Start at the battery posts while the fault is present. A good open-circuit voltage does not rule out excessive internal resistance.',
        explanation:
          'High battery internal resistance causes the terminal voltage to fall as load current rises. This is distinct from voltage lost in a cable after the posts.',
        correction:
          'Restore a healthy modeled battery internal resistance using the settings below the case circuit. Verify battery and controller voltage under the original loads.',
        relevant: (reading) =>
          reading.mode === 'voltage' &&
          samePair(reading, 'battery:pos', 'battery:neg') &&
          Math.abs(reading.value ?? 100) < 8,
        verify: (project) => powerRestored(project) && project.internalOhms <= 0.025,
      }
    case 'identity': {
      const projectWithSpare = addParallelMotor(reference)
      return {
        cause,
        difficulty: 'Intermediate',
        initial: alterDevice(projectWithSpare, 'spark-spare', {
          canId: projectWithSpare.devices.find((device) => device.id === 'spark')?.canId ?? 1,
        }),
        symptom:
          'The intake controller was added. Its power LED is on and it reaches the same CAN bus as the steering SPARK MAX. Both are missing from discovery; other devices respond.',
        hint: 'Record a scan and compare the two devices’ manufacturer, device family, bus, and device number.',
        explanation:
          'The two powered REV motor controllers have the same device number on one bus. The shared identity makes both devices ambiguous in this model.',
        correction:
          'Choose a unique number for one of the two SPARK MAX controllers. Verify both appear in discovery and preserve a healthy CAN chain.',
        reviewEvidence: (_, observations) =>
          observations.some(({ energized, devices }) => {
            const a = devices.spark
            const b = devices['spark-spare']
            return (
              energized &&
              a?.powered &&
              b?.powered &&
              a.bus === b.bus &&
              a.bus === 1 &&
              a.canId === b.canId &&
              !a.discovered &&
              !b.discovered
            )
          }),
        verify: (project) =>
          intactBus(project) && Boolean(simulate(project).states['spark-spare']?.discovered),
      }
    }
    case 'endTermination':
      return {
        cause,
        difficulty: 'Intermediate',
        initial: {
          ...reference,
          devices: reference.devices.filter((device) => device.id !== 'terminator'),
          wires: reference.wires.filter((wire) => !wire.id.startsWith('pdh-terminator-')),
        },
        symptom:
          'Device discovery shows all expected modules. The CAN link reports degraded health following a harness replacement.',
        hint: 'Isolate power and measure between CAN H and CAN L. Count the reachable termination resistors.',
        explanation:
          'With the remote resistor absent, the meter sees one termination near the controller. Powered discovery can still appear complete in this model.',
        correction:
          'Add one far-end terminator, or configure the PDH termination if it remains at the end. Check approximately 60 Ω with power isolated and verify discovery afterward.',
        relevant: missingTerminator,
        verify: intactBus,
      }
    case 'returnContact':
      return {
        cause,
        difficulty: 'Advanced',
        initial: {
          ...reference,
          wires: reference.wires.map((wire) =>
            wire.id === returnWire.id ? { ...wire, extraOhms: 0.24 + random * 0.14 } : wire,
          ),
        },
        symptom: `${motorName} receives substantially less voltage under load. The battery posts and the other motor controller remain comparatively steady.`,
        hint: 'With the load active, measure drop from the suspect controller’s negative terminal to the PDH return for that branch.',
        explanation:
          'The branch return develops a voltage drop under load. A DC measurement across the controller supply includes voltage lost on the return as well as on the positive conductor.',
        correction:
          'Restore the branch return connection to low resistance. Check that return drop is low and the device receives normal supply voltage under the same load.',
        relevant: (reading) =>
          reading.mode === 'voltage' &&
          samePair(reading, returnWire.a, returnWire.b) &&
          Math.abs(reading.value ?? 0) > 1,
        verify: (project) =>
          powerRestored(project) &&
          Math.abs(measure(project, 'voltage', returnWire.a, returnWire.b).value ?? Infinity) < 0.16 &&
          (simulate(project).states[target]?.voltage ?? 0) > targetVoltage * 0.95,
      }
    case 'limit':
      return {
        cause,
        difficulty: 'Intermediate',
        initial: alterDevice(reference, target, { currentLimitA: 2 + Math.round(random * 2) }),
        symptom: `${motorName} is online with normal supply voltage. Its simulated branch current is low when the mechanism is commanded.`,
        hint: 'Record a discovery and power snapshot. Inspect both the requested current and virtual limit for that controller.',
        explanation:
          'The modeled current limit is far below the mechanism demand. The controller remains powered and visible, while the simulated branch draws less current.',
        correction:
          'Restore the virtual limit for the supplied mechanism demand, then confirm that loaded current returns to its original range. Real vendor current-limit behavior varies.',
        reviewEvidence: (_, observations) =>
          observations.some(({ energized, devices }) => {
            const state = devices[target]
            return (
              energized &&
              state?.discovered &&
              (state.voltage ?? 0) > targetVoltage * 0.9 &&
              state.currentA < 6
            )
          }),
        verify: (project) =>
          powerRestored(project) &&
          (simulate(project).loadReadings[target]?.currentA ?? 0) > targetCurrent * 0.94,
      }
    case 'branchBreaker': {
      const profile = baseline.branches.find((branch) => branch.channel === targetChannel)
      return {
        cause,
        difficulty: 'Foundations',
        initial: alterDevice(reference, 'pdh', {
          branchProtection: { [targetChannel]: { ratingA: profile?.ratingA ?? 40, open: true } },
        }),
        symptom: `${motorName} loses power on PDH channel ${profile?.physicalChannel ?? targetChannel}. The controller, PDH, and other load still respond.`,
        hint: 'Compare the protected branch output to the PDH feed under load or check continuity across that protection point after isolating power.',
        explanation:
          'The selected protection path is open. The downstream load still has a return, while the shared bus and other branches retain power.',
        correction:
          'Restore the modeled protection path. Verify the branch supply and device discovery. On physical equipment, establish why the protection opened before re-energizing.',
        relevant: (reading) =>
          (reading.mode === 'voltage' &&
            samePair(reading, 'pdh:pos', `pdh:out${targetChannel}`) &&
            Math.abs(reading.value ?? 0) > 5) ||
          (reading.mode === 'continuity' &&
            samePair(reading, 'pdh:pos', `pdh:out${targetChannel}`) &&
            reading.value == null),
        verify: powerRestored,
      }
    }
    case 'differentialShort':
      return {
        cause,
        difficulty: 'Intermediate',
        initial: {
          ...reference,
          wires: [
            ...reference.wires,
            {
              id: 'cross-short',
              a: `${target}:can1-high`,
              b: `${target}:can1-low`,
              awg: 22,
              lengthM: 0.03,
              extraOhms: 0,
            },
          ],
        },
        symptom:
          'The robot powers up, but none of the devices on the populated bus appear in discovery after wiring service.',
        hint: 'Isolate power. Compare CAN H-to-L resistance to the expected termination equivalent.',
        explanation:
          'A direct connection between CAN High and CAN Low reduces the differential resistance close to zero and blocks modeled communication.',
        correction:
          'Remove the cross-connection, restore the normal termination reading, and verify that the powered network discovers all devices.',
        relevant: (reading) => busResistance(reading) && (reading.value ?? 999) < 1,
        verify: intactBus,
      }
    case 'differentialSwap':
      return {
        cause,
        difficulty: 'Intermediate',
        initial: {
          ...reference,
          wires: reference.wires.map((wire) => {
            if (wire.id === 'controller-spark-high') return { ...wire, a: 'controller:can1-low' }
            if (wire.id === 'controller-spark-low') return { ...wire, a: 'controller:can1-high' }
            return wire
          }),
        },
        symptom:
          'After replacing the first CAN harness, all devices still power up, but discovery fails. Termination resistance at the controller is close to normal.',
        hint: 'Isolate power and trace each conductor end to end. A termination resistor works across the pair even when its labels are crossed.',
        explanation:
          'CAN High and Low trade places at the controller. The pair can still reach two termination resistors while the polarity prevents communication.',
        correction:
          'Restore High-to-High and Low-to-Low connectivity without leaving duplicate wires. Verify continuity on each isolated conductor and then check powered discovery.',
        relevant: (reading) =>
          reading.mode === 'continuity' &&
          (samePair(reading, 'controller:can1-high', 'spark:can1-low') ||
            samePair(reading, 'controller:can1-low', 'spark:can1-high')) &&
          (reading.value ?? 999) < 1,
        verify: intactBus,
      }
    case 'multiple':
      return {
        cause,
        difficulty: 'Advanced',
        initial: {
          ...reference,
          wires: reference.wires.filter(
            (wire) => wire !== returnWire && wire.id !== `talon-pdh-${polarity}`,
          ),
        },
        symptom: `${motorName} is dark and absent from discovery. The PDH is powered and also absent from discovery. Restoring the motor connection alone leaves a communication symptom.`,
        hint: 'Capture separate readings for the dark branch and the populated CAN bus. These may involve different measurement modes and power conditions.',
        explanation:
          'An open motor branch return disables that load, and a separate broken CAN conductor isolates the PDH and the far-end termination.',
        correction:
          'Restore the motor power return and the broken CAN conductor, then verify the normal CAN resistance unpowered and all device discovery and DC supplies after energizing.',
        reviewEvidence: (readings) => readings.some(absentSupply) && readings.some(missingTerminator),
        verify: (project) => powerRestored(project) && intactBus(project),
      }
    case 'impact': {
      const original = `spark-talon-${polarity}`
      const underImpact = (project: Project) => ({
        ...project,
        wires: project.wires.filter((wire) => wire.id !== original),
      })
      return {
        cause,
        difficulty: 'Advanced',
        initial: reference,
        symptom:
          'After simulated pit movement, some devices vanish during a reproducible jolt. At rest the complete bus appears healthy.',
        hint: 'Capture discovery at rest and while the impact condition is active. Compare downstream power and discovery before changing parts.',
        explanation:
          'The model opens one damaged CAN conductor only while the virtual jolt condition is active. The downstream devices retain power but lose their shared communication path.',
        correction:
          'Replace the affected conductor by disconnecting the old wire and wiring a new conductor between those terminals. Repeat the jolt check and verify stable powered discovery in both conditions.',
        underImpact,
        reviewEvidence: (_, observations) =>
          observations.some(
            ({ phase, devices }) => phase === 'rest' && devices.talon?.discovered === true,
          ) &&
          observations.some(
            ({ phase, devices }) =>
              phase === 'impact' && devices.talon?.powered && !devices.talon.discovered,
          ),
        verify: (project) => intactBus(project) && intactBus(underImpact(project)),
      }
    }
  }
}

export function gradeCase(
  caseData: Case,
  project: Project,
  diagnosis: Cause | '',
  readings: MeterReading[],
  safety: string,
  observations: CaseObservation[] = [],
) {
  const diagnosed = diagnosis === caseData.cause
  const evidence =
    caseData.reviewEvidence?.(readings, observations) ??
    readings.some((reading) => caseData.relevant?.(reading))
  const procedure = safety === 'isolate'
  const repaired = project.energized && caseData.verify(project)
  return {
    diagnosed,
    evidence,
    procedure,
    repaired,
    passed: diagnosed && evidence && procedure && repaired,
  }
}
