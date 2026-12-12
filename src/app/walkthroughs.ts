import type { ArtKind } from '../components/BenchArt'

export interface TourStep {
  target: string
  title: string
  text: string
  href?: string
}

export const siteSteps: TourStep[] = [
  {
    target: '.nav-link[href="/learn"]',
    title: 'Start with a lesson',
    text: 'Open Learn from the navigation menu for lessons organized by unit. Each lesson includes a knowledge check. Many link directly to a simulator where you can try the idea.',
    href: '/learn',
  },
  {
    target: '.nav-link[href="/simulators"]',
    title: 'Find a simulator',
    text: 'Open Simulators to build a circuit, measure voltage, trace CAN or test a motor. Use Walkthrough inside any simulator for a guide to its controls.',
    href: '/simulators',
  },
  {
    target: '.nav-link[href="/reference"]',
    title: 'Look up a part or a technique',
    text: 'In Reference library, search for a part or task such as Kraken or crimping. You’ll find tutorials, manufacturer documentation and practical videos.',
    href: '/reference',
  },
  {
    target: '.nav-link[href="/progress"]',
    title: 'Practice and track progress',
    text: 'Use Practice for questions and Troubleshooting lab for robot fault cases. Open My progress to review results recorded in this browser.',
    href: '/progress',
  },
]

export const directorySteps: TourStep[] = [
  {
    target: 'main .filter-row',
    title: 'Choose a subject',
    text: 'Filter by Electrical, Communications, Hardware or Diagnostics. Choose All to see every bench again.',
  },
  {
    target: 'main .bench-card',
    title: 'Open a workbench',
    text: 'Choose a card to enter its simulator. Wiring workbench is a good first stop for exploring the default swerve robot, tracing its wires and testing a change.',
  },
  {
    target: '.walkthrough-launch',
    title: 'Get a guide for each simulator',
    text: 'Inside a simulator, this same Walkthrough button points out its controls and shows you where to read the results.',
  },
]

export const simulatorSteps: Record<ArtKind, TourStep[]> = {
  wiring: [
    {
      target: '.sim-library',
      title: 'Add or find a component',
      text: 'Choose a part from the hardware library to add it. Use the project component list to select a part already on the robot.',
    },
    {
      target: '.sim-canvas-top',
      title: 'Explore the robot',
      text: 'Switch between Schematic and Realistic. Use the filters to trace a connection. Select an MK5i plate to move the whole module, a component to inspect it, or a wire to adjust its route.',
    },
    {
      target: '.sim-inspector',
      title: 'Connect and inspect',
      text: 'Select a part or wire to see its properties here. To add a wire, choose a start and end terminal under Connect terminals, then choose Add wire.',
    },
    {
      target: '.sim-toolbar',
      title: 'Test or save a change',
      text: 'Use the power control to energize or de-energize the robot. Backspace deletes the selected item and Undo restores it with its wiring. Open Project actions to export or load a circuit.',
    },
  ],
  power: [
    {
      target: '[aria-label="Battery open-circuit voltage (V)"]',
      title: 'Set the supply',
      text: 'Adjust battery voltage or internal resistance. Under Mechanism demand, change the current requested by a motor controller.',
    },
    {
      target: '.sim-readout-grid',
      title: 'Read the loaded voltage',
      text: 'Compare the voltage at the terminals with the open-circuit setting. Main current and internal voltage loss show how demand affects this battery.',
    },
    {
      target: '.sim-chart',
      title: 'Compare loads',
      text: 'Follow the voltage trace as demand increases. Save a baseline before changing a setting to compare two circuits.',
    },
  ],
  can: [
    {
      target: '.sim-bus-grid',
      title: 'Start at the controller',
      text: 'Each card shows one CAN interface, its load and the number of reachable terminators. De-energize the circuit to see the resistance reading.',
    },
    {
      target: '.sim-table',
      title: 'Check device discovery',
      text: 'Find a device in the table and read its number, bus and discovery state. Use the wiring canvas below to trace its CAN High and Low connections.',
    },
  ],
  'can-link': [
    {
      target: '.can-link-fields',
      title: 'Choose a bus configuration',
      text: 'Bus A and Bus B are independent. Select a profile, then edit a message stream’s payload or rate and watch the demand change.',
    },
    {
      target: '.can-link-errors',
      title: 'Apply an error event',
      text: 'Choose an event and a count, apply it, and watch the transmit and receive error counters. The event log records what changed.',
    },
    {
      target: '#differential-heading',
      title: 'Read the signal',
      text: 'Use the differential-signal display to compare CAN High and CAN Low as you change the offset.',
    },
  ],
  network: [
    {
      target: '.net-port-list',
      title: 'Trace an Ethernet connection',
      text: 'Choose two free ports to connect them. The installed-cable list lets you replace or disconnect a cable.',
    },
    {
      target: '[aria-label="Instrument"]',
      title: 'Test your diagnosis',
      text: 'Choose an instrument, select the host, port or power test point, then run the test. Compare the result with the link indicators in the topology.',
    },
  ],
  meter: [
    {
      target: '.sim-meter-modes',
      title: 'Choose a measurement',
      text: 'Start with DC V to measure voltage on the energized circuit. For resistance or continuity, de-energize the circuit using the workbench power control.',
    },
    {
      target: '.sim-meter-panel .sim-panel-content',
      title: 'Place the probes',
      text: 'For a battery voltage reading, select battery positive for the red probe and battery return for black. For DC A, select the series connection and choose a conductor.',
    },
    {
      target: '.sim-meter-screen',
      title: 'Read the result',
      text: 'Read the value and unit together. The note below the probes explains an open circuit, an unavailable reading or a connection that needs changing.',
    },
  ],
  configuration: [
    {
      target: '.setup-toolbar',
      title: 'Pick a commissioning exercise',
      text: 'Guided bench walks through setup. Independent bring-up gives you a robot handoff to diagnose.',
    },
    {
      target: '#setup-paths',
      title: 'Establish a connection',
      text: 'Start with USB and test the numeric address. Then set team and software values before testing the radio path.',
    },
    {
      target: '#setup-results',
      title: 'Verify your work',
      text: 'Check the results against the exercise requirements. Use the recorded observations to identify which test you still need.',
    },
  ],
  hardware: [
    {
      target: '.hardware-picture',
      title: 'Inspect the Systemcore',
      text: 'Select a connector on the drawing or choose its name in the interface list.',
    },
    {
      target: '.applied-split .applied-panel',
      title: 'Read the interface details',
      text: 'The inspection panel follows your selection. Look here for the interface function, available cable schedules and links to the relevant documentation.',
    },
  ],
  logs: [
    {
      target: '.sim-chart-controls',
      title: 'Choose a run and a signal',
      text: 'Choose the current schematic or introduce a main-feed fault at eight seconds. Pick battery voltage, current or another signal to plot.',
    },
    {
      target: '.sim-log-events',
      title: 'Inspect a moment in the run',
      text: 'Choose a timeline event to move the cursor to that second. Compare the cursor reading with the unchanged run to see the effect of the fault.',
    },
  ],
  motor: [
    {
      target: '[aria-label="Motor and controller"]',
      title: 'Set up the motor',
      text: 'Choose a motor and controller, then set the supply voltage, mechanical load and current limit.',
    },
    {
      target: '.sim-chart-controls',
      title: 'Step the simulation',
      text: 'Choose a control mode and enter a command above these buttons. Each Step advances motor motion and temperature by 50 milliseconds.',
    },
    {
      target: '.sim-readout-grid',
      title: 'Compare command and feedback',
      text: 'The operating point previews speed and current. Encoder speed and angle show the result of the last step.',
    },
  ],
  'smart-io': [
    {
      target: '[aria-label="Smart I/O port"]',
      title: 'Configure one port',
      text: 'Choose a port number, an input mode and a virtual sensor. Each port keeps its own settings while you work.',
    },
    {
      target: '.sim-pin-diagram',
      title: 'Read the test points',
      text: 'Press the virtual switch or vary the selected sensor. Compare the signal at cavity 3 with the decoded reading below the connector.',
    },
  ],
  harness: [
    {
      target: '.sim-pin-diagram',
      title: 'Orient the connector',
      text: 'Locate cavity 1 and switch between mating-face and wire-side views. Use the cavity numbers to follow a conductor when the view reverses.',
    },
    {
      target: '.sim-form-grid',
      title: 'Build the adapter',
      text: 'Select the housing, contact and wire, then assign each signal to a receiver cavity. Run the check for feedback.',
    },
    {
      target: '[aria-label="Contact drawing view"]',
      title: 'Inspect workmanship',
      text: 'Compare contact drawings, then use the inspection exercise to identify a defect. The demonstration link opens the related practical lesson.',
    },
  ],
  migration: [
    {
      target: '.table-scroll',
      title: 'Compare the controllers',
      text: 'The handoff table puts the legacy controller beside Systemcore. Read the differences in power, CAN and I/O before choosing adapters.',
    },
    {
      target: '.migration-fields',
      title: 'Plan the conversion',
      text: 'Choose an action for each interface and assess the plan. Then open the legacy schematic below to make and verify the wiring changes.',
    },
  ],
  layout: [
    {
      target: '.layout-controls',
      title: 'Set the panel dimensions',
      text: 'Enter the board width, height and service clearance in millimeters. Use Show routes to display the estimated cable paths.',
    },
    {
      target: '.board-canvas',
      title: 'Place the equipment',
      text: 'Drag a component on the panel. Dragging a swerve module moves its members together. Use the controls below the drawing for exact coordinates and 90° turns.',
    },
    {
      target: '.applied-panel h2',
      title: 'Review the layout',
      text: 'Check the layout review for clearance conflicts and estimated routing length before exporting your work.',
    },
  ],
  capstone: [
    {
      target: '.applied-split ol',
      title: 'Read the acceptance conditions',
      text: 'Start with the commissioning brief. The conditions tell you what the repaired robot needs to demonstrate.',
    },
    {
      target: '.applied-split .btn.primary',
      title: 'Open the assessment robot',
      text: 'Use the assessment bench to diagnose and repair this robot. Return here to record the front-right steering supply measurement and your repair notes.',
    },
    {
      target: '.module-fit summary',
      title: 'Choose the swerve hardware',
      text: 'Expand the motor and controller selection to check each drive and steering choice. Submit the completed handoff for grading.',
    },
  ],
}

export const troubleshootingSteps: TourStep[] = [
  {
    target: '.sim-case-controls',
    title: 'Choose a fault case',
    text: 'Select a case, then read the robot handoff. Restart the case here if you want to try it again.',
  },
  {
    target: '.sim-meter-panel',
    title: 'Collect evidence',
    text: 'Use the meter or CAN discovery to record an observation before changing the circuit.',
  },
  {
    target: '.sim-case-discovery',
    title: 'Verify the repair',
    text: 'Repair the circuit, record a follow-up observation, and submit your diagnosis and safety choice to check the result.',
  },
]
