import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Background,
  ConnectionMode,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ViewportPortal,
  ControlButton,
  useUpdateNodeInternals,
} from '@xyflow/react'
import type { Connection, Node, NodeProps, ReactFlowInstance, XYPosition } from '@xyflow/react'
import {
  ScanSearch,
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
import { faceWidth, faceHeight, hardwarePorts, orientPort } from './hardwarePorts'
import { RoutedWire, type WireEdge } from './RoutedWire'
import { routingObstacles, labelStrip, type BoardBox, type Point } from './wireRouting'
import { movedPositions } from './swerveModule'
import { HardwarePortrait } from './HardwarePortrait'
import type { Architecture, DeviceKind, Project, Signal, Simulation } from '../../types/contracts'
import {
  canConnect,
  diagramTerminals,
  describeAddress,
  signalStyle,
  splitAddress,
  terminalOptions,
  type BenchDevice,
} from './benchModel'

export type BenchSelection = { type: 'device' | 'wire'; id: string } | null
export type ComponentView = 'schematic' | 'realistic'
export type ViewFilter = 'all' | 'power' | 'can' | 'motor'

function portraitWidth(device: BenchDevice) {
  if (device.mk5i || device.kind === 'breaker') return 218
  if (device.kind === 'battery' || device.kind === 'pdh' || device.kind === 'pdp') return 224
  return 248
}

function labelSide(device: BenchDevice, architecture: Architecture) {
  const sides = Object.values(hardwarePorts(device.kind, architecture)).map(
    (p) => orientPort(p, faceHeight(device.kind), device.rotated).side,
  )
  return sides.filter((s) => s === 'bottom').length > sides.filter((s) => s === 'top').length
    ? 'top'
    : 'bottom'
}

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
  neo: Gauge,
  neo550: Gauge,
  camera: Camera,
} satisfies Record<DeviceKind, typeof Zap>

type DeviceNode = Node<
  {
    device: BenchDevice
    architecture: Architecture
    state?: Simulation['states'][string]
    view: ComponentView
    filter: ViewFilter
    activePins?: string[]
  },
  'device'
>

function visibleSignal(signal: Signal, filter: ViewFilter) {
  if (filter === 'all') return true
  const isCan = signal === 'high' || signal === 'low'
  const isSupply = signal === 'positive' || signal === 'negative'
  return filter === 'can' ? isCan : filter === 'power' ? isSupply : !isCan && !isSupply
}

function DeviceCard({ data, selected, id }: NodeProps<DeviceNode>) {
  const { device, architecture, state, filter, view } = data
  const Icon = deviceIcons[device.kind]
  const pins = diagramTerminals(device, architecture)
  const pinPairs = Math.ceil(pins.length / 2)
  const updateNodeInternals = useUpdateNodeInternals()
  useEffect(() => {
    updateNodeInternals(id)
  }, [architecture, device.rotated, id, pinPairs, view, updateNodeInternals])

  const heading = (
    <div className="sim-node-heading">
      <Icon size={17} aria-hidden />
      <strong title={device.name}>{device.name}</strong>
      {state && device.kind !== 'terminator' && (
        <span
          title={state.powered ? 'Powered' : 'Unpowered'}
          className={`sim-led ${state.powered ? 'sim-led-on' : ''}`}
        />
      )}
    </div>
  )
  if (view === 'realistic') {
    const height = faceHeight(device.kind)
    const ports = hardwarePorts(device.kind, architecture)
    return (
      <div
        data-label-side={labelSide(device, architecture)}
        style={{ width: portraitWidth(device) }}
        className={`sim-physical-node ${selected ? 'sim-node-selected' : ''}`}
      >
        <div className="sim-hardware-face" style={{ aspectRatio: `${faceWidth}/${height}` }}>
          {pins.map((pin) => {
            const p = orientPort(ports[pin.id], height, device.rotated)
            const signal = signalStyle[pin.signal]
            const label = device.name + ' · ' + pin.label + ' · ' + signal.label
            return (
              <Handle
                key={pin.id}
                id={pin.id}
                type="source"
                position={p.side as Position}
                className={`sim-socket-handle ${data.activePins?.includes(pin.id) ? 'sim-contact-active' : ''} ${visibleSignal(pin.signal, filter) ? '' : 'sim-dimmed'}`}
                role="button"
                tabIndex={0}
                aria-label={label}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  event.stopPropagation()
                  // The flow library resolves click-to-connect at the event's screen coordinates.
                  const handle = event.currentTarget
                  const box = handle.getBoundingClientRect()
                  handle.dispatchEvent(
                    new MouseEvent('click', {
                      bubbles: true,
                      clientX: box.x + box.width / 2,
                      clientY: box.y + box.height / 2,
                    }),
                  )
                }}
                title={label}
                data-label={pin.label}
                style={{
                  borderRadius: device.kind === 'talon' || device.kind === 'breaker' ? '50%' : undefined,
                  left: (100 * p.x) / faceWidth + '%',
                  top: (100 * p.y) / height + '%',
                  width: (100 * p.diameter) / faceWidth + '%',
                  height: (100 * p.diameter) / height + '%',
                  background: 'transparent',
                  color: signal.color,
                }}
              />
            )
          })}
        </div>
        {heading}
      </div>
    )
  }
  return (
    <div className={`sim-node ${selected ? 'sim-node-selected' : ''}`}>
      {heading}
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

const fitOptions = { padding: '28px', maxZoom: 1.1 } as const
const edgeTypes = { routed: RoutedWire }
const nodeTypes = { device: DeviceCard }

function connectionAddresses(connection: Connection) {
  if (!connection.sourceHandle || !connection.targetHandle) return null
  return {
    a: `${connection.source}:${connection.sourceHandle}`,
    b: `${connection.target}:${connection.targetHandle}`,
  }
}

interface CanvasProps {
  expanded: boolean
  project: Project
  simulation: Simulation
  selection: BenchSelection
  onSelect: (selection: BenchSelection) => void
  onMove: (id: string, position: XYPosition) => void
  onConnect: (a: string, b: string) => void
  onRoute: (id: string, pins: Point[]) => void
  onReconnect: (id: string, a: string, b: string) => void
  filter: ViewFilter
  view: ComponentView
}

export default function WorkbenchCanvas({
  expanded,
  project,
  simulation,
  selection,
  onSelect,
  onMove,
  onConnect,
  onReconnect,
  onRoute,
  filter,
  view,
}: CanvasProps) {
  const flow = useRef<ReactFlowInstance<DeviceNode, WireEdge> | null>(null)
  const followBounds = useRef(true)
  const previousLayout = useRef({ view, expanded })
  useEffect(() => {
    if (previousLayout.current.view === view && previousLayout.current.expanded === expanded) return
    previousLayout.current = { view, expanded }
    // Refit the overview once the new portrait heights have been measured.
    if (!flow.current || !followBounds.current) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (followBounds.current) void flow.current?.fitView(fitOptions)
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [view, expanded])
  const [moving, setMoving] = useState<Record<string, XYPosition>>({})
  // React Flow hides unmeasured controlled nodes and drops their handle bounds.
  // Keep its reported geometry across project edits and transient drag positions.
  const [measured, setMeasured] = useState<Record<string, { width: number; height: number }>>({})
  const signalByAddress = useMemo(
    () => new Map(terminalOptions(project).map((pin) => [pin.address, pin.signal])),
    [project],
  )
  const selectedWire =
    selection?.type === 'wire' ? project.wires.find((w) => w.id === selection.id) : undefined
  const baseNodes = useMemo(
    () =>
      project.devices.map<DeviceNode>((device) => ({
        id: device.id,
        type: 'device',
        position: { x: device.x, y: device.y },
        measured: measured[device.id],
        data: {
          device,
          activePins: selectedWire
            ? [selectedWire.a, selectedWire.b]
                .map(splitAddress)
                .filter((p) => p.deviceId === device.id)
                .map((p) => p.terminalId)
            : undefined,
          architecture: project.architecture,
          state: simulation.states[device.id],
          filter,
          view,
        },
        selected: selection?.id === device.id && selection.type === 'device',
        ariaLabel: `${device.name} device`,
      })),
    [
      project.devices,
      project.architecture,
      measured,
      simulation.states,
      filter,
      view,
      selection,
      selectedWire,
    ],
  )
  const nodes = useMemo(
    () => baseNodes.map((node) => (moving[node.id] ? { ...node, position: moving[node.id] } : node)),
    [baseNodes, moving],
  )
  const boxes = useMemo<BoardBox[]>(
    () =>
      nodes.map((n) => ({
        id: n.id,
        left: n.position.x,
        top: n.position.y,
        right:
          n.position.x +
          (n.measured?.width ?? (view === 'realistic' ? portraitWidth(n.data.device) : 182)),
        bottom: n.position.y + (n.measured?.height ?? 100),
        labelSide: view === 'realistic' ? labelSide(n.data.device, project.architecture) : undefined,
      })),
    [nodes, view, project.architecture],
  )
  const lanes = useMemo(() => Array.from({ length: 5 }, (_, i) => routingObstacles(boxes, i)), [boxes])
  const modules = new Map<string, DeviceNode[]>()
  for (const node of nodes) {
    const group = node.data.device.mk5i
    if (!group) continue
    const members = modules.get(group.id)
    if (members) members.push(node)
    else modules.set(group.id, [node])
  }
  const edges = useMemo(
    () =>
      project.wires.flatMap<WireEdge>((wire, lane) => {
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
            type: 'routed',
            data: {
              boxes,
              pins: wire.route ?? [],
              obstacles: lanes[lane % lanes.length],
              onRoute,
              realistic: view === 'realistic',
            },
            ariaLabel: label,
            selected,
            style: {
              stroke: style.color,
              strokeWidth: selected ? 3.8 : 2.5,
              strokeDasharray: style.dash,
              opacity: visibleSignal(signal, filter) || selected ? 1 : 0.18,
            },
          },
        ]
      }),
    [project, signalByAddress, selection, filter, boxes, lanes, view, onRoute],
  )

  return (
    <div className={`sim-flow sim-flow-${view}`} aria-label="Terminal-level wiring canvas">
      {nodes.length === 0 && (
        <div className="sim-flow-empty">Add a component from the library to start wiring.</div>
      )}
      <ReactFlow<DeviceNode, WireEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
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
          const sizes = changes.getByType('dimensions')
          if (sizes.length) {
            setMeasured((previous) => {
              let next = previous
              for (const { id, dimensions } of sizes) {
                if (
                  !dimensions ||
                  (previous[id]?.width === dimensions.width &&
                    previous[id]?.height === dimensions.height)
                )
                  continue
                if (next === previous) next = { ...previous }
                next[id] = dimensions
              }
              return next
            })
          }
          for (const change of changes) {
            if (change.type === 'position' && change.position) {
              const position = change.position
              const positions = movedPositions(project.devices, change.id, position)
              setMoving((current) => ({ ...current, ...positions }))
              if (!change.dragging) {
                onMove(change.id, position)
                setMoving((current) => {
                  const next = { ...current }
                  for (const id of Object.keys(positions)) delete next[id]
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
        onNodeDoubleClick={(event, node) => {
          event.stopPropagation()
          followBounds.current = false
          void flow.current?.fitView({ nodes: [{ id: node.id }], padding: '42px', maxZoom: 3 })
        }}
        onNodeClick={(_, node) => onSelect({ id: node.id, type: 'device' })}
        onEdgeClick={(_, edge) => onSelect({ id: edge.id, type: 'wire' })}
        onPaneClick={() => onSelect(null)}
        fitView
        fitViewOptions={fitOptions}
        onInit={(instance) => {
          flow.current = instance
        }}
        onMoveStart={(event) => {
          if (event) followBounds.current = false
        }}
        minZoom={0.15}
        maxZoom={5}
        deleteKeyCode={null}
        multiSelectionKeyCode={null}
        elevateEdgesOnSelect
      >
        {modules.size > 0 && (
          <ViewportPortal>
            {Array.from(modules, ([id, members]) => {
              const left = Math.min(...members.map((n) => n.position.x)) - 8
              const top = Math.min(...members.map((n) => n.position.y)) - 18
              const width =
                Math.max(...members.map((n) => n.position.x + (n.measured?.width ?? 214))) - left + 8
              const height =
                Math.max(...members.map((n) => n.position.y + (n.measured?.height ?? 130))) - top + 8
              return (
                <div
                  key={id}
                  className={'sim-module-frame ' + (view === 'realistic' ? 'sim-module-plate' : '')}
                  data-module-id={id}
                  style={{ transform: `translate(${left}px,${top}px)`, width, height }}
                >
                  {view === 'realistic' && (
                    <svg viewBox="0 0 450 280" preserveAspectRatio="none" aria-hidden>
                      <path
                        d="M22 25h406l13 17v89l-24 22-59 12-39 53-36 34H158l-68-80-55-13-26-26V43Z"
                        fill="#29343a"
                        stroke="#626f73"
                        strokeWidth="2"
                      />
                      <path d="M192 121h66l27 32-9 31H179l-12-25Z" fill="#151e22" stroke="#4a575e" />
                      {[34, 416].map((x) => (
                        <g key={x}>
                          <circle cx={x} cy="43" r="5" fill="#141b1f" stroke="#899698" />
                          <circle cx={x} cy="126" r="5" fill="#141b1f" stroke="#899698" />
                        </g>
                      ))}
                    </svg>
                  )}
                  <span>SDS MK5i</span>
                </div>
              )
            })}
          </ViewportPortal>
        )}
        {view === 'realistic' && (
          <ViewportPortal>
            {nodes.map((node) => (
              <div
                key={node.id}
                className="sim-hardware-portrait"
                data-device-id={node.id}
                data-rotated={Boolean(node.data.device.rotated)}
                style={{
                  width: portraitWidth(node.data.device),
                  transform: `translate(${node.position.x}px,${node.position.y + (labelSide(node.data.device, project.architecture) === 'top' ? labelStrip : 0)}px)`,
                  aspectRatio: `${faceWidth}/${faceHeight(node.data.device.kind)}`,
                }}
              >
                <HardwarePortrait
                  architecture={node.data.architecture}
                  kind={node.data.device.kind}
                  breakerOpen={node.data.device.breakerOpen}
                />
              </div>
            ))}
          </ViewportPortal>
        )}
        <Background gap={21} size={1.15} color="#3a464c" />
        <Controls
          fitViewOptions={fitOptions}
          onFitView={() => {
            followBounds.current = true
          }}
          onZoomIn={() => {
            followBounds.current = false
          }}
          onZoomOut={() => {
            followBounds.current = false
          }}
          showInteractive={false}
          aria-label="Wiring canvas zoom and fit controls"
        >
          <ControlButton
            title="Zoom to selected component"
            aria-label="Zoom to selected component"
            disabled={selection?.type !== 'device'}
            onClick={() => {
              if (selection?.type !== 'device') return
              followBounds.current = false
              void flow.current?.fitView({ nodes: [{ id: selection.id }], padding: '42px', maxZoom: 3 })
            }}
          >
            <ScanSearch size={16} />
          </ControlButton>
        </Controls>
      </ReactFlow>
    </div>
  )
}
