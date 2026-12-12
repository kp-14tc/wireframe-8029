import { Mk5iPlate } from '../../hardware/Mk5iPlate'
import { corners, mk5iScale, mk5iEnvelopeMm } from '../../hardware/mk5iLayout'
import {
  deviceAngle,
  turnedPoint,
  turnedSide,
  turnedSize,
  turnTransform,
} from '../../hardware/orientation'
import {
  mountedPosition,
  workspaceModules,
  portraitGeometry,
  schematicWidth,
  schematicHeight,
  schematicPin,
} from './deviceGeometry'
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
import { faceHeight, faceWindow, hardwarePorts, orientPort } from './hardwarePorts'
import { RoutedWire, type WireEdge } from './RoutedWire'
import { routingObstacles, type BoardBox, type Point } from './wireRouting'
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

export type BenchSelection = { type: 'device' | 'wire' | 'module'; id: string } | null
export type ComponentView = 'schematic' | 'realistic'
export type ViewFilter = 'all' | 'power' | 'can' | 'motor' | 'cables'

export const deviceIcons = {
  battery: BatteryCharging,
  breaker: ToggleRight,
  pdh: CircuitBoard,
  pdp: CircuitBoard,
  controller: Cpu,
  spark: Zap,
  talon: Gauge,
  terminator: Network,
  rsl: Zap,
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
  if (signal === 'ethernet' || signal === 'rsl') return filter === 'cables'
  if (filter === 'cables') return false
  const isCan = signal === 'high' || signal === 'low'
  const isSupply = signal === 'positive' || signal === 'negative'
  return filter === 'can' ? isCan : filter === 'power' ? isSupply : !isCan && !isSupply
}

function DeviceCard({ data, selected, id }: NodeProps<DeviceNode>) {
  const { device, architecture, state, filter, view } = data
  const Icon = deviceIcons[device.kind]
  const pins = diagramTerminals(device, architecture)
  const angle = deviceAngle(device)
  const pinPairs = Math.ceil(pins.length / 2)
  const updateNodeInternals = useUpdateNodeInternals()
  useEffect(() => {
    updateNodeInternals(id)
  }, [architecture, angle, id, pinPairs, view, updateNodeInternals])

  const corner = device.mk5i?.corner
  const partName =
    corner && device.name.startsWith(corners[corner].name + ' · ')
      ? device.name.slice(corners[corner].name.length + 3).replace('Kraken X60', 'X60')
      : device.name
  const heading = (
    <div className="sim-node-heading">
      <Icon size={17} aria-hidden />
      <strong title={device.name}>{partName}</strong>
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
    const face = faceWindow(device.kind, angle, !!device.mk5i)
    const physical = portraitGeometry(device, architecture)
    const ports = hardwarePorts(device.kind, architecture)
    return (
      <div
        data-label-side={physical.labelSide}
        style={{ width: physical.width }}
        className={`sim-physical-node ${selected ? 'sim-node-selected' : ''}`}
      >
        <div className="sim-hardware-face" style={{ height: physical.height }}>
          {pins.map((pin) => {
            const p = orientPort(ports[pin.id], height, angle, device.mk5i?.role === 'encoder')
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
                  left: (100 * (p.x - face.x)) / face.width + '%',
                  top: (100 * (p.y - face.y)) / face.height + '%',
                  width: (100 * p.diameter) / face.width + '%',
                  height: (100 * p.diameter) / face.height + '%',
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
  const height = schematicHeight(pins.length)
  const size = turnedSize(schematicWidth, height, angle)
  return (
    <div className="sim-schematic-box" style={size}>
      <div
        className={`sim-node ${selected ? 'sim-node-selected' : ''}`}
        style={{
          width: schematicWidth,
          height,
          transformOrigin: '0 0',
          transform: turnTransform(schematicWidth, height, angle, true),
        }}
      >
        {heading}
        <div className="sim-node-terminals">
          {pins.map((t, i) => (
            <div
              key={t.id}
              className={`sim-node-terminal ${i % 2 ? 'sim-terminal-right' : ''} ${visibleSignal(t.signal, filter) ? '' : 'sim-dimmed'}`}
            >
              <span>{t.label}</span>
            </div>
          ))}
        </div>
      </div>
      {pins.map((pin, i) => {
        const base = schematicPin(i),
          p = turnedPoint(base.x, base.y, schematicWidth, height, angle)
        return (
          <Handle
            key={pin.id}
            id={pin.id}
            type="source"
            position={turnedSide(base.side, angle) as Position}
            className={'sim-schematic-pin ' + (visibleSignal(pin.signal, filter) ? '' : 'sim-dimmed')}
            title={device.name + ' · ' + pin.label}
            style={{ left: p.x, top: p.y, background: signalStyle[pin.signal].color }}
          />
        )
      })}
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
  const rotations = project.devices.map((d) => deviceAngle(d)).join(',')
  const previousLayout = useRef({ view, expanded, rotations })
  useEffect(() => {
    if (
      previousLayout.current.view === view &&
      previousLayout.current.expanded === expanded &&
      previousLayout.current.rotations === rotations
    )
      return
    previousLayout.current = { view, expanded, rotations }
    // Refit the overview once the new portrait heights have been measured.
    if (!flow.current || !followBounds.current) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (followBounds.current) void flow.current?.fitView(fitOptions)
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [view, expanded, rotations])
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
  const modules = useMemo(() => workspaceModules(project.devices), [project.devices])
  const plateDrag = useRef<{ id: string; start: XYPosition; original: XYPosition; zoom: number } | null>(
    null,
  )
  const baseNodes = useMemo(
    () =>
      project.devices.map<DeviceNode>((device) => ({
        id: device.id,
        type: 'device',
        position: device.mk5i
          ? mountedPosition(
              device,
              modules.get(device.mk5i.id)!,
              project.architecture,
              view === 'realistic',
            )
          : { x: device.x, y: device.y },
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
      modules,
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
    () =>
      baseNodes.map((node) =>
        moving[node.id]
          ? {
              ...node,
              position: {
                x: node.position.x + moving[node.id].x - node.data.device.x,
                y: node.position.y + moving[node.id].y - node.data.device.y,
              },
            }
          : node,
      ),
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
          (n.measured?.width ??
            (view === 'realistic' ? portraitGeometry(n.data.device, project.architecture).width : 182)),
        bottom: n.position.y + (n.measured?.height ?? 100),
        labelSide:
          view === 'realistic'
            ? portraitGeometry(n.data.device, project.architecture).labelSide
            : undefined,
      })),
    [nodes, view, project.architecture],
  )
  const lanes = useMemo(() => Array.from({ length: 5 }, (_, i) => routingObstacles(boxes, i)), [boxes])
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
              const base = baseNodes.find((n) => n.id === change.id)
              if (!base) continue
              const position = {
                x: base.data.device.x + change.position.x - base.position.x,
                y: base.data.device.y + change.position.y - base.position.y,
              }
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
            {Array.from(modules, ([id, frame]) => {
              const d = frame.members.find((m) => m.mk5i!.role === 'encoder') ?? frame.members[0]
              const corner = d.mk5i?.corner
              const left = frame.x + (moving[d.id] ? moving[d.id].x - d.x : 0)
              const top = frame.y + (moving[d.id] ? moving[d.id].y - d.y : 0)
              const size = mk5iEnvelopeMm * mk5iScale
              const title = (corner ? corners[corner].name + ' · ' : '') + 'SDS MK5i'
              function destination(e: React.PointerEvent) {
                const drag = plateDrag.current!
                return {
                  x: drag.original.x + (e.clientX - drag.start.x) / drag.zoom,
                  y: drag.original.y + (e.clientY - drag.start.y) / drag.zoom,
                }
              }
              return (
                <div
                  key={id}
                  className="sim-module-frame nopan nodrag"
                  data-module-id={id}
                  data-selected={selection?.type === 'module' && selection.id === id}
                  style={{ transform: `translate(${left}px,${top}px)`, width: size, height: size }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return
                    e.stopPropagation()
                    e.currentTarget.setPointerCapture(e.pointerId)
                    plateDrag.current = {
                      id: d.id,
                      start: { x: e.clientX, y: e.clientY },
                      original: { x: d.x, y: d.y },
                      zoom: flow.current?.getZoom() ?? 1,
                    }
                    e.currentTarget.querySelector('button')?.focus({ preventScroll: true })
                    onSelect({ type: 'module', id })
                  }}
                  onPointerMove={(e) => {
                    if (plateDrag.current?.id === d.id)
                      setMoving(movedPositions(project.devices, d.id, destination(e)))
                  }}
                  onPointerUp={(e) => {
                    if (plateDrag.current?.id !== d.id) return
                    const point = destination(e)
                    plateDrag.current = null
                    setMoving({})
                    if (point.x !== d.x || point.y !== d.y) onMove(d.id, point)
                  }}
                  onPointerCancel={() => {
                    plateDrag.current = null
                    setMoving({})
                  }}
                >
                  {view === 'realistic' && (
                    <svg viewBox={`0 0 ${mk5iEnvelopeMm} ${mk5iEnvelopeMm}`} aria-hidden>
                      <Mk5iPlate angle={frame.angle} />
                    </svg>
                  )}
                  <button
                    type="button"
                    title="Select the whole module. Drag or use the arrow keys to move it."
                    aria-label={'Move ' + title}
                    aria-pressed={selection?.type === 'module' && selection.id === id}
                    onClick={() => onSelect({ type: 'module', id })}
                    onKeyDown={(e) => {
                      const step = e.shiftKey ? 20 : 5
                      const delta: Record<string, number[]> = {
                        ArrowUp: [0, -step],
                        ArrowDown: [0, step],
                        ArrowLeft: [-step, 0],
                        ArrowRight: [step, 0],
                      }
                      if (delta[e.key]) {
                        e.preventDefault()
                        e.stopPropagation()
                        onSelect({ type: 'module', id })
                        onMove(d.id, { x: d.x + delta[e.key][0], y: d.y + delta[e.key][1] })
                      }
                    }}
                  >
                    {title}
                  </button>
                </div>
              )
            })}
          </ViewportPortal>
        )}
        {view === 'realistic' && (
          <ViewportPortal>
            {nodes.map((node) => {
              const face = portraitGeometry(node.data.device, project.architecture)
              return (
                <div
                  key={node.id}
                  className="sim-hardware-portrait"
                  data-device-id={node.id}
                  data-rotation={deviceAngle(node.data.device)}
                  style={{
                    width: face.width,
                    height: face.height,
                    transform: `translate(${node.position.x}px,${node.position.y + face.offset}px)`,
                  }}
                >
                  <HardwarePortrait
                    mounted={!!node.data.device.mk5i}
                    architecture={node.data.architecture}
                    kind={node.data.device.kind}
                    angle={deviceAngle(node.data.device)}
                    breakerOpen={node.data.device.breakerOpen}
                  />
                </div>
              )
            })}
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
            disabled={!selection || selection.type === 'wire'}
            onClick={() => {
              if (!selection || selection.type === 'wire') return
              followBounds.current = false
              const targets =
                selection.type === 'module' ? modules.get(selection.id)?.members : [{ id: selection.id }]
              if (targets?.length)
                void flow.current?.fitView({ nodes: targets, padding: '42px', maxZoom: 3 })
            }}
          >
            <ScanSearch size={16} />
          </ControlButton>
        </Controls>
      </ReactFlow>
    </div>
  )
}
