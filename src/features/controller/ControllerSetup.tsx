import { useState } from 'react'
import { Cable, CircleCheck, ExternalLink, Radio, TerminalSquare } from 'lucide-react'
import { recordAttempt, useAttempts } from '../../app/storage'
import {
  alpha8Checks,
  configureController,
  gradeSetup,
  modelImageUpdate,
  observeSetup,
  setupFixture,
  setupSources,
  wirelessStationReady,
} from '../../engine/controller-setup'
import type {
  ControllerSetupState,
  SetupAddress,
  SetupExercise,
  SetupObservation,
  SetupPath,
  SetupRevision,
} from '../../engine/controller-setup'
import './controller-setup.css'

const paths: Record<SetupPath, string> = {
  usb: 'USB',
  direct: 'Direct Ethernet',
  radio: 'Through VH-109',
}
const commissioningCase = 'systemcore-commissioning-v1'
const toolLabels = {
  image: 'Systemcore image',
  wpilib: 'WPILib',
  station: 'Driver Station',
  phoenix: 'Phoenix 6',
  rev: 'REVLib',
}
const setupReadings = [
  ['Systemcore image', '14 or later'],
  ['WPILib', '2027 Alpha 8'],
  ['Driver Station', '2027 Alpha 7 or later'],
  ['Phoenix 6', '26.70.0-alpha-2'],
  ['REVLib', '2027.0.0-alpha-7'],
]

type Capture = { event: string; note: string; okay: boolean; observed?: SetupObservation }

function TeamField({
  label,
  value,
  edit,
}: {
  label: string
  value: number | null
  edit: (value: number | null) => void
}) {
  return (
    <label className="setup-field">
      <span>{label}</span>
      <input
        type="number"
        min={1}
        max={25599}
        inputMode="numeric"
        placeholder="Team number"
        value={value ?? ''}
        onChange={(event) => edit(event.target.value ? Number(event.target.value) : null)}
      />
    </label>
  )
}

export default function ControllerSetup() {
  const attempts = useAttempts()
  const [mode, setMode] = useState<SetupExercise>('guided')
  const [model, setModel] = useState(() => setupFixture('guided'))
  const [path, setPath] = useState<SetupPath>('usb')
  const [address, setAddress] = useState<SetupAddress>('ip')
  const [controllerTeam, setControllerTeam] = useState<number | null>(null)
  const [file, setFile] = useState<SetupRevision>('alpha')
  const [captures, setCaptures] = useState<Capture[]>([])
  const [score, setScore] = useState<ReturnType<typeof gradeSetup> | null>(null)
  const [message, setMessage] = useState('')
  const current = observeSetup(model, path, address)
  const matches = alpha8Checks(model)

  const update = (change: Partial<ControllerSetupState>) => {
    setModel({ ...model, ...change })
    setScore(null)
  }
  const log = (entry: Capture) => {
    setCaptures([...captures, entry])
    setMessage(entry.note)
  }

  function start(exercise: SetupExercise) {
    setMode(exercise)
    setModel(setupFixture(exercise))
    setPath('usb')
    setAddress('ip')
    setControllerTeam(null)
    setFile('alpha')
    setCaptures([])
    setScore(null)
    setMessage('')
  }

  function probe() {
    const evidence =
      current.path === 'radio'
        ? current.ready
          ? ' The station is ready for the test program.'
          : current.stationConnected
            ? ' Driver Station communication is present. Check the rest of the software stack.'
            : ' Driver Station communication remains unavailable.'
        : ''
    log({
      event: `${paths[path]} · ${current.address ?? 'no address'}`,
      note: current.reason + evidence,
      okay: current.reachable,
      observed: current,
    })
  }

  function applyTeam() {
    const updated = controllerTeam === null ? model : configureController(model, current, controllerTeam)
    update(updated)
    log({
      event: 'Systemcore team settings',
      note:
        updated === model
          ? 'Establish dashboard access and enter a valid team number.'
          : `Controller team number is now ${updated.controllerTeam}.`,
      okay: updated !== model,
    })
  }

  function applyImage() {
    const result = modelImageUpdate(model, current, file)
    update(result.setup)
    log({ event: 'Virtual OS update', note: result.message, okay: result.setup !== model })
  }

  function runProgram() {
    const ready = wirelessStationReady(model)
    update({ codeRunning: ready })
    log({
      event: 'Disabled test program',
      note: ready
        ? 'Virtual robot code is running with outputs disabled.'
        : 'The exercise requires the matched software stack and a working Driver Station session over the radio.',
      okay: ready,
    })
  }

  function assess() {
    const evaluated = gradeSetup(
      model,
      captures.flatMap((item) => (item.observed ? [item.observed] : [])),
    )
    setScore(evaluated)
    if (mode === 'independent')
      recordAttempt({
        lesson: 'controller-connectivity',
        passed: evaluated.passed,
        date: new Date().toISOString(),
        mode: 'lab',
        assessment: 'systemcore-commissioning',
        question: commissioningCase,
        firstTry: !attempts.some((attempt) => attempt.question === commissioningCase),
        hints: 0,
      })
  }

  return (
    <section className="page setup-page">
      <header>
        <div className="eyebrow">
          <i /> Controller lab
        </div>
        <h1>Systemcore setup and diagnostics</h1>
        <p className="subtitle">
          Restore Team 8029 communications on a virtual Systemcore with a documented 2027 prerelease
          stack.
        </p>
      </header>
      <div className="setup-toolbar" aria-label="Lab mode">
        <button className="btn" aria-pressed={mode === 'guided'} onClick={() => start('guided')}>
          Guided bench
        </button>
        <button
          className="btn"
          aria-pressed={mode === 'independent'}
          onClick={() => start('independent')}
        >
          Independent bring-up
        </button>
        <button className="btn setup-reset" onClick={() => start(mode)}>
          Restart bench
        </button>
      </div>
      <div className="setup-situation panel">
        {mode === 'guided' ? (
          <p>
            <strong>Start with USB.</strong> Connect USB data and probe the numeric address. Set the
            controller team number there. Reconcile software versions, connect through the radio and test
            the Driver Station before running code.
          </p>
        ) : (
          <p>
            <strong>Handoff from the pit.</strong> The team’s robot needs a working station session over
            the VH-109. Capture a separate USB IP test, resolve what you find, and run the virtual test
            program with outputs disabled.
          </p>
        )}
      </div>
      <div className="setup-grid">
        <section className="panel setup-card" aria-labelledby="setup-paths">
          <h2 id="setup-paths">
            <Cable size={18} /> Connection paths
          </h2>
          <div className="setup-controls">
            <label className="setup-toggle">
              <input
                type="checkbox"
                checked={model.power}
                onChange={(event) => update({ power: event.target.checked, codeRunning: false })}
              />{' '}
              Systemcore robot power
            </label>
            <label className="setup-toggle">
              <input
                type="checkbox"
                checked={model.usb}
                onChange={(event) => update({ usb: event.target.checked })}
              />{' '}
              USB data cable
            </label>
            <label className="setup-toggle">
              <input
                type="checkbox"
                checked={model.radioPower}
                onChange={(event) => update({ radioPower: event.target.checked })}
              />{' '}
              VH-109 power
            </label>
            <label className="setup-toggle">
              <input
                type="checkbox"
                checked={model.joinRadio}
                onChange={(event) => update({ joinRadio: event.target.checked })}
              />{' '}
              Station joined to radio network
            </label>
            <label className="setup-field">
              <span>Systemcore Ethernet cable</span>
              <select
                value={model.ethernet}
                onChange={(event) =>
                  update({ ethernet: event.target.value as ControllerSetupState['ethernet'] })
                }
              >
                <option value="disconnected">Disconnected</option>
                <option value="direct">To laptop</option>
                <option value="radio">To VH-109</option>
              </select>
            </label>
            <label className="setup-field">
              <span>Laptop platform</span>
              <select
                value={model.stationOS}
                onChange={(event) =>
                  update({ stationOS: event.target.value as ControllerSetupState['stationOS'] })
                }
              >
                <option value="mac-linux">macOS / Linux</option>
                <option value="windows">Windows</option>
              </select>
            </label>
            <label className="setup-toggle">
              <input
                type="checkbox"
                checked={model.mdns}
                onChange={(event) => update({ mdns: event.target.checked })}
              />{' '}
              Local hostname resolution
            </label>
          </div>
          <div className="setup-actions">
            <label className="setup-field">
              <span>Probe path</span>
              <select value={path} onChange={(event) => setPath(event.target.value as SetupPath)}>
                {Object.entries(paths).map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="setup-field">
              <span>Address type</span>
              <select
                value={address}
                onChange={(event) => setAddress(event.target.value as SetupAddress)}
              >
                <option value="ip">Numeric IP</option>
                <option value="hostname">robot.local</option>
              </select>
            </label>
            <button className="btn primary" onClick={probe}>
              Capture connection test
            </button>
          </div>
          <dl className="setup-readings">
            <div>
              <dt>Selected address</dt>
              <dd>{current.address ?? 'None assigned'}</dd>
            </div>
            <div>
              <dt>Virtual radio link</dt>
              <dd>{current.radioReachable ? 'Available' : 'Unavailable'}</dd>
            </div>
            <div>
              <dt>Systemcore dashboard</dt>
              <dd>{current.reachable ? 'Reachable' : 'Unavailable'}</dd>
            </div>
            <div>
              <dt>Driver Station through radio</dt>
              <dd>
                {observeSetup(model, 'radio', 'hostname').stationConnected
                  ? 'Connected'
                  : 'Disconnected'}
              </dd>
            </div>
          </dl>
        </section>
        <section className="panel setup-card" aria-labelledby="setup-teams">
          <h2 id="setup-teams">
            <Radio size={18} /> Team and software
          </h2>
          <p className="setup-muted">
            Configure the Systemcore in its web dashboard. Set the radio and Driver Station team values
            separately.
          </p>
          <div className="setup-controls">
            <TeamField label="Systemcore team number" value={controllerTeam} edit={setControllerTeam} />
            <div className="setup-align">
              <button className="btn" onClick={applyTeam}>
                Apply controller team
              </button>
            </div>
            <TeamField
              label="VH-109 team number"
              value={model.radioTeam}
              edit={(radioTeam) => update({ radioTeam })}
            />
            <TeamField
              label="Driver Station team number"
              value={model.stationTeam}
              edit={(stationTeam) => update({ stationTeam })}
            />
            <label className="setup-field">
              <span>WPILib 2027</span>
              <select
                value={model.wpilib}
                onChange={(event) =>
                  update({ wpilib: Number(event.target.value) as 5 | 8, codeRunning: false })
                }
              >
                <option value="5">Alpha 5</option>
                <option value="8">Alpha 8</option>
              </select>
            </label>
            <label className="setup-field">
              <span>FIRST Driver Station</span>
              <select
                value={model.stationRelease}
                onChange={(event) => update({ stationRelease: Number(event.target.value) as 6 | 7 | 8 })}
              >
                <option value="6">Alpha 6</option>
                <option value="7">Alpha 7</option>
                <option value="8">Alpha 8</option>
              </select>
            </label>
            <label className="setup-field">
              <span>Phoenix 6</span>
              <select
                value={model.phoenix}
                onChange={(event) =>
                  update({
                    phoenix: event.target.value as ControllerSetupState['phoenix'],
                    codeRunning: false,
                  })
                }
              >
                <option value="earlier">26.50.0-alpha-1</option>
                <option value="alpha8">26.70.0-alpha-2</option>
              </select>
            </label>
            <label className="setup-field">
              <span>REVLib</span>
              <select
                value={model.rev}
                onChange={(event) =>
                  update({ rev: event.target.value as ControllerSetupState['rev'], codeRunning: false })
                }
              >
                <option value="earlier">2027.0.0-alpha-2</option>
                <option value="alpha8">2027.0.0-alpha-7</option>
              </select>
            </label>
            <label className="setup-field">
              <span>Mock image 17 package</span>
              <select value={file} onChange={(event) => setFile(event.target.value as SetupRevision)}>
                <option value="alpha">Alpha hardware package</option>
                <option value="beta">Labeled beta hardware package</option>
              </select>
            </label>
            <div className="setup-align">
              <button className="btn" onClick={applyImage}>
                Apply virtual image
              </button>
            </div>
          </div>
          <dl className="setup-readings">
            <div>
              <dt>Hardware in the exercise</dt>
              <dd>Labeled beta</dd>
            </div>
            <div>
              <dt>Applied Systemcore team</dt>
              <dd>{model.controllerTeam ?? 'Unset'}</dd>
            </div>
            <div>
              <dt>Installed test image</dt>
              <dd>{model.image}</dd>
            </div>
            <div>
              <dt>Code, outputs disabled</dt>
              <dd>{model.codeRunning ? 'Running' : 'Stopped'}</dd>
            </div>
          </dl>
        </section>
        <section className="panel setup-card" aria-labelledby="setup-logs">
          <h2 id="setup-logs">
            <TerminalSquare size={18} /> Diagnostic log
          </h2>
          <p className="setup-muted" role="status">
            {message || 'Capture a connection test or apply a setting to log an observation.'}
          </p>
          {captures.length > 0 && (
            <ol className="setup-log" aria-label="Captured observations">
              {captures.map((entry, index) => (
                <li key={index}>
                  <b>{entry.event}</b>
                  <span>
                    {entry.okay ? 'OK' : 'Check'} · {entry.note}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="panel setup-card" aria-labelledby="setup-results">
          <h2 id="setup-results">
            <CircleCheck size={18} /> Bring-up verification
          </h2>
          <div className="setup-toolbar">
            <button className="btn" onClick={runProgram}>
              Run disabled test program
            </button>
            <button className="btn primary" onClick={assess}>
              Check bring-up
            </button>
          </div>
          {mode === 'guided' && (
            <ul className="setup-checks">
              {Object.entries(matches).map(([item, pass]) => (
                <li key={item}>
                  <span>{toolLabels[item as keyof typeof toolLabels]}</span>
                  <b>{pass ? 'Matched' : 'Review'}</b>
                </li>
              ))}
            </ul>
          )}
          {score && (
            <div className="setup-score" aria-live="polite">
              <strong>{score.passed ? 'Bring-up passed' : 'Bring-up needs another check'}</strong>
              <ul className="setup-checks">
                {score.checks.map((check) => (
                  <li key={check.label}>
                    <span>{check.label}</span>
                    <b>{check.passed ? 'Pass' : 'Open'}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
      <details className="panel setup-card setup-reference">
        <summary>Compatibility and recovery reference</summary>
        <p className="setup-muted">
          This exercise uses the documented WPILib Alpha 8 test combination. Verify release notes for the
          hardware, image and installed tools on a production controller.
        </p>
        <dl className="setup-readings">
          {setupReadings.map(([tool, value]) => (
            <div key={tool}>
              <dt>{tool}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>
          On the documented test hardware, a reachable web dashboard on image 11 or later can accept the
          matching <code>.llupdate</code> package. Use the vendor Hardware Manager for the documented
          physical flash path when the dashboard is unavailable or the image predates the web updater.
          The documented beta procedure uses its Config button during boot with USB connected. Initial
          alpha units enter flash mode when USB is attached before applying power. Confirm the recovery
          instructions for the specific unit and back up configuration before a full image.
        </p>
        <p className="setup-muted">
          Wireframe 8029 uses a teaching interface. Its connection tests, logs, version checks, and
          virtual image update run locally in the browser.
        </p>
        <div className="setup-sources">
          {(
            [
              ['WPILib compatibility matrix', setupSources.versions],
              ['WPILib Alpha 8 requirements', setupSources.alpha8],
              ['Systemcore imaging', setupSources.imaging],
              ['Limelight image release records', setupSources.images],
              ['Documented flash recovery', setupSources.recovery],
              ['Network troubleshooting', setupSources.network],
              ['FIRST Driver Station', setupSources.station],
              ['Team IP addressing', setupSources.addressing],
              ['Systemcore production announcement', setupSources.production],
            ] as const
          ).map(([label, url]) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              {label}
              <ExternalLink size={13} />
            </a>
          ))}
        </div>
      </details>
    </section>
  )
}
