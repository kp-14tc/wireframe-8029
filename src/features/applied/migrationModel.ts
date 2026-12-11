import { simulate } from '../../engine'
import type { Project } from '../../types/contracts'
import type { BenchWire } from '../simulators/benchModel'

function connectorAt(p: Project, address: string, expected: 'sl' | 'microfit') {
  const ends = p.wires.filter((w) => w.a === address || w.b === address) as BenchWire[]
  return (
    ends.length === 1 && ends.every((w) => (w.a === address ? w.connectorA : w.connectorB) === expected)
  )
}
export function migrationChecks(p: Project) {
  const s = simulate(p)
  const ctrl = p.devices.find((d) => d.kind === 'controller')
  const motorIds = ['spark', 'talon']
  const bus =
    ctrl &&
    s.buses.find((b) => b.devices.includes('pdh') && motorIds.every((id) => b.devices.includes(id)))
  return [
    {
      label: 'Replace the legacy controller with Systemcore',
      pass: p.architecture === 'systemcore' && Boolean(ctrl),
    },
    {
      label: 'Retain the distribution hub and both original actuators, powered and discoverable',
      pass: ['pdh', ...motorIds].every((id) => s.states[id]?.powered && s.states[id]?.discovered),
    },
    {
      label: 'Document Micro-Fit+ on both controller-side power conductors',
      pass: !!ctrl && ['pos', 'neg'].every((pin) => connectorAt(p, ctrl.id + ':' + pin, 'microfit')),
    },
    {
      label: 'Document Molex SL at the controller end of both CAN conductors on one healthy bus',
      pass:
        !!ctrl &&
        !!bus &&
        ['high', 'low'].every((pin) => connectorAt(p, ctrl.id + ':can' + bus.id + '-' + pin, 'sl')) &&
        s.busReadings[bus.id]?.health === 'healthy',
    },
    {
      label: 'Retain the main breaker and resolve electrical faults',
      pass:
        p.devices.some((d) => d.kind === 'breaker') &&
        !s.findings.some((f) => f.severity === 'error' || f.code === 'breaker-bypass'),
    },
  ]
}
