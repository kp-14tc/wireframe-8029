import { controllerStudios } from './controllerStudios'
import { coreApplications } from './coreApplications'
import { engineeringStudios } from './engineeringStudios'
import type { Lesson, Question, Unit } from '../types/contracts'

export type TransferQuestion =
  | (Question & { kind: 'choice' })
  | { kind: 'select'; prompt: string; choices: string[]; answers: number[]; explanation: string }
  | {
      kind: 'number'
      prompt: string
      unit: string
      answer: number
      tolerance: number
      explanation: string
    }
  | { kind: 'sequence'; prompt: string; choices: string[]; order: number[]; explanation: string }

export interface CourseLesson extends Lesson {
  problem: string
  takeaway: string
  prerequisites: string[]
  transfer: TransferQuestion
  diagram?: 'architecture'
}

export const units: Unit[] = [
  {
    id: 1,
    title: 'FRC Electrical Architecture',
    summary: 'Trace how power, commands, and telemetry move through a Systemcore robot.',
  },
  {
    id: 2,
    title: 'Systemcore Hardware & Configuration',
    summary: 'Identify your hardware revision and isolate configuration from connectivity.',
  },
  {
    id: 3,
    title: 'Power Distribution & Protection',
    summary: 'Plan protected branches and quantify the voltage lost along both conductors.',
  },
  {
    id: 4,
    title: 'CAN Communication',
    summary: 'Build terminated networks and separate bus wiring from logical identity.',
  },
  {
    id: 5,
    title: 'Motors & Controllers',
    summary: 'Bring up integrated and external controllers with a controlled test.',
  },
  {
    id: 6,
    title: 'Connectors & Harnesses',
    summary: 'Read mating views, inspect terminations, and keep connectors mechanically secure.',
  },
  {
    id: 7,
    title: 'Smart I/O, Sensors & Networking',
    summary: 'Check electrical compatibility and follow the data path from sensor to robot code.',
  },
  {
    id: 8,
    title: 'Batteries, Current & Brownouts',
    summary: 'Compare loaded measurements to separate a weak battery from a path fault.',
  },
  {
    id: 9,
    title: 'Electrical Design & Integration',
    summary: 'Create branch, bus, and harness records that the pit crew can use.',
  },
  {
    id: 10,
    title: 'Competition Troubleshooting',
    summary: 'Use symptoms to choose a measurement, then verify the repair under the same load.',
  },
  {
    id: 11,
    title: 'Legacy roboRIO & Migration',
    summary: 'Inventory what changes and test a conversion in stages.',
  },
  {
    id: 12,
    title: 'Capstone Design Review',
    summary: 'Defend a representative robot architecture with evidence from design and repair.',
  },
  {
    id: 0,
    title: 'Optional Electrical Foundations',
    summary: 'Refresh meter safety and circuit reasoning, or demonstrate readiness in Practice.',
  },
]

const coreLessons: CourseLesson[] = [
  {
    id: 'systemcore-robot-architecture',
    unit: 1,
    title: 'Systemcore robot architecture',
    minutes: 16,
    goal: 'Trace power, communication, and control through a Systemcore robot.',
    problem:
      'The Driver Station says the robot is connected, but the intake motor will not move. Which paths are already working, and where should you look next?',
    prerequisites: [],
    diagram: 'architecture',
    sections: [
      {
        title: 'Follow the energy',
        body: 'Start at the battery. The positive main feed runs through the main breaker to the power distribution device. The negative feed returns directly to the battery. Protected branch pairs feed devices such as the controller, radio, and motor controllers. Each device needs both a positive path and a return path. When a drive motor draws current, that current moves through its controller and distribution branch. It does not flow through Systemcore.',
      },
      {
        title: 'Follow the command',
        body: 'Driver Station messages reach the robot radio, then pass over Ethernet to Systemcore. Robot code decides what an actuator should do. A CAN motor command travels from Systemcore to the controller on the CAN bus. The motor controller regulates energy from its power branch. Sensor data can take a different route, such as CAN encoder frames, a local I/O input, or vision data on Ethernet.',
      },
      {
        title: 'Worked example · Connected robot, silent intake',
        body: 'If driver commands reach the running robot code and the drivetrain responds, begin with what the intake alone depends on. Look for its motor controller in device discovery, then compare its branch power and configured bus and ID. If it is discovered and receives commands, investigate inhibit conditions, mechanism binding, and sensor or motor wiring. A working radio proves the network can reach Systemcore. It gives no direct evidence about the intake branch.',
      },
      {
        title: 'Season and hardware scope',
        body: 'FIRST has announced Systemcore as the only main robot controller for official 2027 FRC events. The 2026 REBUILT manual is a historical reference for the legacy wiring examples. Use the released 2027 game manual and team updates for specific protections, devices, indicator placement, and construction rules. The diagram describes functions and signal paths as a planning aid.',
      },
    ],
    takeaway:
      'Draw the energy path, the data path, and the programming decision separately before debugging a mechanism.',
    exercise:
      'Open the reference robot in the Wiring Workbench. Select Systemcore and one motor controller. Trace a supply and a return to each, then find CAN High and CAN Low. Predict which path is interrupted if the motor controller’s negative lead is removed.',
    lab: '/simulators/wiring',
    sources: ['first-systemcore', 'manual-release', 'manual-2026', 'systemcore-intro', 'pdh', 'radio'],
    check: {
      prompt:
        'Systemcore receives a valid intake command. The intake motor controller has CAN wiring. Where does it get the energy that turns the motor?',
      choices: [
        'From the Ethernet link to the radio',
        'From its protected power distribution branch',
        'From the CAN High conductor',
        'From a Systemcore sensor output',
      ],
      answer: 1,
      explanation:
        'Power comes through the protected branch pair. CAN transports commands and telemetry.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Both drive and intake controllers are discoverable, but the intake mechanism stays still. Which checks directly address the intake path after CAN discovery? Select two.',
      choices: [
        'Check the intake enable/interlock logic.',
        'Change the radio team number.',
        'Inspect the intake motor and feedback wiring.',
        'Move the distribution hub to a different Ethernet port.',
      ],
      answers: [0, 2],
      explanation:
        'Discovery indicates the device can communicate. Confirm commanded behavior and motor-side dependencies next.',
    },
  },
  {
    id: 'build-power-and-data',
    unit: 1,
    title: 'Build a minimal control system',
    minutes: 20,
    goal: 'Build a closed power path and an independent CAN path in the virtual robot.',
    problem:
      'A new controls board has a battery, breaker, PDH, Systemcore, and one motor controller. You need a wiring plan someone else can bring up.',
    prerequisites: ['systemcore-robot-architecture'],
    sections: [
      {
        title: 'Document connection endpoints',
        body: 'Use terminal names that someone can find at both ends. Record battery positive to main breaker input, breaker output to PDH positive, and PDH negative to battery negative. Add a protected positive and return for each load. A single schematic line may represent a cable containing two conductors. Your wire schedule needs an endpoint for each conductor.',
      },
      {
        title: 'Add communication as a second layer',
        body: 'Identify the Systemcore bus, then trace CAN High and Low as separate but paired conductors. Identify both physical ends of the trunk and its termination. Power distribution can be functioning while its CAN telemetry is absent. A CAN-enabled motor controller can have an energized branch but still be unreachable.',
      },
      {
        title: 'Worked example · Two faults, two tests',
        body: 'In a virtual build, leave the motor branch return open. Once power is enabled, the motor controller lacks a complete power path. Restore the return and interrupt CAN Low instead. The build still supplies the device, although it drops out of discovery. Log both results and explain why measuring input voltage is useful before changing a device ID.',
      },
      {
        title: 'Before a real build',
        body: 'Read the current competition rules and manufacturer installation notes. Have a mentor verify battery restraint, polarity, conductor and connector compatibility, and protected branches before first power. Virtual work isolates concepts so students can explain what they will test during supervised assembly.',
      },
    ],
    takeaway: 'A device must pass separate checks for branch power and communication.',
    exercise:
      'In the Wiring Workbench start with the reference layout or build the minimal network. With virtual power off, remove one branch return, restore it, then remove one CAN conductor. Compare power and discovery after each change.',
    lab: '/simulators/wiring',
    sources: ['manual-2026', 'manual-release', 'pdh', 'can-basics', 'safety'],
    check: {
      prompt:
        'A motor controller has correct supply voltage at its input and a verified branch return, yet never appears in discovery. Which first check is most directly relevant?',
      choices: [
        'Measure whether the battery exterior is conductive.',
        'Increase branch protection.',
        'Check that its two CAN conductors reach the intended Systemcore bus.',
        'Swap the motor phase leads.',
      ],
      answer: 2,
      explanation:
        'The device has branch power. The two-conductor communication path and bus assignment are the next boundary.',
    },
    transfer: {
      kind: 'sequence',
      prompt:
        'Sequence this first bring-up with a mentor. Treat the newly assembled board as unverified.',
      choices: [
        'Enable the robot only in a controlled mechanism test.',
        'Inspect polarity, endpoints, insulation, and protection with power disconnected.',
        'Apply power while disabled, then verify supply and device discovery.',
        'Create a per-terminal wiring and protection schedule.',
      ],
      order: [3, 1, 2, 0],
      explanation:
        'Document the build, inspect de-energized, confirm the hardware while disabled, then test controlled motion.',
    },
  },
  {
    id: 'production-controller',
    unit: 2,
    title: 'Recognize production Systemcore',
    minutes: 15,
    goal: 'Choose revision-appropriate controller and harness documentation.',
    problem:
      'A teammate brings a pin table taken from an FRC alpha presentation. The connector in the photograph differs from your controller.',
    prerequisites: ['systemcore-robot-architecture'],
    sections: [
      {
        title: 'Know the processors and ports',
        body: 'Systemcore is the robot controller. The Raspberry Pi CM5 hosts main compute, and an RP2350 handles reconfigurable I/O. CAN, Ethernet, USB, I²C, and Smart I/O ports serve different roles. Use the display and LEDs as documentation-guided observations while keeping network and power measurements available.',
      },
      {
        title: 'Separate alpha, beta, and production evidence',
        body: 'FIRST’s production notice says it removed the wire-to-board power and CAN connections from the FRC alpha design. FIRST also says production units include the power input cable. A documentation link marked Systemcore can still point to an alpha PDF. Record the document date and revision alongside the connector drawing, and verify that the drawing matches the supplied harness and unit.',
      },
      {
        title: 'Worked example · Harness review',
        body: 'On a virtual controller, identify one power connector, one CAN interface, and one Ethernet port. For a physical replacement power cable, begin with the supplied cable and exact product documentation. Record its keyed orientation and verify each endpoint against a revision-matched drawing before proposing reuse. A two-pin shape alone provides no evidence of polarity.',
      },
      {
        title: 'Compatibility record',
        body: 'Record hardware revision, controller image, robot development tools, vendor dependencies, and device firmware together. Change one entry at a time during bring-up. Keep the supported combination from the release notes with the electrical documentation so a spare controller can be prepared consistently.',
      },
    ],
    takeaway:
      'Treat every pinout or tool recommendation as a claim about a particular hardware and software revision.',
    exercise:
      'Compare the production announcement with the WPILib introduction and the cable guide. Identify one feature the controller overview establishes and one value you need to confirm from revision-matched production documentation.',
    lab: '/simulators/hardware',
    sources: [
      'first-production',
      'shipping',
      'systemcore-intro',
      'systemcore-testing',
      'systemcore-cables',
    ],
    check: {
      prompt:
        'A June 2025 alpha PDF shows an alternate power connector. Which evidence should guide a production harness decision?',
      choices: [
        'A connector with a matching number of positions',
        'The alpha drawing with its wires swapped to match expected colors',
        'A roboRIO harness pinout',
        'The shipped cable and documentation for the matching hardware revision',
      ],
      answer: 3,
      explanation:
        'FIRST documents changed connectors. Identify the exact unit and drawing before assigning a pinout.',
    },
    transfer: {
      kind: 'select',
      prompt: 'What belongs in a release handoff for a known-good controller? Select three.',
      choices: [
        'Controller hardware revision',
        'An unlabelled screenshot copied from an alpha presentation',
        'Controller image and applicable vendor library versions',
        'The exact harness drawing revision used on the robot',
      ],
      answers: [0, 2, 3],
      explanation:
        'The physical and software versions identify the tested combination and make failures reproducible.',
    },
  },
  {
    id: 'controller-connectivity',
    unit: 2,
    title: 'Bring up controller connectivity',
    minutes: 16,
    goal: 'Isolate controller boot, Ethernet reachability, and application failures.',
    problem:
      'A powered Systemcore opens its dashboard over USB, but the Driver Station cannot communicate through the robot radio.',
    prerequisites: ['production-controller'],
    sections: [
      {
        title: 'Identify the management path',
        body: 'Systemcore supports a local web dashboard. WPILib recommends checking it over USB when diagnosing Ethernet. Confirm which interface you are reaching before interpreting a successful connection. A USB management session and an Ethernet session are different paths, even when both open the same software.',
      },
      {
        title: 'Configuration baseline',
        body: 'Record the supported controller image and Driver Station release. Confirm the radio and controller network settings correspond to your team configuration. Check signal indicators against the hardware documentation and verify the Ethernet link before testing application-layer communication. Keep mechanism outputs disabled during configuration.',
      },
      {
        title: 'Worked example · One interface only',
        body: 'The dashboard opens through USB and lists only the USB interface address. That establishes local management but gives no sign of usable Ethernet configuration. Inspect the cable, the corresponding controller and radio ports, and Ethernet interface state. If a direct Ethernet IP test works but the .local name does not, investigate name resolution before reflashing.',
      },
      {
        title: 'Know when to change software',
        body: 'A reachable dashboard with the wrong software release calls for the update path provided for that exact release. Capture the current versions and relevant logs before changing them. Confirm wired reachability, Driver Station communication, and reporting from the known device list after the change.',
      },
    ],
    takeaway:
      'A successful check at one layer narrows the search and leaves separate checks for other interfaces.',
    exercise:
      'Sketch the USB and field-network paths. For each edge write one observation that would establish its state.',
    lab: '/simulators/configuration',
    sources: ['systemcore-network', 'systemcore-testing', 'radio'],
    check: {
      prompt:
        'Controller USB access is good. Its dashboard shows no Ethernet interface address where you expect one. Which check best distinguishes the fault?',
      choices: [
        'Check the controller–radio Ethernet link and interface state.',
        'Check CAN termination across CAN High and Low.',
        'Set the intake device to factory defaults.',
        'Replace the controller solely because network discovery failed.',
      ],
      answer: 0,
      explanation:
        'USB establishes that management works. The Ethernet link and interface are separate, testable dependencies.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'A wired IP test to Systemcore succeeds and the hostname test fails. Which two areas move up your investigation list?',
      choices: [
        'Main breaker trip curve',
        'The configured controller hostname',
        'mDNS resolution on the laptop interface',
        'CAN motor controller inversion',
      ],
      answers: [1, 2],
      explanation:
        'IP reachability is established. Host naming and local name resolution explain a failing hostname test.',
    },
  },
  {
    id: 'protected-branches',
    unit: 3,
    title: 'Protected power branches',
    minutes: 17,
    goal: 'Design a branch schedule that accounts for connection, protection, and inspection.',
    problem:
      'A new vision coprocessor and motor controller need two additional loads on a crowded distribution hub.',
    prerequisites: ['build-power-and-data'],
    sections: [
      {
        title: 'Separate trunk and branches',
        body: 'The main conductors carry the combined downstream demand. Each branch takes current from the distribution hub to its load and back. Branch protection and the conductor rating must make sense together. Using a terminal whose wire fits is only one constraint. Check the allowed protection range, wire ampacity, termination restrictions, and the season’s construction rules.',
      },
      {
        title: '2026 rule example',
        body: 'In the historical REBUILT manual, R609 calls for 6 AWG copper or larger for the documented main path and specifies a 120 A main breaker of an approved type. R610 generally requires one protected distribution connector pair per circuit, with named exceptions. R611 prohibits using the frame as a current return. Treat these as 2026 examples and assess 2027 requirements independently.',
      },
      {
        title: 'Worked example · Two loads',
        body: 'Write one row for the motor controller and one for the coprocessor. Give each row a proposed channel, load current basis, breaker or fuse, conductor gauge and round-trip length, and both terminal endpoints. Verify the planned coprocessor supply voltage against its data sheet. Mark a channel decision pending if you cannot yet establish the correct protection or permitted connection.',
      },
      {
        title: 'Identify the power distribution hardware',
        body: 'The original CTRE PDP and the REV PDH have different output maps. CTRE’s original PDP guide lists channels 0–3 and 12–15 at 40 A and channels 4–11 at 30 A, with separate fused connections for the legacy controller, VRM and PCM. Identify the model before copying a branch schedule. The power workbench represents a REV PDH.',
      },
      {
        title: 'Breaker behavior',
        body: 'A current rating describes a specified protective device, not the current a load must draw. Actual trip response depends on its time-current behavior and conditions. When testing in a DC model, use the model’s time and current assumptions. Consult the exact breaker data before inferring physical protection from a short current spike.',
      },
    ],
    takeaway:
      'A channel schedule makes each load’s supply, return, and protection independently reviewable.',
    exercise:
      'Inspect the simulated distribution hub and trace supply and return. Compare a motor branch with a controller branch. List all evidence you would collect before approving their physical wire and protection.',
    lab: '/simulators/power',
    sources: ['manual-2026', 'manual-release', 'pdh', 'pdh-specs', 'ctre-pdp'],
    check: {
      prompt:
        'A motor branch wire fits its PDH terminal. What remains essential before approving the branch?',
      choices: [
        'Only the terminal color',
        'The permitted wire and protection ratings for the load and season',
        'Only the breaker case color',
        'The CAN bus ID and Ethernet speed',
      ],
      answer: 1,
      explanation:
        'Terminal fit is one constraint. Protection, conductor sizing, load demand, and the current competition rules all apply.',
    },
    transfer: {
      kind: 'select',
      prompt: 'Select the two records that let another student validate a proposed protected branch.',
      choices: [
        'Battery charge label date alone',
        'Device current and allowable protection with source',
        'Current firmware vendor color scheme',
        'PDH channel, branch protection, wire gauge, and terminal endpoints',
      ],
      answers: [1, 3],
      explanation:
        'You need both the engineering basis and the installed wiring record to check the design.',
    },
  },
  {
    id: 'loaded-voltage',
    unit: 3,
    title: 'Calculate loaded voltage',
    minutes: 18,
    goal: 'Predict how resistance and current affect a device’s operating voltage.',
    problem:
      'The voltage at the battery looks normal until the robot moves. A motor controller at the end of a long harness reports a much lower input voltage.',
    prerequisites: ['protected-branches'],
    sections: [
      {
        title: 'Use the full loop',
        body: 'Round-trip wire length is the positive conductor length plus the return conductor length. Resistance is resistance per meter multiplied by total conductor length when both conductors have the same gauge and material. Add connector or splice resistance separately. When a shared segment supplies multiple branches, its drop depends on their total current.',
      },
      {
        title: 'Worked example · Separate shared and branch drops',
        body: 'Educational model: a 12.5 V open-circuit battery supplies a combined 90 A. The battery internal resistance is 16 mΩ, so it loses 1.44 V. The main path is 4 mΩ round trip, so it loses another 0.36 V. A 30 A actuator has a 12 mΩ branch, which loses 0.36 V. The actuator sees 10.34 V. Inputs are selected for arithmetic and represent no particular hardware threshold.',
      },
      {
        title: 'Why a small joint resistance matters',
        body: 'A connection with 10 mΩ excess resistance at 150 A drops 1.5 V and dissipates 225 W at that instant. Heating scales with current squared. The same joint’s drop at idle could be too small to notice. High-power resistive faults in this course are strictly simulated.',
      },
      {
        title: 'Predict, then compare',
        body: 'Predict signed voltage drop across each measured span, using the assumed current direction. Compare spans at a repeatable virtual load. If the return is above the battery negative reference during loading, account for that loss as well as the positive-side loss.',
      },
    ],
    takeaway:
      'Use the current in the measured segment and include both conductors when predicting available voltage.',
    exercise:
      'Increase virtual load in the power lab. Keep the source settings fixed, then add path resistance and predict the new loaded voltage. Observe which branches share the same main-path drop.',
    lab: '/simulators/power',
    sources: ['brownout', 'pdh'],
    check: {
      prompt:
        'Both conductors are 1 m long and rated 0.01 Ω/m in a model. At 20 A, how much total voltage is lost in the branch pair?',
      choices: ['0.2 V', '2 V', '0.4 V', '4 V'],
      answer: 2,
      explanation: 'The loop is 2 m × 0.01 Ω/m = 0.02 Ω. At 20 A that gives 0.4 V.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'Two loads draw 36 A and 24 A. They share a positive feed of 5 mΩ and a return of 7 mΩ. Find the shared-path voltage drop to the nearest 0.01 V.',
      unit: 'V',
      answer: 0.72,
      tolerance: 0.005,
      explanation: 'The shared path carries 60 A. Multiply 60 A by the round-trip 0.012 Ω.',
    },
  },
  {
    id: 'can-wiring',
    unit: 4,
    title: 'Wire and measure a CAN trunk',
    minutes: 18,
    goal: 'Predict continuity and termination from an actual two-conductor topology.',
    problem:
      'After a repair, devices at the far end of a CAN run disappear. A de-energized check measures 120 Ω across the pair.',
    prerequisites: ['build-power-and-data'],
    sections: [
      {
        title: 'Preserve the pair',
        body: 'CAN receivers interpret the voltage difference between two conductors. Keeping the wires paired and twisted helps both experience similar coupled interference. Run High to High and Low to Low along a trunk with termination at its physical ends. Verify pin labels against the drawing because old or custom cables may use different colors.',
      },
      {
        title: 'Worked example · Reading termination',
        body: 'With power removed, the two 120 Ω end terminators of a complete ideal trunk appear in parallel, giving 60 Ω. If an open conductor prevents your probes from reaching one end, the meter sees only the other 120 Ω terminator. Two resistors accidentally placed near the same end can still measure 60 Ω. That reading checks an equivalent resistance and does not prove where the terminators are installed.',
      },
      {
        title: 'Verify in both domains',
        body: 'Check the path of both wires and inspect both physical ends. Record built-in termination and its enabled state. For example, the original CTRE PDP uses a jumper to enable its 120 Ω resistor. Power the system for a separate discovery check. If discovery is intermittent, inspect the physical harness and connector retention rather than assuming software just because one discovery scan succeeds.',
      },
      {
        title: 'Scope of the lab',
        body: 'The simulator represents continuity, polarity, and equivalent termination. It does not predict propagation delay, waveform quality, error counters, or operation for a malformed bus. A real bus that appears to work on a bench may fail under vibration or load.',
      },
    ],
    takeaway:
      'A de-energized resistance reading supports topology inspection and leaves powered discovery as a separate check.',
    exercise:
      'Inspect termination on a reference CAN trunk. Open one conductor between nodes, then measure the expected equivalent resistance from each connected side with virtual power disconnected.',
    lab: '/simulators/can',
    sources: ['can-basics', 'can-faults', 'pdh-specs', 'ctre-pdp', 'meter'],
    check: {
      prompt:
        'What does a de-energized reading close to 60 Ω across CAN High and Low establish in the ideal model?',
      choices: [
        'Every device is online.',
        'The terminators are definitely at opposite physical endpoints.',
        'All firmware versions are compatible.',
        'There is roughly 60 Ω equivalent resistance as seen from the probe location.',
      ],
      answer: 3,
      explanation:
        'Resistance is a local equivalent. Topology and powered discovery provide distinct evidence.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'Three 120 Ω resistors are accidentally reachable in parallel across a powered-off CAN pair. What equivalent resistance should the ideal meter show to the nearest ohm?',
      unit: 'Ω',
      answer: 40,
      tolerance: 0.5,
      explanation:
        'Equal parallel resistances divide by the count. 120 Ω ÷ 3 = 40 Ω, a clue to extra termination.',
    },
  },
  {
    id: 'multi-bus-discovery',
    unit: 4,
    title: 'Partition buses and verify addresses',
    minutes: 17,
    goal: 'Distinguish bus membership, device identity, and vendor protocol compatibility.',
    problem:
      'You move the elevator controller to a second Systemcore bus. Discovery sees it, but deployed code times out.',
    prerequisites: ['can-wiring', 'production-controller'],
    sections: [
      {
        title: 'Design each network independently',
        body: 'A multi-bus controller exposes separate physical CAN networks. Each trunk requires its own High and Low paths and endpoint termination. Do not join the two pairs to move a device. Record its physical bus, vendor and device type, numeric ID, mode, and firmware.',
      },
      {
        title: 'Addressing and contention',
        body: 'The bus carries messages from many devices. Physical connectivity indicates where frames can travel. Matching the expected bus and device identity tells the software where to send its command. Arbitration and device traffic are separate from wire resistance. The lab uses a simplified device identity model. Check the real vendor addressing rules before assuming all equal numeric IDs collide.',
      },
      {
        title: 'Worked example · Device appears on a different bus',
        body: 'Your elevator controller has ID 14 and discovery lists it on the second bus. Code expects ID 14 on the first. Confirm the intentional assignment in the schedule and change the code’s bus parameter to match. Verify response while disabled before authorizing a mechanism test. Renumbering only the device leaves the bus mismatch in place.',
      },
      {
        title: 'CAN 2.0 and CAN FD',
        body: 'Bus hardware and firmware must agree on the selected mode. Review each vendor’s device and library support for the exact configuration. FIRST announced a 2027 CANivore allowance in its rule preview. Verify the final applicable wording at kickoff.',
      },
      {
        title: 'Follow CANivore’s interfaces separately',
        body: 'A CANivore bridges its host USB connection to a separate CAN FD trunk. Distinguish host USB and streaming status, optional V+/V− input power, and CAN High and Low at the bus terminals. Devices on that trunk need their own supply. CANivore’s Wi-Fi indicator reports its onboard wireless function. Driver Station traffic still follows the robot radio’s Ethernet network path. Use the vendor’s compatibility list and status guide when diagnosing the adapter.',
      },
    ],
    takeaway:
      'An electrical trunk, a software bus selection, and a compatible device address are all required for reliable control.',
    exercise:
      'Use two independent simulated CAN trunks. Move one device between them, record its discovered bus, and compare that with a hypothetical software configuration.',
    lab: '/simulators/can',
    sources: [
      'can-basics',
      'can-faults',
      'systemcore-cables',
      'systemcore-testing',
      'rule-preview',
      'canivore',
      'canivore-power',
    ],
    check: {
      prompt:
        'Discovery lists a powered device on bus 2. Robot code uses its correct ID on bus 1. What resolves the documented mismatch?',
      choices: [
        'Update the code or wiring so both identify the same intended bus.',
        'Add a common terminator between the two buses.',
        'Change the branch breaker rating.',
        'Reassign all devices to the same ID.',
      ],
      answer: 0,
      explanation:
        'Keep the trunks independent. Align the physical membership and the code configuration.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Select the three entries that uniquely support a handover of the actuator’s logical CAN setup.',
      choices: [
        'Wheel tread thickness',
        'Physical and configured bus name',
        'Device type and ID',
        'Firmware and bus protocol compatibility',
      ],
      answers: [1, 2, 3],
      explanation:
        'Software and the physical network must share the bus, device identity, and compatible mode.',
    },
  },
  {
    id: 'controller-integration',
    unit: 5,
    title: 'Integrate Kraken and NEO motor systems',
    minutes: 19,
    goal: 'Bring up an integrated Talon FX or an external SPARK MAX motor system in stages.',
    problem:
      'A visible intake controller responds in the vendor client, but a NEO stays still during a supervised bench bring-up.',
    prerequisites: ['build-power-and-data', 'can-wiring'],
    sections: [
      {
        title: 'Identify what is integrated',
        body: 'A Kraken X60 uses an integrated Talon FX controller. A NEO and SPARK MAX are separate units. The SPARK MAX needs its branch power, command connection, three phase leads for NEO, and the NEO encoder cable. The encoder cable is required for brushless operation with SPARK MAX. Check the guide for brushed wiring, which uses two outputs and leaves the third safely insulated.',
      },
      {
        title: 'Compare manufacturer motor specifications',
        body: 'At nominal 12 V, REV lists NEO V1.1 at 5,676 rpm free speed, 105 A stall current and 2.6 N·m stall torque. It lists NEO 550 at 11,000 rpm, 100 A and 0.97 N·m under the corresponding product specification. Free speed and stall torque are opposite ends of the operating curve. Compare speed under comparable load and choose current limits from the manufacturer’s application guidance and the actual mechanism.',
      },
      {
        title: 'Separate current measurements',
        body: 'Supply current loads the robot battery and distribution branch. Stator or phase current flows in the motor and affects torque and heating. A switched controller can operate with different values for those two currents. Current limiting, commanded duty, load, and motor speed all influence the result.',
      },
      {
        title: 'Worked example · A connected but still NEO',
        body: 'The SPARK MAX is reachable, the command is enabled, and the approved mechanical test can proceed. Before increasing the command, inspect the motor type and feedback connection. If the encoder cable is loose, isolate battery power, secure it, and inspect phase connections. Verify sensor telemetry and permitted motion with conservative settings. Record the known-good firmware, inversion, limits, and neutral mode.',
      },
      {
        title: 'Mechanical feedback',
        body: 'A jam can demand high current with low or zero speed. Compare reported current and speed under a controlled load. For inversion testing identify the mechanism’s positive direction first, then check the device’s reference convention. Keep the mechanism safe for unexpected motion under mentor supervision.',
      },
    ],
    takeaway:
      'A discovered motor controller still needs the correct motor, feedback, command configuration, and mechanical conditions.',
    exercise:
      'Compare NEO V1.1 and NEO 550 at the same supply voltage and low load in the motor workbench. Increase the modeled load and note where speed or current reaches a limit. Change one configuration setting at a time and record the result.',
    lab: '/simulators/motor',
    sources: [
      'spark',
      'talon',
      'kraken-wiring',
      'kraken-mounting',
      'phoenix-config',
      'neo-11-specs',
      'neo-550-specs',
      'rev-controller-pairings',
      'brownout',
      'safety',
    ],
    check: {
      prompt:
        'A SPARK MAX is discovered and its three NEO phase leads are properly attached. Which additional motor connection is required?',
      choices: [
        'A second protected positive lead directly to NEO',
        'Ethernet to the REV controller',
        'The NEO encoder cable to the SPARK MAX encoder port',
        'A separate CAN terminator across two phase leads',
      ],
      answer: 2,
      explanation: 'REV calls out the encoder cable as required for brushless operation with SPARK MAX.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'A powered controller reaches its phase-current limit while the shaft remains stopped. Which two checks help distinguish a mechanical jam from an incorrect motor configuration?',
      choices: [
        'Compare the stored motor type and sensor setup with the installed hardware.',
        'Check for physical binding under supervised de-energized conditions.',
        'Set every current limit to its maximum.',
        'Repeat the same test with a larger breaker.',
      ],
      answers: [0, 1],
      explanation:
        'Check both mechanical loading and the configured motor and feedback model before increasing any command.',
    },
  },
  {
    id: 'harness-inspection',
    unit: 6,
    title: 'Inspect and document a harness',
    minutes: 18,
    goal: 'Evaluate conductor crimp, insulation support, pin orientation, and route independently.',
    problem:
      'A CAN harness passes continuity on the bench but loses a node on impacts. One contact appears to sit farther back in the housing.',
    prerequisites: ['production-controller', 'can-wiring'],
    sections: [
      {
        title: 'Read the drawing’s viewing direction',
        body: 'Locate the latch, marked position one, and whether the drawing shows the mating face or the wire-entry side. Write the view on your schedule. A mirrored reading can preserve connector fit while reversing which terminal a conductor reaches. Check both written endpoints and continuity when the assembly is isolated.',
      },
      {
        title: 'Examine conductor and insulation zones',
        body: 'The conductor crimp secures bare strands. A separate insulation crimp supports the wire jacket. Check the exact terminal and tooling instructions for strip length, crimp dimensions, and compatible wire. Look for escaped strands, insulation trapped in the conductor crimp, unsupported exposed copper, and contacts that fail to retain in the housing.',
      },
      {
        title: 'Worked example · Contact backs out',
        body: 'The contact sits recessed and the link fails only when the robot is jolted. After disconnecting virtual power, inspect the terminal seating and harness retention before trying another motor controller. In real work a mentor can inspect or replace the faulty crimp, confirm the terminal latch, and reroute the wire to avoid a side load.',
      },
      {
        title: 'Plan the route and service',
        body: 'Label both ends and preserve movement and removal clearance. Use strain relief and edge protection where the harness could move or rub. Keep connectors accessible for inspection and repair. Check the nearby mechanism’s full travel in CAD and in a controlled in-person inspection.',
      },
    ],
    takeaway:
      'A sound harness must pass pin mapping, electrical integrity, contact retention, and routing checks.',
    exercise:
      'Inspect the terminal and connector examples in the harness lab. Write the drawing’s viewing direction and identify which defect affects electrical contact and which defect affects physical retention.',
    lab: '/simulators/harness',
    sources: ['systemcore-cables', 'pdh-specs', 'crimp', 'safety'],
    check: {
      prompt:
        'A drawing shows the connector mating face, while you hold the wire-entry side toward you. What must you establish before checking position numbers?',
      choices: [
        'The physical view and latch orientation relative to the drawing',
        'Only the wire jacket color',
        'The robot radio’s hostname',
        'Which end has a longer service loop',
      ],
      answer: 0,
      explanation: 'Use the view direction and indexing features to avoid mirroring the cavities.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Which two observations most directly suggest a harness retention problem despite good static continuity?',
      choices: [
        'A motion command of zero while disabled',
        'Communication drops with connector movement',
        'A visibly backed-out contact',
        'A mode change recorded by the Driver Station',
      ],
      answers: [1, 2],
      explanation:
        'Both point to intermittent contact or mechanical disengagement. Inspect seated contacts and routing with power isolated.',
    },
  },
  {
    id: 'sensor-compatibility',
    unit: 7,
    title: 'Check Smart I/O compatibility',
    minutes: 17,
    goal: 'Review sensor supply, reference, signal levels, pinout, and software mode together.',
    problem:
      'An older sensor’s cable looks like a candidate for an adapter. Its connector fits, but the voltage and default logic are unknown.',
    prerequisites: ['production-controller', 'harness-inspection'],
    sections: [
      {
        title: 'Interface contracts',
        body: 'A sensor has an electrical contract: supply and current need, signal range, reference path, output type, and pinout. A Systemcore port has its own electrical contract and configured function. WPILib describes PWM, digital, and analog functions within reconfigurable I/O. Verify limits and behavior against the exact Systemcore revision rather than copying alpha electrical values.',
      },
      {
        title: 'Worked example · Analog sensor proposal',
        body: 'In an educational compatibility example, the virtual input accepts 0–3.3 V and the sensor can drive 0–5 V. Direct connection fails the range check even if the pinout matches. Make the design decision from published limits and use a suitable validated interface or a supported alternative sensor. The teaching values do not specify production Systemcore pin limits.',
      },
      {
        title: 'Separate interaction from interpretation',
        body: 'If a digital reading seems inverted, identify whether the physical signal changes with the mechanism, verify pull behavior for the installed interface, and check the software interpretation of assert and release. Label the normal state and the fault state, then test both with outputs disabled.',
      },
      {
        title: 'Check analog and digital data differently',
        body: 'For an analog sensor, record units, expected voltage at two physical positions, and calibration. For a switch, verify safe behavior on disconnection as well as actuation. Confirm the configured port mode and any required common reference before changing code or swapping the part.',
      },
      {
        title: 'Identify networked sensors',
        body: 'An external Pigeon 2.0 is an inertial sensor with CAN and CAN FD interfaces. Document its protected supply, physical bus and device ID. Check discovery and verify that heading and orientation respond to known chassis motion. For local analog and digital sensors, verify the pin, mode and raw input separately.',
      },
    ],
    takeaway: 'Power, signal, reference, pin map, and configured mode must agree at both ends.',
    exercise:
      'In the Smart I/O lab, vary the modeled sensor output and change the port mode. Explain which incompatibilities remain even with correct connector orientation.',
    lab: '/simulators/smart-io',
    sources: ['systemcore-intro', 'systemcore-testing', 'systemcore-cables', 'pigeon-2'],
    check: {
      prompt:
        'A hypothetical analog sensor can output 5 V and a virtual input is rated to 3.3 V. The wire mapping is correct. What should the design reviewer conclude?',
      choices: [
        'The connector proves it is safe.',
        'The output range exceeds the input limit and needs a compatible interface.',
        'Configure the port as PWM to absorb the extra voltage.',
        'Use a different wire color.',
      ],
      answer: 1,
      explanation: 'Physical fit and pin mapping are separate from voltage compatibility.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Choose the three evidence items to request before accepting an older sensor on the new controller.',
      choices: [
        'Revision-matched port pinout and electrical limits',
        'A picture showing both housings are black',
        'Sensor supply and output specifications',
        'The intended port mode and reference connection',
      ],
      answers: [0, 2, 3],
      explanation:
        'The two electrical specifications and the integration plan establish whether there is a valid interface.',
    },
  },
  {
    id: 'robot-network',
    unit: 7,
    title: 'Diagnose radio and vision networking',
    minutes: 15,
    goal: 'Distinguish an Ethernet data failure from a radio power or application configuration failure.',
    problem:
      'After adding a vision device, Driver Station communications remain healthy but robot code stops receiving pose measurements.',
    prerequisites: ['controller-connectivity'],
    sections: [
      {
        title: 'Map the links',
        body: 'Draw Driver Station through the radio to Systemcore. Add the camera or coprocessor as a separate Ethernet participant and record its power source. Healthy Driver Station traffic demonstrates part of the network, not all its connections. Compare discovery and IP reachability along the path that actually carries the vision data.',
      },
      {
        title: 'Check power independently',
        body: 'The VH-109 can expose configurable passive PoE on AUX outputs. An Ethernet connection can carry power only in the documented compatible configuration. An energized passive PoE output can damage equipment that does not support it. Confirm port settings and camera power with the model-specific manuals before connecting physical equipment.',
      },
      {
        title: 'Worked example · Reachable camera, missing data',
        body: 'The powered camera web interface is reachable from the robot network. For a PhotonVision coprocessor, check that its hostname and address are unique. Compare the camera name and robot target in the dashboard and PhotonLib configuration. If the web interface is unreachable, verify the coprocessor power and Ethernet path before diagnosing the application. The PhotonVision reference uses v2026.3.2. Check the installed release and supported Systemcore software combination during 2027 bring-up.',
      },
    ],
    takeaway: 'Verify device power, Ethernet reachability, and application data in that order.',
    exercise:
      'In the Robot Network workbench, open the case where the camera dashboard works and robot code sees no targets. Compare the station and dashboard reachability checks with the vision data check. Record the observation that distinguishes a reachable camera from a correctly targeted data connection.',
    lab: '/simulators/network',
    sources: ['radio', 'vision', 'systemcore-network', 'photon-network', 'photon-troubleshooting'],
    check: {
      prompt:
        'The Driver Station is connected to a running robot, but the camera’s web interface is unreachable. What is the most specific first branch of investigation?',
      choices: [
        'Swap CAN High with CAN Low.',
        'Increase drivetrain current limit.',
        'Verify the vision device’s power and Ethernet path.',
        'Change the controller image immediately.',
      ],
      answer: 2,
      explanation:
        'The established Driver Station link leaves the camera’s own power and data path as a separate dependency.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'A camera web interface is reachable but software receives no observations. What two checks target the remaining data path?',
      choices: [
        'Verify that the camera publishes the expected stream or topic.',
        'Replace the main breaker.',
        'Verify the subscriber name and network configuration in robot code.',
        'Measure motor branch termination.',
      ],
      answers: [0, 2],
      explanation:
        'Connectivity is already demonstrated. Check the producer and receiver of application data.',
    },
  },
  {
    id: 'battery-or-wiring',
    unit: 8,
    title: 'Separate battery sag from wiring loss',
    minutes: 18,
    goal: 'Compare voltage on both sides of a suspected fault at the same current.',
    problem:
      'The controller logs a low supply event during a simultaneous drivetrain and elevator load. You suspect the battery or a battery connector.',
    prerequisites: ['loaded-voltage', 'safe-measurement'],
    sections: [
      {
        title: 'A voltage number needs a location and condition',
        body: 'A fully charged battery can still sag under heavy load. In a first-order model, subtract current times internal resistance from the open-circuit voltage to get loaded battery terminal voltage. Then subtract the drop in the external path to the downstream device. Data from different peak events cannot be compared as though they describe the same current.',
      },
      {
        title: 'Worked example · Measure in three places',
        body: 'At a simulated 100 A, the open-circuit reading is 12.7 V, the loaded battery terminals measure 11.4 V, and PDH input measures 9.9 V. The 1.3 V sag at the battery represents 13 mΩ in this model. The additional 1.5 V across the connector, breaker, and return represents 15 mΩ outside the battery. Split the positive and negative paths to locate that external loss.',
      },
      {
        title: 'Interpret logged symptoms',
        body: 'A power reset can make devices disappear from the network. Compare the timing of voltage, current, controller or device status, and communication failures. WPILib’s published roboRIO brownout documentation describes legacy behavior. Determine Systemcore and motor controller thresholds and behavior from revision-appropriate documentation before making hardware predictions.',
      },
      {
        title: 'Verify repair under the same demand',
        body: 'Capture the before and after voltages at the same locations and comparable loads. A healthy idle voltage after repair leaves the high-current fault untested. Keep the mechanism controlled and battery work supervised, and avoid deliberately creating physical faults to reproduce a simulator result.',
      },
    ],
    takeaway:
      'Measure the battery itself during the load, then measure farther downstream during that same load.',
    exercise:
      'Simulate high battery internal resistance and high main-path resistance separately. Create two cases with similar controller voltage and explain which probe locations distinguish them.',
    lab: '/simulators/power',
    sources: ['brownout', 'pdh', 'meter', 'safety'],
    check: {
      prompt:
        'During an identical peak load, battery terminal voltage is healthy but PDH input voltage drops 2 V below it. What should you test next?',
      choices: [
        'The shared wiring path between battery and PDH',
        'Only the radio hostname',
        'Only the battery’s state of charge',
        'The motor controller ID list',
      ],
      answer: 0,
      explanation:
        'The voltage difference is across the external path. Measure separate positive and negative spans to localize it.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'Loaded battery terminals read 11.4 V and PDH input reads 10.2 V at 80 A. What is the total external resistance in milliohms to the nearest 0.1 mΩ?',
      unit: 'mΩ',
      answer: 15,
      tolerance: 0.05,
      explanation:
        'The external loss is 1.2 V. Dividing by 80 A and converting ohms to milliohms gives 15.0 mΩ.',
    },
  },
  {
    id: 'electrical-handoff',
    unit: 9,
    title: 'Document a serviceable electrical design',
    minutes: 19,
    goal: 'Produce a cross-subteam inspection and design handoff.',
    problem:
      'The mechanical team adds a brace after electrical review. The PDH breaker labels and one connector now face the brace.',
    prerequisites: ['protected-branches', 'harness-inspection', 'multi-bus-discovery'],
    sections: [
      {
        title: 'Lay out for replacement and inspection',
        body: 'Reserve clearance for plug insertion and removal, realistic cable bend, and tool access. Review the battery path and breaker access with the full mechanism assembly. Check wire movement across joints at the extremes, including the service loop and its strain relief. A component that fits in CAD may still need room for the technician’s hands.',
      },
      {
        title: 'Build a record from the design',
        body: 'A schematic shows connection geometry and endpoints. A power schedule records channel and protection. A CAN schedule records physical bus, device type, ID, and terminator location. A harness record gives pin maps, wire gauge, and reference drawing revision. Use the same device label across all records and in robot code.',
      },
      {
        title: 'Worked example · Brace interference',
        body: 'Measure the clearance with the connector installed and identify how far it travels during removal. Propose an alternate mounting orientation or relocation. Update cable lengths and check whether the new positive and return runs add enough resistance to require a voltage-drop check. Revalidate access to the main breaker and branch protection before approving the revised design.',
      },
      {
        title: 'Assign ownership',
        body: 'Electrical reviews conductor and device constraints. Mechanical verifies clearances, mounting, and safe full travel. Programming confirms bus and ID mapping, limits, and sensor states. Record who checks each unresolved issue so another student can finish the review without duplicating work.',
      },
    ],
    takeaway:
      'A serviceable design leaves enough room to inspect, operate, disconnect, and replace each device.',
    exercise:
      'In the Layout Workbench, place the battery, Systemcore and motor controllers. Review connector access and route lengths. Prepare a branch and CAN schedule and document one mechanical interference check.',
    lab: '/simulators/layout',
    sources: ['manual-2026', 'manual-release', 'systemcore-cables', 'pdh-specs'],
    check: {
      prompt:
        'A motor controller footprint clears a new frame member by 5 mm in CAD. Which further check addresses serviceability?',
      choices: [
        'Check that the numeric ID is under 63.',
        'Check that the controller’s background color matches the panel.',
        'Check only the cable jacket color.',
        'Check connector removal, bend radius, and tool access in the assembled design.',
      ],
      answer: 3,
      explanation:
        'Static footprint clearance alone does not establish access during build, inspection, or replacement.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'A controller moves to the other side of the robot and switches buses. Which three handoff records can change?',
      choices: [
        'Branch conductor length and route',
        'CAN bus assignment in the schedule and code',
        'Harness connector access and strain relief',
        'Battery nameplate voltage solely because the controller moved',
      ],
      answers: [0, 1, 2],
      explanation:
        'The relocation can change the power path, the communication assignment, and the mechanical harness constraints.',
    },
  },
  {
    id: 'fault-isolation',
    unit: 10,
    title: 'Isolate a competition electrical fault',
    minutes: 20,
    goal: 'Choose evidence that separates plausible causes, then prove the repair with a repeatable test.',
    problem:
      'Three devices disappeared in the last match. Replacing one motor controller would consume most of your pit time.',
    prerequisites: ['multi-bus-discovery', 'battery-or-wiring'],
    sections: [
      {
        title: 'Identify what changed together',
        body: 'Write the time and symptom, and list affected and unaffected devices. Three nodes on the same physical trunk disappearing simultaneously suggest a shared path. Three nodes on separate buses can still share a power fault. Document the common dependency before disassembling the robot.',
      },
      {
        title: 'Make a test with two predictions',
        body: 'A powered node missing from a scan suggests communication or configuration. A node with no input voltage suggests its power path or upstream protection. Choose the next observation so competing hypotheses predict distinct outcomes. If two suspected issues predict the same result, pick a different measurement.',
      },
      {
        title: 'Worked example · Downstream group drops',
        body: 'Nodes A and B are discovered. C, D, and E past a single link are absent. Their protected branches have supply. At the controller side, powered-off resistance changes from near 60 Ω to near 120 Ω. Inspect the shared A/B-to-C link and its mate before replacing devices. If the group later returns, inspect retention and repeat discovery under safe, controlled conditions to verify the repair.',
      },
      {
        title: 'Record the result',
        body: 'Save the evidence, justified diagnosis, actual corrective action, and a repeated post-repair check. Separate log timestamps and observations from conclusions, so a second student can challenge a weak inference. For a recurring issue, retain the original conditions and compare similar events.',
      },
    ],
    takeaway:
      'Repair the shared cause with supporting evidence and repeat the test that exposed the failure.',
    exercise:
      'Open the Troubleshooting Lab and solve one scenario without revealing the answer. Record at least two observations before selecting a repair, then verify the simulated result.',
    lab: '/troubleshooting',
    sources: ['can-faults', 'systemcore-network', 'brownout', 'meter'],
    check: {
      prompt:
        'Only three downstream CAN nodes are missing. Their branch voltages are present and upstream nodes are online. What is the best first shared item to inspect?',
      choices: [
        'USB imaging cable',
        'The pair segment from the last online node toward the affected group',
        'Only one downstream device’s motor phase leads',
        'The remote vision topic name',
      ],
      answer: 1,
      explanation:
        'A shared link can explain the entire observed group. Good branch voltages make a common power interruption less likely at the time of the measurement.',
    },
    transfer: {
      kind: 'sequence',
      prompt: 'Order the pit diagnosis when the symptom has been reproduced safely.',
      choices: [
        'Repeat comparable measurements and verify operation.',
        'Choose and apply the repair with power isolated.',
        'Record affected nodes and the event timing.',
        'Use observations to test a specific shared dependency.',
      ],
      order: [2, 3, 1, 0],
      explanation: 'Document the symptom, discriminate between causes, repair, and then retest.',
    },
  },
  {
    id: 'read-diagnostic-logs',
    unit: 10,
    title: 'Read fault evidence over time',
    minutes: 16,
    goal: 'Use timestamped power and discovery evidence to distinguish cause from effect.',
    problem:
      'The pit log shows a CAN timeout, a low-voltage event, and a later reconnect. Which event explains the others?',
    prerequisites: ['fault-isolation'],
    sections: [
      {
        title: 'Read context as well as order',
        body: 'Line up a current change, supply voltage change, loss of device status, and recovery. Start with a working interval or match the events against a known-good baseline. Identify where each measurement was taken. A sequence of events is evidence for a hypothesis, with measurement latency and missing records still possible.',
      },
      {
        title: 'Worked example · Telemetry falls after supply',
        body: 'A simulated load increases at 24.10 s. PDH voltage falls at 24.12 s. Several independently powered CAN devices time out at 24.20 s, then recover after the load is reduced. A shared power-path issue can explain the ordering. Compare real or simulated battery-terminal and PDH measurements before concluding whether the weak point is internal to the battery.',
      },
      {
        title: 'Alternate pattern',
        body: 'Power stays stable while one downstream section disappears from discovery. Identify the devices that share a trunk segment or segment termination. Look for a physical break, loose contact, or configuration change. Changes in device telemetry alone leave multiple possible causes, so collect another independent observation.',
      },
    ],
    takeaway: 'Logs help choose the next discriminating test and provide a baseline for verification.',
    exercise:
      'In the logs tool, select a failure interval. Record the timestamp of the first change, what follows it, and the measurements needed to separate two plausible causes.',
    lab: '/simulators/logs',
    sources: ['brownout', 'can-faults', 'systemcore-network'],
    check: {
      prompt:
        'Shared PDH voltage falls before several devices on different buses time out. What is the most useful hypothesis to test first?',
      choices: [
        'Each bus lost a different terminator at the same instant.',
        'All device types use the same ID.',
        'A shared power path loses voltage under load.',
        'The camera subscription changed.',
      ],
      answer: 2,
      explanation:
        'The simultaneous symptoms span bus boundaries and follow a power change. Establish whether the loss is in the source or a shared connection.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Choose two useful follow-up readings when brownout is suspected and the PDH log is incomplete.',
      choices: [
        'Loaded battery terminal voltage',
        'Controller case color',
        'Loaded voltage at distribution input at approximately the same current',
        'CAN ID ordering in the UI',
      ],
      answers: [0, 2],
      explanation:
        'Measurements at two locations and a comparable load distinguish source sag from external loss.',
    },
  },
  {
    id: 'migration-review',
    unit: 11,
    title: 'Review a roboRIO-to-Systemcore migration',
    minutes: 20,
    goal: 'Inventory controller-dependent hardware, wiring, and configuration before migration.',
    problem: 'The team wants to reuse a 2026 spare robot as a Systemcore development chassis.',
    prerequisites: ['production-controller', 'sensor-compatibility', 'multi-bus-discovery'],
    sections: [
      {
        title: 'Keep the historical baseline explicit',
        body: 'In 2026, the REBUILT rules specified roboRIO or roboRIO 2.0. The roboRIO 1.0 uses the NI imaging tool over USB and the 2.0 boots from an imaged microSD card. Their imaging procedures do not establish Systemcore compatibility. For official 2027 FRC events FIRST names Systemcore as the only main controller.',
      },
      {
        title: 'Build the migration inventory',
        body: 'Label each component retain, replace, adapt, or pending verification. Verify power and connector differences, CAN termination and bus configuration, sensor signal levels, and vendor software version. Match the new harness drawing to the production connector. Keep the original schematic and capture the previous network settings before changing them.',
      },
      {
        title: 'Worked example · Move the drive bus first',
        body: 'A legacy drivetrain has one CAN trunk, and a second controller bus will carry the intake. Rebuild one verified physical trunk and confirm wired controller access, branch power, and motor controller discovery. Add the second bus as an independent network. Confirm software addresses both before adapting the old limit switch. Document the new port mode and electrical limits before connecting it.',
      },
      {
        title: 'Record the IMU hardware variant',
        body: 'Systemcore has an onboard IMU. If a retained design uses an external CTRE Pigeon 2.0, record the sensor’s bus and ID as well as its hardware designation. CTRE’s bulletin describes matching interfaces and performance for the original and vS revisions with the appropriate firmware. Check Phoenix Tuner X for the actual hardware revision before updating a spare, and verify the expected heading and mount convention after replacement.',
      },
      {
        title: 'Acceptance after migration',
        body: 'Check disabled inputs, configured modes, and safe operation of each subsystem. Change one dependency at a time so regressions can be localized. Use the correct game manual for any competition legality check, particularly for legacy wiring or controller choices.',
      },
    ],
    takeaway:
      'Reuse an assembly only after checking the electrical, mechanical, software, and season interfaces.',
    exercise:
      'Use the Migration Laboratory to compare the Systemcore, roboRIO 2.0, and roboRIO 1.0 profiles. Record what changes about the represented CAN networks and propose a revised sensor and branch review checklist.',
    lab: '/simulators/migration',
    sources: [
      'rio1',
      'rio2',
      'manual-2026',
      'first-systemcore',
      'first-production',
      'systemcore-testing',
      'systemcore-intro',
      'ctre-pdp',
      'pigeon-2',
      'pigeon-2-vs',
    ],
    check: {
      prompt: 'What evidence is needed before using an old digital sensor on Systemcore?',
      choices: [
        'The wire colors match.',
        'The sensor physically plugs in.',
        'Its code compiled before the migration.',
        'Revision-matched pinout and electrical limits, plus compatible sensor supply, output, and configured port mode.',
      ],
      answer: 3,
      explanation:
        'Electrical and software compatibility require both device specifications and a verified mode and pin assignment.',
    },
    transfer: {
      kind: 'select',
      prompt: 'Choose the three migration items that need independent verification on a reused robot.',
      choices: [
        'Sensor voltage and polarity',
        'Controller image and vendor library support',
        'CAN endpoints, buses, and IDs',
        'The existing connector color as proof of compatibility',
      ],
      answers: [0, 1, 2],
      explanation:
        'The electrical connections and software stack must be established on the new target.',
    },
  },
  {
    id: 'capstone-review',
    unit: 12,
    title: 'Defend a competition robot electrical design',
    minutes: 28,
    goal: 'Create a design package and defend its key power, CAN, service, and diagnostic decisions.',
    problem:
      'A design review for a four-module swerve robot must happen before the mounting plate is manufactured. The robot needs four drive and steer axes, four absolute encoders, an IMU, an intake, an elevator, radio, and vision.',
    prerequisites: [
      'electrical-handoff',
      'controller-integration',
      'read-diagnostic-logs',
      'robot-network',
      'migration-review',
    ],
    sections: [
      {
        title: 'Establish the representative system',
        body: 'Use Systemcore, a protected main distribution system and radio. Choose four integrated Kraken drive controllers and select steering motors and controllers after verifying their mechanical fit and supported vendor configuration. Allocate encoder and IMU connections using verified electrical interfaces. Use representative subsystem loads that you can defend and label all assumed values.',
      },
      {
        title: 'Deliver a reviewable package',
        body: 'Produce a schematic, branch schedule, CAN identity table, harness pin map, and layout or clearance sketch. Identify the exact terminals for each important supply and return. Include a controller revision and software matrix, and a separate list of pending 2027 rule checks. Label both ends of every removable harness consistently with these records.',
      },
      {
        title: 'Worked example · A late configuration move',
        body: 'The elevator controller moves to a separate bus to support staged diagnosis. Update termination on each physical bus, the elevator’s bus assignment in code, and the wiring and CAN records. Re-run discovery for both buses, verify drive and elevator commands independently, and confirm that the power schedule still reflects any physical relocation.',
      },
      {
        title: 'Present observable evidence',
        body: 'Use a planned failure in the virtual simulator, record measurements and logs, document which cause they support, then repeat the same test after repair. Include unresolved electrical compatibility, design review decisions, and the supervised activities still needed for physical approval: crimping, routing, inspection, live measurement, and controlled mechanism testing.',
      },
    ],
    takeaway:
      'A complete design review ties power, CAN, software, and layout decisions to measurements and source records.',
    exercise:
      'Build the supported portions of the representative robot in the capstone workspace. Save a project with independent power and CAN networks, then use the Troubleshooting Lab for a fault-and-repair record. Draft the unsupported sensor and actuator connections in the design notes using verified device documentation.',
    lab: '/simulators/capstone',
    sources: [
      'first-systemcore',
      'manual-release',
      'pdh',
      'can-basics',
      'talon',
      'spark',
      'systemcore-cables',
      'safety',
    ],
    check: {
      prompt:
        'You move a controller between buses and keep its previous ID. Which verification addresses the change?',
      choices: [
        'Update physical and software bus records, verify both trunks, and test the controller’s addressed response.',
        'Change the battery charge procedure.',
        'Test only its branch breaker.',
        'Presume discovery is unchanged since the ID is unchanged.',
      ],
      answer: 0,
      explanation:
        'Changing physical bus membership also changes logical addressing and can affect termination on each trunk.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'The reviewer needs to establish that the virtual repair keeps a four-module robot serviceable. Which three deliverables provide relevant evidence?',
      choices: [
        'A repeatable before-and-after diagnostic record',
        'A branch and CAN schedule matched to the actual model',
        'A clearance and connector access review',
        'A claim of hands-on crimp proficiency established by the simulator',
      ],
      answers: [0, 1, 2],
      explanation:
        'The review needs observed repair evidence and records the pit crew can use. Hands-on workmanship requires supervised practical validation.',
    },
  },
  {
    id: 'safe-measurement',
    unit: 0,
    title: 'Choose a safe meter mode',
    minutes: 14,
    goal: 'Measure relative voltage in the virtual circuit and choose when resistance is valid.',
    problem:
      'Two students want to test continuity on the CAN bus. One says to leave the robot on so the devices can report their status.',
    prerequisites: [],
    sections: [
      {
        title: 'Voltage compares two points',
        body: 'Measure DC voltage across two terminals. The black probe provides the reference. Red at positive and black at return usually yields positive voltage. A negative sign indicates the red probe is at a lower potential. For a local voltage drop, compare the two ends of the same segment during a representative load.',
      },
      {
        title: 'Resistance requires safe isolation',
        body: 'Resistance and continuity modes apply a test signal. Disconnect power, isolate the appropriate path, and allow stored energy to discharge before using either mode. Other devices and parallel connections can change the reading. Follow the instrument instructions and have a mentor oversee physical measurements.',
      },
      {
        title: 'Worked example · An intact but unreliable connector',
        body: 'An isolated cable beeps in continuity mode. Later, with a working branch under load, the segment shows an unexpected drop. The beep can establish a low-resistance path relative to the meter threshold, but it rarely resolves small milliohm changes that can cause significant loss during a large current draw.',
      },
      {
        title: 'Control the physical hazards',
        body: 'A low-voltage robot battery can deliver damaging short-circuit current. Remove jewelry and keep conductors insulated, verify polarity, and disconnect the battery before wiring changes. Ask a mentor to verify the meter setup and secure mechanisms before powered testing. Treat damaged batteries according to the safety manual and team procedure.',
      },
    ],
    takeaway:
      'Probe across two points for voltage. Remove power and verify isolation before resistance or continuity.',
    exercise:
      'In the Virtual Multimeter, measure a terminal pair in voltage mode. Reverse the leads and predict the sign. Switch to resistance while energized, then power off and compare the response.',
    lab: '/simulators/meter',
    sources: ['meter', 'safety'],
    check: {
      prompt: 'What is required before measuring resistance across CAN High and CAN Low on a robot?',
      choices: [
        'Disable through the Driver Station while leaving the battery connected.',
        'Keep the system powered to read live frames.',
        'Disconnect power and verify isolation and discharged stored energy.',
        'Put the probes in the meter’s current jacks.',
      ],
      answer: 2,
      explanation:
        'Resistance mode injects a signal. The circuit must be de-energized and safe to test.',
    },
    transfer: {
      kind: 'select',
      prompt: 'Which two steps allow a valid resistance measurement across a cable path?',
      choices: [
        'Remove power and verify the circuit is safe to test.',
        'Confirm which parallel paths are still connected.',
        'Enable the motor to generate a load.',
        'Place the meter in its DC current mode.',
      ],
      answers: [0, 1],
      explanation:
        'A safe isolated measurement limits the influence of energy sources and unintended paths.',
    },
  },
  {
    id: 'circuit-foundations',
    unit: 0,
    title: 'Analyze a branch circuit',
    minutes: 14,
    goal: 'Use current balance and Ohm’s law to estimate voltage drop and power in an FRC circuit.',
    problem:
      'Two loads draw 20 A and 30 A through a shared distribution input. A long return lead causes a partly hidden voltage loss.',
    prerequisites: [],
    sections: [
      {
        title: 'Carry current around the loop',
        body: 'At a junction, the sum of current entering equals the sum leaving. The shared feed carries 50 A with both loads operating. Voltage changes along each closed path must sum to zero. The voltage available to each load is the source voltage minus the losses along the positive and return conductors.',
      },
      {
        title: 'Worked example · Small resistance, large loss',
        body: 'If the common return resistance is 0.012 Ω, its voltage drop at 50 A is 0.60 V. It dissipates 50² × 0.012 = 30 W while the current persists. When only the 20 A branch operates, the same return drops 0.24 V and dissipates 4.8 W. Peak effects depend on both demand and resistance.',
      },
      {
        title: 'Choose what the model describes',
        body: 'Current demand in the course models is an educational simplification. Real motor demand changes with speed and load. Use the model to test whether a change is large enough to investigate and check physical behavior under approved controlled conditions.',
      },
    ],
    takeaway:
      'Common wire segments carry the sum of downstream currents. Voltage drop scales with current and heating scales with current squared.',
    exercise:
      'In the Power Distribution Simulator vary two loads separately and predict how the common supply voltage changes. Explain why idle readings may conceal a high-resistance return.',
    lab: '/simulators/power',
    sources: ['pdh', 'brownout'],
    check: {
      prompt:
        'Two branches draw 25 A and 15 A. How much current flows through their shared return in an ideal DC model?',
      choices: ['10 A', '40 A', '25 A', '15 A'],
      answer: 1,
      explanation: 'Current balance gives 25 A + 15 A on the shared return.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'A common 10 mΩ joint carries 70 A during a virtual load. How much power does the joint dissipate to the nearest watt?',
      unit: 'W',
      answer: 49,
      tolerance: 0.5,
      explanation: 'Power dissipated by the joint is I²R = 70² × 0.010 = 49 W.',
    },
  },
]

export const lessons = units.flatMap((unit) =>
  [...coreLessons, ...controllerStudios, ...coreApplications, ...engineeringStudios].filter(
    (lesson) => lesson.unit === unit.id,
  ),
)
