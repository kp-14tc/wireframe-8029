import type { ArtKind } from '../components/BenchArt'
export const benches: { id: ArtKind; title: string; description: string; group: string }[] = [
  {
    id: 'wiring',
    title: 'Wiring workbench',
    description: 'Connect individual terminals and validate a robot circuit.',
    group: 'Electrical',
  },
  {
    id: 'power',
    title: 'Power distribution',
    description: 'Explore load current, voltage drop and battery sag.',
    group: 'Electrical',
  },
  {
    id: 'can',
    title: 'CAN network',
    description: 'Build a bus and investigate device discovery and termination.',
    group: 'Communications',
  },
  {
    id: 'can-link',
    title: 'CAN frame and error lab',
    description: 'Budget frame traffic and trace error counters across two buses.',
    group: 'Communications',
  },
  {
    id: 'network',
    title: 'Robot Ethernet and vision',
    description: 'Wire Ethernet ports and diagnose camera power, addressing and telemetry.',
    group: 'Communications',
  },
  {
    id: 'meter',
    title: 'Virtual multimeter',
    description: 'Place probes across terminals to measure a live model.',
    group: 'Electrical',
  },
  {
    id: 'configuration',
    title: 'Controller configuration',
    description: 'Commission a virtual Systemcore and verify its network and software state.',
    group: 'Hardware',
  },
  {
    id: 'hardware',
    title: 'Systemcore hardware',
    description: 'Inspect the controller and identify its interfaces.',
    group: 'Hardware',
  },
  {
    id: 'logs',
    title: 'Diagnostic logs',
    description: 'Read telemetry generated from your circuit.',
    group: 'Diagnostics',
  },
  {
    id: 'motor',
    title: 'Motor configuration',
    description: 'Check motor controller setup against an application.',
    group: 'Hardware',
  },
  {
    id: 'smart-io',
    title: 'Smart I/O',
    description: 'Match sensor signals to controller inputs.',
    group: 'Hardware',
  },
  {
    id: 'harness',
    title: 'Connector and harness lab',
    description: 'Check conductor assignments against a connector schedule.',
    group: 'Electrical',
  },
  {
    id: 'migration',
    title: 'Controller migration',
    description: 'Map a legacy robot to the Systemcore architecture.',
    group: 'Hardware',
  },
  {
    id: 'layout',
    title: 'Electrical layout',
    description: 'Place equipment and plan service access on a virtual panel.',
    group: 'Electrical',
  },
  {
    id: 'capstone',
    title: 'Competition robot assessment',
    description: 'Repair and verify a Systemcore robot against acceptance tests.',
    group: 'Diagnostics',
  },
]
