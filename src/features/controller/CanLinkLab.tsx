import { useState } from 'react'
import { Activity, ExternalLink, Network } from 'lucide-react'
import { Link } from 'react-router'
import {
  applyCounterEvents,
  canLinkSources,
  counterEvents,
  differentialSample,
  errorPhase,
  estimateLink,
  initialCounters,
  linkProfiles,
} from '../../engine/can-link'
import type {
  CanCounters,
  CounterEvent,
  ErrorPhase,
  FrameFormat,
  LinkPlan,
  LinkProfileKey,
  StreamPlan,
} from '../../engine/can-link'
import './can-link.css'

const phaseLabels: Record<ErrorPhase, string> = {
  'error-active': 'Error active',
  'error-passive': 'Error passive',
  'bus-off': 'Bus off',
}
const profileKeys = Object.keys(linkProfiles) as LinkProfileKey[]
const protocol = { classic: 'Classical CAN', fd: 'CAN FD' }

function streamFixture(id: number, format: FrameFormat): StreamPlan {
  return {
    id,
    name: id === 1 ? 'Control status' : `Stream ${id}`,
    format,
    payloadBytes: format === 'classic' ? 8 : 24,
    framesPerSecond: 3000,
    switchRate: format === 'fd',
  }
}

function benchFixture(useFD: boolean): LinkPlan {
  return {
    profile: useFD ? 'genericFD' : 'systemcore',
    dataRateMbps: useFD ? 5 : 1,
    classicOnlyPeer: false,
    streams: [streamFixture(1, useFD ? 'fd' : 'classic')],
  }
}

interface LogEntry {
  action: string
  before: CanCounters
  after: CanCounters
}

function LinkBench({ name, useFD }: { name: string; useFD: boolean }) {
  const [plan, setPlan] = useState(() => benchFixture(useFD))
  const [counters, setCounters] = useState(initialCounters)
  const [event, setEvent] = useState<CounterEvent>('tx-bit')
  const [count, setCount] = useState(1)
  const [log, setLog] = useState<LogEntry[]>([])
  const [nextId, setNextId] = useState(2)
  const estimates = estimateLink(plan)
  const profile = linkProfiles[plan.profile]
  const phase = errorPhase(counters)
  const caution = Math.max(counters.rec, counters.tec) >= 96
  const countValid = Number.isInteger(count) && count >= 1 && count <= 256

  function changeProfile(key: LinkProfileKey) {
    const rates: readonly number[] = linkProfiles[key].dataRatesMbps
    setPlan({
      ...plan,
      profile: key,
      dataRateMbps: rates.includes(plan.dataRateMbps) ? plan.dataRateMbps : (rates.at(-1) ?? 1),
    })
  }

  function changeStream(id: number, change: Partial<StreamPlan>) {
    setPlan({
      ...plan,
      streams: plan.streams.map((stream) => (stream.id === id ? { ...stream, ...change } : stream)),
    })
  }

  function addStream() {
    setPlan({ ...plan, streams: [...plan.streams, streamFixture(nextId, profile.formats[0])] })
    setNextId(nextId + 1)
  }

  function applyEvent() {
    const next = applyCounterEvents(counters, event, count)
    setCounters(next)
    setLog([
      ...log.slice(-11),
      { action: `${counterEvents[event]} × ${count}`, before: counters, after: next },
    ])
  }

  return (
    <section className="panel can-link-card" aria-label={`CAN bus ${name}`}>
      <div className="can-link-card-head">
        <h2>
          <Network size={17} /> Bus {name}
        </h2>
        <div className="can-link-demand">
          <strong>{(estimates.demand * 100).toFixed(1)}%</strong>
          <span>{estimates.complete ? 'Estimated demand' : 'Valid streams only'}</span>
        </div>
      </div>
      <div className="can-link-meter" aria-hidden="true">
        <i
          className={estimates.overloaded ? 'is-overloaded' : ''}
          style={{ width: `${Math.min(100, estimates.demand * 100)}%` }}
        />
      </div>
      {estimates.overloaded && (
        <p className="can-link-warning" role="status">
          Requested frames exceed the estimated time available on this bus.
        </p>
      )}
      <div className="can-link-fields">
        <label>
          <span>Interface profile</span>
          <select
            value={plan.profile}
            onChange={(event) => changeProfile(event.target.value as LinkProfileKey)}
          >
            {profileKeys.map((key) => (
              <option key={key} value={key}>
                {linkProfiles[key].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>FD data rate (Mbit/s)</span>
          <select
            value={plan.dataRateMbps}
            disabled={profile.dataRatesMbps.length === 1}
            onChange={(event) => setPlan({ ...plan, dataRateMbps: Number(event.target.value) })}
          >
            {profile.dataRatesMbps.map((rate) => (
              <option key={rate} value={rate}>
                {rate}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="can-link-muted">{profile.evidence} Arbitration uses 1 Mbit/s in this exercise.</p>
      <label className="can-link-toggle">
        <input
          type="checkbox"
          checked={plan.classicOnlyPeer}
          onChange={(event) => setPlan({ ...plan, classicOnlyPeer: event.target.checked })}
        />{' '}
        Active Classical-only peer
      </label>
      <div className="can-link-streams">
        {plan.streams.map((stream, index) => {
          const result = estimates.streams[index]
          return (
            <fieldset className="can-link-stream" key={stream.id}>
              <legend>Stream {index + 1}</legend>
              <div className="can-link-fields">
                <label>
                  <span>Stream name</span>
                  <input
                    type="text"
                    value={stream.name}
                    maxLength={48}
                    onChange={(event) => changeStream(stream.id, { name: event.target.value })}
                  />
                </label>
                <label>
                  <span>Frame format</span>
                  <select
                    value={stream.format}
                    onChange={(event) => {
                      const format = event.target.value as FrameFormat
                      changeStream(stream.id, {
                        format,
                        switchRate: format === 'fd' && stream.switchRate,
                      })
                    }}
                  >
                    <option value="classic">Classical CAN</option>
                    <option value="fd">CAN FD</option>
                  </select>
                </label>
                <label>
                  <span>Payload (bytes)</span>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    step={1}
                    value={stream.payloadBytes}
                    onChange={(event) =>
                      changeStream(stream.id, { payloadBytes: Number(event.target.value) })
                    }
                  />
                </label>
                <label>
                  <span>Frames per second</span>
                  <input
                    type="number"
                    min={0}
                    max={20000}
                    value={stream.framesPerSecond}
                    onChange={(event) =>
                      changeStream(stream.id, { framesPerSecond: Number(event.target.value) })
                    }
                  />
                </label>
              </div>
              <div className="can-link-stream-end">
                <label className="can-link-toggle">
                  <input
                    type="checkbox"
                    checked={stream.switchRate}
                    disabled={stream.format === 'classic'}
                    onChange={(event) => changeStream(stream.id, { switchRate: event.target.checked })}
                  />{' '}
                  Switch FD data rate
                </label>
                <button
                  className="btn"
                  type="button"
                  onClick={() =>
                    setPlan({ ...plan, streams: plan.streams.filter((item) => item.id !== stream.id) })
                  }
                  aria-label={`Remove stream ${index + 1}`}
                >
                  Remove
                </button>
              </div>
              {result.issues.length ? (
                <ul className="can-link-issues" aria-label="Planning issues">
                  {result.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              ) : (
                result.frame &&
                result.demand !== null && (
                  <p className="can-link-frame">
                    {result.frame.bytesOnWire} B on wire · {result.frame.microseconds.toFixed(1)} μs per
                    frame · {(result.demand * 100).toFixed(1)}%
                  </p>
                )
              )}
            </fieldset>
          )
        })}
        <button className="btn" type="button" disabled={plan.streams.length >= 8} onClick={addStream}>
          Add stream
        </button>
      </div>
      <div className="can-link-errors">
        <h3>
          <Activity size={16} /> Node fault counters
        </h3>
        <dl className="can-link-readings">
          <div>
            <dt>TEC</dt>
            <dd>{counters.tec}</dd>
          </div>
          <div>
            <dt>REC</dt>
            <dd>{counters.rec}</dd>
          </div>
          <div>
            <dt>State</dt>
            <dd aria-live="polite">{phaseLabels[phase]}</dd>
          </div>
        </dl>
        {caution && (
          <p className="can-link-warning">
            {phase === 'bus-off'
              ? `Bus-off recovery: ${counters.idleGroups}/128 observed groups`
              : 'A counter has reached the warning threshold of 96.'}
          </p>
        )}
        <div className="can-link-fields">
          <label>
            <span>Fault or recovery event</span>
            <select value={event} onChange={(input) => setEvent(input.target.value as CounterEvent)}>
              {(Object.keys(counterEvents) as CounterEvent[]).map((id) => (
                <option key={id} value={id}>
                  {counterEvents[id]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Occurrences</span>
            <input
              type="number"
              min={1}
              max={256}
              step={1}
              value={count}
              onChange={(input) => setCount(Number(input.target.value))}
            />
          </label>
        </div>
        <div className="can-link-stream-end">
          <button className="btn primary" type="button" disabled={!countValid} onClick={applyEvent}>
            Apply events
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setCounters(initialCounters)
              setLog([])
            }}
          >
            Restart exercise
          </button>
        </div>
        {log.length > 0 && (
          <ol className="can-link-event-log" aria-label={`Bus ${name} event log`}>
            {log.map(({ action, before, after }, index) => (
              <li key={index}>
                <span>{action}</span>
                <small>
                  TEC {before.tec} → {after.tec} · REC {before.rec} → {after.rec} ·{' '}
                  {phaseLabels[errorPhase(after)]}
                </small>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

function DifferentialPlot() {
  const [offset, setOffset] = useState(0)
  const recessive = differentialSample(false, offset)
  const dominant = differentialSample(true, offset)
  const y = (voltage: number) => 156 - voltage * 28
  const path = (key: 'high' | 'low') =>
    `M58 ${y(recessive[key])} H180 V${y(dominant[key])} H332 V${y(recessive[key])} H464`
  return (
    <section className="panel can-link-card" aria-labelledby="differential-heading">
      <h2 id="differential-heading">Read the differential signal</h2>
      <p className="can-link-muted">
        Shift both conductors by the same amount and compare the CAN High minus CAN Low reading.
      </p>
      <div className="can-link-diff-layout">
        <svg
          className="can-link-scope"
          viewBox="0 0 500 205"
          role="img"
          aria-labelledby="scope-title scope-desc"
        >
          <title id="scope-title">Representative CAN conductor levels</title>
          <desc id="scope-desc">
            The voltage is measured from the local reference. In the center dominant interval the
            conductor separation is two volts. In the outer recessive intervals they are at the same
            voltage.
          </desc>
          <text className="can-link-tick" x="18" y="12">
            V
          </text>
          {[0, 1, 2, 3, 4, 5].map((voltage) => (
            <g key={voltage}>
              <line className="can-link-scope-line" x1="56" x2="465" y1={y(voltage)} y2={y(voltage)} />
              <text className="can-link-tick" x="30" y={y(voltage) + 4}>
                {voltage}
              </text>
            </g>
          ))}
          <path className="can-link-trace-high" d={path('high')} />
          <path className="can-link-trace-low" d={path('low')} />
          <text className="can-link-tick" x="76" y="174">
            Recessive
          </text>
          <text className="can-link-tick" x="222" y="174">
            Dominant
          </text>
          <text className="can-link-tick" x="356" y="174">
            Recessive
          </text>
          <text className="can-link-high-label" x="152" y="195">
            CAN High —
          </text>
          <text className="can-link-low-label" x="273" y="195">
            CAN Low – –
          </text>
        </svg>
        <div className="can-link-offset">
          <label>
            <span>Shared voltage shift (V)</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.1}
              value={offset}
              onChange={(event) => setOffset(Number(event.target.value))}
            />
            <output>{offset.toFixed(1)} V</output>
          </label>
          <dl className="can-link-readings">
            <div>
              <dt>Dominant H − L</dt>
              <dd>{dominant.differential.toFixed(1)} V</dd>
            </div>
            <div>
              <dt>Recessive H − L</dt>
              <dd>{recessive.differential.toFixed(1)} V</dd>
            </div>
          </dl>
          <p className="can-link-muted">
            These are representative transceiver levels. The diagram does not model noise coupling or a
            real receiver’s allowable common-mode range.
          </p>
        </div>
      </div>
    </section>
  )
}

export default function CanLinkLab() {
  return (
    <section className="page can-link-lab">
      <header>
        <div className="eyebrow">
          <i /> CAN lab
        </div>
        <h1>CAN timing and fault counters</h1>
        <p className="subtitle">
          Plan Classical CAN and CAN FD traffic on separate wire buses. Follow what happens to one node
          as errors accumulate.
        </p>
      </header>
      <div className="panel can-link-intro">
        <p>
          Give both buses the same payload size and message rate to compare airtime. Then apply a burst
          of transmit faults on one bus and check the other bus’s counters.
        </p>
        <Link className="btn" to="/simulators/can">
          Open CAN wiring bench
        </Link>
      </div>
      <div className="can-link-layout">
        <LinkBench name="A" useFD={false} />
        <LinkBench name="B" useFD />
      </div>
      <DifferentialPlot />
      <details className="panel can-link-card can-link-references">
        <summary>Hardware profiles and model assumptions</summary>
        <div className="can-link-matrix">
          <table role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  Interface
                </th>
                <th scope="col" role="columnheader">
                  Lab formats
                </th>
                <th scope="col" role="columnheader">
                  Evidence and scope
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {profileKeys.map((key) => {
                const profile = linkProfiles[key]
                return (
                  <tr key={key} role="row">
                    <th scope="row" role="rowheader">
                      {profile.label}
                    </th>
                    <td role="cell">{profile.formats.map((format) => protocol[format]).join(', ')}</td>
                    <td role="cell">
                      {profile.evidence}{' '}
                      <a
                        target="_blank"
                        rel="noreferrer"
                        href={canLinkSources[profile.source]}
                        aria-label={`Source for ${profile.label}`}
                      >
                        <ExternalLink size={13} />
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p>
          Timing uses 29-bit data frames, an illustrative 5% dynamic stuffing allowance and payload
          padding to legal FD lengths. Arbitration and trailer stay at 1 Mbit/s. Only the selected FD
          data phase changes speed. Demand can exceed 100% because it sums requested airtime. The
          calculator omits packet scheduling, actual stuffed bit patterns, arbitration latency and
          retransmission.
        </p>
        <p>
          Counter events apply documented representative changes. The isolated missing-ACK exercise
          models the passive-transmitter exception. A successful receive above the passive threshold uses
          127 as the representative recovery value. Bus-off recovery counts 128 groups of 11 recessive
          bits in this exercise. Real controller and driver restart behavior depends on implementation
          and configuration.
        </p>
        <div className="can-link-sources">
          {(
            [
              ['Bosch CAN FD protocol', canLinkSources.protocol],
              ['Bosch framing and DLC', canLinkSources.bosch],
              ['Bosch fault thresholds', canLinkSources.faultStates],
              ['Microchip counter rules', canLinkSources.counters],
              ['Microchip recovery reference', canLinkSources.recovery],
              ['TI physical-layer illustration', canLinkSources.physical],
            ] as const
          ).map(([label, href]) => (
            <a key={href} href={href} target="_blank" rel="noreferrer">
              {label}
              <ExternalLink size={13} />
            </a>
          ))}
        </div>
      </details>
    </section>
  )
}
