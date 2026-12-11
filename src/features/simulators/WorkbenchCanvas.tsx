import { useEffect, useMemo, useState } from 'react'
import {
  Background,
  ConnectionMode,
  Controls,
  Handle,
  Position,
  ReactFlow,
  useUpdateNodeInternals,
} from '@xyflow/react'
import type { Connection, Edge, Node, NodeProps, XYPosition } from '@xyflow/react'
import {
  BatteryCharging,
  Camera,
  CircuitBoard,
  Compass,
  Cpu,
  Gauge,
  Network,
  Radio,
  RotateCw,
  ToggleRight,
  Zap,
} from 'lucide-react'
import '@xyflow/react/dist/style.css'
import { terminals } from '../../engine'
import type { Architecture, DeviceKind, Project, Signal, Simulation } from '../../types/contracts'
import {
  canConnect,
  describeAddress,
  signalStyle,
  splitAddress,
  terminalOptions,
  type BenchDevice,
} from './benchModel'

export type BenchSelection = { type: 'device' | 'wire'; id: string } | null
export type ViewFilter = 'all' | 'power' | 'can'

export const deviceIcons = {
  battery: BatteryCharging,
  breaker: ToggleRight,
  pdh: CircuitBoard,
  pdp: CircuitBoard,
  controller: Cpu,
  spark: Zap,
  talon: Gauge,
  terminator: Network,
  radio: Radio,
  vision: Camera,
  cancoder: RotateCw,
  pigeon2: Compass,
} satisfies Record<DeviceKind, typeof Zap>

type DeviceNode = Node<
  {
    device: BenchDevice
    architecture: Architecture
    state?: Simulation['states'][string]
    filter: ViewFilter
  },
  'device'
>

function visibleSignal(signal: Signal, filter: ViewFilter) {
  if (filter === 'all') return true
  const isCan = signal === 'high' || signal === 'low'
  return filter === 'can' ? isCan : !isCan
}

function DeviceCard({ data, selected, id }: NodeProps<DeviceNode>) {
  const { device, architecture, state, filter } = data
  const Icon = deviceIcons[device.kind]
  const nominal = terminals(device, architecture)
  const pins = device.rotated ? [...nominal].reverse() : nominal
  const pinPairs = Math.ceil(pins.length / 2)
  const updateNodeInternals = useUpdateNodeInternals()
  useEffect(() => {
    updateNodeInternals(id)
  }, [architecture, device.rotated, id, pinPairs, updateNodeInternals])

  return (
    <div className={`sim-node ${selected ? 'sim-node-selected' : ''}`}>
      <div className="sim-node-heading">
        <Icon size={17} aria-hidden />
        <strong>{device.name}</strong>
        {state && device.kind !== 'terminator' && (
          <span
            title={state.powered ? 'Powered' : 'Unpowered'}
            className={`sim-led ${state.powered ? 'sim-led-on' : ''}`}
          />
        )}
      </div>
      <div className="sim-node-terminals">
        {pins.map((terminal, index) => {
          const right = index % 2 === 1
          const style = signalStyle[terminal.signal]
          return (
            <div
              key={terminal.id}
              className={`sim-node-terminal ${right ? 'sim-terminal-right' : ''} ${visibleSignal(terminal.signal, filter) ? '' : 'sim-dimmed'}`}
            >
              <span>{terminal.label}</span>
              <Handle
                id={terminal.id}
                type="source"
                position={right ? Position.Right : Position.Left}
                title={`${device.name} · ${terminal.label} · ${style.label}`}
                style={{ background: style.color }}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

const nodeTypes = { device: DeviceCard }

function connectionAddresses(connection: Connection) {
  if (!connection.sourceHandle || !connection.targetHandle) return null
  return {
    a: `${connection.source}:${connection.sourceHandle}`,
    b: `${connection.target}:${connection.targetHandle}`,
  }
}

interface CanvasProps {
  project: Project
  simulation: Simulation
  selection: BenchSelection
  onSelect: (selection: BenchSelection) => void
  onMove: (id: string, position: XYPosition) => void
  onConnect: (a: string, b: string) => void
  onReconnect: (id: string, a: string, b: string) => void
  filter: ViewFilter
}

export default function WorkbenchCanvas({
  project,
  simulation,
  selection,
  onSelect,
  onMove,
  onConnect,
  onReconnect,
  filter,
}: CanvasProps) {
  const [moving, setMoving] = useState<Record<string, XYPosition>>({})
  const signalByAddress = useMemo(
    () => new Map(terminalOptions(project).map((pin) => [pin.address, pin.signal])),
    [project],
  )
  const nodes: DeviceNode[] = project.devices.map((device) => ({
    id: device.id,
    type: 'device',
    position: moving[device.id] ?? { x: device.x, y: device.y },
    data: { device, architecture: project.architecture, state: simulation.states[device.id], filter },
    selected: selection?.id === device.id && selection.type === 'device',
    ariaLabel: `${device.name} device`,
  }))
  const edges: Edge[] = project.wires.flatMap((wire) => {
    const signal = signalByAddress.get(wire.a)
    if (!signal) return []
    const source = splitAddress(wire.a)
    const target = splitAddress(wire.b)
    const style = signalStyle[signal]
    const selected = selection?.id === wire.id && selection.type === 'wire'
    const label = `${style.label} from ${describeAddress(project, wire.a)} to ${describeAddress(project, wire.b)}`
    return [
      {
        id: wire.id,
        source: source.deviceId,
        sourceHandle: source.terminalId,
        target: target.deviceId,
        targetHandle: target.terminalId,
        type: 'smoothstep',
        label: selected ? style.label : style.short,
        ariaLabel: label,
        labelShowBg: true,
        labelStyle: { fill: style.color, fontSize: 11, fontWeight: 650 },
        labelBgStyle: { fill: '#13191d', fillOpacity: 0.96 },
        selected,
        style: {
          stroke: style.color,
          strokeWidth: selected ? 3.8 : 2.5,
          strokeDasharray: style.dash,
          opacity: visibleSignal(signal, filter) || selected ? 1 : 0.18,
        },
      },
    ]
  })

  return (
    <div className="sim-flow" aria-label="Terminal-level wiring canvas">
      {nodes.length === 0 && (
        <div className="sim-flow-empty">Add a component from the library to start wiring.</div>
      )}
      <ReactFlow<DeviceNode, Edge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        className="dark"
        connectionMode={ConnectionMode.Loose}
        onConnect={(connection) => {
          const endpoints = connectionAddresses(connection)
          if (endpoints) onConnect(endpoints.a, endpoints.b)
        }}
        onReconnect={(edge, connection) => {
          const endpoints = connectionAddresses(connection)
          if (endpoints) onReconnect(edge.id, endpoints.a, endpoints.b)
        }}
        isValidConnection={(connection) => {
          if (!connection.sourceHandle || !connection.targetHandle) return false
          const a = `${connection.source}:${connection.sourceHandle}`
          const b = `${connection.target}:${connection.targetHandle}`
          return canConnect(project, a, b, selection?.type === 'wire' ? selection.id : undefined)
        }}
        onNodesChange={(changes) => {
          for (const change of changes) {
            if (change.type === 'position' && change.position) {
              const position = change.position
              setMoving((current) => ({ ...current, [change.id]: position }))
              if (!change.dragging) {
                onMove(change.id, position)
                setMoving((current) => {
                  const next = { ...current }
                  delete next[change.id]
                  return next
                })
              }
            }
            if (change.type === 'select' && change.selected) onSelect({ id: change.id, type: 'device' })
          }
        }}
        onEdgesChange={(changes) => {
          for (const change of changes) {
            if (change.type === 'select' && change.selected) onSelect({ id: change.id, type: 'wire' })
          }
        }}
        onNodeClick={(_, node) => onSelect({ id: node.id, type: 'device' })}
        onEdgeClick={(_, edge) => onSelect({ id: edge.id, type: 'wire' })}
        onPaneClick={() => onSelect(null)}
        fitView
        fitViewOptions={{ padding: '20px', maxZoom: 1.1 }}
        minZoom={0.15}
        maxZoom={2.5}
        deleteKeyCode={null}
        multiSelectionKeyCode={null}
        elevateEdgesOnSelect
      >
        <Background gap={21} size={1.15} color="#3a464c" />
        <Controls showInteractive={false} aria-label="Wiring canvas zoom and fit controls" />
      </ReactFlow>
    </div>
  )
}
