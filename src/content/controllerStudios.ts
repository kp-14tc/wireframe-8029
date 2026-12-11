import type { CourseLesson } from './curriculum'
import type { CatalogSource } from './sources'

export const controllerSources: Omit<CatalogSource, 'checked'>[] = [
  {
    id: 'wpilib-alpha8',
    title: 'WPILib Installation Guide',
    org: 'WPILib',
    url: 'https://docs.wpilib.org/en/latest/docs/zero-to-robot/step-2/wpilib-setup.html',
    revision: 'Alpha 8 release notes, October 30, 2026',
    season: '2027',
    status: 'Prerelease combination',
    software: 'WPILib 2027.0.0 Alpha 8',
    topic: 'Controller configuration',
    architecture: 'Systemcore',
    claims: [
      'This Alpha 8 release requires Systemcore image 14 or later and FIRST Driver Station Alpha 7 or later.',
      'Earlier robot projects may need importing again, including applicable vendor libraries.',
    ],
  },
  {
    id: 'systemcore-imaging',
    title: 'Imaging your Systemcore',
    org: 'WPILib',
    url: 'https://docs.wpilib.org/en/latest/docs/getting-started/getting-started-frc-control-system/imaging-your-roborio.html',
    revision: '2027 test-hardware imaging guide',
    season: '2027',
    status: 'Test release only',
    product: 'Systemcore',
    topic: 'Controller configuration',
    architecture: 'Systemcore',
    claims: [
      'The documented test flow uses a revision-matched .llupdate package and the web updater for image 11 or later.',
      'Earlier images use the Limelight hardware tool described in the linked test instructions.',
    ],
  },
  {
    id: 'first-driver-station',
    title: 'FIRST Driver Station Introduction',
    org: 'WPILib',
    url: 'https://docs.wpilib.org/en/latest/docs/software/firstdriverstation/first-driver-station-introduction.html',
    revision: '2027 documentation in development',
    season: '2027',
    status: 'Documented test workflow',
    software: 'FIRST Driver Station',
    topic: 'Controller diagnostics',
    architecture: 'Systemcore',
    claims: [
      'The station displays separate radio and robot reachability indications, connection state, and robot code status.',
      'The team setting supplies the expected controller identity.',
    ],
  },
  {
    id: 'team-ip',
    title: 'IP Configurations',
    org: 'WPILib',
    url: 'https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/ip-configurations.html',
    revision: '2027 network documentation',
    season: '2027',
    status: 'Documented',
    product: 'FRC network',
    topic: 'Networking',
    architecture: 'Systemcore',
    claims: [
      'TE.AM denotes the team number split at the last two digits.',
      'In the documented DHCP path, the radio uses host .1 and assigns host .2 to Systemcore.',
    ],
  },
  {
    id: 'controller-revisions',
    title: 'Control System Update – FIRST Tech Challenge Edition',
    org: 'FIRST',
    url: 'https://www.firstinspires.org/community-blog/control-system-update-first-tech-challenge-edition',
    revision: 'Post-initial-alpha hardware announcement, December 8, 2025',
    season: '2027',
    status: 'FIRST hardware revision announcement',
    product: 'Systemcore',
    topic: 'Connectors & harnesses',
    architecture: 'Systemcore',
    claims: [
      'Both FIRST programs use the Molex Micro-Fit+ Bridge port for later hardware power input.',
      'The revision changes CAN connectors to two-position Molex SL and introduces a Config button.',
    ],
  },
]

export const controllerStudios: CourseLesson[] = [
  {
    id: 'verify-software-stack',
    unit: 2,
    title: 'Verify the Systemcore software stack',
    minutes: 19,
    goal: 'Build a supported version combination before deploying a test program.',
    problem:
      'The controller dashboard works. The laptop runs WPILib 2027 Alpha 8, but the spare Systemcore uses image 11 and the station still runs Alpha 6.',
    prerequisites: ['controller-connectivity'],
    sections: [
      {
        title: 'Inventory the release boundaries',
        body: 'Write down the controller hardware revision, installed Systemcore image, WPILib, FIRST Driver Station, and each vendor library and firmware version. A working dashboard establishes a network session with the controller. It tells you very little about the installed driver station or whether the vendor libraries can load.',
      },
      {
        title: 'Use a dated test combination',
        body: 'The published Alpha 8 exercise requires Systemcore image 14 or later and FIRST Driver Station Alpha 7 or later. The test repository lists Phoenix 6 version 26.70.0-alpha-2 and REVLib 2027.0.0-alpha-7 for the Alpha 7/8 vendor library family. For a published production combination, repeat the comparison using its own release notes and supported device firmware.',
      },
      {
        title: 'Worked example · Reject a partial update',
        body: 'Updating the Systemcore from image 11 to image 17 satisfies one Alpha 8 prerequisite. Driver Station Alpha 6 still fails the documented Alpha 8 minimum, and a vendor library left over from Alpha 5/6 may still be incompatible. Record the mismatch by component so teammates can reproduce the corrected combination on their laptops.',
      },
      {
        title: 'Check hardware, then software, then behavior',
        body: 'Use the revision-specific update package, then re-open the dashboard and read back its software version. Verify the Driver Station session separately. Deploy the small disabled bring-up program and confirm vendor devices appear on their intended interfaces before moving on to mechanism code.',
      },
    ],
    takeaway: 'Compatibility is a set of versioned relationships between tools and hardware.',
    exercise:
      'On the guided controller bench, restore access through USB. Apply the Beta image to the labeled Beta board, reconcile all five release rows against the reference, then verify the radio path and run the disabled program. Change just REVLib afterward and compare the station link indicator with program readiness.',
    lab: '/simulators/configuration',
    sources: ['systemcore-testing', 'wpilib-alpha8', 'first-driver-station'],
    check: {
      prompt: 'Which condition still blocks the Alpha 8 exercise after applying image 17?',
      choices: [
        'The controller uses a supported native CAN bus.',
        'The station is still Alpha 6.',
        'A valid USB link uses a numeric IP.',
        'The radio and controller have equal team numbers.',
      ],
      answer: 1,
      explanation:
        'The release requirements specify FIRST Driver Station Alpha 7 or later for the Alpha 8 combination.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'Select the three artifacts that can establish whether a migrated vendor device is ready for the same bring-up.',
      choices: [
        'Device firmware identifier from the actual device',
        'Published vendor-library compatibility for the installed WPILib version',
        'A screenshot of the robot logo',
        'Installed vendor-library version in the project',
      ],
      answers: [0, 1, 3],
      explanation:
        'Check the actual device and project versions against the compatibility table to identify mismatches.',
    },
  },
  {
    id: 'controller-recovery-path',
    unit: 2,
    title: 'Choose a Systemcore recovery path',
    minutes: 20,
    goal: 'Decide when a revision-matched web update is appropriate and when to consult the physical recovery procedure.',
    problem:
      'A spare labeled Beta Systemcore boots, but it will not accept the only image in the team folder. The file name identifies it as an alpha hardware package.',
    prerequisites: ['verify-software-stack'],
    sections: [
      {
        title: 'Decide whether the OS still starts',
        body: 'If stable power and a USB data path reach the dashboard, record the current image and save the settings needed by the team. Compare the installed image with the instructions for the web updater and obtain a package for the exact hardware revision before applying it. A package failing a revision check is evidence that the file is unsuitable.',
      },
      {
        title: 'Use the documented path for older images',
        body: 'WPILib’s test imaging instructions describe the dashboard updater for image 11 or later. For earlier images or recovery after an unavailable dashboard, consult the revision-specific Limelight Hardware Manager procedure. Verify the device and backup status before a full reimage, since the update method can affect retained configuration.',
      },
      {
        title: 'Worked example · Hardware-specific flash entry',
        body: 'WPILib’s systemcore testing instructions distinguish initial Alpha units, which enter flash mode with USB attached before power, from labeled Beta units, which require the Config button at power-on with USB attached. These are test hardware instructions. Confirm the matching instructions for a production board before attempting recovery.',
      },
      {
        title: 'Collect evidence after the update',
        body: 'After the controller restarts, read back its installed image and verify the team setting, radio connectivity, correct vendor tool chain and disabled test program. An updater reporting completion leaves connector and network faults as separate possibilities.',
      },
    ],
    takeaway:
      'The correct imaging method depends on hardware revision, installed image and dashboard reachability.',
    exercise:
      'On the controller bench, connect USB and attempt the Alpha package on the Beta fixture. Capture the result and apply the Beta package. Repeat the dashboard test after the virtual restart and read back the installed image from the status panel.',
    lab: '/simulators/configuration',
    sources: ['systemcore-imaging', 'systemcore-testing', 'first-production'],
    check: {
      prompt:
        'USB reaches the dashboard on an identified Beta board running image 11. Which candidate update path fits?',
      choices: [
        'Use the Beta-specific web update package.',
        'Use any Alpha image because the release number is higher.',
        'Flash the roboRIO image from the last competition.',
        'Replace the radio before checking the package.',
      ],
      answer: 0,
      explanation:
        'The web updater is documented for that test image generation, with a package that matches the hardware.',
    },
    transfer: {
      kind: 'sequence',
      prompt:
        'Sequence recovery for a test board whose dashboard remains inaccessible on a verified USB path.',
      choices: [
        'Read back versions and verify the controller and disabled test program.',
        'Identify board revision and capture available evidence or backups.',
        'Use the documented Limelight recovery entry and matching image package.',
      ],
      order: [1, 2, 0],
      explanation:
        'Board identity controls the recovery procedure. Verify the recovered controller after imaging.',
    },
  },
  {
    id: 'team-ip-address-plan',
    unit: 7,
    title: 'Trace the team IP address plan',
    minutes: 17,
    goal: 'Derive the radio and Systemcore addresses and distinguish address assignment from name resolution.',
    problem:
      'Team 8029’s station reaches a Systemcore through direct Ethernet, then loses the dashboard when the cable moves to the radio.',
    prerequisites: ['controller-connectivity', 'robot-network'],
    sections: [
      {
        title: 'Derive the team network',
        body: 'Split the team number at its final two digits: Team 8029 becomes 80 and 29. In the documented VH-109 DHCP setup, the radio is 10.80.29.1 and Systemcore uses 10.80.29.2. Keep the radio and station configured for the same team and confirm which adapter is on that network.',
      },
      {
        title: 'Distinguish the interface addresses',
        body: 'Direct Ethernet tethering may use a self-assigned link-local address. USB has separate documented addresses for Windows and for macOS/Linux. Each method exercises a different path. Choose the numeric address for the physical interface you are actually testing.',
      },
      {
        title: 'Worked example · Hostname failure after cabling',
        body: 'The radio is reachable and 10.80.29.2 opens the dashboard, but robot.local fails. The Ethernet path and IP reachability are established for the test. Investigate local name resolution and adapter selection before changing team settings or choosing a new controller image.',
      },
      {
        title: 'Hand over the observations',
        body: 'Record the active adapter and the selected destination IP or hostname. Include both outcomes if numeric and named probes differ. This prevents the next person from treating a successful USB test as evidence about the radio network.',
      },
    ],
    takeaway:
      'Physical interface, address assignment and name resolution are distinct parts of the diagnosis.',
    exercise:
      'On the controller bench, compare the direct Ethernet numeric address with the radio-path address. Set the virtual Ethernet cable to VH-109, disable local hostname resolution, then capture both numeric and hostname tests over the radio to demonstrate the difference.',
    lab: '/simulators/configuration',
    sources: ['systemcore-network', 'team-ip', 'radio'],
    check: {
      prompt: 'What is the documented Systemcore address in Team 8029’s VH-109 DHCP configuration?',
      choices: ['10.8.29.2', '10.80.29.1', '10.80.29.2', '172.27.0.1'],
      answer: 2,
      explanation:
        'Team number 8029 splits into 80 and 29. The controller uses host .2 on the robot network.',
    },
    transfer: {
      kind: 'number',
      prompt:
        'In the same addressing scheme for Team 12345, enter the controller address’s second octet in 10.__.45.2.',
      unit: '',
      answer: 123,
      tolerance: 0,
      explanation: 'The part before the last two digits is 123, which occupies the second octet.',
    },
  },
  {
    id: 'driver-station-status-chain',
    unit: 10,
    title: 'Interpret the Driver Station status chain',
    minutes: 20,
    goal: 'Choose the next diagnostic check from radio ping, robot ping, station communication and code status.',
    problem:
      'The Driver Station reaches the radio and robot addresses, but the code indicator never shows a running program.',
    prerequisites: ['verify-software-stack', 'fault-isolation'],
    sections: [
      {
        title: 'Read the indicators in order',
        body: 'Radio Ping concerns reachability to the robot radio. Robot Ping concerns reachability to the controller. Connection status reports Driver Station communication with the controller task. Robot Code reports the separate user-program state. Each status narrows the search to a smaller part of the system.',
      },
      {
        title: 'Worked example · Connected with no code',
        body: 'When both ping indicators and station communication are present but code is offline, inspect deployment output, the controller’s program log and startup errors. Matching software is especially important after an import, since a version mismatch can surface even though networking still works.',
      },
      {
        title: 'Worked example · Radio ping only',
        body: 'Radio ping with no robot ping leaves the controller’s power, radio-to-controller Ethernet and assigned controller address unverified. Check those and use USB dashboard access to establish the local controller state. CAN motor discovery is a different diagnostic boundary.',
      },
      {
        title: 'Verify a specific result',
        body: 'Record the before-and-after status of the affected layer. With outputs disabled, confirm station communication and that the known test program starts. Then use its device report to verify the expected CAN nodes and interface names.',
      },
    ],
    takeaway: 'Use the first unresolved boundary to choose a check.',
    exercise:
      'In the independent controller lab, capture the stationary radio path with the Ethernet cable disconnected, then with it routed through the radio. Compare dashboard reachability, Driver Station communication and code status after each change. Run and submit only after capturing the required evidence.',
    lab: '/simulators/configuration',
    sources: ['first-driver-station', 'systemcore-network', 'systemcore-testing'],
    check: {
      prompt:
        'The radio is reachable. The station reports no robot ping. Which next check directly tests the missing boundary?',
      choices: [
        'Inspect the robot-side Ethernet cable, controller power and assigned IP.',
        'Change a motor controller neutral mode.',
        'Raise the current limit.',
        'Replace the encoder connector.',
      ],
      answer: 0,
      explanation:
        'The evidence establishes radio reachability. A robot ping also needs the controller and its radio-side Ethernet path.',
    },
    transfer: {
      kind: 'select',
      prompt:
        'The Driver Station is connected, but the user-program status is stopped after deployment. Which two observations directly test likely causes?',
      choices: [
        'Deploy output and target address',
        'Robot program startup logs',
        'Stock wire colors on a disconnected mechanism',
        'Farthest CAN termination value with all devices running',
      ],
      answers: [0, 1],
      explanation:
        'The deployment and program startup evidence directly test whether and why code failed to run.',
    },
  },
  {
    id: 'bind-device-to-port',
    unit: 4,
    title: 'Bind a configured device to its physical CAN port',
    minutes: 19,
    goal: 'Reconcile the harness label, device identity and code’s target interface after moving a CAN node.',
    problem:
      'A Kraken moves from S0 to S2. It powers up and the S2 trunk is healthy. Robot code still requests its original address on S0.',
    prerequisites: ['multi-bus-discovery'],
    sections: [
      {
        title: 'Record two distinct addresses',
        body: 'A technician uses the major physical port label to identify the bus. Firmware also stores the device number. Code and diagnostics need the intended interface and device number, plus the vendor’s device type where relevant. Physically moving a device does not rewrite its configured number.',
      },
      {
        title: 'Check the vendor API for the matching release',
        body: 'The published CTRE Systemcore testing example selects the native S2 interface with CANPort.CAN_S2 through a CANBus object. That example belongs to its listed test API release. Before changing robot code, verify the interface spelling and constructor for the actual vendordep.',
      },
      {
        title: 'Worked example · The old binding persists',
        body: 'At S2 the device is powered, its two conductors connect to that port, and it appears in a bus-specific tool. An application lookup on S0 will still miss it. Update the code binding or restore the physical harness to the documented original port, then verify device discovery and application feedback separately.',
      },
      {
        title: 'Prevent repeat failures',
        body: 'Use matching end labels and a bus schedule. Include the physical port, manufacturer, device type, ID, and subsystem or mechanism name. Keep the verified schedule with the code commit that consumes it.',
      },
    ],
    takeaway: 'A device’s numerical ID, physical bus and software interface must agree.',
    exercise:
      'In the CAN bench, move a powered node onto a second native interface and set up the required far-end termination. Record its original and new memberships plus the unchanged ID. Deliberately put High and Low on different interfaces, then use discovery observations to distinguish a stale code binding from a physical fault.',
    lab: '/simulators/can',
    sources: ['systemcore-testing', 'systemcore-cables', 'can-faults', 'can-basics'],
    check: {
      prompt:
        'A powered Talon is correctly discovered on S2 as ID 8, but code still targets S0 ID 8. What matches the observed failure?',
      choices: [
        'The application still queries the former bus.',
        'The battery has excessive internal resistance.',
        'ID 8 became invalid when the device moved.',
        'Healthy discovery proves code is connected.',
      ],
      answer: 0,
      explanation:
        'Discovery establishes the device on S2. An application bound to S0 will still miss it.',
    },
    transfer: {
      kind: 'select',
      prompt: 'Which three entries identify the new binding for the programming and electrical teams?',
      choices: [
        'Controller native interface label',
        'Device type and manufacturer',
        'The configured numerical device ID',
        'A photo of an unrelated breaker bank',
      ],
      answers: [0, 1, 2],
      explanation:
        'The physical bus, vendor/type namespace and number together identify the endpoint of the software lookup.',
    },
  },
  {
    id: 'revision-harness-selection',
    unit: 6,
    title: 'Specify a revision-matched Systemcore harness',
    minutes: 18,
    goal: 'Select a cable from connector family, endpoint function and revision evidence.',
    problem:
      'Two candidate cables use a two-position Molex SL housing. Their labels are CAN and PWR. A third cable is the Bridge power harness.',
    prerequisites: ['production-controller', 'harness-inspection'],
    sections: [
      {
        title: 'Identify the actual interface',
        body: 'FIRST’s hardware update moved the main power feed to the Bridge Micro-Fit+ connector and moved CAN connections to two-position Molex SL. A controller from the initial alpha program may look different. Check the device revision on the bench and annotate the corresponding document before approving a replacement.',
      },
      {
        title: 'Distinguish housing from wiring',
        body: 'Limelight’s cable specification lists separate SL cable assemblies for CAN and low-current power. The listed CAN pair uses the designated yellow High and green Low conductors and requires a twisted pair. A compatible housing alone does not define the function or a safe connection.',
      },
      {
        title: 'Worked example · Replace one trunk segment',
        body: 'A trunk segment terminating at a Systemcore port needs the appropriate CAN assembly and mating ends for the next device. Use its manufacturer pin map and the keyed drawing views. Check H-to-H and L-to-L through the disconnected cable, with the two conductors isolated from one another.',
      },
      {
        title: 'Make the label usable in the pit',
        body: 'At both ends, mark the source and destination so the removable assembly preserves its intended CAN interface. Record connector-series and contact details for the replacement and keep the released assembly documentation linked to the wiring schedule.',
      },
    ],
    takeaway:
      'A keyed plug prevents some mating errors. Its documentation establishes the circuit function.',
    exercise:
      'Choose a compatible CAN harness in the connector lab. Use the endpoint view to simulate an H/L reversal, then correct it and compare continuity and short tests. Document how you would identify the same pair among multiple Systemcore native interfaces.',
    lab: '/simulators/harness',
    sources: ['controller-revisions', 'first-production', 'systemcore-cables', 'can-basics'],
    check: {
      prompt: 'Why should the power-marked two-position SL cable stay out of the CAN harness bin?',
      choices: [
        'CAN signals always need a four-position plug.',
        'The similar housing does not establish the signal map or twisted-pair specification.',
        'All connectors require interchangeable conductors.',
        'A color mismatch proves a Controller Team number error.',
      ],
      answer: 1,
      explanation:
        'Check the assigned conductor roles and cable construction as well as the keyed housing.',
    },
    transfer: {
      kind: 'select',
      prompt: 'Choose the acceptance evidence for a replacement CAN cable.',
      choices: [
        'Matched keyed views and approved signal map',
        'A spare branch breaker fitted to the radio',
        'Correct continuity for each conductor and no H/L short',
        'Cable part or documented replacement assembly ID',
      ],
      answers: [0, 2, 3],
      explanation:
        'A traceable assembly with the expected pin map and passive checks makes installation verifiable.',
    },
  },
  {
    id: 'handoff-prerelease-migration',
    unit: 11,
    title: 'Hand off a controller software migration',
    minutes: 20,
    goal: 'Define evidence for moving an alpha-test or roboRIO-era codebase to the intended Systemcore release.',
    problem:
      'The only working copy of the robot project lives on one laptop. The team wants to migrate and use it for an event the following day.',
    prerequisites: ['migration-review', 'verify-software-stack'],
    sections: [
      {
        title: 'Save the last known-good baseline',
        body: 'Record the controller revision and image, radio configuration, Driver Station version, project revision, vendordep and firmware versions, and a device schedule. Preserve the existing project separately before opening it in a new tool version. A rollback also needs a reachable controller and a supported route back to the documented setup.',
      },
      {
        title: 'Plan the import boundary',
        body: 'The documented 2027 Alpha 8 workflow differentiates an in-place Alpha 7 update from importing a 2026 or Alpha 6-or-earlier project. Vendor libraries may need importing again. Use the instructions for the actual target release and avoid assuming an older project behaves the same after opening in a newer editor.',
      },
      {
        title: 'Worked example · Isolate import from wiring',
        body: 'Use a minimal test program to confirm the matched Systemcore stack, station communication and available CAN nodes on the bench. If that succeeds and the imported project fails, compare source configuration, dependencies and startup logs before reopening the electrical harness.',
      },
      {
        title: 'Set a handoff milestone',
        body: 'Provide a reproducible version list and the exact USB, radio and disabled code checks that passed. Record the remaining unverified production details or mechanism tests separately so an approaching event does not get mistaken for proof of readiness.',
      },
    ],
    takeaway:
      'A migration handoff records the baseline, target versions, observed checks and unresolved availability.',
    exercise:
      'Run the configuration lab’s independent bring-up and capture success on the existing test combination. Then vary only the project-side library and state which observed layers continue to work. Write a four-line handoff with verified versions, controller team, connection path, and next disabled test.',
    lab: '/simulators/configuration',
    sources: ['wpilib-alpha8', 'systemcore-testing', 'first-production', 'first-driver-station'],
    check: {
      prompt:
        'A minimal test project runs on the target, but the imported competition program fails at startup. What is the most direct next step?',
      choices: [
        'Change the CAN wire colors.',
        'Check imported code, vendordeps and startup logs against the baseline.',
        'Replace the radio despite the working link.',
        'Remove the verified team number.',
      ],
      answer: 1,
      explanation:
        'The minimal project demonstrates basic controller and stack operation, so compare the imported project’s configuration and startup.',
    },
    transfer: {
      kind: 'sequence',
      prompt: 'Order team migration work with the robot outputs disabled.',
      choices: [
        'Import the main project and compare startup/device reports.',
        'Document current known-good system and keep the original project.',
        'Bring up a small test project against the documented target combination.',
        'Publish the verified version list, evidence and remaining gaps.',
      ],
      order: [1, 2, 0, 3],
      explanation:
        'Preserve the baseline, establish the target independently, then test and document the imported system.',
    },
  },
]
