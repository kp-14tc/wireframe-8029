import { useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowLeft,
  Cable,
  Camera,
  ClipboardCheck,
  Cpu,
  Laptop,
  Network,
  Radio,
  RotateCcw,
  Zap,
} from 'lucide-react'
import { recordAttempt, useAttempts } from '../../app/storage'
import {
  cableAt,
  caseNetwork,
  connectPorts,
  deviceIds,
  deviceOf,
  gradeNetworkCase,
  hardware,
  hostIds,
  networkCases,
  networkRestored,
  portHasLink,
  portLabel,
  runProbe,
} from './networkModel'
import type {
  CaseId,
  DeviceId,
  Evidence,
  HostId,
  Network as NetworkState,
  Port,
  Probe,
} from './networkModel'
import './network.css'

const icons = { laptop: Laptop, radio: Radio, switch: Network, controller: Cpu, vision: Camera }
const caseIds = Object.keys(networkCases) as CaseId[]
const probeOptions = [
  ['ping', 'IPv4 reachability'],
  ['dc', 'Measure DC input'],
  ['port', 'Check Ethernet link'],
  ['dashboard', 'Open virtual dashboard'],
  ['vision-data', 'Check robot vision data'],
] as const
type Tested = Evidence & { verification: boolean }
type NetworkEdit = (project: NetworkState) => NetworkState

function Topology({ project, update }: { project: NetworkState; update: (edit: NetworkEdit) => void }) {
  const [selected, setSelected] = useState<Port | null>(null)
  const [notice, setNotice] = useState('')

  function usePort(port: Port) {
    if (selected === port) {
      setSelected(null)
      return
    }
    if (!selected) {
      setSelected(port)
      setNotice('')
      return
    }
    if (deviceOf(selected) === deviceOf(port)) {
      setNotice('Select an open port on a different device.')
      return
    }
    update((current) => connectPorts(current, selected, port))
    setNotice(`Connected ${portLabel(selected)} to ${portLabel(port)}.`)
    setSelected(null)
  }

  return (
    <section className="panel net-panel">
      <header className="net-panel-title">
        <Cable size={17} aria-hidden />
        <h2>Ethernet topology</h2>
      </header>
      <div className="net-panel-body">
        <p className="net-muted">
          Select two open ports to install a data cable. DC input is independent on this bench.
        </p>
        <div className="net-topology">
          {deviceIds.map((id) => {
            const Icon = icons[id]
            return (
              <article className="net-device" key={id}>
                <div className="net-device-heading">
                  <Icon size={20} aria-hidden />
                  <h3>{hardware[id].name}</h3>
                </div>
                <label className="net-check">
                  <input
                    type="checkbox"
                    aria-label={`${hardware[id].name} DC input available`}
                    checked={project.power[id]}
                    onChange={(event) => {
                      const checked = event.target.checked
                      update((current) => ({ ...current, power: { ...current.power, [id]: checked } }))
                    }}
                  />{' '}
                  DC input available
                </label>
                <div className="net-port-list">
                  {hardware[id].ports.map((label) => {
                    const port = `${id}:${label}` as Port
                    const plugged = Boolean(cableAt(project, port))
                    const active = portHasLink(project, port)
                    return (
                      <button
                        className="net-port"
                        key={port}
                        type="button"
                        aria-pressed={selected === port}
                        disabled={plugged}
                        title={
                          plugged
                            ? 'Disconnect the cable below to free this port'
                            : 'Select an available Ethernet port'
                        }
                        onClick={() => usePort(port)}
                      >
                        <span className={`net-port-led ${active ? 'up' : ''}`} aria-hidden />
                        <span className="learning-sr">Select {hardware[id].name} · </span>
                        <strong>{label}</strong>{' '}
                        <span>{active ? 'Link up' : plugged ? 'Link down' : 'Open'}</span>
                      </button>
                    )
                  })}
                </div>
              </article>
            )
          })}
        </div>
        <div className="net-cables" aria-label="Installed Ethernet cables">
          {project.cables.length === 0 && <p className="net-muted">No cables installed.</p>}
          {project.cables.map((cable) => (
            <div className="net-cable" key={cable.id}>
              <Cable size={15} aria-hidden />
              <span>
                {portLabel(cable.a)} <span aria-hidden>↔</span> {portLabel(cable.b)}
              </span>
              <button
                className="btn"
                aria-label={`Replace cable between ${portLabel(cable.a)} and ${portLabel(cable.b)}`}
                onClick={() => {
                  update((current) => ({
                    ...current,
                    cables: current.cables.map((item) =>
                      item.id === cable.id ? { ...item, intact: true } : item,
                    ),
                  }))
                  setNotice(
                    `Installed a known-good cable between ${portLabel(cable.a)} and ${portLabel(cable.b)}.`,
                  )
                }}
              >
                Replace cable
              </button>
              <button
                className="btn"
                aria-label={`Disconnect ${portLabel(cable.a)} to ${portLabel(cable.b)}`}
                onClick={() => {
                  update((current) => ({
                    ...current,
                    cables: current.cables.filter((item) => item.id !== cable.id),
                  }))
                  setNotice('Cable disconnected.')
                }}
              >
                Disconnect
              </button>
            </div>
          ))}
        </div>
        {(selected || notice) && (
          <p className="net-muted" role="status">
            {selected ? `Selected ${portLabel(selected)}. Choose a second open port.` : notice}
          </p>
        )}
        <p className="net-muted">
          VH-109 AUX ports are modeled with passive PoE disabled. Verify physical power and data wiring
          against Vivid Hosting’s radio documentation.
        </p>
      </div>
    </section>
  )
}

function Diagnostics({
  project,
  onRecord,
}: {
  project: NetworkState
  onRecord: (result: Evidence) => void
}) {
  const [tool, setTool] = useState<Probe['kind']>('ping')
  const [from, setFrom] = useState<HostId>('laptop')
  const [to, setTo] = useState<HostId>('controller')
  const [device, setDevice] = useState<DeviceId>('vision')
  const [port, setPort] = useState<Port>('controller:Ethernet')
  const [reading, setReading] = useState<Evidence | null>(null)
  const probe: Probe =
    tool === 'ping'
      ? { kind: tool, from, to }
      : tool === 'dc'
        ? { kind: tool, device }
        : tool === 'port'
          ? { kind: tool, port }
          : { kind: tool }

  function record() {
    const result = runProbe(project, probe)
    setReading(result)
    onRecord(result)
  }

  return (
    <section className="panel net-panel">
      <header className="net-panel-title">
        <Zap size={17} aria-hidden />
        <h2>Diagnostic instruments</h2>
      </header>
      <div className="net-panel-body">
        <label className="net-field">
          <span>Instrument</span>
          <select
            aria-label="Instrument"
            value={tool}
            onChange={(event) => {
              setTool(event.target.value as Probe['kind'])
              setReading(null)
            }}
          >
            {probeOptions.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        {tool === 'ping' && (
          <div className="net-fields">
            <label className="net-field">
              <span>Source host</span>
              <select
                aria-label="Source host"
                value={from}
                onChange={(event) => setFrom(event.target.value as HostId)}
              >
                {hostIds.map((id) => (
                  <option key={id} value={id}>
                    {hardware[id].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="net-field">
              <span>Destination host</span>
              <select
                aria-label="Destination host"
                value={to}
                onChange={(event) => setTo(event.target.value as HostId)}
              >
                {hostIds.map((id) => (
                  <option key={id} value={id}>
                    {hardware[id].name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {tool === 'dc' && (
          <label className="net-field">
            <span>DC test point</span>
            <select
              aria-label="DC test point"
              value={device}
              onChange={(event) => setDevice(event.target.value as DeviceId)}
            >
              {deviceIds.map((id) => (
                <option key={id} value={id}>
                  {hardware[id].name}
                </option>
              ))}
            </select>
          </label>
        )}
        {tool === 'port' && (
          <label className="net-field">
            <span>Ethernet port to check</span>
            <select
              aria-label="Ethernet port to check"
              value={port}
              onChange={(event) => setPort(event.target.value as Port)}
            >
              {deviceIds.flatMap((id) =>
                hardware[id].ports.map((label) => {
                  const ref = `${id}:${label}` as Port
                  return (
                    <option key={ref} value={ref}>
                      {portLabel(ref)}
                    </option>
                  )
                }),
              )}
            </select>
          </label>
        )}
        <button className="btn primary" onClick={record} disabled={tool === 'ping' && from === to}>
          Run and record test
        </button>
        <p
          className={reading ? `net-reading ${reading.ok ? 'net-good' : 'net-bad'}` : 'net-muted'}
          aria-live="polite"
        >
          {reading?.summary ?? 'Measurements are computed locally from the current topology.'}
        </p>
      </div>
    </section>
  )
}

function NetworkWorkspace({ caseId }: { caseId: CaseId | 'free' }) {
  const [project, setProject] = useState(() => caseNetwork(caseId))
  const [readings, setReadings] = useState<Tested[]>([])
  const [diagnosis, setDiagnosis] = useState<CaseId | ''>('')
  const [report, setReport] = useState<ReturnType<typeof gradeNetworkCase> | null>(null)
  const attempts = useAttempts()
  const challenge = caseId === 'free' ? null : networkCases[caseId]

  function update(edit: NetworkEdit) {
    setProject(edit)
    setReport(null)
  }

  function record(result: Evidence) {
    const verification = networkRestored(project)
    setReadings((current) => {
      const duplicate = current.some(
        (item) =>
          JSON.stringify(item.probe) === JSON.stringify(result.probe) &&
          item.code === result.code &&
          item.verification === verification,
      )
      return duplicate ? current : [...current, { ...result, verification }]
    })
  }

  function grade() {
    if (caseId === 'free') return
    const result = gradeNetworkCase(
      caseId,
      project,
      diagnosis,
      readings.filter((item) => !item.verification),
      readings.filter((item) => item.verification),
    )
    const question = `network-case-${caseId}`
    recordAttempt({
      lesson: 'robot-network',
      assessment: 'network-lab',
      question,
      passed: result.passed,
      date: new Date().toISOString(),
      mode: 'lab',
      firstTry: !attempts.some((attempt) => attempt.question === question),
    })
    setReport(result)
  }

  return (
    <div className="net-workspace">
      {challenge && (
        <section className="panel net-brief">
          <div className="eyebrow">Fault brief</div>
          <h2>{challenge.title}</h2>
          <p>{challenge.symptom}</p>
        </section>
      )}
      <Topology project={project} update={update} />
      <div className="net-split">
        <Diagnostics project={project} onRecord={record} />
        <section className="panel net-panel">
          <header className="net-panel-title">
            <Network size={17} aria-hidden />
            <h2>Host configuration</h2>
          </header>
          <div className="net-panel-body">
            <p className="net-muted">
              Assigned example addresses on a single /24. The unmanaged switch forwards frames without a
              host address.
            </p>
            <div className="net-fields">
              {hostIds.map((id) => (
                <label className="net-field" key={id}>
                  <span>{hardware[id].name} IPv4</span>
                  <input
                    aria-label={`${hardware[id].name} IPv4`}
                    value={project.ip[id]}
                    maxLength={15}
                    onChange={(event) => {
                      const ip = event.target.value
                      update((current) => ({ ...current, ip: { ...current.ip, [id]: ip } }))
                    }}
                  />
                </label>
              ))}
            </div>
            <label className="net-field">
              <span>PhotonVision robot server IPv4</span>
              <input
                aria-label="PhotonVision robot server IPv4"
                maxLength={15}
                value={project.visionTarget}
                onChange={(event) => {
                  const visionTarget = event.target.value
                  update((current) => ({ ...current, visionTarget }))
                }}
              />
            </label>
          </div>
        </section>
      </div>
      <section className="panel net-panel">
        <header className="net-panel-title">
          <ClipboardCheck size={17} aria-hidden />
          <h2>{challenge ? 'Diagnostic report' : 'Recorded tests'}</h2>
        </header>
        <div className="net-panel-body">
          {readings.length ? (
            <ol className="net-evidence">
              {readings.map((reading, index) => (
                <li key={index}>
                  <span>{reading.verification ? 'Healthy circuit' : 'Fault present'}</span>
                  {reading.summary}
                </li>
              ))}
            </ol>
          ) : (
            <p className="net-muted">No measurements recorded yet.</p>
          )}
          {challenge && (
            <>
              <p className="net-muted">
                Capture evidence before changing wiring or settings. After repair, record laptop
                reachability to Systemcore and a successful vision data test.
              </p>
              <label className="net-field">
                <span>Diagnosed cause</span>
                <select
                  aria-label="Diagnosed cause"
                  value={diagnosis}
                  onChange={(event) => {
                    setDiagnosis(event.target.value as CaseId | '')
                    setReport(null)
                  }}
                >
                  <option value="">Choose the cause</option>
                  {caseIds.map((id) => (
                    <option key={id} value={id}>
                      {networkCases[id].cause}
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn primary" disabled={!diagnosis} onClick={grade}>
                Submit diagnosis and repair
              </button>
            </>
          )}
          {report && (
            <div className={`net-feedback ${report.passed ? 'net-good' : 'net-bad'}`} aria-live="polite">
              <h3>{report.passed ? 'Network repair verified' : 'Diagnosis needs review'}</h3>
              <ul>
                <li>{report.diagnosed ? 'Cause correctly identified' : 'Reconsider the root cause'}</li>
                <li>
                  {report.evidence
                    ? 'Relevant fault evidence recorded'
                    : 'Record tests that isolate the original fault'}
                </li>
                <li>
                  {report.restored
                    ? 'All reference endpoints reachable and vision data restored'
                    : 'Restore laptop reachability to radio, Systemcore, and vision and recheck vision data'}
                </li>
                <li>
                  {report.verified
                    ? 'Both repair checks recorded'
                    : 'Record successful Systemcore reachability and vision data tests after repair'}
                </li>
              </ul>
              <p>{challenge?.explanation}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default function NetworkLab() {
  const [caseId, setCaseId] = useState<CaseId | 'free'>('free')
  const [revision, setRevision] = useState(0)

  return (
    <section className="page net-page">
      <Link className="net-back" to="/simulators">
        <ArrowLeft size={15} aria-hidden /> Simulator directory
      </Link>
      <header className="net-hero">
        <div className="eyebrow">Diagnostics workspace</div>
        <h1>Ethernet and vision diagnostics</h1>
        <p>
          Trace DC availability, wired links, IPv4 reachability, and vision data from the robot network.
        </p>
      </header>
      <div className="panel net-toolbar">
        <label className="net-field">
          <span>Bench or fault case</span>
          <select
            aria-label="Bench or fault case"
            value={caseId}
            onChange={(event) => setCaseId(event.target.value as CaseId | 'free')}
          >
            <option value="free">Reference network</option>
            {caseIds.map((id) => (
              <option key={id} value={id}>
                {networkCases[id].title}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={() => setRevision((value) => value + 1)}>
          <RotateCcw size={15} aria-hidden /> Reset network
        </button>
      </div>
      <NetworkWorkspace caseId={caseId} key={`${caseId}-${revision}`} />
      <footer className="net-sources">
        <p className="net-muted">
          Offline wired-network model. Wi‑Fi, field services, PoE delivery, DHCP negotiation, and vendor
          telemetry are outside this scope. Supply readings are example virtual rails.
        </p>
        <a
          href="https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/ip-configurations.html"
          target="_blank"
          rel="noreferrer"
        >
          WPILib IP configurations ↗
        </a>
        <a
          href="https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/systemcore-network-troubleshooting.html"
          target="_blank"
          rel="noreferrer"
        >
          Systemcore network troubleshooting ↗
        </a>
        <a
          href="https://frc-radio.vivid-hosting.net/overview/wiring-your-radio"
          target="_blank"
          rel="noreferrer"
        >
          VH-109 Ethernet and power ↗
        </a>
        <a
          href="https://docs.photonvision.org/en/latest/docs/quick-start/networking.html"
          target="_blank"
          rel="noreferrer"
        >
          PhotonVision networking ↗
        </a>
      </footer>
    </section>
  )
}
