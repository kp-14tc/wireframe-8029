import type { CourseLesson } from './curriculum'

export const coreApplications: CourseLesson[] = [
  {
    id: 'selecting-wire',
    unit: 3,
    title: 'Size wire for the terminal and the load',
    minutes: 16,
    goal: 'Check conductor size against protection, terminal fit, and voltage drop.',
    problem:
      'You need longer wires after moving the shooter controller. Its original branch protected the existing conductors, but the new route doubles the cable length.',
    prerequisites: ['loaded-voltage'],
    sections: [
      {
        title: 'Use three independent limits',
        body: 'Establish the conductor and protection permitted for that circuit by the season rules. Check terminal wire size and strip length from the correct product revision, including whether bare wire or a ferrule is used. Finally, calculate the expected loaded voltage at the actual length. A conductor acceptable under two of those checks can fail the third.',
      },
      {
        title: 'Worked example · Choose a lower-resistance route',
        body: 'Two model harnesses have total loop resistances of 16 mΩ and 9 mΩ. At the 35 A test load they drop 0.56 V and 0.315 V. If the permitted drop for this design is 0.40 V, the second harness meets the voltage budget. Its terminals and branch protection still need independent verification. The model resistance includes both conductors.',
      },
      {
        title: 'Keep the selection auditable',
        body: 'Record the path length, conductor size, terminal family, tested load, and source of the approved protection limit. If a different terminal or ferrule changes the acceptable conductor range, revise the schedule and hardware before assembly. Leave the main and branch exceptions to the current manual and relevant inspection guidance.',
      },
    ],
    takeaway:
      'A wire selection passes only when it works electrically, fits the documented terminal, and is protected correctly.',
    exercise:
      'Use the power simulator to compare two branch routes with different conductor lengths. Record loaded branch voltage and one physical constraint that the model cannot establish.',
    lab: '/simulators/power',
    sources: ['manual-2026', 'manual-release', 'pdh-specs', 'brownout'],
    check: {
      prompt: 'What should you compare when moving an actuator farther from the PDH?',
      choices: [
        'Its controller ID only',
        'The length of only the positive conductor',
        'Compliance, terminal fit, and the voltage budget for both conductors',
        'The old motor’s neutral setting only',
      ],
      answer: 2,
      explanation:
        'Route changes affect resistance, while mechanical terminal and protection limits remain independent constraints.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'A branch has 7 mΩ on the supply and 9 mΩ on the return. At 32 A, what is the total drop rounded to the nearest 0.01 V?',
      unit: 'V',
      answer: 0.51,
      tolerance: 0.005,
      explanation: '32 A × 0.016 Ω = 0.512 V, which rounds to 0.51 V.',
    },
  },
  {
    id: 'breaker-response',
    unit: 3,
    title: 'Interpret breaker response under load',
    minutes: 15,
    goal: 'Use the current magnitude and duration to decide whether a branch event is consistent with protection behavior.',
    problem:
      'The intake briefly draws more than its breaker rating every start. The same branch drops out when a game piece remains wedged.',
    prerequisites: ['protected-branches'],
    sections: [
      {
        title: 'A trip curve has two axes',
        body: 'Read current or percentage of rating along one axis and time to trip along the other. A thermal breaker responds to heating caused by current over time. Use the chart for the exact breaker family. A breaker’s nominal rating is a useful reference point, but a brief spike above that rating does not identify a trip.',
      },
      {
        title: 'Worked example · Two different events',
        body: 'A teaching log shows a startup above nominal rating for 0.10 s and a jam above nominal for 8 s. The jam supplies more time for heating. Check whether the branch loses voltage while the main and adjacent branches remain powered. That timing, combined with the device’s curve and the stored current trace, gives stronger evidence than the peak value alone.',
      },
      {
        title: 'Respond to the mechanism fault',
        body: 'Inspect the mechanism in a safe, powered-off state and check whether a commanded motion stalls. Verify that the current-limit configuration behaves as intended. If the installed protection or conductor is incorrect, use the approved design and document the correction. A model warning about overload is useful even when the model cannot predict the physical time to trip.',
      },
    ],
    takeaway: 'Use time, current, and local branch voltage together when investigating a trip.',
    exercise:
      'Create a modeled overloaded branch, then open that branch and compare which devices remain powered. Read the manufacturer trip curve to identify what else you would need to predict a physical trip.',
    lab: '/simulators/power',
    sources: ['pdh-breakers', 'pdh-specs', 'safety'],
    check: {
      prompt:
        'A 40 A branch briefly reaches 48 A. What determines whether that event trips its physical breaker?',
      choices: [
        'The modeled branch number',
        'Only the value 48 A',
        'The color of the breaker handle',
        'The breaker curve, overload duration, and operating conditions',
      ],
      answer: 3,
      explanation:
        'Current and time determine heating. Use the curve for the actual device and conditions.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Select two observations that would support a local protection event instead of loss of the main supply.',
      choices: [
        'The affected branch drops voltage after a sustained overload.',
        'Other protected branches and the PDH input stay energized.',
        'All robot telemetry stops simultaneously before the current rises.',
        'The battery terminals measure zero voltage during the event.',
      ],
      answers: [0, 1],
      explanation:
        'A local voltage loss after overload, with the source and other branches still up, points to the branch.',
    },
  },
  {
    id: 'measure-return-loss',
    unit: 3,
    title: 'Locate a voltage drop in the return',
    minutes: 15,
    goal: 'Use signed measurements to localize loss in the positive feed or negative return.',
    problem:
      'A motor controller’s input falls to 9.5 V under load. A teammate suspects the positive wire because the negative wire is labeled ground.',
    prerequisites: ['loaded-voltage', 'safe-measurement'],
    sections: [
      {
        title: 'Ground is a reference in the measurement',
        body: 'Two points labeled return can differ in potential when current is flowing through resistance. On an FRC robot the chassis is separate from the designed current return. Use battery negative as one electrical reference and make separate measurements across the load and each main path segment.',
      },
      {
        title: 'Worked example · Compare both sides',
        body: 'From a common battery negative reference, the loaded battery positive is 11.8 V, the actuator positive is 11.3 V, and the actuator return is +1.8 V. The actuator has 9.5 V across its pins. There is 0.5 V loss on the feed and 1.8 V on the return. Inspect the return segment first and subdivide its span to isolate the high-resistance connection.',
      },
      {
        title: 'Preserve measurement conditions',
        body: 'An intermittent load requires a repeatable test or timestamped measurements. Reversing the probes changes the sign. Record probe order along with current and location, and avoid comparing one loaded measurement to a different unloaded event. In-person measurement and repairs should follow a mentor-reviewed plan.',
      },
    ],
    takeaway:
      'Voltage across the device is its positive pin potential minus its own return pin potential.',
    exercise:
      'In the Virtual Multimeter use DC voltage and measure each load pin relative to battery negative. Then measure directly across the device and confirm the same difference.',
    lab: '/simulators/meter',
    sources: ['meter', 'brownout', 'manual-2026', 'safety'],
    check: {
      prompt:
        'Return is +0.8 V relative to battery negative and the same device’s positive pin is +11.6 V. What is the voltage across the load?',
      choices: ['10.8 V', '12.4 V', '0.8 V', '11.6 V'],
      answer: 0,
      explanation: 'The device sees the potential difference between its own terminals: 11.6 V − 0.8 V.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'During a virtual test, loaded battery positive is 12.0 V, device positive is 11.2 V, and device return is 1.3 V, all relative to battery negative. What voltage reaches the device?',
      unit: 'V',
      answer: 9.9,
      tolerance: 0.05,
      explanation: 'Subtract the load’s own return potential from its positive terminal potential.',
    },
  },
  {
    id: 'can-identifiers',
    unit: 4,
    title: 'Distinguish device ID from arbitration ID',
    minutes: 16,
    goal: 'Identify a duplicated logical device and explain how arbitration differs from vendor addressing.',
    problem:
      'Two different CAN devices show number 12 in their tools. A teammate assumes one must be renamed to fix a stale status signal.',
    prerequisites: ['multi-bus-discovery'],
    sections: [
      {
        title: 'Read the whole identity',
        body: 'FIRST’s CAN frame format distinguishes device type, manufacturer, message/API field, and device number. The familiar number shown in a vendor tool is only one field. Document the bus and vendor device class along with it. Two endpoints sharing a number can still address different classes or live on separate networks.',
      },
      {
        title: 'Worked example · Same number, different class',
        body: 'The steering absolute encoder and drive Talon FX on S0 both show 12. The CTRE encoder and CTRE motor controller have different device types. Two Talon FX controllers both assigned 12 on S0 are a more direct conflict. Isolate and set a distinct address for one under the vendor’s bring-up instructions, then label and re-scan the complete network.',
      },
      {
        title: 'Arbitration decides which frame gets the bus',
        body: 'Simultaneous transmitters compare their full arbitration bits to what they see on the pair. A node that sends recessive and observes a competing dominant bit yields. In a comparison of two otherwise equivalent frame formats the numerically lower arbitration identifier wins. The visible device ID alone cannot predict priority because the other fields are part of that identifier.',
      },
    ],
    takeaway:
      'Establish the bus, vendor and device type before interpreting a numeric ID or a priority question.',
    exercise:
      'Put two same-vendor motor controllers of the same type on one modeled bus and set equal IDs. Compare discovery after moving one to a separate bus or changing its ID.',
    lab: '/simulators/can',
    sources: ['can-addresses', 'can-protocol', 'can-faults'],
    check: {
      prompt: 'Which pair most clearly duplicates a logical identity?',
      choices: [
        'Two Talon FX controllers with ID 6 on the same bus',
        'A Talon FX and an encoder with the same number on one bus',
        'Two Talon FX controllers with different IDs on the same bus',
        'Two Talon FX controllers with the same ID on different isolated buses',
      ],
      answer: 0,
      explanation: 'The conflicting pair matches bus, vendor, device type, and ID.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'What two facts should you explain to a teammate who infers bus priority solely from a motor’s vendor-device number?',
      choices: [
        'The complete arbitration ID contains other fields.',
        'The manufacturer and device type are always identical across messages.',
        'A sender yields after it transmits recessive and detects a dominant arbitration bit.',
        'CAN frame ordering is assigned by the power distribution channel.',
      ],
      answers: [0, 2],
      explanation:
        'A full frame identifier participates in bitwise arbitration. The motor’s configured device number is only part of it.',
    },
  },
  {
    id: 'can-traffic-budget',
    unit: 4,
    title: 'Budget CAN traffic and freshness',
    minutes: 16,
    goal: 'Estimate the effect of message rates and prioritize timely signals.',
    problem:
      'After enabling extra telemetry before a match, encoder samples update irregularly and control commands occasionally arrive late.',
    prerequisites: ['can-identifiers'],
    sections: [
      {
        title: 'Rates are a shared resource',
        body: 'Each status stream consumes bandwidth. Estimate a stream as frame size times frames per second, then sum across streams and compare to nominal bit rate. Approximate frame sizes omit details such as stuffing and retries. Vendor measurements depend on protocol, firmware, rate configuration, and activity from tools.',
      },
      {
        title: 'Worked example · Reduce low-priority traffic',
        body: 'In a classroom budget, eight telemetry streams send 100 frames per second at an estimated 160 bits per frame. They use 128 kbit/s, about 12.8% of an ideal 1 Mbit/s bus before other traffic. Reducing four diagnostic streams to 10 Hz saves 57.6 kbit/s. Keep the required loop feedback at an appropriate update rate and test signal age after revising the plan.',
      },
      {
        title: 'Separate saturation from wiring trouble',
        body: 'Compare measured traffic utilization, sample age, and error status to the working baseline. Inspect termination and branch power if error patterns or device loss point elsewhere. Moving a known subset onto another bus changes electrical layout and software addresses. Document both changes and verify both networks.',
      },
    ],
    takeaway: 'Optimize signal update rates for the control requirement and verify measured freshness.',
    exercise:
      'Increase a virtual device’s message rate and watch utilization. Then reduce low-value telemetry or distribute devices while keeping each bus correctly terminated.',
    lab: '/simulators/can',
    sources: ['can-bandwidth', 'can-addresses', 'can-faults'],
    check: {
      prompt: 'Which signal generally needs the highest useful update rate for a closed-loop mechanism?',
      choices: [
        'A manufacturing serial number',
        'Position feedback used by that control loop',
        'Battery inventory label',
        'A rarely inspected date code',
      ],
      answer: 1,
      explanation:
        'Control feedback can be time-sensitive. Dashboard or inventory data can usually be sent less often.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'Five streams send 80 frames/s each at an estimated 150 bits per frame. What share of a 1,000,000 bit/s teaching bus do those streams consume?',
      unit: '%',
      answer: 6,
      tolerance: 0.05,
      explanation: '5 × 80 × 150 = 60,000 bit/s, or 6% of 1,000,000 bit/s.',
    },
  },
  {
    id: 'can-error-patterns',
    unit: 4,
    title: 'Separate CAN error states from missing messages',
    minutes: 15,
    goal: 'Choose evidence that distinguishes an offline node, bad topology, and delayed traffic.',
    problem:
      'An intermittent fault makes an encoder disappear for a few seconds. The status log also shows communication errors increasing.',
    prerequisites: ['can-wiring', 'can-traffic-budget'],
    sections: [
      {
        title: 'Read error evidence in context',
        body: 'CAN controllers monitor errors while transmitting and receiving. When repeated transmit errors reach the protocol’s bus-off condition, the node withdraws from normal transmission. A missed status update can also follow loss of power, disconnection, a changed address, or delayed traffic. Treat an actual error-state report differently from software that merely reports a timeout.',
      },
      {
        title: 'Worked example · Distinguish widespread and local symptoms',
        body: 'Three adjacent devices time out together, then recover. All show stable branch voltage. Investigate their shared connector and pair first. If only a single node times out on an otherwise healthy network, inspect its individual power and connector, check its identity, and compare any node-specific error report with the trunk baseline.',
      },
      {
        title: 'Verify physically and logically',
        body: 'Inspect with power removed and measure the de-energized equivalent termination. Confirm the actual physical endpoints. Then compare powered discovery and message freshness after restoring service. The simulator models topology and indicative traffic; it does not reproduce a transceiver’s exact error counters, timing, or recovery behavior.',
      },
    ],
    takeaway:
      'A timeout is a symptom. Bus-off is a specific protocol state that requires additional evidence.',
    exercise:
      'Create two simulator cases: an open trunk and a powered device moved to a different bus. Write down how the evidence differs even though one device is missing in both cases.',
    lab: '/simulators/can',
    sources: ['can-protocol', 'can-faults', 'can-basics'],
    check: {
      prompt:
        'An application reports a single CAN status timeout. What can you conclude from that report alone?',
      choices: [
        'The device is definitely bus-off.',
        'The cable has three terminators.',
        'An expected status update did not arrive within the expected window.',
        'Its CAN High and Low are shorted.',
      ],
      answer: 2,
      explanation:
        'Timeout reflects the absence of an expected message. Power, wiring, protocol-state and addressing checks establish why.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Three adjacent nodes time out simultaneously. Which two observations would most directly support an open shared CAN link?',
      choices: [
        'Stable voltage measured at all affected loads.',
        'A formerly reachable far terminator is missing from the controller-side equivalent resistance.',
        'Only dashboard styling changed.',
        'One different bus is busy and all affected nodes remain discoverable.',
      ],
      answers: [0, 1],
      explanation:
        'Good branch voltage and loss of continuity to a far terminator support a shared physical communication fault.',
    },
  },
  {
    id: 'stator-vs-supply',
    unit: 5,
    title: 'Estimate stator and supply current',
    minutes: 15,
    goal: 'Use duty cycle to estimate average battery-side current in a simple switched-controller model.',
    problem:
      'A motor reports 72 A stator current, yet its distribution branch reads about 29 A. The team suspects one measurement is wrong.',
    prerequisites: ['controller-integration', 'loaded-voltage'],
    sections: [
      {
        title: 'Check where current is measured',
        body: 'Supply current enters the motor controller from the branch. Stator current is the current through the motor associated with torque. At partial duty, a simplified lossless power balance gives supply current approximately equal to stator current multiplied by duty cycle. Real controllers and motors have losses and switching behavior that the approximation omits.',
      },
      {
        title: 'Worked example · Estimate the load on the battery',
        body: 'At 40% duty, 72 A of stator current corresponds to about 28.8 A average supply current in the model. Four such channels would draw about 115.2 A together, before controller and auxiliary loads. Estimate battery and common-path voltage drop from supply current. Use stator current and speed evidence when checking motor torque or heating.',
      },
      {
        title: 'Change one limit with a hypothesis',
        body: 'A lower stator current limit restricts available torque and can reduce acceleration or wheel slip. A lower supply limit directly constrains battery-side load. A breaker remains a distinct part of the power protection system. Compare actual commanded output, measured supply current, and mechanism response when selecting a limit.',
      },
    ],
    takeaway:
      'A supply measurement budgets battery demand. A stator measurement helps analyze torque and motor loading.',
    exercise:
      'In the motor lab, change duty and current limit while holding modeled load constant. Compare the two current readouts and the speed.',
    lab: '/simulators/motor',
    sources: ['talon-limits', 'brownout'],
    check: {
      prompt: 'Which current directly describes the load drawn from a PDH branch?',
      choices: [
        'Rotor sensor current',
        'The power drawn by the Driver Station',
        'Motor stator current alone',
        'Supply current into the motor controller',
      ],
      answer: 3,
      explanation:
        'PDH channels report supply-side current rather than current circulating through the motor.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'Estimate average supply current for 65 A stator current at 30% duty in the lossless model. Round to 0.1 A.',
      unit: 'A',
      answer: 19.5,
      tolerance: 0.05,
      explanation: 'Multiply 65 A by 0.30 to estimate 19.5 A input current.',
    },
  },
  {
    id: 'neutral-and-configuration',
    unit: 5,
    title: 'Verify motor mode and persistence',
    minutes: 15,
    goal: 'Choose motor type and neutral mode, then test that intended settings survive a power cycle.',
    problem:
      'A flywheel’s spin-down behavior changes after a battery swap. No one is sure whether the configured neutral mode was saved or overwritten by robot code.',
    prerequisites: ['controller-integration'],
    sections: [
      {
        title: 'Motor type and neutral mode govern different behavior',
        body: 'For an external controller, select the motor type documented for the installed motor. On the SPARK MAX, brake mode electrically resists motion after output goes neutral, while coast mode allows free spin-down. Braking behavior while moving does not make brake mode a mechanical holding device. Gravity-loaded mechanisms need separate mechanical safety measures during testing.',
      },
      {
        title: 'Worked example · Compare two cold starts',
        body: 'With the flywheel secured for testing, record the configured mode and observe the virtual spin-down. Save the intended setting and power cycle. If the mode changes only after code boots, check initialization and configuration calls. If it changes before code runs, check whether the change was made with persistence enabled or whether you read another device.',
      },
      {
        title: 'Make the source of truth explicit',
        body: 'Keep versioned configuration with the robot code or another controlled record. In REVLib, persistence is a deliberate choice when applying parameters. Some runtime adjustments are temporary. Document which settings must survive reboot and which code applies each time, then validate with a repeated test.',
      },
    ],
    takeaway:
      'Confirm the device’s configuration after restart and again after robot code applies its settings.',
    exercise:
      'Switch the virtual motor between brake and coast. Save its configuration, reopen the lab, and compare the state under a neutral command.',
    lab: '/simulators/motor',
    sources: ['spark-mode', 'spark-config', 'safety'],
    check: {
      prompt:
        'A setting looks correct immediately after it is applied. What additional test establishes persistence?',
      choices: [
        'Verify it after power cycling and check whether robot code overrides it.',
        'Send a CAN frame to the PDH.',
        'Move the control device to another branch.',
        'Update the label on the motor.',
      ],
      answer: 0,
      explanation:
        'A valid write can be temporary, and startup software can overwrite it. Re-check after each relevant transition.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Choose two reasons that an observed neutral mode can differ from the claimed setup after restart.',
      choices: [
        'A temporary configuration was lost at the power cycle.',
        'Startup code applied a different mode.',
        'A CAN cable uses yellow for CAN High.',
        'The controller is installed near the PDH.',
      ],
      answers: [0, 1],
      explanation: 'Persistence and reapplication during startup are distinct configuration paths.',
    },
  },
  {
    id: 'motor-load-diagnosis',
    unit: 5,
    title: 'Diagnose a slow or stalled mechanism',
    minutes: 16,
    goal: 'Interpret command, speed, and current together when an actuator underperforms.',
    problem:
      'An elevator rises slowly after a guide was replaced. On the bench its controller responds normally in discovery.',
    prerequisites: ['stator-vs-supply'],
    sections: [
      {
        title: 'Pair a command with observations',
        body: 'Collect commanded duty or voltage, supply voltage, current and speed for the same time window. A healthy communication state provides no measure of mechanical effort. A heavily loaded motor can reach its current limit and stay slow; a missing command may show little current even when the drive is available.',
      },
      {
        title: 'Worked example · Guided inspection',
        body: 'A scenario shows a 7 V command, an 11.6 V controller supply, and current pinned at the configured limit while measured speed is low. An earlier trace at the same command had much more speed and lower current. Check for new friction, binding, or load before increasing power. A high command with near-zero current would lead to different checks such as output disable or motor connection.',
      },
      {
        title: 'Compare both directions',
        body: 'Gravity can change the demand on an elevator depending on direction. Test with supervised protections and compare to a same-direction, same-load baseline. Document the measured units and the protective settings. The virtual tool simplifies physical and thermal dynamics, so its results cannot establish real stall safety.',
      },
    ],
    takeaway: 'Low speed alone is ambiguous. Synchronized voltage and current tell you where to look.',
    exercise:
      'Create a low-speed/high-current case in the motor simulator. Then compare low-speed/low-current by reducing command. Explain the different diagnostic paths.',
    lab: '/simulators/motor',
    sources: ['talon-limits', 'system-identification', 'safety'],
    check: {
      prompt:
        'The supply is healthy, command is significant and phase current stays at its limit, but speed dropped after a guide repair. What is the strongest initial hypothesis?',
      choices: [
        'The radio changed channel.',
        'A new mechanical load or bind is limiting motion.',
        'Both CAN terminators moved to the other end.',
        'The power distribution input has no return.',
      ],
      answer: 1,
      explanation:
        'The controller is supplying current but the mechanism slows. Check for increased load or friction and verify with a controlled comparison.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Select two synchronized signals you would request in addition to command and speed when comparing this actuator’s two runs.',
      choices: [
        'Controller supply voltage',
        'Phase or stator current',
        'The radio’s serial number',
        'The spreadsheet file size',
      ],
      answers: [0, 1],
      explanation:
        'Loaded supply voltage distinguishes a power-path problem; phase current distinguishes a torque demand or limit.',
    },
  },
  {
    id: 'absolute-encoder-calibration',
    unit: 7,
    title: 'Verify encoder direction and zero',
    minutes: 17,
    goal: 'Establish a trustworthy absolute mechanism reference before closed-loop operation.',
    problem:
      'The swerve module reads a repeatable position at power-on, but its target is visibly rotated from the commanded forward angle.',
    prerequisites: ['sensor-compatibility', 'multi-bus-discovery'],
    sections: [
      {
        title: 'Separate discovery, direction, and offset',
        body: 'Discovery confirms that a powered encoder can communicate. Direction determines whether the reported angle increases or decreases with physical motion. The offset relates the raw reading to a defined mechanical zero. An encoder can be found on the right bus, and still report a valid angle that the application interprets incorrectly.',
      },
      {
        title: 'Worked example · Set the reference before enabling',
        body: 'A wheel fixture defines forward as zero. An educational encoder reports +0.18 turns at that fixture and increases when the wheel moves by +0.05 turns. Its direction is consistent. Apply a zero correction that subtracts 0.18 turns in the chosen convention, then check forward and a second known angle across the configured wrapping range. Confirm the exact vendor’s offset and direction definitions before applying changes to hardware.',
      },
      {
        title: 'Review mechanical fit and retention',
        body: 'Check that the sensor magnet is sized and positioned as the manufacturer specifies. Observe signed movement and reported absolute position with outputs disabled. Power cycle and confirm the known reference. Record sensor serial/location, bus and ID, calibration reference, offset, date, and person reviewing the setup.',
      },
    ],
    takeaway:
      'A reliable encoder reference needs a physical datum, agreed sign, valid software units, and a restart check.',
    exercise:
      'Inspect the CANcoder node in the workbench and trace its power and CAN path. On paper, test the calibration of an encoder reading −0.08 turns at forward and +0.02 turns after a +0.10-turn move.',
    lab: '/simulators/wiring',
    sources: ['cancoder', 'can-addresses', 'safety'],
    check: {
      prompt:
        'An encoder increases correctly during positive rotation, but always reads +0.12 turns at the physical zero. Which configuration is most directly implicated?',
      choices: [
        'CAN termination resistance',
        'The breaker rating',
        'The absolute zero offset',
        'The power monitor resolution',
      ],
      answer: 2,
      explanation:
        'Direction is already correct. Apply and verify the appropriate offset against the physical datum.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'In a simple non-wrapping model, corrected position equals raw position minus the raw reading at physical zero. Zero measures +0.23 turns. What is corrected position when raw is +0.41 turns?',
      unit: 'turns',
      answer: 0.18,
      tolerance: 0.005,
      explanation: 'Subtract +0.23 from +0.41 to get +0.18 turns.',
    },
  },
  {
    id: 'limit-switch-signal',
    unit: 7,
    title: 'Evaluate a limit switch as a control input',
    minutes: 16,
    goal: 'Define physical, raw digital and interpreted states for a mechanism limit input.',
    problem:
      'A new elevator limit switch sometimes causes robot code to flicker between stopped and moving near the home position.',
    prerequisites: ['sensor-compatibility', 'safe-measurement'],
    sections: [
      {
        title: 'Model physical and raw states',
        body: 'A mechanical switch can briefly bounce between two raw logic states as its contacts settle. Write a truth table for unactuated, actuated, and disconnected states, showing raw input and intended software interpretation. For Systemcore, check revision-specific bias and compatible supply and signal levels before building the actual harness.',
      },
      {
        title: 'Worked example · Interpret time as well as level',
        body: 'A virtual signal goes true for 3 ms, false for 2 ms, then remains true. A 10 ms rising-edge debounce rejects the brief true pulse and asserts only after 10 ms of sustained true. That time delay can matter on a moving mechanism. Evaluate whether the raw or filtered state is appropriate for each role, and escalate safety-critical function to the team’s reviewed control design.',
      },
      {
        title: 'Treat a broken wire as its own state',
        body: 'Depending on circuit topology, a disconnected harness can look like the switch’s normal or asserted state. Test both the normal transitions and a simulated disconnection. Before enabling a physical mechanism, document safe direction, permitted motion and response to invalid signals with a mentor.',
      },
    ],
    takeaway:
      'Review the mapping from physical switch state to raw voltage to code behavior, including disconnection.',
    exercise:
      'Use the Smart I/O lab to compare compatible and incompatible signal levels. Draw a separate over-time example and evaluate which transitions would pass a rising-only filter.',
    lab: '/simulators/smart-io',
    sources: ['dio', 'debouncer', 'systemcore-testing', 'safety'],
    check: {
      prompt:
        'A switch’s raw input flickers when its contacts first meet. What does a rising-edge debounce require?',
      choices: [
        'Raise the branch fuse rating.',
        'Remove the return conductor.',
        'Set the pin to analog mode.',
        'Keep the raw rising state sustained for the configured period.',
      ],
      answer: 3,
      explanation: 'Debounce validates a sustained transition in the selected direction.',
    },
    transfer: {
      kind: 'select',
      prompt: 'Which two test cases are essential before adopting the switch for homing?',
      choices: [
        'Verify asserted and unasserted states against the mechanism.',
        'Simulate a disconnected harness and record the code’s response.',
        'Use only the motor’s temperature reading.',
        'Search the CAN logs for Ethernet routing tables.',
      ],
      answers: [0, 1],
      explanation:
        'The normal physical states and a disconnected-path case establish the practical meaning of the signal.',
    },
  },
]
