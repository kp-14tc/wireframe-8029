import { rotateModule, rotationEdit } from './deviceGeometry'
import { corners } from '../../hardware/mk5iLayout'
import { deviceAngle } from '../../hardware/orientation'
import { HardwarePortrait } from './HardwarePortrait'
import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  Check,
  CircleHelp,
  Link2,
  Plus,
  RotateCw,
  Search,
  Trash2,
} from 'lucide-react'
import { architectureLabels, measure, simulate, terminals } from '../../engine'
import type { ElectricalSimulation } from '../../engine'
import { sources as catalog } from '../../content/sources'
import { documentShortcuts } from '../../content/resourceSearch'
import { isDistribution, isNeo } from '../../engine/model'
import { architectureProfiles, hardwareProfiles, hardwareSources } from '../../hardware/profiles'
import type { Project } from '../../types/contracts'
import {
  breakerTripEstimate,
  canConnect,
  connectorLabels,
  describeAddress,
  deviceKinds,
  fixed,
  signalStyle,
  terminalOptions,
  type BenchDevice,
  type BenchWire,
} from './benchModel'
import type { LibraryKind } from './swerveModule'
import { deviceIcons } from './WorkbenchCanvas'
import type { BenchSelection } from './WorkbenchCanvas'

type ProjectUpdate = (project: Project) => Project
export type MeterMode = 'voltage' | 'resistance' | 'continuity' | 'current'
export interface MeterReading {
  mode: MeterMode
  red: string
  black: string
  value: number | null
  unit: string
  note: string
}

export function NumericField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
}) {
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <label className="sim-field">
      <span>{label}</span>
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={editing ?? value}
        onBlur={() => setEditing(null)}
        onChange={(event) => {
          const input = event.currentTarget
          setEditing(input.value)
          if (input.validity.valid && Number.isFinite(input.valueAsNumber)) onChange(input.valueAsNumber)
        }}
      />
    </label>
  )
}

export function TerminalSelect({
  project,
  label,
  value,
  onChange,
}: {
  project: Project
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const options = terminalOptions(project)
  return (
    <label className="sim-field">
      <span>{label}</span>
      <select
        aria-label={label}
        value={options.some((option) => option.address === value) ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select a terminal</option>
        {options.map((option) => (
          <option key={option.address} value={option.address}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function HardwareLibrary({
  project,
  onAdd,
  onSelect,
}: {
  project: Project
  onAdd: (kind: LibraryKind) => void
  onSelect: (selection: BenchSelection) => void
}) {
  const [query, setQuery] = useState('')
  const normalized = query.trim().toLowerCase()
  const library = [
    ...deviceKinds,
    {
      kind: 'mk5i' as const,
      name: 'SDS MK5i swerve module',
      group: 'Motion',
      description: 'Grouped drive and steer Kraken X60 motors and an absolute CANcoder',
    },
  ]
  const matching = library.filter((item) =>
    [
      item.name,
      item.group,
      item.description,
      item.kind,
      item.kind === 'controller' ? architectureLabels[project.architecture] : '',
    ].some((value) => value.toLowerCase().includes(normalized)),
  )
  return (
    <aside className="sim-side sim-library">
      <div className="sim-side-header">
        <span className="eyebrow">Hardware library</span>
        <strong>Add a component</strong>
      </div>
      <label className="sim-search">
        <Search size={15} aria-hidden />
        <input
          type="search"
          placeholder="Search"
          aria-label="Search hardware"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {matching.length === 0 && <p className="sim-muted">No hardware matches.</p>}
      {[...new Set(matching.map((item) => item.group))].map((group) => (
        <div className="sim-library-group" key={group}>
          <div className="sim-group-label">{group}</div>
          {matching
            .filter((item) => item.group === group)
            .map((item) => {
              const Icon = item.kind === 'mk5i' ? RotateCw : deviceIcons[item.kind]
              return (
                <button
                  key={item.kind}
                  className="sim-library-item"
                  onClick={() => onAdd(item.kind)}
                  title={item.description}
                >
                  <Icon size={16} aria-hidden />
                  <span>
                    {item.kind === 'controller' ? architectureLabels[project.architecture] : item.name}
                  </span>
                  <Plus size={14} aria-hidden />
                </button>
              )
            })}
        </div>
      ))}
      <div className="sim-project-list">
        <div className="sim-group-label">Project components</div>
        {project.devices.length ? (
          project.devices.map((device) => (
            <button
              className="sim-list-item"
              key={device.id}
              onClick={() => onSelect({ type: 'device', id: device.id })}
            >
              {device.name}
            </button>
          ))
        ) : (
          <small className="sim-muted">No components yet.</small>
        )}
      </div>
      <details className="sim-project-list">
        <summary>Project wires ({project.wires.length})</summary>
        {project.wires.map((wire) => (
          <button
            className="sim-list-item"
            key={wire.id}
            onClick={() => onSelect({ type: 'wire', id: wire.id })}
          >
            {describeAddress(project, wire.a)} → {describeAddress(project, wire.b)}
          </button>
        ))}
      </details>
    </aside>
  )
}

function DeviceInspector({
  realistic,
  project,
  device,
  simulation,
  onRemove,
  update,
  chooseTerminal,
}: {
  realistic: boolean
  project: Project
  device: BenchDevice
  simulation: ElectricalSimulation
  onRemove: () => void
  update: (update: ProjectUpdate) => void
  chooseTerminal: (terminal: string) => void
}) {
  const state = simulation.states[device.id]
  const pins = terminals(device, project.architecture)
  const isCanDevice = Boolean(hardwareProfiles[device.kind].can)
  const isMotor = device.kind === 'spark' || device.kind === 'talon'
  const spec = deviceKinds.find((item) => item.kind === device.kind)
  const profile = hardwareProfiles[device.kind]
  const architecture = architectureProfiles[project.architecture]
  const sources = device.kind === 'controller' ? architecture.sources : profile.sources
  const editDevice = (changes: Partial<BenchDevice>) => {
    update((current) => ({
      ...current,
      devices: current.devices.map((item) => (item.id === device.id ? { ...item, ...changes } : item)),
    }))
  }
  const docs = documentShortcuts(device.kind, project.architecture)
  const channelValues = simulation.branches.filter((branch) => branch.deviceId === device.id)

  return (
    <>
      <div className="sim-side-header">
        <span className="eyebrow">{spec?.group}</span>
        <strong>{device.name}</strong>
      </div>
      <button
        className="btn"
        onClick={() => editDevice(rotationEdit(device, project.architecture, realistic))}
      >
        <RotateCw size={15} aria-hidden /> Rotate 90° · {deviceAngle(device)}°
      </button>
      {device.mk5i && (
        <button
          className="btn"
          onClick={() =>
            update((current) => ({
              ...current,
              devices: rotateModule(current.devices, device.mk5i!.id),
            }))
          }
        >
          <RotateCw size={15} aria-hidden /> Rotate module 90°
        </button>
      )}
      {realistic && (
        <div className="sim-inspector-portrait">
          <HardwarePortrait
            kind={device.kind}
            mounted={!!device.mk5i}
            architecture={project.architecture}
            angle={deviceAngle(device)}
            breakerOpen={device.breakerOpen}
          />
        </div>
      )}
      <p className="sim-muted">{profile.description}</p>
      {device.kind === 'spark' && (
        <p className="sim-muted">
          Find V+ and V− beside the input leads. CAN/PWM and USB-C are on that end. On the opposite end,
          match A, B, and C to the red, black, and white motor leads. The separate six-pin plug is the
          encoder.{' '}
          <a
            className="source-link"
            href="https://docs.revrobotics.com/brushless/spark-max/gs/wiring"
            target="_blank"
            rel="noreferrer"
          >
            REV wiring guide ↗
          </a>
        </p>
      )}
      {docs.length > 0 && (
        <nav className="device-docs" aria-label="Quick documentation">
          <strong>Quick docs</strong>
          {docs.map(([id, label]) => {
            const doc = catalog.find((entry) => entry.id === id)
            return (
              doc && (
                <a className="sim-source" key={id} href={doc.url} target="_blank" rel="noreferrer">
                  {label} ↗
                </a>
              )
            )
          })}
        </nav>
      )}
      <label className="sim-field">
        <span>Component name</span>
        <input
          maxLength={120}
          value={device.name}
          onChange={(event) => editDevice({ name: event.target.value })}
        />
      </label>
      {device.mk5i && (
        <p className="sim-muted">
          SDS MK5i · {device.mk5i.role} ·{' '}
          <a className="source-link" href={hardwareSources.mk5i} target="_blank" rel="noreferrer">
            Module reference ↗
          </a>
        </p>
      )}
      {isNeo(device.kind) && (
        <p className="sim-muted">
          {state?.powered
            ? 'Powered SPARK MAX with complete phase and encoder wiring.'
            : 'Check the three phase leads, encoder cable and SPARK MAX supply.'}
        </p>
      )}
      {device.kind === 'camera' && (
        <NumericField
          label="Camera branch current (A)"
          value={device.loadA}
          min={0}
          max={10}
          step={0.1}
          onChange={(loadA) => editDevice({ loadA })}
        />
      )}
      {device.kind === 'rsl' && <p>Signal light · {state?.powered ? 'powered by controller' : 'off'}</p>}
      {!isNeo(device.kind) && device.kind !== 'terminator' && device.kind !== 'rsl' && (
        <div className="sim-readout-grid">
          <div>
            <span>Supply voltage</span>
            <strong>{fixed(state?.voltage)} V</strong>
          </div>
          <div>
            <span>Power state</span>
            <strong>{state?.powered ? 'Powered' : 'Unpowered'}</strong>
          </div>
        </div>
      )}
      {isCanDevice && (
        <>
          <div className="sim-readout-grid">
            <div>
              <span>Discovery</span>
              <strong>{state?.discovered ? 'Online' : 'Undiscovered'}</strong>
            </div>
            <div>
              <span>Bus membership</span>
              <strong>
                {state?.bus == null ? '—' : (simulation.busReadings[state.bus]?.label ?? state.bus)}
              </strong>
            </div>
          </div>
          <NumericField
            label="CAN device number"
            value={device.canId}
            min={0}
            max={62}
            onChange={(canId) => editDevice({ canId })}
          />
          <NumericField
            label="Representative messages (Hz)"
            value={device.messageRateHz ?? profile.can?.rateHz ?? 0}
            min={0}
            max={10000}
            onChange={(messageRateHz) => editDevice({ messageRateHz })}
          />
          <small className="sim-muted">
            The two CAN conductors determine bus membership. Rewire both to move this device.
          </small>
        </>
      )}
      {isMotor && (
        <>
          <NumericField
            label="Requested branch current (A)"
            value={device.loadA}
            min={0}
            max={300}
            step={0.1}
            onChange={(loadA) => editDevice({ loadA })}
          />
          <NumericField
            label="Virtual branch current limit (A)"
            value={device.currentLimitA ?? 300}
            min={0}
            max={300}
            step={0.1}
            onChange={(currentLimitA) => editDevice({ currentLimitA })}
          />
        </>
      )}
      {device.kind === 'breaker' && (
        <label className="sim-check">
          <input
            type="checkbox"
            checked={Boolean(device.breakerOpen)}
            onChange={(event) => editDevice({ breakerOpen: event.target.checked })}
          />{' '}
          Main breaker open
        </label>
      )}
      {isDistribution(device.kind) && (
        <>
          <label className="sim-check">
            <input
              type="checkbox"
              checked={device.terminateCAN ?? device.kind === 'pdp'}
              onChange={(event) => editDevice({ terminateCAN: event.target.checked })}
            />{' '}
            {device.kind === 'pdp' ? 'Enable PDP CAN end jumper' : 'Enable PDH CAN termination'}
          </label>
          {device.kind === 'pdh' && (
            <label className="sim-check">
              <input
                type="checkbox"
                checked={device.branchBank === 'all'}
                disabled={
                  device.branchBank === 'all' &&
                  project.wires.some((wire) =>
                    [wire.a, wire.b].some((address) => {
                      const match = address.startsWith(device.id + ':')
                        ? address.match(/(?:out|return)(\d+)$/)
                        : null
                      return Boolean(match && Number(match[1]) > 4)
                    }),
                  )
                }
                onChange={(event) =>
                  editDevice({ branchBank: event.target.checked ? 'all' : undefined })
                }
              />{' '}
              Show all 24 PDH channels
            </label>
          )}
          <details>
            <summary>Branch protection</summary>
            {channelValues.map((branch) => {
              const setProtection = (protection: { ratingA: number; open: boolean }) =>
                editDevice({
                  branchProtection: { ...device.branchProtection, [branch.channel]: protection },
                })
              return (
                <div className="sim-branch-edit" key={branch.channel}>
                  <strong>
                    {device.kind === 'pdp' ? 'PDP' : 'PDH'} channel {branch.physicalChannel} ·{' '}
                    {fixed(branch.currentA, 1)} A
                  </strong>
                  {branch.tripWindowSeconds && (
                    <small className="sim-muted">
                      {breakerTripEstimate(branch.tripWindowSeconds)} at steady load.
                    </small>
                  )}
                  {branch.fixedProtection ? (
                    <small className="sim-muted">{branch.ratingA} A fixed fuse</small>
                  ) : (
                    <NumericField
                      label="Breaker rating (A)"
                      value={branch.ratingA}
                      min={1}
                      max={device.kind === 'pdp' ? branch.maxRatingA : 40}
                      onChange={(ratingA) => setProtection({ ratingA, open: branch.open })}
                    />
                  )}
                  <label className="sim-check">
                    <input
                      type="checkbox"
                      checked={branch.open}
                      onChange={(event) =>
                        setProtection({ open: event.target.checked, ratingA: branch.ratingA })
                      }
                    />{' '}
                    {branch.fixedProtection ? 'Fuse open' : 'Branch open'}
                  </label>
                </div>
              )
            })}
          </details>
        </>
      )}
      <div className="sim-group-label sim-term-title">Terminals</div>
      <div className="sim-pin-list">
        {pins.map((pin) => {
          const address = `${device.id}:${pin.id}`
          const count = project.wires.filter((wire) => wire.a === address || wire.b === address).length
          return (
            <button
              key={pin.id}
              className="sim-pin"
              onClick={() => chooseTerminal(address)}
              title="Set this terminal in the wire form"
            >
              <i style={{ background: signalStyle[pin.signal].color }} />
              <span>{pin.label}</span>
              <small>{count ? `${count} linked` : 'Open'}</small>
            </button>
          )
        })}
      </div>
      <details className="sim-specifications">
        <summary>Specifications and sources</summary>
        <p>{device.kind === 'controller' ? architecture.manufacturer : profile.manufacturer}</p>
        {device.kind === 'controller' && (
          <>
            <p>
              {architecture.powerConnector} {architecture.canConnector}
            </p>
            <p>{architecture.verification}</p>
          </>
        )}
        {profile.minimumV != null && (
          <p>
            Modeled supply range {profile.minimumV}–{profile.maximumV} V.
          </p>
        )}
        {profile.can && (
          <p>
            {profile.can.manufacturer} · {profile.can.type} · ID 0–{profile.can.maxId}
          </p>
        )}
        {sources.map((source) => (
          <a
            key={source}
            className="sim-source"
            href={hardwareSources[source]}
            target="_blank"
            rel="noreferrer"
          >
            {source === 'wiring'
              ? 'WPILib CAN wiring'
              : new URL(hardwareSources[source]).hostname + ' · ' + source}{' '}
            ↗
          </a>
        ))}
      </details>
      <button
        className="btn sim-danger"
        onClick={onRemove}
        title="Backspace or Delete"
        aria-keyshortcuts="Backspace Delete"
      >
        <Trash2 size={15} aria-hidden /> Remove component
      </button>
    </>
  )
}

function WireInspector({
  project,
  wire,
  simulation,
  onRemove,
  update,
}: {
  project: Project
  wire: BenchWire
  simulation: ElectricalSimulation
  onRemove: () => void
  update: (update: ProjectUpdate) => void
}) {
  const [message, setMessage] = useState('')
  const editWire = (changes: Partial<BenchWire>) => {
    const a = changes.a ?? wire.a
    const b = changes.b ?? wire.b
    if (!canConnect(project, a, b, wire.id)) {
      setMessage('Choose compatible, available terminals. Each cable jack accepts one plug.')
      return
    }
    setMessage('')
    update((current) => ({
      ...current,
      wires: current.wires.map((item) => (item.id === wire.id ? { ...item, ...changes } : item)),
    }))
  }
  const signal = terminalOptions(project).find((p) => p.address === wire.a)?.signal
  const cable = signal === 'ethernet' || signal === 'rsl'
  const reading = simulation.wireReadings[wire.id]
  return (
    <>
      <div className="sim-side-header">
        <span className="eyebrow">Conductor</span>
        <strong>{cable ? signalStyle[signal].label : 'Wire properties'}</strong>
        {cable && (
          <p>
            {signal === 'rsl'
              ? 'Two-pin controller output to the signal light.'
              : 'RJ45 patch cable. The radio AUX ports are modeled with passive PoE switched off.'}
          </p>
        )}
        <p className="sim-muted">
          A bend or segment dragged over a component stays there. Double-click the wire to add a bend.
          Drag a bar to shift a wire segment. Drag a diamond to move a bend, or double-click it to remove
          it. Focus a handle and use the arrow keys for fine adjustments.
        </p>
      </div>
      {!!wire.route?.length && (
        <button className="btn" onClick={() => editWire({ route: undefined })}>
          Reset to automatic routing
        </button>
      )}
      <TerminalSelect
        project={project}
        label="Endpoint A"
        value={wire.a}
        onChange={(a) => editWire({ a })}
      />
      <TerminalSelect
        project={project}
        label="Endpoint B"
        value={wire.b}
        onChange={(b) => editWire({ b })}
      />
      {message && (
        <p className="sim-error" role="status">
          {message}
        </p>
      )}
      {!cable &&
        (['A', 'B'] as const).map((end) => {
          const property = end === 'A' ? 'connectorA' : 'connectorB'
          return (
            <label key={end} className="sim-field">
              <span>Endpoint {end} connector</span>
              <select
                value={wire[property] ?? 'none'}
                onChange={(event) =>
                  editWire({ [property]: event.target.value as keyof typeof connectorLabels })
                }
              >
                {Object.entries(connectorLabels).map(([id, label]) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )
        })}
      {!cable && (
        <NumericField
          label="Conductor gauge (AWG)"
          value={wire.awg}
          min={0}
          max={40}
          onChange={(awg) => editWire({ awg })}
        />
      )}
      <NumericField
        label={cable ? 'Cable length (m)' : 'Conductor length (m)'}
        value={wire.lengthM}
        min={0}
        max={100}
        step={0.01}
        onChange={(lengthM) => editWire({ lengthM })}
      />
      {!cable && (
        <NumericField
          label="Added connection resistance (mΩ)"
          value={Math.round(wire.extraOhms * 1000000) / 1000}
          min={0}
          max={10000}
          step={0.001}
          onChange={(milliOhms) => editWire({ extraOhms: milliOhms / 1000 })}
        />
      )}
      {reading && (
        <div className="sim-readout-grid">
          <div>
            <span>Current</span>
            <strong>{fixed(reading.currentA)} A</strong>
          </div>
          <div>
            <span>Voltage drop</span>
            <strong>{fixed(reading.dropV, 3)} V</strong>
          </div>
          <div>
            <span>Heat loss</span>
            <strong>{fixed(reading.watts, 3)} W</strong>
          </div>
        </div>
      )}
      <button
        className="btn sim-danger"
        onClick={onRemove}
        title="Backspace or Delete"
        aria-keyshortcuts="Backspace Delete"
      >
        <Trash2 size={15} aria-hidden /> Disconnect wire
      </button>
    </>
  )
}

export function Inspector({
  realistic,
  project,
  simulation,
  selection,
  update,
  onRemove,
  onSelect,
  onConnect,
}: {
  realistic: boolean
  project: Project
  simulation: ElectricalSimulation
  selection: BenchSelection
  onRemove: () => void
  onSelect: (selection: BenchSelection) => void
  update: (update: ProjectUpdate) => void
  onConnect: (a: string, b: string) => void
}) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [showConnect, setShowConnect] = useState(true)
  const device =
    selection?.type === 'device' ? project.devices.find((item) => item.id === selection.id) : undefined
  const wire =
    selection?.type === 'wire' ? project.wires.find((item) => item.id === selection.id) : undefined
  const members =
    selection?.type === 'module' ? project.devices.filter((d) => d.mk5i?.id === selection.id) : []
  const corner = members[0]?.mk5i?.corner
  const addresses = new Set(terminalOptions(project).map((pin) => pin.address))
  const canCreate = addresses.has(a) && addresses.has(b) && canConnect(project, a, b)
  function connect(event: FormEvent) {
    event.preventDefault()
    if (!canCreate) return
    onConnect(a, b)
    setA('')
    setB('')
  }
  function chooseTerminal(address: string) {
    if (!a || b) {
      setA(address)
      setB('')
    } else {
      setB(address)
    }
    setShowConnect(true)
  }
  return (
    <aside className="sim-side sim-inspector">
      {members.length && selection ? (
        <>
          <div className="sim-side-header">
            <span className="eyebrow">Swerve module</span>
            <strong>{corner ? corners[corner].name + ' · ' : ''}SDS MK5i</strong>
          </div>
          {realistic && (
            <figure className="sim-module-portrait">
              <img
                src="/assets/hardware/mk5i-assembly.webp"
                width="1029"
                height="938"
                alt="MK5i with the wheel between the inverted motors and the encoder cover on top"
              />
              <figcaption>
                Reference assembly. The canvas exposes the motor terminals for wiring.
              </figcaption>
            </figure>
          )}
          {members.map((part) => (
            <button
              key={part.id}
              className="sim-list-item"
              onClick={() => onSelect({ type: 'device', id: part.id })}
            >
              {part.name}
            </button>
          ))}
          <button
            className="btn"
            onClick={() =>
              update((current) => ({ ...current, devices: rotateModule(current.devices, selection.id) }))
            }
          >
            <RotateCw size={15} aria-hidden /> Rotate module 90°
          </button>
          <button
            className="btn sim-danger"
            onClick={onRemove}
            title="Backspace or Delete"
            aria-keyshortcuts="Backspace Delete"
          >
            <Trash2 size={15} aria-hidden /> Remove module
          </button>
        </>
      ) : device ? (
        <DeviceInspector
          realistic={realistic}
          onRemove={onRemove}
          key={device.id}
          project={project}
          device={device}
          simulation={simulation}
          update={update}
          chooseTerminal={chooseTerminal}
        />
      ) : wire ? (
        <WireInspector
          onRemove={onRemove}
          key={wire.id}
          project={project}
          wire={wire}
          simulation={simulation}
          update={update}
        />
      ) : (
        <div className="sim-side-header">
          <span className="eyebrow">Inspector</span>
          <strong>Terminal wiring</strong>
          <p className="sim-muted">Select a component or wire to edit its properties.</p>
        </div>
      )}
      <details
        className="sim-connect"
        open={showConnect}
        onToggle={(event) => setShowConnect(event.currentTarget.open)}
      >
        <summary>
          <Link2 size={15} aria-hidden /> Connect terminals
        </summary>
        <form onSubmit={connect}>
          <TerminalSelect project={project} label="Start terminal" value={a} onChange={setA} />
          <TerminalSelect project={project} label="End terminal" value={b} onChange={setB} />
          <button className="btn primary" disabled={!canCreate}>
            <Plus size={15} aria-hidden /> Add wire
          </button>
        </form>
      </details>
    </aside>
  )
}

export function MeterPanel({
  project,
  onReading,
}: {
  project: Project
  onReading?: (reading: MeterReading) => void
}) {
  const pins = terminalOptions(project)
  const battery = project.devices.find((device) => device.kind === 'battery')
  const [mode, setMode] = useState<MeterMode>('voltage')
  const [meterConnection, setMeterConnection] = useState<'parallel' | 'series'>('parallel')
  const [conductor, setConductor] = useState('')
  const powerWires = project.wires.filter((wire) => {
    const first = pins.find((pin) => pin.address === wire.a)
    const second = pins.find((pin) => pin.address === wire.b)
    return (
      first &&
      second &&
      [first, second].every((pin) => pin.signal === 'positive' || pin.signal === 'negative')
    )
  })
  const seriesReadings = useMemo(
    () => (mode === 'current' && meterConnection === 'series' ? simulate(project).wireReadings : {}),
    [mode, meterConnection, project],
  )
  const [red, setRed] = useState(battery ? `${battery.id}:pos` : '')
  const [black, setBlack] = useState(battery ? `${battery.id}:neg` : '')
  const redPin = pins.find((pin) => pin.address === red)
  const blackPin = pins.find((pin) => pin.address === black)
  const powerAcross =
    redPin &&
    blackPin &&
    [redPin.signal, blackPin.signal].includes('positive') &&
    [redPin.signal, blackPin.signal].includes('negative')
  let reading: Omit<MeterReading, 'mode' | 'red' | 'black'>
  if (mode === 'current' && meterConnection === 'series') {
    const wire = powerWires.find((item) => item.id === conductor)
    reading = {
      value: wire ? (seriesReadings[wire.id]?.currentA ?? null) : null,
      unit: 'A',
      note: wire
        ? 'An ideal series meter reports the conductor current magnitude with zero added resistance.'
        : 'Select a conductor where the virtual meter is inserted in series.',
    }
  } else if (mode === 'current') {
    reading = {
      value: null,
      unit: 'A',
      note: powerAcross
        ? 'Unsafe connection. Current mode across a supply creates a low-resistance path. Remove both probes from the source and use the virtual branch-current readout.'
        : 'A current meter belongs in series. Choose the ideal series meter to inspect a conductor.',
    }
  } else {
    reading =
      redPin && blackPin
        ? measure(project, mode, red, black)
        : { value: null, unit: '', note: 'Choose two terminal locations.' }
  }
  const unsafe =
    (mode === 'current' && meterConnection === 'parallel' && powerAcross) ||
    (project.energized && (mode === 'resistance' || mode === 'continuity'))

  return (
    <section className="panel sim-panel sim-meter-panel" aria-label="Virtual multimeter">
      <div className="sim-panel-heading">
        <Activity size={17} aria-hidden />
        <h2>Virtual multimeter</h2>
      </div>
      <div className="sim-panel-content">
        <div className="sim-meter-modes" aria-label="Measurement mode">
          {(
            [
              ['voltage', 'DC V'],
              ['resistance', 'Ω'],
              ['continuity', 'Continuity'],
              ['current', 'DC A'],
            ] as const
          ).map(([kind, label]) => (
            <button
              key={kind}
              className="btn"
              aria-pressed={mode === kind}
              onClick={() => setMode(kind)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="sim-meter-screen" aria-live="polite">
          <span>
            {mode === 'continuity'
              ? 'CONTINUITY'
              : mode === 'current'
                ? 'DC CURRENT'
                : mode === 'voltage'
                  ? 'DC VOLTAGE'
                  : 'RESISTANCE'}
          </span>
          <strong data-testid="meter-reading">
            {reading.value == null && reading.note.startsWith('Open circuit')
              ? 'OL'
              : fixed(reading.value, 3)}{' '}
            {reading.unit}
          </strong>
        </div>
        {mode === 'current' && (
          <label className="sim-field">
            <span>Current meter connection</span>
            <select
              value={meterConnection}
              onChange={(event) => setMeterConnection(event.target.value as typeof meterConnection)}
            >
              <option value="parallel">Across terminals · safety check</option>
              <option value="series">In series with a conductor</option>
            </select>
          </label>
        )}
        {mode === 'current' && meterConnection === 'series' ? (
          <label className="sim-field">
            <span>Series conductor</span>
            <select
              value={powerWires.some((wire) => wire.id === conductor) ? conductor : ''}
              onChange={(event) => setConductor(event.target.value)}
            >
              <option value="">Select a conductor</option>
              {powerWires.map((wire) => (
                <option key={wire.id} value={wire.id}>
                  {describeAddress(project, wire.a)} → {describeAddress(project, wire.b)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="sim-meter-probes">
            <TerminalSelect project={project} label="Red probe" value={red} onChange={setRed} />
            <TerminalSelect project={project} label="Black probe" value={black} onChange={setBlack} />
          </div>
        )}
        <p className={unsafe ? 'sim-error' : 'sim-muted'}>{reading.note}</p>
        {mode === 'continuity' && (
          <small className="sim-muted">
            Parallel paths can mask a broken conductor. Isolate the circuit for a definitive continuity
            test.
          </small>
        )}
        {onReading && (
          <button
            className="btn"
            disabled={unsafe || !redPin || !blackPin || mode === 'current'}
            onClick={() => onReading({ mode, red, black, ...reading })}
          >
            Record measurement
          </button>
        )}
      </div>
    </section>
  )
}

export function FindingsPanel({ simulation }: { simulation: ElectricalSimulation }) {
  const rule = simulation.findings.filter(
    (finding) => finding.code.startsWith('rule-') || finding.code.startsWith('legal-'),
  )
  const electrical = simulation.findings.filter(
    (finding) => !rule.includes(finding) && finding.severity !== 'info',
  )
  const notes = simulation.findings.filter(
    (finding) => !rule.includes(finding) && finding.severity === 'info',
  )
  function section(title: string, findings: typeof electrical, empty?: ReactNode) {
    return (
      <div className="sim-finding-group">
        <h3>{title}</h3>
        {findings.length
          ? findings.map((finding, index) => (
              <div
                className={`sim-finding sim-finding-${finding.severity}`}
                key={`${finding.code}-${finding.device ?? index}-${index}`}
              >
                {finding.severity === 'info' ? (
                  <CircleHelp size={15} aria-hidden />
                ) : (
                  <AlertTriangle size={15} aria-hidden />
                )}
                <span>{finding.message}</span>
              </div>
            ))
          : empty}
      </div>
    )
  }
  return (
    <section className="panel sim-panel">
      <div className="sim-panel-heading">
        <Activity size={17} aria-hidden />
        <h2>Validation</h2>
      </div>
      <div className="sim-panel-content sim-findings">
        {section(
          'Electrical findings',
          electrical,
          <p className="sim-finding sim-finding-clear">
            <Check size={16} aria-hidden /> No modeled electrical faults reported.
          </p>,
        )}
        {rule.length > 0 && section('Competition checks', rule)}
        {notes.length > 0 && section('Notes and recommendations', notes)}
        <p className="sim-muted">
          Competition legality requires the applicable season manual and an inspection of the physical
          robot.
        </p>
      </div>
    </section>
  )
}
