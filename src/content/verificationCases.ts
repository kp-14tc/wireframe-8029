import type { TransferQuestion } from './curriculum'

function choose(
  prompt: string,
  choices: string[],
  answer: number,
  explanation: string,
): TransferQuestion {
  return { kind: 'choice', prompt, choices, answer, explanation }
}

function calculate(
  prompt: string,
  unit: string,
  answer: number,
  tolerance: number,
  explanation: string,
): TransferQuestion {
  return { kind: 'number', prompt, unit, answer, tolerance, explanation }
}

export const verificationCases: Record<string, TransferQuestion[]> = {
  'build-power-and-data': [
    choose(
      'A virtual controller has correct polarity and appears in CAN discovery. The wire schedule shows its power pair connected to the hub main input. What change addresses the construction error?',
      [
        'Move its power pair to an appropriate protected output.',
        'Move its CAN pair to the second controller bus.',
        'Remove CAN termination at both ends.',
      ],
      0,
      'Communication does not establish branch protection. Use a documented protected output and validate applicable season rules.',
    ),
    choose(
      'A wiring review finds both CAN conductors reach the motor controller, but its return stops at an unused terminal. Which repair addresses the missing path?',
      [
        'Connect the motor leads directly to a controller signal port.',
        'Connect its negative terminal to the intended distribution branch return.',
        'Change the discovery tool’s bus name.',
      ],
      1,
      'CAN pairs carry messages, while supply current requires a dedicated return.',
    ),
  ],
  'circuit-foundations': [
    calculate(
      'An arm mechanism draws 24 A and an intake draws 16 A. The common return resistance is 0.018 Ω. Find the instantaneous drop across that return to the nearest 0.01 V.',
      'V',
      0.72,
      0.005,
      'The return carries 40 A. Multiply by 0.018 Ω to get 0.72 V.',
    ),
    calculate(
      'A virtual connector carries 40 A through 25 mΩ. Estimate power dissipated at that connector to the nearest watt.',
      'W',
      40,
      0.5,
      'Using I²R, 40² × 0.025 = 40 W.',
    ),
  ],
  'production-controller': [
    choose(
      'The controller is labeled production, and a bookmarked guide shows removable wire-to-board power connections. What supports release of the replacement harness?',
      [
        'The guide’s author used the word Systemcore.',
        'Another student remembers the old wire colors.',
        'The production unit, supplied cable, and matching keyed connector documentation agree.',
      ],
      2,
      'Identify the exact revision and connector before relying on a harness drawing.',
    ),
    choose(
      'Two spares have similar enclosures, but their hardware labels and images differ. Which record helps select a compatible configuration and harness?',
      [
        'Record controller revision, installed image, and harness drawing revision for each spare.',
        'Give both spares matching colors and use the latest screenshot.',
        'Record only the mechanical mounting hole spacing.',
      ],
      0,
      'The version information identifies both software and physical interfaces.',
    ),
  ],
  'read-diagnostic-logs': [
    choose(
      'At 15.8 s, only intake status times out. Its local input voltage fell at 15.7 s while PDH input and drivetrain discovery stayed normal. Which hypothesis best matches the sequence?',
      [
        'A main breaker opening caused a robot-wide outage.',
        'An intake branch power fault preceded its loss of communication.',
        'An overload occurred on every CAN bus.',
      ],
      1,
      'Local voltage loss precedes the timeout and other nodes remain powered, so begin on the intake branch.',
    ),
    choose(
      'Drive and shooter status drop together while under load. The log samples robot supply once per second and shows no dip. What would provide stronger evidence?',
      [
        'Consider power fully ruled out.',
        'Replace the radio based on the timeout alone.',
        'Compare faster, synchronized voltage observations with the failure times and probe locations.',
      ],
      2,
      'A low sample rate can miss a short supply drop. Correlate independent measurements on the time scale of the fault.',
    ),
  ],
  'robot-network': [
    choose(
      'Robot code receives Driver Station commands. A newly installed camera fails to power on and its switch port has no link. What should you verify before changing camera software?',
      [
        'The documented camera power method, supply at the device, and Ethernet link.',
        'The CANcoder zero offset.',
        'Whether the drivetrain uses brake mode.',
      ],
      0,
      'The camera’s power and link are prerequisites for application-level testing.',
    ),
    choose(
      'Two camera web interfaces load. The driver view shows frames from the old camera after the replacement. What check addresses the remaining fault?',
      [
        'Rewire the main breaker.',
        'Compare the stream source, team settings, and receiver’s configured topic or endpoint.',
        'Move the intake controller to a bus with lighter traffic.',
      ],
      1,
      'Both cameras are reachable. Confirm the application is pulling data from the intended producer.',
    ),
  ],
  'absolute-encoder-calibration': [
    calculate(
      'An encoder’s raw zero reading is −0.11 turns. Using corrected position = raw position − raw zero, calculate corrected position at a raw reading of +0.07 turns, with no wrapping.',
      'turns',
      0.18,
      0.005,
      'Subtracting −0.11 is equivalent to adding 0.11.',
    ),
    choose(
      'After setting the mechanical zero, the reading is accurate at the datum but decreases during a known positive rotation. What is the next check?',
      [
        'Verify the sensor direction convention using a second known angle.',
        'Add a second magnet offset without measuring a second angle.',
        'Rename the CAN bus and leave the calibration unchanged.',
      ],
      0,
      'A second measured angle separates incorrect direction from an offset error.',
    ),
  ],
  'breaker-response': [
    choose(
      'A single branch drops out after a repeated overload and returns when demand is removed. Which added evidence most directly supports thermal breaker operation?',
      [
        'A capture showing supply stays present at the hub while the branch output opens, compared with the relevant time-current curve.',
        'A photograph of a different breaker with the same label color.',
        'A record that the last current sample is above nominal without timestamp or duration.',
      ],
      0,
      'The time-current relationship and per-branch voltage changes are more informative than a peak current alone.',
    ),
    choose(
      'A new team member says any 41 A sample establishes that a 40 A breaker tripped. How should you correct the conclusion?',
      [
        'The sample proves motor movement.',
        'Check actual loss of branch output and compare overload duration against the model-specific trip curve.',
        'Reject the measurement since a branch can never exceed nominal current.',
      ],
      1,
      'Nominal current is not an instantaneous opening threshold.',
    ),
  ],
  'can-error-patterns': [
    choose(
      'A vendor diagnostic explicitly reports that a node became bus-off, with transmit errors rising beforehand. Which interpretation is supported?',
      [
        'The node withdrew from normal transmission after persistent transmit errors.',
        'Bus-off is only a label for a hidden GUI column.',
        'The numeric CAN ID is necessarily duplicated.',
      ],
      0,
      'Bus-off describes a protocol state. Determine the cause from power, topology and physical wiring evidence.',
    ),
    choose(
      'A CAN status viewer reports several missed frames but no node error state. Which observation would support a receive delay during heavy traffic?',
      [
        'All affected devices lose branch power beforehand.',
        'Measured utilization and signal age rise together while power and physical discovery stay present.',
        'A power-off meter no longer reaches the far terminator.',
      ],
      1,
      'The second pattern supports contention or rate issues without a corresponding physical or power loss.',
    ),
  ],
  'can-identifiers': [
    choose(
      'Two CTRE encoders with the same device number are moved onto the same bus. A CTRE motor controller already uses that number. Which change resolves the actual duplicate?',
      [
        'Give one of the encoders a new ID on that bus.',
        'Move the motor controller to another power branch.',
        'Change the API message type of the motor controller.',
      ],
      0,
      'The encoders share bus, manufacturer, type and number. The motor controller has a different device type.',
    ),
    choose(
      'Two frames of the same format differ in their arbitration identifiers. At the first differing bit, frame A sends dominant and frame B sends recessive. Which frame keeps sending?',
      [
        'Frame B because it has already sent a recessive bit.',
        'Frame A because the observed dominant bit causes B to yield.',
        'Neither frame, so both must treat it as a physical short.',
      ],
      1,
      'Bitwise arbitration permits the dominant frame to continue without the losing transmitter corrupting it.',
    ),
  ],
  'can-traffic-budget': [
    calculate(
      'Four diagnostic streams each send 40 frames/s at 125 bits per frame. Estimate their share of an ideal 1 Mbit/s bus to the nearest 0.1 percentage point.',
      '%',
      2,
      0.05,
      '4 × 40 × 125 = 20,000 bit/s, which is 2% of 1,000,000 bit/s.',
    ),
    choose(
      'Driver dashboard temperature signals are at 100 Hz, and the steering loop’s position feedback occasionally arrives old. What first change preserves the feedback priority?',
      [
        'Reduce the loop’s position feedback update rate further.',
        'Lower unnecessary temperature traffic, then measure steering sample age again.',
        'Reassign drive IDs to lower numbers without measuring traffic.',
      ],
      1,
      'Reduce diagnostic bandwidth first and measure whether latency on the control signal improves.',
    ),
  ],
  'limit-switch-signal': [
    calculate(
      'A rising-edge filter requires 8 ms continuously true. A contact goes true at 21 ms, briefly reopens, and stays true again beginning at 26 ms. At what time can the filtered state first assert?',
      'ms',
      34,
      0.05,
      'The earlier pulse resets the timer. Add 8 ms to the start of uninterrupted true at 26 ms.',
    ),
    choose(
      'A raw homing switch state and a disconnected harness produce the same digital value. What must be established before code trusts that input?',
      [
        'The sensor acquisition loop is fast, so a disconnect will assert differently.',
        'The CAN bus runs a separate protocol, so the switch is unaffected.',
        'The disconnected-state behavior and any required independent fault detection or fail-safe response.',
      ],
      2,
      'A binary input alone may not distinguish its normal state from an open harness. Validate the design accordingly.',
    ),
  ],
  'measure-return-loss': [
    calculate(
      'Under the same simulated load, the positive device terminal is 10.9 V and its negative terminal is 0.7 V, both measured relative to battery negative. Find the voltage across the device.',
      'V',
      10.2,
      0.05,
      'Device voltage is 10.9 − 0.7 = 10.2 V.',
    ),
    choose(
      'Battery positive measures 11.8 V, load positive 11.7 V, and load negative 1.2 V, all relative to battery negative. The device has low input voltage. Which path deserves the first sectional measurement?',
      [
        'Positive path because it drops 1.2 V.',
        'Return path because it accounts for a 1.2 V rise above the battery reference.',
        'The radio’s Ethernet shield because the multimeter used battery negative.',
      ],
      1,
      'The positive span drops only 0.1 V. The higher loss occurs on the return side.',
    ),
  ],
  'motor-load-diagnosis': [
    choose(
      'A shooter suddenly spins slowly, supply voltage remains steady, and phase current is at the limit. Which condition should be checked first with power isolated?',
      [
        'Increased roller drag or a mechanical bind.',
        'The Driver Station color theme.',
        'The radio’s network channel.',
      ],
      0,
      'High phase current and low speed at healthy supply point toward excessive torque demand.',
    ),
    choose(
      'A controller is discovered. Robot code requests 30% duty, but applied duty stays zero and phase current is near zero. Which evidence makes a jam less likely?',
      [
        'The mechanism is slow.',
        'There is no evidence the controller is applying power to a load.',
        'The condition occurred immediately after discovery.',
      ],
      1,
      'A powered jam usually draws current. Inspect enable and interlocks when applied output is zero.',
    ),
  ],
  'neutral-and-configuration': [
    choose(
      'A controller is set to coast using a service tool. It is still in coast immediately after cycling power but switches to brake when robot code starts. Where should you look first?',
      [
        'At the circuit breaker trip curve.',
        'At the startup code that applies controller settings.',
        'At CAN physical termination.',
      ],
      1,
      'The change follows application startup rather than controller power-up.',
    ),
    choose(
      'A short demo needs a temporary idle-mode adjustment, but the competition baseline should remain on the controller. Which verification matches the requirement?',
      [
        'Confirm the temporary behavior, power-cycle, and verify the intended baseline is restored.',
        'Treat one bench readout as proof of persistent configuration.',
        'Always write a new flash configuration even for a temporary toggle.',
      ],
      0,
      'Confirm both immediate behavior and restart behavior.',
    ),
  ],
  'selecting-wire': [
    calculate(
      'A hypothetical loop has 18 mΩ resistance and draws 25 A. Compute loop loss to the nearest 0.01 V before checking fit and protection.',
      'V',
      0.45,
      0.005,
      '25 × 0.018 = 0.45 V. Terminal and rules checks are still separate.',
    ),
    choose(
      'A proposed lower-resistance conductor satisfies the chosen protection and voltage-drop budget but exceeds the listed size for the existing terminal preparation. What is the next step?',
      [
        'Force the oversized conductor in.',
        'Remove strands to fit the existing terminal.',
        'Select a documented compatible terminal or adjust the wire and route, then recheck the design.',
      ],
      2,
      'Electrical performance does not establish acceptable mechanical fit.',
    ),
  ],
  'as-built-schedule': [
    choose(
      'A SPARK MAX’s CAN bus assignment changes and its power branch is retained. Which records change?',
      [
        'The bus membership in the CAN schedule, wiring drawing, and programming map.',
        'Only the breaker rating and main power gauge.',
        'Battery inventory and motor type settings.',
      ],
      0,
      'The changed data path affects communication documentation and the code address.',
    ),
    choose(
      'A field repair moves a supply wire from one PDH channel to another, with the controller ID and bus unchanged. What should appear in the redline?',
      [
        'A new device firmware release.',
        'The actual protected branch and updated terminal endpoints, preserving the verified CAN identity.',
        'An automatically reassigned CAN ID based on the new branch number.',
      ],
      1,
      'Physical power documentation must match the repair. A power port change does not reassign CAN identity.',
    ),
  ],
  'battery-estimate': [
    calculate(
      'Terminal voltage drops from 12.1 V at 15 A to 11.2 V at 75 A. Infer effective internal resistance in mΩ to the nearest 0.1 mΩ.',
      'mΩ',
      15,
      0.05,
      'Divide 0.9 V by 60 A, then convert 0.015 Ω to 15 mΩ.',
    ),
    choose(
      'At the same two load points, a slope computed at the PDH gives higher effective resistance than the battery-post slope. What explains the difference?',
      [
        'The PDH measurement includes added series drop in the main feed and return.',
        'The battery gets an extra cell when load increases.',
        'The PDH CAN ID changes the Thevenin source voltage.',
      ],
      0,
      'The load point includes resistance between the battery posts and the PDH inputs.',
    ),
  ],
  'build-radio-power-map': [
    choose(
      'A tethered laptop reaches Systemcore after the radio loses power. Which test distinguishes this from full restoration of radio service?',
      [
        'Read one motor controller’s CAN bus resistance.',
        'Connect via the intended Driver Station radio path and verify radio input and Ethernet link.',
        'Check the latch on the controller’s USB cable.',
      ],
      1,
      'Tethering can bypass the failed radio path. Verify the assigned communication route and the radio’s own supply.',
    ),
    choose(
      'The diagram shows a network connection to a camera and a separate protected radio supply. The radio power branch opens and the camera LEDs stay on. What fact remains unknown?',
      [
        'Whether the camera is still reachable along the intended Driver Station or robot network path.',
        'Whether the camera has physical supply at the moment its LEDs illuminate.',
        'Whether the open branch was recorded in the power schedule.',
      ],
      0,
      'A separately powered camera may remain on while radio and network paths fail.',
    ),
  ],
  'capstone-address-ledger': [
    choose(
      'A wiring schedule lists RF-steer CAN ID 8 with no bus, manufacturer, or device type. Another controller has ID 8. What data lets you check for a real conflict?',
      [
        'The physical bus, vendor and class of each device, plus its assigned number.',
        'The wiring schedule page number and date alone.',
        'The breaker rating from each device’s power branch.',
      ],
      0,
      'The practical identity is qualified by bus, vendor and device type.',
    ),
    choose(
      'RF and LR encoders are intentionally assigned the same number on separate CAN trunks. During a spare swap both are accidentally connected to S0. What changes?',
      [
        'Both device identities remain distinct because their position labels differ.',
        'They can conflict because they now share bus, manufacturer, type, and ID.',
        'The conflict depends only on the battery voltage.',
      ],
      1,
      'Physical trunk membership is part of the documented address.',
    ),
  ],
  'capstone-evidence-report': [
    choose(
      'A repaired robot now shows every steering controller in discovery while disabled. What should the handoff also retain to justify the repair?',
      [
        'A saved initial symptom, the exact supporting probe or observation, and the comparable post-repair result.',
        'Only a list of change ideas.',
        'A declaration that the table applies to all FRC inspection requirements.',
      ],
      0,
      'The before/after test and supporting observations make commissioning evidence reproducible.',
    ),
    choose(
      'The virtual capstone passes its power and CAN checks. Which evidence remains necessary for physical release?',
      [
        'Another copy of the same virtual report.',
        'Supervised inspection and tests including workmanship, routing and safe mechanism operation.',
        'The virtual board color and screenshot dimensions.',
      ],
      1,
      'A virtual circuit cannot certify physical assembly, inspection and safety.',
    ),
  ],
  'crimp-tooling-record': [
    choose(
      'A contact is approved for a wire gauge, but the installed wire’s insulation outside diameter exceeds the tooling specification. Which action makes the inspection defensible?',
      [
        'Use the approved gauge as the only acceptance condition.',
        'Match contact, conductor, insulation diameter, and application tool as one documented combination.',
        'Accept it if the terminal latches in the housing.',
      ],
      1,
      'Both conductor crimp and insulation support must match the tooling conditions.',
    ),
    choose(
      'A harness passes continuity and the jacket can slide in the insulation support. What does the result establish?',
      [
        'The continuity test establishes an electrical path at that moment. The support needs separate inspection.',
        'The insulation support is qualified because the wire conducts.',
        'A different circuit breaker will establish the crimp quality.',
      ],
      0,
      'A contact may conduct with insufficient mechanical support.',
    ),
  ],
  'fault-boundary': [
    choose(
      'An intact upstream CAN device shares the same hub as a missing downstream one. The missing device shows near-zero volts across its own power pins. Which boundary should you test first?',
      [
        'Its protected positive and return path.',
        'CAN telemetry message rate only.',
        'Robot radio channel assignment.',
      ],
      0,
      'The local power observation distinguishes its branch from a pure communication break.',
    ),
    choose(
      'Both nodes have normal input voltage and the first remains discoverable. The second drops out as its connector moves. Which test best narrows the failing span virtually?',
      [
        'Repeat the entire robot power estimate from the nameplate.',
        'Inspect the pair link and compare continuity or termination from each side with virtual power removed.',
        'Change both numeric IDs before capturing the fault.',
      ],
      1,
      'Keeping node power separate focuses the test on the downstream connection.',
    ),
  ],
  'harness-view-orientation': [
    choose(
      'A keyed plug drawing reads 1, 2, 3, 4 left to right from the mating face. Keeping the latch up, where is cavity 1 in the rear view?',
      [
        'At the left end because numbering cannot move on the page.',
        'At the right end because the reversed view mirrors the positions.',
        'One position from the right because pin labels rotate independently.',
      ],
      1,
      'The physical cavity is unchanged. The left-right sketch reverses when viewed from the opposite side.',
    ),
    choose(
      'Two work instructions contradict each other about the left-hand wire, but both assign it to a different view of the same connector. Which acceptance record resolves this?',
      [
        'A fixture sketch with latch and view marked, plus measured endpoint-to-cavity continuity.',
        'A cable-length note with no connector orientation.',
        'An unlabeled photograph of one end.',
      ],
      0,
      'Record the viewpoint and independently validate the cavity mapping.',
    ),
  ],
  'legacy-image-identity': [
    choose(
      'The spare controller boots from a microSD card. Which device documentation should guide preparation on a 2026 legacy chassis?',
      [
        'roboRIO 2.0 imaging instructions and the applicable 2026 image requirement.',
        'Systemcore prerelease update instructions.',
        'The roboRIO 1.0 reformat workflow alone.',
      ],
      0,
      'The 2.0 boots from imaged microSD storage and needs its revision-specific workflow.',
    ),
    choose(
      'A legacy roboRIO imaging package is on the laptop. The replacement is a production Systemcore for a 2027 competition robot. What is the correct handoff?',
      [
        'Deploy the previous USB reformat procedure unchanged.',
        'Confirm the revision-matched Systemcore image and required team tool versions before changing the controller.',
        'Use the microSD card from roboRIO 2.0 in the replacement.',
      ],
      1,
      'Systemcore uses its own software and recovery paths.',
    ),
  ],
  'load-overlap': [
    calculate(
      'Two mechanisms overlap, creating a 120 A total peak. Staging reduces it to 85 A. Using 18 mΩ battery-plus-main effective resistance, find the predicted voltage improvement to the nearest 0.01 V.',
      'V',
      0.63,
      0.005,
      'The 35 A peak reduction improves voltage by 35 × 0.018 = 0.63 V.',
    ),
    choose(
      'Software separates two motor commands by 100 ms, but the mechanism logs repeat the same combined peak. What evidence should you check before claiming improvement?',
      [
        'Only whether the code contains a delay.',
        'Whether measured current-demand windows still overlap despite the command timing.',
        'Whether the electrical hub has changed labels.',
      ],
      1,
      'The timing of actual load determines the combined current, not the separation of commands alone.',
    ),
  ],
  'loaded-splice': [
    calculate(
      'A virtual splice drops 0.36 V while carrying 60 A. What electrical power is dissipated at that splice to the nearest 0.1 W?',
      'W',
      21.6,
      0.05,
      'Local dissipation equals voltage drop times current: 0.36 × 60 = 21.6 W.',
    ),
    calculate(
      'A modeled connection with 8 mΩ resistance draws 25 A. What is its local power dissipation?',
      'W',
      5,
      0.05,
      'I²R = 25² × 0.008 = 5 W. This does not predict surface temperature.',
    ),
  ],
  'moving-harness': [
    calculate(
      'The stowed routing path is 280 mm and the deployed path is 355 mm. A trial cable provides 325 mm between anchors. Find the shortfall in the deployed pose before other allowances.',
      'mm',
      30,
      0.05,
      '355 − 325 = 30 mm. Also check slack at the shorter pose.',
    ),
    choose(
      'A longer harness now reaches full extension. When stowed, the loop rests near the belt. Which review fixes what the length check left unresolved?',
      [
        'Inspect slack clearance throughout travel and choose anchors or protection that keep it clear.',
        'Approve the layout because its extended length is sufficient.',
        'Remove the retention clip to make the connector easier to pull.',
      ],
      0,
      'Assess extension and sweep in both directions. The shortest routing position can create its own hazard.',
    ),
  ],
  'pdh-terminal-selection': [
    choose(
      'A planned bare conductor fits the published high-current channel range. A shop procedure replaces bare ends with ferrules. Which table should a reviewer check?',
      [
        'The CAN terminal range because both terminal bodies use the same brand.',
        'The ferruled stranded conductor row for the actual high-current terminal.',
        'The main input maximum size only.',
      ],
      1,
      'The prepared ferrule can change fit even when the copper gauge is unchanged.',
    ),
    choose(
      'The terminal dimensions and strip length match the device documentation. What still needs checking before approving the branch?',
      [
        'Season wiring constraints and whether conductor protection and voltage drop meet this load.',
        'Only whether the cut conductor color differs from the published image.',
        'Whether CAN frames use the same identifier as the breaker.',
      ],
      0,
      'Correct terminal preparation does not establish load performance or legal circuit protection.',
    ),
  ],
  'plan-wire-length': [
    calculate(
      'A paired cable harness follows a 1.24 m route and needs 0.16 m additional assembly length. How much paired cable is used?',
      'm',
      1.4,
      0.005,
      'Add route and allowance for a single paired assembly: 1.24 + 0.16 = 1.40 m.',
    ),
    calculate(
      'Supply and return leads are cut separately. Their lengths are 0.73 m and 0.89 m, including allowances. What is their electrical loop length?',
      'm',
      1.62,
      0.005,
      'The loop includes each lead: 0.73 + 0.89 = 1.62 m.',
    ),
  ],
  'protect-match-evidence': [
    choose(
      'A CAN issue happens once during a match and disappears on the cart. Which record best helps reproduce it later?',
      [
        'The timestamp, affected and unaffected device set, mechanism demand and original log.',
        'A single broad note that the robot seemed slow.',
        'A new log with the battery disconnected and all old evidence discarded.',
      ],
      0,
      'Keep the original boundary and operating condition, instead of overwriting the only record of the failure.',
    ),
    choose(
      'After repair the recorded log is clean at idle, although the original fault happened only when accelerating. How should the verification record read?',
      [
        'Closed because all discovery appears at idle.',
        'Idle check passed. A comparable controlled acceleration test still needs repeat evidence.',
        'Requirement cleared because the controller image did not change.',
      ],
      1,
      'Verification needs a condition that meaningfully exercises the original failure.',
    ),
  ],
  'service-envelope': [
    choose(
      'The board clears a rail in the layout editor, but an installed plug needs 33 mm to disengage and the rail allows 24 mm. Which review decision is justified?',
      [
        'The component fits and the plug is serviceable.',
        'The plug needs a different approach angle or layout that provides a real removal path.',
        'A shorter conductor will make the plug itself thinner.',
      ],
      1,
      'The service movement occupies more clearance than the static model envelope.',
    ),
    choose(
      'Moving a hub makes breakers visible but puts a mechanism arm over the main disconnect in one pose. Which check still needs a physical mock-up?',
      [
        'Quick and safe exterior access for the applicable positions and inspection rules.',
        'The printed CAN device number only.',
        'The mount’s outline opacity in the diagram.',
      ],
      0,
      'Access includes the actual moving assembly and the technician’s ability to reach the disconnect.',
    ),
  ],
  'trace-return-reference': [
    calculate(
      'At peak current, a motor controller’s positive and negative pins measure 11.8 V and +2.2 V relative to battery negative. Determine voltage across the controller.',
      'V',
      9.6,
      0.05,
      'Subtract the measured return potential: 11.8 − 2.2 = 9.6 V.',
    ),
    choose(
      'A virtual meter across a device refuses to report voltage because one probe is floating. What conclusion can you draw?',
      [
        'A floating terminal is exactly at battery negative.',
        'The probe does not have a defined potential in the model, so inspect whether that path exists.',
        'The battery must be an ideal voltage source.',
      ],
      1,
      'Trace the missing reference path instead of interpreting an undefined value as zero.',
    ),
  ],
  'bind-device-to-port': [
    choose(
      'The address ledger says a sensor is on S2, but a disabled discovery scan finds its known bus-qualified address on S1. What must change?',
      [
        'Match the physical CAN port and software bus selection, then recheck discovery and addressed data.',
        'Join S1 and S2 so the software can discover both.',
        'Change the PDH feed gauge.',
      ],
      0,
      'Both wires go to one isolated port, and software must select the same bus.',
    ),
    choose(
      'An installed device appears on S0. The correct instrument is addressed in code on S0, but it times out after a spare swap. Which remaining identity should you verify?',
      [
        'The software uses the appropriate vendor, device type and configured number for the replacement.',
        'The spare’s zero-voltage supply is an acceptable operating condition.',
        'The firmware updater’s button color.',
      ],
      0,
      'A shared bus does not ensure the replacement uses the old device’s identity.',
    ),
  ],
  'controller-recovery-path': [
    choose(
      'The candidate Systemcore can boot into its documented dashboard. Its installed prerelease image supports the dashboard updater. Which evidence should precede any update attempt?',
      [
        'Confirm hardware generation, supported starting image and approved matching update file.',
        'Use whichever update has the latest download date.',
        'Follow the roboRIO imaging procedure because both configure a team number.',
      ],
      0,
      'Upgrade compatibility depends on hardware, starting image and package, not the name or timestamp alone.',
    ),
    choose(
      'A controller’s prerelease image cannot use the update method shown in a newer guide. What is the better recovery choice?',
      [
        'Repeat the same unsupported update until it succeeds.',
        'Identify the recovery tooling documented for the exact installed state and hardware revision.',
        'Apply a different controller family’s image.',
      ],
      1,
      'Match the recovery path to the hardware and the documented starting state.',
    ),
  ],
  'driver-station-status-chain': [
    choose(
      'The Driver Station reaches the robot over its intended link, but reports no running user code. Which check targets the remaining layer?',
      [
        'Confirm deploy and robot code startup status independently of network reachability.',
        'Replace the battery solely because the code indicator is off.',
        'Restart all remote network equipment while ignoring the deploy logs.',
      ],
      0,
      'Controller reachability and user-program startup are different layers.',
    ),
    choose(
      'The Driver Station can reach the radio but not Systemcore. Which test targets the unreached path?',
      [
        'Inspect brake versus coast behavior.',
        'Verify the Ethernet link and controller reachability between Systemcore and the robot radio.',
        'Change the elevator limit switch polarity.',
      ],
      1,
      'A reachable radio does not establish the radio-to-controller link or controller state.',
    ),
  ],
  'handoff-prerelease-migration': [
    choose(
      'A robot builds successfully with an existing vendor dependency, but the spare target has a different test image. Which handoff item matters before deployment?',
      [
        'The tested WPILib, Systemcore image, Driver Station and vendor-dependency combination.',
        'Only the source code commit name.',
        'The order in which CAN terminators were purchased.',
      ],
      0,
      'A local build is insufficient to establish target compatibility.',
    ),
    choose(
      'After migration, code loses one required vendor device while controller communications work. Which change should be verified first?',
      [
        'Increase the radio output power.',
        'Verify the supported vendor-library and device firmware pairing for the exact controller toolchain.',
        'Reformat the legacy controller and transfer its old IP unchanged.',
      ],
      1,
      'A known-good framework and link narrow the issue to the affected integration and its dependencies.',
    ),
  ],
  'revision-harness-selection': [
    choose(
      'A test unit uses one style of CAN plug and the competition unit shipped with another. Which evidence is valid for fabrication?',
      [
        'The drawing and contact/housing specification for the matching later hardware and keyed connector.',
        'A visual color match with the early harness.',
        'An inherited table with unlabeled viewing direction.',
      ],
      0,
      'Connector family, exact revision and drawing orientation govern the replacement.',
    ),
    choose(
      'One CAN harness mates physically but follows an old more generic cable sketch. Before connection, how do you verify polarity?',
      [
        'Use the documented positions for the exact receptacle and trace CAN High and Low end to end while isolated.',
        'Trust the number of positions and power the system to see whether it works.',
        'Select any two wire colors and bridge them at the opposite end.',
      ],
      0,
      'A physical fit alone leaves pin assignment unresolved.',
    ),
  ],
  'team-ip-address-plan': [
    calculate(
      'A bench radio uses the documented team-derived 10.TE.AM.1 plan for team 7132. What value belongs in the third octet?',
      '',
      32,
      0,
      'Split before the last two digits: 71 and 32. The third octet is 32.',
    ),
    choose(
      'A route plan for team 8029 lists the radio at 10.80.29.1. What address does the documented radio DHCP arrangement assign to the robot controller example?',
      ['10.29.80.2', '10.80.29.2', '10.80.29.1'],
      1,
      'TE and AM preserve the team number split, and the controller is assigned host 2 in the stated arrangement.',
    ),
  ],
  'verify-software-stack': [
    choose(
      'A Systemcore update introduces a compatibility dependency on a newer Driver Station. Which record makes the test reproducible?',
      [
        'The specific supported controller image, Driver Station, WPILib, and device-library combination.',
        'Only the team’s repository branch name.',
        'A date suggesting all tools were downloaded together.',
      ],
      0,
      'The version matrix and dependency pairing determine whether the toolchain is supported.',
    ),
    choose(
      'After switching Systemcore test images, the robot starts with a simple test program but a vendor application feature is missing. Which observation narrows the next investigation?',
      [
        'The working simple program confirms part of the toolchain. Check vendor dependency and firmware support independently.',
        'The entire combined stack is proven by the simple program.',
        'The controller Ethernet interface needs to be replaced.',
      ],
      0,
      'A minimal program does not exercise optional vendor APIs.',
    ),
  ],

  'systemcore-robot-architecture': [
    choose(
      'The controller branch is powered, the Driver Station connects, and one SPARK MAX has no input voltage. Which part of the architecture is most directly implicated?',
      [
        'That device’s protected electrical branch.',
        'Systemcore’s decision to publish vision measurements.',
        'The field radio link that already carries commands.',
      ],
      0,
      'The symptom is a missing voltage on a local branch despite working communication to Systemcore.',
    ),
  ],
  'loaded-voltage': [
    calculate(
      'A robot draws 65 A through a shared wire loop with 16 mΩ resistance. Find the loss in that loop to the nearest hundredth of a volt.',
      'V',
      1.04,
      0.005,
      'Multiply 65 A by 0.016 Ω to obtain 1.04 V.',
    ),
  ],
  'can-wiring': [
    choose(
      'After a de-energized continuity test, both ends of CAN High connect but CAN Low is open midway. The source side measures about 120 Ω across its pair. What does this suggest?',
      [
        'Only the near terminator is reachable from both probe points.',
        'There are three reachable 120 Ω resistors in parallel.',
        'The loss must be caused by duplicate CAN IDs.',
      ],
      0,
      'Both conductors must remain continuous from probes to the far terminator.',
    ),
  ],
  'fault-isolation': [
    choose(
      'In a controlled test two adjacent motor controllers drop out together. Both have normal local supply at the time of the fault, and the upstream node on their trunk remains discoverable. What should you investigate first?',
      [
        'The shared communication span from the last working node.',
        'The battery state of charge as the only possible cause.',
        'Both motor phase harnesses independently.',
      ],
      0,
      'A common trunk fault explains the adjacent missing group and powered devices.',
    ),
  ],
  'controller-connectivity': [
    choose(
      'The controller’s Ethernet IP is reachable, but its local hostname resolves to a different cached target. Which result supports changing only the hostname or name-resolution setup?',
      [
        'Correct operation when explicitly using the known controller IP address.',
        'A lower CAN bus-utilization reading.',
        'A valid firmware release note with no corresponding network test.',
      ],
      0,
      'Successful connection by IP isolates the failure to name resolution or target identity.',
    ),
  ],
  'battery-or-wiring': [
    calculate(
      'The battery measures 11.5 V at 75 A and the distribution input measures 10.6 V at the same time. Estimate wiring path resistance to the nearest 0.1 mΩ.',
      'mΩ',
      12,
      0.05,
      '0.9 V divided by 75 A gives 0.012 Ω, or 12 mΩ.',
    ),
  ],
  'safe-measurement': [
    choose(
      'A technician intends to check voltage drop across a suspect connector in the virtual lab. Which mode and probe placement implements the test?',
      [
        'DC voltage, with one probe on each side of that connector under the representative virtual load.',
        'Continuity across the powered connector.',
        'Resistance from battery positive to battery negative with power on.',
      ],
      0,
      'Measure the potential difference across the specific section while current flows.',
    ),
  ],
  'capstone-review': [
    choose(
      'The virtual capstone passes discovery after a repair, but its schedule still assigns the old branch and old CAN port. What closes the review?',
      [
        'Confirm both actual connections, revise their records, and attach the comparable repair verification result.',
        'Leave the design records unchanged because the device is online.',
        'Treat a screenshot alone as the entire service package.',
      ],
      0,
      'The handoff must describe the actual revised robot and allow the verification to be repeated.',
    ),
  ],
  'protected-branches': [
    choose(
      'A protected feed matches its documented branch. The installer proposes using the metal frame for return. Which condition must the team verify?',
      [
        'Plan a dedicated return through the intended terminal and verify isolation under the applicable rules.',
        'Accept the proposal because the controller can still discover CAN devices.',
        'Use the CAN Low conductor instead of the frame.',
      ],
      0,
      'Power needs a correct return. The 2026 rules prohibit the frame as a current path; confirm the applicable rules for this robot.',
    ),
  ],
  'controller-integration': [
    choose(
      'An integrated Kraken controller has branch voltage and responds to discovery, but its external device schedule also lists three phase wires from a SPARK MAX. Which correction makes sense?',
      [
        'Identify the integrated Talon FX and remove the unrelated external phase-wiring design.',
        'Connect three external phases to the Kraken’s CAN pair.',
        'List the integrated controller as a sensor powered by Smart I/O.',
      ],
      0,
      'A supported integrated motor controller is supplied and commanded directly; the NEO external controller requires separate motor leads.',
    ),
  ],
  'harness-inspection': [
    choose(
      'A pinout is correct and contacts seat securely. The harness bends sharply against an unprotected sharp edge at the hinge. What remaining review is needed?',
      [
        'Check bend, abrasion protection, and strain relief through the mechanism’s travel.',
        'Swap the conductor colors in the wiring schedule.',
        'Accept the route solely because retention passed.',
      ],
      0,
      'Electrical correctness and seated terminals do not establish a safe route throughout movement.',
    ),
  ],
  'sensor-compatibility': [
    choose(
      'An adapter maps signal, supply and reference correctly, but the sensor requires more current than the available port is rated to source. Which action addresses the interface mismatch?',
      [
        'Choose a documented compatible power/interface design, preserving the required signal reference.',
        'Set the input to PWM until supply current is available.',
        'Add a CAN terminator across supply and ground.',
      ],
      0,
      'Check supply voltage and current capability independently of pin mapping and signal mode.',
    ),
  ],
  'electrical-handoff': [
    choose(
      'A change moves a controller’s connector behind a chassis crossbar. The wiring and device IDs no longer change. Which handoff must still be updated?',
      [
        'The physical layout and the connector access or removal plan.',
        'Robot CAN ID table because every layout edit changes device IDs.',
        'The breaker schedule alone.',
      ],
      0,
      'Serviceability depends on real task access and can change without electrical endpoint changes.',
    ),
  ],
  'migration-review': [
    choose(
      'A 2026 chassis actuator and cable are marked retain. What evidence makes the designation credible for a Systemcore robot?',
      [
        'The cable and actuator match the new controller interface, wiring, supported software, and current season checks.',
        'The hardware powered up once when connected to roboRIO.',
        'The software tool displays a name similar to the old one.',
      ],
      0,
      'Retention depends on verified compatibility with the new target and intended event rules.',
    ),
  ],
  'multi-bus-discovery': [
    choose(
      'While moving a motor controller to S2, a technician connects CAN High to S2 and CAN Low to S1. What correction preserves independent networks?',
      [
        'Route both signals to S2, then check termination and software assignment on both buses.',
        'Join the remaining CAN conductors between buses.',
        'Set the device ID to the same number as the new bus.',
      ],
      0,
      'A differential link requires the paired conductors to reach the same physical interface.',
    ),
  ],
  'stator-vs-supply': [
    calculate(
      'An idealized motor controller averages 48 A stator current at 25% duty. Estimate the average supply current to the nearest 0.1 A.',
      'A',
      12,
      0.05,
      '48 A × 0.25 = 12 A in the simplified power-balance model.',
    ),
  ],
}
