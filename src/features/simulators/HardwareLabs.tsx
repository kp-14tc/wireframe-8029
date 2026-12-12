import { useState } from 'react'
import { Cable, Cpu, Gauge, Play, RotateCcw, Save } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router'
import { readStored, recordAttempt, useAttempts, writeStored } from '../../app/storage'
import { hardwareSources } from '../../hardware/profiles'
import { fixed } from './benchModel'
import { NumericField } from './WorkbenchPanels'

import {
  bound,
  loadMotorConfig,
  motorPoint,
  motors,
  feedbackDuty,
  wrapDegrees,
  stepSeconds,
} from './motorModel'
import type { Control, MotorChoice, MotorConfig } from './motorModel'
import { ContactDiagram, HarnessIdentification, workmanship } from './HarnessInspection'

export function MotorLab() {
  const [config, setConfig] = useState(() => loadMotorConfig(readStored('motor-config', null)))
  const [voltage, setVoltage] = useState(12)
  const [load, setLoad] = useState(0.3)
  const [mode, setMode] = useState<Control>('duty')
  const [target, setTarget] = useState(25)
  const [steps, setSteps] = useState(0)
  const [position, setPosition] = useState(0)
  const [speed, setSpeed] = useState(0)
  const [temperature, setTemperature] = useState(22)
  const [notice, setNotice] = useState('')
  const motor = motors[config.motor] ?? motors.neo
  const reportedPosition = position * (config.reverseSensor ? -1 : 1)
  const sensor =
    config.sensor === 'absolute' ? wrapDegrees(reportedPosition + config.offset) : reportedPosition
  const sensorSpeed = speed * (config.reverseSensor ? -1 : 1)
  const positionError = config.sensor === 'absolute' ? wrapDegrees(target - sensor) : target - sensor
  const desiredRpm =
    mode === 'position'
      ? (positionError * 0.6) / (6 * stepSeconds)
      : target + (target - sensorSpeed) * 0.25
  const requested = mode === 'duty' ? target / 100 : feedbackDuty(motor, desiredRpm, voltage, load)
  const point = motorPoint(
    motor,
    voltage,
    bound(requested, -1, 1) * (config.invert ? -1 : 1),
    load,
    config.limit,
  )
  const curve = Array.from({ length: 15 }, (_, index) => {
    const rpm = Math.round((motor.rpm * index) / 14)
    const available = 1 - rpm / motor.rpm
    return {
      rpm,
      torque: motor.stallNm * available,
      current: motor.noLoadA + (motor.stallA - motor.noLoadA) * available,
    }
  })
  const edit = (changes: Partial<MotorConfig>) => {
    setConfig((current) => ({ ...current, ...changes }))
    setNotice('')
  }

  function step() {
    const updatedSpeed =
      mode === 'duty' && requested === 0
        ? speed * (config.neutral === 'brake' ? 0.15 : 0.7)
        : point.speed
    setSteps((current) => current + 1)
    setSpeed(updatedSpeed)
    setPosition((current) => current + updatedSpeed * 6 * stepSeconds)
    setTemperature((current) => current + ((point.heat - 0.65 * (current - 22)) * 0.05) / 65)
  }

  return (
    <div className="sim-analysis-grid">
      <section className="panel sim-panel">
        <div className="sim-panel-heading">
          <Gauge size={17} aria-hidden />
          <h2>Motor and feedback settings</h2>
        </div>
        <div className="sim-panel-content">
          <label className="sim-field">
            <span>Motor and controller</span>
            <select
              value={config.motor}
              aria-label="Motor and controller"
              onChange={(event) => {
                const next = event.target.value as MotorChoice
                if (mode === 'velocity')
                  setTarget((current) => bound(current, -motors[next].rpm, motors[next].rpm))
                edit({ motor: next })
              }}
            >
              {Object.entries(motors).map(([id, item]) => (
                <option key={id} value={id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <div className="sim-form-grid">
            <NumericField
              label="Supply voltage (V)"
              value={voltage}
              min={0}
              max={12}
              step={0.1}
              onChange={setVoltage}
            />
            <NumericField
              label="Mechanical load (N·m)"
              value={load}
              min={0}
              max={12}
              step={0.05}
              onChange={setLoad}
            />
            <NumericField
              label="Modeled winding current limit (A)"
              value={config.limit}
              min={0}
              max={350}
              onChange={(limit) => edit({ limit })}
            />
            <label className="sim-field">
              <span>Neutral mode</span>
              <select
                value={config.neutral}
                onChange={(event) => edit({ neutral: event.target.value as MotorConfig['neutral'] })}
              >
                <option value="coast">Coast</option>
                <option value="brake">Brake</option>
              </select>
            </label>
            <label className="sim-field">
              <span>Encoder reference</span>
              <select
                value={config.sensor}
                onChange={(event) => edit({ sensor: event.target.value as MotorConfig['sensor'] })}
              >
                <option value="relative">Relative encoder</option>
                <option value="absolute">Absolute encoder</option>
              </select>
            </label>
            {config.sensor === 'absolute' && (
              <NumericField
                label="Absolute offset (°)"
                value={config.offset}
                min={-180}
                max={180}
                onChange={(offset) => edit({ offset })}
              />
            )}
          </div>
          <label className="sim-check">
            <input
              type="checkbox"
              checked={config.invert}
              onChange={(event) => edit({ invert: event.target.checked })}
            />{' '}
            Invert motor output
          </label>
          <label className="sim-check">
            <input
              type="checkbox"
              checked={config.reverseSensor}
              onChange={(event) => edit({ reverseSensor: event.target.checked })}
            />{' '}
            Reverse encoder direction
          </label>
          <div className="sim-form-grid">
            <label className="sim-field">
              <span>Control mode</span>
              <select
                value={mode}
                onChange={(event) => {
                  setMode(event.target.value as Control)
                  setTarget(0)
                }}
              >
                <option value="duty">Duty cycle</option>
                <option value="velocity">Velocity feedback</option>
                <option value="position">Position feedback</option>
              </select>
            </label>
            <NumericField
              key={mode}
              label={
                mode === 'duty'
                  ? 'Duty command (%)'
                  : mode === 'velocity'
                    ? 'Velocity reference (rpm)'
                    : 'Position reference (°)'
              }
              value={target}
              min={mode === 'duty' ? -100 : mode === 'position' ? -360 : -motor.rpm}
              max={mode === 'duty' ? 100 : mode === 'position' ? 360 : motor.rpm}
              onChange={setTarget}
            />
          </div>
          <div className="sim-chart-controls">
            <button className="btn primary" onClick={step}>
              <Play size={15} aria-hidden /> Step 50 ms
            </button>
            <button
              className="btn"
              onClick={() => {
                setSteps(0)
                setSpeed(0)
                setPosition(0)
                setTemperature(22)
              }}
            >
              <RotateCcw size={15} aria-hidden /> Reset motion
            </button>
            <button
              className="btn"
              onClick={() => {
                writeStored('motor-config', config)
                setNotice('Training settings saved in this browser.')
              }}
            >
              <Save size={15} aria-hidden /> Persist configuration
            </button>
          </div>
          <p className="sim-muted">
            Settings update the estimated operating point immediately. Each step advances the encoder and
            temperature by 50 ms.
          </p>
          {notice && <small role="status">{notice}</small>}
          <p className="sim-muted">
            CAN discovery and device numbers use the shared bench. Verify image, vendor library, and
            device firmware together before configuring real hardware.
          </p>
          <Link className="sim-source" to="/simulators/can">
            Open CAN discovery →
          </Link>
        </div>
      </section>
      <section className="panel sim-panel">
        <div className="sim-panel-heading">
          <Cpu size={17} aria-hidden />
          <h2>Operating point</h2>
        </div>
        <div className="sim-panel-content">
          <div className="sim-readout-grid">
            <div>
              <span>Estimated shaft speed</span>
              <strong data-testid="shaft-speed">{fixed(point.speed, 0)} rpm</strong>
            </div>
            <div>
              <span>Shaft torque</span>
              <strong>{fixed(point.torque)} N·m</strong>
            </div>
            <div>
              <span>Winding-current estimate</span>
              <strong>{fixed(point.current)} A</strong>
            </div>
            <div>
              <span>Battery-side current</span>
              <strong>{fixed(point.supply)} A</strong>
            </div>
            <div>
              <span>Electrical input</span>
              <strong>{fixed(point.supply * voltage, 1)} W</strong>
            </div>
            <div>
              <span>Mechanical output</span>
              <strong>{fixed(((Math.abs(point.speed) * Math.PI) / 30) * point.torque, 1)} W</strong>
            </div>
            <div>
              <span>Encoder speed at {steps * 50} ms</span>
              <strong data-testid="encoder-speed">{fixed(sensorSpeed, 0)} rpm</strong>
            </div>
            <div>
              <span>Encoder angle</span>
              <strong>{fixed(sensor, 1)}°</strong>
            </div>
            <div>
              <span>Thermal estimate</span>
              <strong>{fixed(temperature, 2)} °C</strong>
            </div>
          </div>
          {point.stalled && (
            <p className="sim-error" role="status">
              Insufficient modeled torque to overcome mechanical load. The motor stalls.
            </p>
          )}
          <div className="sim-chart">
            <ResponsiveContainer>
              <LineChart
                data={curve}
                margin={{ top: 10, bottom: 8, left: 0, right: 10 }}
                aria-label="12 volt speed, torque and current reference curves"
              >
                <CartesianGrid stroke="#324046" strokeDasharray="4 5" />
                <XAxis dataKey="rpm" unit=" rpm" tick={{ fill: '#a1afb6', fontSize: 11 }} />
                <YAxis yAxisId="torque" unit=" N·m" tick={{ fill: '#a1afb6', fontSize: 11 }} />
                <YAxis
                  yAxisId="current"
                  unit=" A"
                  orientation="right"
                  tick={{ fill: '#a1afb6', fontSize: 11 }}
                />
                <Tooltip contentStyle={{ backgroundColor: '#141b1e', border: '1px solid #3f4e55' }} />
                <Line
                  yAxisId="torque"
                  type="linear"
                  dataKey="torque"
                  name="Torque (N·m)"
                  stroke="#64dfff"
                  dot={false}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="current"
                  type="linear"
                  dataKey="current"
                  name="Winding current (A)"
                  stroke="#f3cb79"
                  dot={false}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="sim-muted">
            Dashed winding current and solid torque at nominal 12 V. The training model uses linear motor
            parameters and illustrative neutral, feedback, and thermal dynamics. Vendor limit algorithms
            and real temperature limits are outside this model.
          </p>
          <a className="sim-source" href={motor.source} target="_blank" rel="noreferrer">
            Manufacturer motor data ↗
          </a>
          {(config.motor === 'neo11' || config.motor === 'neo550') && (
            <a
              className="sim-source"
              href="https://docs.revrobotics.com/brushless/spark-max/gs/wiring"
              target="_blank"
              rel="noreferrer"
            >
              REV SPARK MAX motor and sensor compatibility ↗
            </a>
          )}
        </div>
      </section>
    </div>
  )
}

const smartSource =
  'https://docs.wpilib.org/en/latest/docs/hardware/sensors/digital-inputs-hardware.html'

const defaultPort = {
  mode: 'digital',
  device: 'switch',
  bias: 'up',
  connected: true,
  closed: false,
  signal: 1.65,
  width: 1500,
}
type SmartPort = typeof defaultPort

export function SmartIOLab() {
  const [port, setPort] = useState(0)
  const [ports, setPorts] = useState<Record<number, SmartPort>>({})
  const { mode, device, bias, connected, closed, signal, width } = ports[port] ?? defaultPort
  function edit(change: Partial<SmartPort>) {
    setPorts((current) => ({ ...current, [port]: { ...(current[port] ?? defaultPort), ...change } }))
  }
  const switchValue = closed && connected ? 0 : bias === 'up' ? 3.3 : 0
  const signalV = device === 'switch' || !connected ? switchValue : device === 'analog' ? signal : null
  let output = ''
  let fault = false
  if (device === 'legacy' && connected) {
    output =
      'This virtual legacy sensor needs 5 V supply and is unsupported directly on this 3.3 V rail.'
    fault = true
  } else if (!connected)
    output =
      mode === 'digital'
        ? `Signal lead open. The pull-${bias} holds the input ${bias === 'up' ? 'high at 3.3 V' : 'low at 0 V'}.`
        : 'The input has no valid sensor signal.'
  else if (mode === 'pwm' && device === 'pulse')
    output = `Pulse width ${width} µs · ${fixed(width / 200, 2)}% of a 20 ms training period.`
  else if (mode === 'digital' && (device === 'switch' || device === 'analog'))
    output =
      (signalV ?? 0) > 2.0
        ? 'Digital high'
        : (signalV ?? 0) < 0.8
          ? 'Digital low'
          : 'Signal lies between the documented digital thresholds.'
  else if (mode === 'analog' && (device === 'switch' || device === 'analog'))
    output = `${Math.round(((signalV ?? 0) / 3.3) * 4095)} of 4095 counts (idealized 12-bit conversion)`
  else {
    output = 'The selected input mode does not decode this type of signal.'
    fault = true
  }

  return (
    <div className="sim-analysis-grid">
      <section className="panel sim-panel">
        <div className="sim-panel-heading">
          <Cpu size={17} aria-hidden />
          <h2>Smart I/O input</h2>
        </div>
        <div className="sim-panel-content">
          <div className="sim-meter-modes" role="group" aria-label="Smart I/O port">
            {Array.from({ length: 6 }, (_, index) => (
              <button
                className="btn"
                key={index}
                aria-pressed={port === index}
                onClick={() => setPort(index)}
              >
                {index}
              </button>
            ))}
          </div>
          <div className="sim-form-grid">
            <label className="sim-field">
              <span>Input mode</span>
              <select value={mode} onChange={(event) => edit({ mode: event.target.value })}>
                <option value="digital">Digital input</option>
                <option value="analog">Analog input</option>
                <option value="pwm">PWM pulse input</option>
              </select>
            </label>
            <label className="sim-field">
              <span>Virtual sensor</span>
              <select value={device} onChange={(event) => edit({ device: event.target.value })}>
                <option value="switch">Switch to ground</option>
                <option value="analog">3.3 V potentiometer</option>
                <option value="pulse">3.3 V pulse generator</option>
                <option value="legacy">5 V legacy active sensor</option>
              </select>
            </label>
            <label className="sim-field">
              <span>Virtual digital bias</span>
              <select value={bias} onChange={(event) => edit({ bias: event.target.value })}>
                <option value="up">Pull-up</option>
                <option value="down">Pull-down</option>
              </select>
            </label>
          </div>
          <label className="sim-check">
            <input
              type="checkbox"
              checked={connected}
              onChange={(event) => edit({ connected: event.target.checked })}
            />{' '}
            Signal lead connected
          </label>
          {device === 'switch' && (
            <label className="sim-check">
              <input
                type="checkbox"
                checked={closed}
                onChange={(event) => edit({ closed: event.target.checked })}
              />{' '}
              Switch pressed
            </label>
          )}
          {device === 'analog' && (
            <label className="sim-field">
              <span>Potentiometer signal · {fixed(signal, 2)} V</span>
              <input
                type="range"
                min={0}
                max={3.3}
                step={0.01}
                value={signal}
                onChange={(event) => edit({ signal: Number(event.target.value) })}
              />
            </label>
          )}
          {device === 'pulse' && (
            <NumericField
              label="Pulse width (µs)"
              value={width}
              min={100}
              max={20000}
              step={10}
              onChange={(value) => edit({ width: value })}
            />
          )}
          <p className="sim-muted">
            The digital decisions use the 0.8 V and 2.0 V thresholds in WPILib’s example as illustrative
            values. WPILib describes pull-down and FIRST’s hardware update specifies pull-up in digital
            mode. Confirm thresholds and bias for your unit revision.
          </p>
          <a className="sim-source" href={smartSource} target="_blank" rel="noreferrer">
            WPILib digital inputs ↗
          </a>
          <a className="sim-source" href={hardwareSources.connectors} target="_blank" rel="noreferrer">
            FIRST hardware revision notes ↗
          </a>
        </div>
      </section>
      <section className="panel sim-panel">
        <div className="sim-panel-heading">
          <Cable size={17} aria-hidden />
          <h2>Port {port} test points</h2>
        </div>
        <div className="sim-panel-content">
          <div className="sim-pin-diagram" aria-label="Smart I/O connector cavity schedule">
            <div>
              <span>1 · Black</span>
              <strong>Ground · 0 V</strong>
            </div>
            <div>
              <span>2 · Red</span>
              <strong>Supply · 3.3 V</strong>
            </div>
            <div>
              <span>3 · White</span>
              <strong>
                {connected
                  ? device === 'pulse'
                    ? 'Signal · 0–3.3 V pulse'
                    : signalV == null
                      ? 'No valid signal'
                      : `Signal · ${fixed(signalV)} V`
                  : 'Signal lead open'}
              </strong>
            </div>
          </div>
          <p className={fault ? 'sim-error' : 'sim-muted'} role="status">
            {output}
          </p>
          <p className="sim-muted">
            The cavity schedule follows Limelight’s Smart I/O cable drawing. Identify cavity 1 using the
            molded arrow, and check the sensor’s own schedule before adapting it. I²C uses dedicated
            ports.
          </p>
          <a className="sim-source" href={hardwareSources.systemcore} target="_blank" rel="noreferrer">
            Systemcore reference ↗
          </a>
          <a
            className="sim-source"
            href={`${hardwareSources.systemcoreCables}#page=18`}
            target="_blank"
            rel="noreferrer"
          >
            Limelight Smart I/O cable drawing ↗
          </a>
        </div>
      </section>
    </div>
  )
}

const pins = ['Ground', '3.3 V', 'Signal'] as const
const target = ['Ground', 'Signal', '3.3 V'] as const
const housing = {
  appropriate: '3-position SL receptacle · 50579403',
  wrong: '4-position SL receptacle',
  reverse: '3-position SL plug',
}
export function HarnessLab() {
  const [routes, setRoutes] = useState(['', '', ''])
  const [gauge, setGauge] = useState(22)
  const [housingChoice, setHousingChoice] = useState<keyof typeof housing>('appropriate')
  const [contact, setContact] = useState('female')
  const [condition, setCondition] = useState<(typeof workmanship)[number]>('Seated')
  const [view, setView] = useState('mating')
  const [diagramView, setDiagramView] = useState<'section' | 'face'>('section')
  const [assessment, setAssessment] = useState(false)
  const [issues, setIssues] = useState<string[] | null>(null)
  const previousAttempts = useAttempts()
  const selectors = view === 'mating' ? pins : [...pins].reverse()
  function check() {
    const problems = []
    if (housingChoice !== 'appropriate')
      problems.push('Use the three-position SL receptacle called out by the exercise drawing.')
    if (contact !== 'female')
      problems.push('The selected receptacle housing uses female crimp contacts.')
    if (gauge !== 22)
      problems.push(
        'Use the 22 AWG wire specified in the Smart I/O cable drawing. The contact itself is rated for 22 to 24 AWG.',
      )
    if (condition !== 'Seated')
      problems.push(`Correct the selected workmanship defect: ${condition.toLowerCase()}.`)
    for (let index = 0; index < pins.length; index++) {
      if (routes[index] !== pins[index])
        problems.push(`${pins[index]} must reach the receiver’s same signal role.`)
    }
    setIssues(problems)
    if (assessment) {
      recordAttempt({
        lesson: 'harness-inspection',
        mode: 'lab',
        date: new Date().toISOString(),
        passed: problems.length === 0,
        assessment: 'harness',
        question: 'harness-map',
        firstTry: !previousAttempts.some((attempt) => attempt.question === 'harness-map'),
      })
    }
  }
  return (
    <div className="sim-analysis-grid">
      <section className="panel sim-panel">
        <div className="sim-panel-heading">
          <Cable size={17} aria-hidden />
          <h2>Build a sensor adapter</h2>
        </div>
        <div className="sim-panel-content">
          <p className="sim-muted">
            Adapt the documented Smart I/O receptacle to a virtual sensor with a different signal order.
            The receiver’s cavity schedule is part of the exercise.
          </p>
          <div className="sim-chart-controls">
            <button
              className="btn"
              onClick={() => setView((value) => (value === 'mating' ? 'wire' : 'mating'))}
            >
              Switch to {view === 'mating' ? 'wire-side' : 'mating-face'} view
            </button>
            <label className="sim-check">
              <input
                type="checkbox"
                checked={assessment}
                onChange={(event) => {
                  setAssessment(event.target.checked)
                  setIssues(null)
                }}
              />{' '}
              Independent check
            </label>
          </div>
          <div className="sim-pin-diagram" aria-label={`Training connector ${view} view`}>
            {selectors.map((pin) => (
              <div key={pin}>
                <span>
                  {pins.indexOf(pin) + 1}
                  {pin === 'Ground' ? ' ◀' : ''}
                </span>
                <strong>{pin}</strong>
              </div>
            ))}
          </div>
          <div className="sim-form-grid">
            <label className="sim-field">
              <span>Source housing</span>
              <select
                value={housingChoice}
                onChange={(event) => {
                  setHousingChoice(event.target.value as keyof typeof housing)
                  setIssues(null)
                }}
              >
                {Object.entries(housing).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="sim-field">
              <span>Contact</span>
              <select
                value={contact}
                onChange={(event) => {
                  setContact(event.target.value)
                  setIssues(null)
                }}
              >
                <option value="female">SL female, 16-02-0103</option>
                <option value="male">SL male</option>
                <option value="unrelated">Unrelated contact</option>
              </select>
            </label>
            <NumericField
              label="Wire gauge (AWG)"
              min={14}
              max={30}
              value={gauge}
              onChange={(value) => {
                setGauge(value)
                setIssues(null)
              }}
            />
            <label className="sim-field">
              <span>Workmanship sample</span>
              <select
                value={condition}
                onChange={(event) => {
                  setCondition(event.target.value as typeof condition)
                  setIssues(null)
                }}
              >
                {workmanship.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="sim-form-grid">
            {pins.map((pin, index) => (
              <label className="sim-field" key={pin}>
                <span>{pin} → receiver</span>
                <select
                  value={routes[index]}
                  onChange={(event) => {
                    setRoutes((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? event.target.value : item,
                      ),
                    )
                    setIssues(null)
                  }}
                >
                  <option value="">Choose receiver cavity</option>
                  {target.map((destination, number) => (
                    <option key={destination} value={destination}>
                      {number + 1} · {destination}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button className="btn primary" onClick={check}>
            Check virtual harness
          </button>
          {issues && (
            <div className={issues.length ? 'sim-error' : 'sim-success'} role="status">
              {issues.length ? (
                <ul className="sim-compact-list">
                  {issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              ) : (
                'Pin assignments, component selection, and contact seating pass this virtual check.'
              )}
            </div>
          )}
        </div>
      </section>
      <section className="panel sim-panel">
        <div className="sim-panel-heading">
          <Gauge size={17} aria-hidden />
          <h2>Contact cross-section</h2>
        </div>
        <div className="sim-panel-content">
          <div className="sim-meter-modes" role="group" aria-label="Contact drawing view">
            <button
              className="btn"
              aria-pressed={diagramView === 'section'}
              onClick={() => setDiagramView('section')}
            >
              Cross-section
            </button>
            <button
              className="btn"
              aria-pressed={diagramView === 'face'}
              onClick={() => setDiagramView('face')}
            >
              Mating face
            </button>
          </div>
          <ContactDiagram condition={condition} view={diagramView} guided={!assessment} />
          <Link className="sim-source" to="/learn/harness-inspection#demonstrations">
            Watch harness demonstrations and compare samples →
          </Link>
          <HarnessIdentification />
          {!assessment && (
            <p className="sim-muted">
              The conductor wings grip strands, the insulation wings support the jacket, and the latch
              holds the contact against backing out. A visual or continuity check in this lab does not
              qualify a physical crimp.
            </p>
          )}
          <a
            className="sim-source"
            href={`${hardwareSources.systemcoreCables}#page=18`}
            target="_blank"
            rel="noreferrer"
          >
            Limelight harness drawing ↗
          </a>
          <a
            className="sim-source"
            href="https://www.molex.com/en-us/experience/first-robotics"
            target="_blank"
            rel="noreferrer"
          >
            Molex hardware and crimp guides ↗
          </a>
          <a
            className="sim-source"
            href="https://www.molex.com/en-us/products/part-detail/0016020103"
            target="_blank"
            rel="noreferrer"
          >
            Contact 16-02-0103 specifications ↗
          </a>
        </div>
      </section>
    </div>
  )
}
