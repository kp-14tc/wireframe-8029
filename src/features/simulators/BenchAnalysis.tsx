import { useMemo, useState } from 'react'
import { Activity, BatteryCharging, Cable, Gauge, Network } from 'lucide-react'
import { Link } from 'react-router'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { simulate } from '../../engine'
import { canPort } from '../../engine/model'
import type { ElectricalSimulation } from '../../engine'
import { architectureProfiles, hardwareProfiles, hardwareSources } from '../../hardware/profiles'
import type { Project } from '../../types/contracts'
import { appendWire, breakerTripEstimate, fixed } from './benchModel'
import { NumericField } from './WorkbenchPanels'

type Update = (update: (project: Project) => Project) => void
const axisStyle = { fill: '#a1afb6', fontSize: 11 }
const tipStyle = {
  backgroundColor: '#141b1e',
  border: '1px solid #3f4e55',
  borderRadius: 8,
  color: '#eef6f7',
}
const lineColor = '#64dfff'
const compareColor = '#f3cb79'

function ToolHeading({ title, Icon }: { title: string; Icon: typeof Activity }) {
  return (
    <div className="sim-panel-heading">
      <Icon size={17} aria-hidden />
      <h2>{title}</h2>
    </div>
  )
}

export function scaleMechanisms(project: Project, scale: number): Project {
  return {
    ...project,
    devices: project.devices.map((device) =>
      device.kind === 'spark' || device.kind === 'talon'
        ? { ...device, loadA: device.loadA * scale }
        : device,
    ),
  }
}

export function PowerAnalysis({
  project,
  simulation,
  update,
}: {
  project: Project
  simulation: ElectricalSimulation
  update: Update
}) {
  const [baseline, setBaseline] = useState<Project | null>(null)
  const [targetDevice, setTargetDevice] = useState('')
  const loads = project.devices.filter(
    (device) => device.kind === 'spark' || device.kind === 'talon' || device.kind === 'controller',
  )
  const endpoint =
    loads.find((device) => device.id === targetDevice) ??
    loads.find((device) => device.kind === 'spark' || device.kind === 'talon') ??
    loads[0]

  const curve = useMemo(
    () =>
      Array.from({ length: 13 }, (_, index) => {
        const scale = index / 6
        const live = simulate(scaleMechanisms(project, scale))
        const saved = baseline ? simulate(scaleMechanisms(baseline, scale)) : null
        return {
          demand: Math.round(scale * 100),
          battery: live.loadedV,
          device: endpoint ? live.states[endpoint.id]?.voltage : null,
          baseline: saved?.loadedV,
        }
      }),
    [baseline, endpoint, project],
  )

  return (
    <div className="sim-analysis-grid">
      <section className="panel sim-panel">
        <ToolHeading title="Power settings" Icon={BatteryCharging} />
        <div className="sim-panel-content">
          <div className="sim-form-grid">
            <NumericField
              label="Battery open-circuit voltage (V)"
              value={project.batteryV}
              min={0}
              max={26}
              step={0.01}
              onChange={(batteryV) => update((current) => ({ ...current, batteryV }))}
            />
            <NumericField
              label="Battery internal resistance (mΩ)"
              value={Math.round(project.internalOhms * 1000000) / 1000}
              min={0}
              max={2000}
              step={0.001}
              onChange={(r) => update((current) => ({ ...current, internalOhms: r / 1000 }))}
            />
          </div>
          <div className="sim-readout-grid">
            <div>
              <span>Battery terminals</span>
              <strong data-testid="loaded-voltage">{fixed(simulation.loadedV)} V</strong>
            </div>
            <div>
              <span>Internal voltage loss</span>
              <strong>{fixed(simulation.currentA * project.internalOhms)} V</strong>
            </div>
            <div>
              <span>Main current</span>
              <strong>{fixed(simulation.currentA, 1)} A</strong>
            </div>
            <div>
              <span>Internal heat</span>
              <strong>{fixed(simulation.currentA ** 2 * project.internalOhms, 1)} W</strong>
            </div>
          </div>
          <details className="sim-demand-controls">
            <summary>Mechanism demand</summary>
            <div className="sim-form-grid">
              {loads
                .filter((device) => device.kind !== 'controller')
                .map((device) => (
                  <NumericField
                    key={device.id}
                    label={`${device.name} requested current (A)`}
                    value={device.loadA}
                    min={0}
                    max={300}
                    step={0.1}
                    onChange={(loadA) =>
                      update((current) => ({
                        ...current,
                        devices: current.devices.map((item) =>
                          item.id === device.id ? { ...item, loadA } : item,
                        ),
                      }))
                    }
                  />
                ))}
            </div>
          </details>
          <div className="sim-table-wrap">
            <table className="sim-table">
              <caption>Simulated load readings</caption>
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Terminal V</th>
                  <th scope="col">Current</th>
                  <th scope="col">Power</th>
                </tr>
              </thead>
              <tbody>
                {loads.map((device) => (
                  <tr key={device.id}>
                    <th scope="row">{device.name}</th>
                    <td>{fixed(simulation.states[device.id]?.voltage)} V</td>
                    <td>{fixed(simulation.loadReadings[device.id]?.currentA, 1)} A</td>
                    <td>{fixed(simulation.loadReadings[device.id]?.watts, 1)} W</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {simulation.branches.length > 0 && (
            <details>
              <summary>Distribution branches and ratings</summary>
              <ul className="sim-compact-list">
                {simulation.branches.map((branch) => (
                  <li key={`${branch.deviceId}-${branch.channel}`}>
                    {project.devices.find((device) => device.id === branch.deviceId)?.name} ·{' '}
                    {branch.physicalChannel} · {fixed(branch.currentA, 1)} A / {branch.ratingA} A ·{' '}
                    {branch.open ? 'open' : 'closed'}
                    {branch.tripWindowSeconds && ` · ${breakerTripEstimate(branch.tripWindowSeconds)}`}
                  </li>
                ))}
              </ul>
              <p className="sim-muted">
                Trip estimates use REV ATO steady-current data from 135% to 200% of rating. Branches stay
                closed until manually opened in this simulation.
              </p>
            </details>
          )}
          <p className="sim-muted">
            Select wires on the schematic for voltage drop and I²R loss. The model uses fixed
            temperatures and approximate loads.
          </p>
        </div>
      </section>
      <section className="panel sim-panel">
        <ToolHeading title="Voltage under load" Icon={Gauge} />
        <div className="sim-panel-content">
          <div className="sim-chart-controls">
            <label className="sim-field">
              <span>Plot terminal voltage at</span>
              <select
                value={endpoint?.id ?? ''}
                onChange={(event) => setTargetDevice(event.target.value)}
              >
                {loads.length ? (
                  loads.map((device) => (
                    <option key={device.id} value={device.id}>
                      {device.name}
                    </option>
                  ))
                ) : (
                  <option value="">No loads</option>
                )}
              </select>
            </label>
            <button className="btn" onClick={() => setBaseline(project)}>
              Capture baseline
            </button>
            {baseline && (
              <button className="btn" onClick={() => setBaseline(null)}>
                Clear baseline
              </button>
            )}
          </div>
          <div className="sim-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={curve}
                margin={{ top: 12, right: 14, bottom: 8, left: -9 }}
                aria-label="Battery and device voltage against relative mechanism demand"
              >
                <CartesianGrid stroke="#324046" strokeDasharray="4 5" />
                <XAxis dataKey="demand" unit="%" tick={axisStyle} name="Load demand" />
                <YAxis unit=" V" tick={axisStyle} />
                <Tooltip contentStyle={tipStyle} />
                <Legend />
                <Line
                  type="linear"
                  dataKey="battery"
                  name="Battery terminal"
                  stroke={lineColor}
                  strokeWidth={2.2}
                  dot={false}
                  isAnimationActive={false}
                />
                {endpoint && (
                  <Line
                    type="linear"
                    dataKey="device"
                    name={endpoint.name}
                    stroke="#68e2ab"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {baseline && (
                  <Line
                    type="linear"
                    dataKey="baseline"
                    name="Baseline battery"
                    stroke={compareColor}
                    strokeDasharray="6 4"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="sim-muted">
            100% represents the motor controllers’ requested loads. The sweep varies them together and
            re-solves the full circuit.
          </p>
        </div>
      </section>
    </div>
  )
}

export function rewireCanDevice(
  project: Project,
  deviceId: string,
  controllerId: string,
  bus: number,
): Project {
  const profile = architectureProfiles[project.architecture]
  if (!profile.buses.some((item) => item.id === bus)) return project
  if (
    !project.devices.some((device) => device.id === deviceId && hardwareProfiles[device.kind].can) ||
    !project.devices.some((device) => device.id === controllerId && device.kind === 'controller')
  )
    return project
  const terminals = ['high', 'low'] as const
  const devicePins = new Set(terminals.map((signal) => `${deviceId}:${canPort(1, signal)}`))
  const retained = project.wires.filter((wire) => !devicePins.has(wire.a) && !devicePins.has(wire.b))
  return terminals.reduce(
    (next, signal) =>
      appendWire(next, `${controllerId}:${canPort(bus, signal)}`, `${deviceId}:${canPort(1, signal)}`),
    { ...project, wires: retained },
  )
}

export function CanAnalysis({
  project,
  simulation,
  update,
}: {
  project: Project
  simulation: ElectricalSimulation
  update: Update
}) {
  const [deviceId, setDeviceId] = useState('')
  const [bus, setBus] = useState(1)
  const profile = architectureProfiles[project.architecture]
  const selectedBus = profile.buses.find((item) => item.id === bus)?.id ?? profile.buses[0].id
  const controller = project.devices.find((device) => device.kind === 'controller')
  const devices = project.devices.filter((device) => hardwareProfiles[device.kind].can)
  const currentDevice = devices.find((device) => device.id === deviceId) ?? devices[0]
  return (
    <div className="sim-analysis-grid">
      <section className="panel sim-panel">
        <ToolHeading title="Controller buses" Icon={Network} />
        <div className="sim-panel-content">
          <div className="sim-bus-grid">
            {profile.buses.map((item) => {
              const reading = simulation.busReadings[item.id]
              const busState = simulation.buses.find((bus) => bus.id === item.id)
              return (
                <article className="sim-bus-card" key={item.id}>
                  <div>
                    <strong>{item.label}</strong>
                    <span>{reading?.health ?? 'offline'}</span>
                  </div>
                  <small>{item.protocol}</small>
                  <meter
                    min={0}
                    max={100}
                    value={Math.min(100, Math.round((reading?.utilization ?? 0) * 100))}
                    aria-label={`${item.label} simulated utilization`}
                  />
                  <p>
                    {Math.round((reading?.utilization ?? 0) * 100)}% load ·{' '}
                    {reading?.terminationCount ?? 0} terminator(s)
                  </p>
                  <p>
                    {project.energized
                      ? 'Isolate power to measure Ω'
                      : `${fixed(busState?.ohms, 1)} Ω at controller`}
                  </p>
                </article>
              )
            })}
          </div>
          <p className="sim-muted">
            {profile.verification} Utilization and bus health are training estimates.
          </p>
          <Link className="sim-source" to="/simulators/can-link">
            CAN frame formats, bus demand, and error counters →
          </Link>
          <a className="sim-source" href={hardwareSources.wiring} target="_blank" rel="noreferrer">
            WPILib CAN wiring guide ↗
          </a>
          {project.architecture === 'systemcore' && (
            <a
              className="sim-source"
              href={`${hardwareSources.systemcoreCables}#page=20`}
              target="_blank"
              rel="noreferrer"
            >
              Limelight CAN cable · cavity 1 High, cavity 2 Low ↗
            </a>
          )}
        </div>
      </section>
      <section className="panel sim-panel">
        <ToolHeading title="CAN device discovery" Icon={Cable} />
        <div className="sim-panel-content">
          <div className="sim-table-wrap">
            <table className="sim-table">
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Manufacturer</th>
                  <th scope="col">Number</th>
                  <th scope="col">Bus</th>
                  <th scope="col">Discovery</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => {
                  const state = simulation.states[device.id]
                  return (
                    <tr key={device.id}>
                      <th scope="row">{device.name}</th>
                      <td>{hardwareProfiles[device.kind].can?.manufacturer}</td>
                      <td>{device.canId}</td>
                      <td>
                        {state?.bus == null
                          ? '—'
                          : (simulation.busReadings[state.bus]?.label ?? state.bus)}
                      </td>
                      <td>
                        {state?.discovered ? 'Online' : state?.powered ? 'Undetected' : 'No power'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {currentDevice && controller && (
            <details className="sim-can-rewire">
              <summary>Reassign CAN conductors</summary>
              <div className="sim-form-grid">
                <label className="sim-field">
                  <span>Device</span>
                  <select value={currentDevice.id} onChange={(event) => setDeviceId(event.target.value)}>
                    {devices.map((device) => (
                      <option key={device.id} value={device.id}>
                        {device.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="sim-field">
                  <span>Controller interface</span>
                  <select value={selectedBus} onChange={(event) => setBus(Number(event.target.value))}>
                    {profile.buses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="sim-muted">
                Replaces the device’s existing CAN conductors with separate High and Low wires to the
                chosen interface. Check disconnected neighbors and termination afterward.
              </p>
              <button
                className="btn"
                onClick={() =>
                  update((current) =>
                    rewireCanDevice(current, currentDevice.id, controller.id, selectedBus),
                  )
                }
              >
                Reconnect both conductors
              </button>
            </details>
          )}
        </div>
      </section>
    </div>
  )
}

export function LogAnalysis({
  project,
  update,
  wiringHref,
}: {
  project: Project
  update: Update
  wiringHref: string
}) {
  const [run, setRun] = useState<'project' | 'contact'>('project')
  const [channel, setChannel] = useState('battery')
  const [compare, setCompare] = useState(false)
  const [time, setTime] = useState(8)
  const [zoom, setZoom] = useState(false)
  const battery = project.devices.find((device) => device.kind === 'battery')
  const referenceWire =
    battery &&
    project.wires.find((wire) => wire.a === battery.id + ':pos' || wire.b === battery.id + ':pos')
  const log = useMemo(() => {
    return Array.from({ length: 21 }, (_, t) => {
      const scale = t < 3 ? 0 : t < 6 ? 0.4 : t < 13 ? 1.5 : t < 17 ? 0.7 : 0
      const loaded = scaleMechanisms(project, scale)
      const altered =
        run === 'contact' && t >= 8 && referenceWire
          ? {
              ...loaded,
              wires: loaded.wires.map((wire) =>
                wire.id === referenceWire.id ? { ...wire, extraOhms: wire.extraOhms + 0.065 } : wire,
              ),
            }
          : loaded
      return { t, actual: simulate(altered), baseline: compare ? simulate(loaded) : null }
    })
  }, [compare, project, run, referenceWire])
  const channels = [
    {
      id: 'battery',
      label: 'Battery terminals',
      unit: 'V',
      read: (state: ElectricalSimulation) => state.loadedV,
    },
    {
      id: 'current',
      label: 'Main current',
      unit: 'A',
      read: (state: ElectricalSimulation) => state.currentA,
    },
    {
      id: 'controller',
      label: 'Controller terminals',
      unit: 'V',
      read: (state: ElectricalSimulation) =>
        state.states[project.devices.find((device) => device.kind === 'controller')?.id ?? '']
          ?.voltage ?? null,
    },
    {
      id: 'can',
      label: 'CAN device count',
      unit: 'devices',
      read: (state: ElectricalSimulation) =>
        Object.values(state.states).filter((device) => device.discovered).length,
    },
    ...project.devices.flatMap((device) =>
      device.kind === 'spark' || device.kind === 'talon'
        ? [
            {
              id: device.id,
              label: `${device.name} supply current`,
              unit: 'A',
              read: (state: ElectricalSimulation) => state.loadReadings[device.id]?.currentA ?? null,
            },
          ]
        : [],
    ),
  ]
  const selected = channels.find((item) => item.id === channel) ?? channels[0]
  const data = log
    .filter((sample) => !zoom || (sample.t >= 5 && sample.t <= 14))
    .map((sample) => ({
      time: sample.t,
      value: selected.read(sample.actual),
      baseline: sample.baseline ? selected.read(sample.baseline) : null,
    }))
  const fault = run === 'contact' && !!referenceWire
  const events = [3, 6, ...(fault ? [8] : []), 13, 17]
  const cursor = zoom ? Math.min(14, Math.max(5, time)) : time
  return (
    <section className="panel sim-panel">
      <ToolHeading title="Modeled telemetry" Icon={Activity} />
      <div className="sim-panel-content">
        <div className="sim-chart-controls">
          {!referenceWire && (
            <p className="sim-muted">
              Connect a battery feed in the wiring workbench to run the contact-resistance experiment.
            </p>
          )}
          {!project.energized && (
            <p>
              The shared circuit is de-energized.{' '}
              {referenceWire && (
                <button className="btn" onClick={() => update((p) => ({ ...p, energized: true }))}>
                  Energize circuit
                </button>
              )}
            </p>
          )}
          <label className="sim-field">
            <span>Run profile</span>
            <select
              value={fault ? 'contact' : 'project'}
              onChange={(event) => setRun(event.target.value as typeof run)}
            >
              <option value="project">Current schematic</option>
              <option value="contact" disabled={!referenceWire}>
                Added main-feed resistance at 8 s
              </option>
            </select>
          </label>
          <label className="sim-field">
            <span>Signal</span>
            <select value={selected.id} onChange={(event) => setChannel(event.target.value)}>
              {channels.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="sim-check">
            <input
              type="checkbox"
              checked={compare}
              onChange={(event) => setCompare(event.target.checked)}
            />{' '}
            Compare with unchanged run
          </label>
          <button className="btn" aria-pressed={zoom} onClick={() => setZoom((value) => !value)}>
            {zoom ? 'Show full run' : 'Zoom into load window'}
          </button>
        </div>
        <div className="sim-chart sim-log-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 18, right: 16, bottom: 8, left: 2 }}
              aria-label={`${selected.label} by time`}
            >
              <CartesianGrid stroke="#324046" strokeDasharray="4 5" />
              <XAxis
                dataKey="time"
                unit=" s"
                tick={axisStyle}
                type="number"
                domain={zoom ? [5, 14] : [0, 20]}
              />
              <YAxis
                unit={selected.unit === 'devices' ? '' : ` ${selected.unit}`}
                tick={axisStyle}
                name={selected.label}
                allowDecimals={selected.unit !== 'devices'}
              />
              <Tooltip contentStyle={tipStyle} />
              <Legend />
              <Line
                type="stepAfter"
                dataKey="value"
                name={selected.label}
                stroke={lineColor}
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
              {compare && (
                <Line
                  type="stepAfter"
                  dataKey="baseline"
                  name="Unchanged schematic"
                  stroke={compareColor}
                  strokeDasharray="6 4"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              {events
                .filter((event) => !zoom || (event >= 5 && event <= 14))
                .map((event) => (
                  <ReferenceLine
                    key={event}
                    x={event}
                    stroke={event === 8 && fault ? '#fb7979' : '#597078'}
                    strokeDasharray="4 5"
                  />
                ))}
              <ReferenceLine x={cursor} stroke="#a6ecfe" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <label className="sim-field">
          <span>
            Time cursor · {cursor} s · {fixed(selected.read(log[cursor].actual))} {selected.unit}
          </span>
          <input
            type="range"
            min={zoom ? 5 : 0}
            max={zoom ? 14 : 20}
            step={1}
            value={cursor}
            onChange={(event) => setTime(Number(event.target.value))}
          />
        </label>
        <div className="sim-log-events" aria-label="Timeline events">
          {[
            [3, 'Demand starts'],
            [6, 'Combined peak'],
            ...(fault ? [[8, 'Contact resistance added']] : []),
            [13, 'Demand reduced'],
            [17, 'Mechanisms idle'],
          ].map(([second, label]) => (
            <button
              className="btn"
              key={second}
              onClick={() => {
                setZoom(false)
                setTime(Number(second))
              }}
            >
              {second} s · {label}
            </button>
          ))}
        </div>
        <p className="sim-muted">
          Telemetry samples your circuit once per simulated second.{' '}
          <Link to={wiringHref}>Edit the source circuit</Link>.
        </p>
      </div>
    </section>
  )
}
