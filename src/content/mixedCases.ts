import type { TransferQuestion } from './curriculum'

type MixedCase = TransferQuestion & { id: string; lesson: string }

export const mixedCases: MixedCase[][] = [
  [
    {
      id: 'mixed-radio-observation',
      lesson: 'systemcore-robot-architecture',
      kind: 'select',
      prompt:
        'Through a direct service connection, Systemcore reports both drive controllers, but the Driver Station cannot reach the robot over the field link. Which two checks address paths the service connection did not establish?',
      choices: [
        'Check radio input voltage under the failed condition.',
        'Compare the drive controllers’ CAN addresses.',
        'Check the physical Ethernet link from radio to Systemcore.',
        'Check voltage across the two drive motor terminals.',
      ],
      answers: [0, 2],
      explanation:
        'The service path established controller reachability and CAN discovery, but can bypass the radio and its Ethernet link.',
    },
    {
      id: 'mixed-common-segment',
      lesson: 'loaded-voltage',
      kind: 'number',
      prompt:
        'Drive and elevator branches draw 30 A and 15 A. The common upstream wiring drops 0.54 V and the drive branch contributes another 0.24 V. Battery posts read 11.80 V during that load. Find the voltage at the drive controller to the nearest 0.01 V.',
      unit: 'V',
      answer: 11.02,
      tolerance: 0.005,
      explanation: 'Subtract both measured drops along the drive path: 11.80 − 0.54 − 0.24 = 11.02 V.',
    },
    {
      id: 'mixed-termination-location',
      lesson: 'can-wiring',
      kind: 'select',
      prompt:
        'A powered-off CAN trunk measures approximately 60 Ω. A drawing shows both termination resistors at the controller end. Which two findings can both be true?',
      choices: [
        'The equivalent resistance matches two reachable 120 Ω resistors.',
        'Each physical end of the trunk is terminated correctly.',
        'The remote end lacks an end termination despite the resistance reading.',
        'The bench reading establishes every node’s discovery state.',
      ],
      answers: [0, 2],
      explanation:
        'The meter reports aggregate resistance. The drawing can still reveal both resistors are at one end, leaving the other open.',
    },
    {
      id: 'mixed-connector-pit',
      lesson: 'fault-isolation',
      kind: 'sequence',
      prompt: 'Sequence the response to a reproduced loss of a single CAN device after a hit.',
      choices: [
        'Inspect and repair the indicated connection with power isolated.',
        'Use a controlled repeat check and compare the device state and related readings.',
        'Record the symptom and confirm what remains operational.',
        'Measure local branch supply and inspect relevant discovery to test the likely dependency.',
      ],
      order: [2, 3, 0, 1],
      explanation:
        'Record the boundary, gather evidence that distinguishes causes, repair while isolated, then confirm operation under comparable conditions.',
    },
  ],
  [
    {
      id: 'mixed-different-interface',
      lesson: 'controller-connectivity',
      kind: 'select',
      prompt:
        'A service laptop reaches Systemcore’s dashboard over USB. On a direct Ethernet cable to Systemcore, the documented local IP responds but Driver Station still shows no connection. Which two checks logically follow?',
      choices: [
        'Verify the Driver Station team number and target configuration.',
        'Check controller and Driver Station software compatibility.',
        'Begin by assuming the direct Ethernet cable is disconnected.',
        'Rebuild the motor branch that already reports good power.',
      ],
      answers: [0, 1],
      explanation:
        'The interface has IP reachability. The target selection and compatible application stack remain separate checks.',
    },
    {
      id: 'mixed-differential-drops',
      lesson: 'battery-or-wiring',
      kind: 'number',
      prompt:
        'The battery terminals read 11.9 V at 100 A and the PDH reads 10.8 V. At that instant the positive conductor and breaker together drop 0.7 V. Estimate resistance of the remaining return path to the nearest 1 mΩ.',
      unit: 'mΩ',
      answer: 4,
      tolerance: 0.5,
      explanation:
        'The path loses 1.1 V total, and the return accounts for 0.4 V. At 100 A that implies 4 mΩ.',
    },
    {
      id: 'mixed-shared-return-test',
      lesson: 'safe-measurement',
      kind: 'select',
      prompt:
        'Two motor controllers are intermittently dark. A de-energized harness continuity test passed. Which two choices would help characterize a possible high-resistance return?',
      choices: [
        'Repeat a resistance measurement on the energized CAN pair.',
        'In the virtual meter, measure voltage across the return under representative load.',
        'Keep a record of the current and compare the same measurement at a working load.',
        'Set the meter to current and connect it directly across battery positive and negative.',
      ],
      answers: [1, 2],
      explanation:
        'A meter beep demonstrates continuity within its threshold. Loaded voltage across the suspect span and current quantify loss safely in simulation.',
    },
    {
      id: 'mixed-handoff-defect',
      lesson: 'capstone-review',
      kind: 'select',
      prompt:
        'A review finds the right-rear steering encoder on a physical bus other than the one specified in code. Its power and discovery are healthy. The main panel also needs a service-clearance update. Which two deliverables should the reviewer request?',
      choices: [
        'A revised CAN and code mapping plus a repeat discovery and telemetry check.',
        'A larger breaker for the encoder because the configured bus differs.',
        'A clearance check that includes access to remove the encoder harness.',
        'Only a video of all four drive wheels spinning.',
      ],
      answers: [0, 2],
      explanation:
        'The review must address the logical bus mismatch and the independent serviceability issue.',
    },
  ],
  [
    {
      id: 'mixed-fuse-boundary',
      lesson: 'protected-branches',
      kind: 'select',
      prompt:
        'A camera is moved from a fixed fused low-current distribution channel to a switchable output while keeping the same connector. Which two checks are necessary before releasing that change?',
      choices: [
        'Whether the new output and protection meet the device need and applicable construction requirements.',
        'That the camera stays available in the needed switch states and the revised branch record matches.',
        'That the camera hostname contains the previous physical channel number.',
        'That the wire label matches the insulation color of other camera harnesses.',
      ],
      answers: [0, 1],
      explanation:
        'The new output has its own electrical limits and runtime behavior. Both affect the design handoff.',
    },
    {
      id: 'mixed-neo-drive-decisions',
      lesson: 'controller-integration',
      kind: 'select',
      prompt:
        'The robot receives commands, and an external SPARK MAX connected to a NEO is online. The disabled robot reports stale encoder values after a harness change. Which two checks are most direct?',
      choices: [
        'Verify NEO feedback cable endpoints and retention with power isolated.',
        'Verify that the installed controller uses the documented brushless motor type.',
        'Change motor drive inversion to reverse the stale readings.',
        'Insert another CAN terminator next to the motor housing.',
      ],
      answers: [0, 1],
      explanation:
        'Inspect the motor feedback connection and correct motor configuration before powered mechanism testing.',
    },
    {
      id: 'mixed-harness-transfer',
      lesson: 'harness-inspection',
      kind: 'select',
      prompt:
        'A service harness must be replaced just before a match. A spare beeps cavity-to-cavity, but its crimp terminals move inside the housing. Which two responses establish an acceptable replacement?',
      choices: [
        'Verify contact retention and jacket strain relief after obtaining a suitable assembly.',
        'Use a matching connector drawing and record the correct viewing direction and cavity map.',
        'Tape over the housing and accept the loose contacts as long as there is continuity.',
        'Reassign CAN IDs to compensate for connector movement.',
      ],
      answers: [0, 1],
      explanation:
        'Both mechanical front-to-back retention and correct pin assignment are independent acceptance checks.',
    },
    {
      id: 'mixed-input-reference',
      lesson: 'sensor-compatibility',
      kind: 'select',
      prompt:
        'An adapted sensor gives a stable logic level disconnected from the mechanism. Select the two items needed before trusting it in operation.',
      choices: [
        'A complete truth table that includes disconnected, actuated, and unactuated states.',
        'The controller’s CAN traffic utilization setting.',
        'Verified pinout, signal levels, supply, and common reference for the specific revisions.',
        'A motor inverter toggle to align the sensor polarity.',
      ],
      answers: [0, 2],
      explanation:
        'A stable bench value alone leaves the mapping and physical interface uncertain. Verify both before control depends on the sensor.',
    },
  ],
  [
    {
      id: 'mixed-relocate-design',
      lesson: 'electrical-handoff',
      kind: 'select',
      prompt:
        'The mechanical team rotates the power hub and moves it closer to the battery. The software CAN addressing stays unchanged. Which two review items are most relevant to the design change?',
      choices: [
        'Update conductor route, termination endpoints and expected lengths.',
        'Verify every motor’s closed-loop coefficient should increase.',
        'Recheck inspection and service access to the main and branch protection.',
        'Reset CAN IDs to match the panel orientation.',
      ],
      answers: [0, 2],
      explanation:
        'Relocating the hub affects conductor routing and mechanical access, even when software identities stay fixed.',
    },
    {
      id: 'mixed-migration-drawing',
      lesson: 'migration-review',
      kind: 'select',
      prompt:
        'A converted chassis has power and discovery, but an old limit switch reads the reverse of its documented state. Which two checks make the migration inventory defensible?',
      choices: [
        'Compare the original switch behavior with the new port’s revision-matched bias and capability.',
        'Verify raw, interpreted, and disconnected states with mechanism outputs disabled.',
        'Immediately swap the power and reference pins to invert the reading.',
        'Install a different native CAN terminator to change the digital state.',
      ],
      answers: [0, 1],
      explanation:
        'The new controller can interpret the same harness differently. Validate electrical bias, intended configuration, and interpreted states before testing motion.',
    },
    {
      id: 'mixed-route-and-address',
      lesson: 'multi-bus-discovery',
      kind: 'select',
      prompt:
        'A manual tool can read both of two identical controllers. Robot code only talks to one. Their IDs are equal and one currently lives on S0 while the other lives on S1. Which two observations justify keeping the numeric IDs unchanged?',
      choices: [
        'Both CAN conductors reach their respective independent bus for each device.',
        'Both digital encoder power rails use the same supply.',
        'The code explicitly names each actual bus and the intended vendor/type.',
        'Discovery was run after changing the tablet’s IP address.',
      ],
      answers: [0, 2],
      explanation:
        'Independent trunk membership permits reuse of the number. The software must address each device on its own existing bus.',
    },
    {
      id: 'mixed-peak-current',
      lesson: 'stator-vs-supply',
      kind: 'number',
      prompt:
        'The virtual drive uses four identical motors. Each averages 50 A stator current at 20% duty during a brief command. Estimate the total average battery-side drive current in the lossless model.',
      unit: 'A',
      answer: 40,
      tolerance: 0.05,
      explanation:
        '20% × 50 A is 10 A supply per motor in the model. Four motors draw about 40 A combined.',
    },
  ],
]
