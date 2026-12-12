import type { ArtKind } from '../components/BenchArt'
export const benches: { id: ArtKind; title: string; description: string; group: string }[] = [
  {
    id: 'wiring',
    title: 'Wiring workbench',
    description: 'Connect terminals and check the robot circuit',
    group: 'Electrical',
  },
  {
    id: 'power',
    title: 'Power distribution',
    description: 'Measure load current, voltage drop and battery sag',
    group: 'Electrical',
  },
  {
    id: 'can',
    title: 'CAN network',
    description: 'Trace the bus and check device discovery and termination',
    group: 'Communications',
  },
  {
    id: 'can-link',
    title: 'CAN frame and error lab',
    description: 'Compare traffic and error counters on two buses',
    group: 'Communications',
  },
  {
    id: 'network',
    title: 'Robot Ethernet and vision',
    description: 'Connect Ethernet ports and check camera power, addressing and telemetry',
    group: 'Communications',
  },
  {
    id: 'meter',
    title: 'Virtual multimeter',
    description: 'Probe two terminals on the simulated robot',
    group: 'Electrical',
  },
  {
    id: 'configuration',
    title: 'Controller configuration',
    description: 'Check Systemcore network settings and software versions',
    group: 'Hardware',
  },
  {
    id: 'hardware',
    title: 'Systemcore hardware',
    description: 'Locate ports on the controller and inspect their connections',
    group: 'Hardware',
  },
  {
    id: 'logs',
    title: 'Diagnostic logs',
    description: 'Follow your circuit’s telemetry over time',
    group: 'Diagnostics',
  },
  {
    id: 'motor',
    title: 'Motor configuration',
    description: 'Test controller settings against a motor load',
    group: 'Hardware',
  },
  {
    id: 'smart-io',
    title: 'Smart I/O',
    description: 'Match sensor signals to controller inputs',
    group: 'Hardware',
  },
  {
    id: 'harness',
    title: 'Connector and harness lab',
    description: 'Check wire assignments against a connector schedule',
    group: 'Electrical',
  },
  {
    id: 'migration',
    title: 'Controller migration',
    description: 'Map a legacy robot’s wiring to Systemcore',
    group: 'Hardware',
  },
  {
    id: 'layout',
    title: 'Electrical layout',
    description: 'Place hardware and check service clearance on a panel',
    group: 'Electrical',
  },
  {
    id: 'capstone',
    title: 'Competition robot assessment',
    description: 'Repair a Systemcore robot and run its acceptance tests',
    group: 'Diagnostics',
  },
]
