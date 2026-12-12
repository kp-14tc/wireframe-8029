import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardCheck, FlaskConical, RotateCcw } from 'lucide-react'
import { recordAttempt, useAttempts } from '../../app/storage'
import { simulate } from '../../engine'
import { hardwareProfiles } from '../../hardware/profiles'
import { describeAddress, fixed } from './benchModel'
import { captureObservation, createCase, causes, gradeCase, scenarioNames } from './scenarios'
import type { Case, CaseObservation, Cause } from './scenarios'
import { Workbench } from './Workbench'
import { MeterPanel, NumericField } from './WorkbenchPanels'
import type { MeterReading } from './WorkbenchPanels'
import { useProjectHistory } from './useProjectHistory'
import '../../styles/simulators.css'

type Result = ReturnType<typeof gradeCase>
type RecordedReading = MeterReading & { duringFault: boolean }

function ActiveCase({ caseData }: { caseData: Case }) {
  const history = useProjectHistory(() => caseData.initial)
  const { project, update } = history
  const [impact, setImpact] = useState(false)
  const circuit = useMemo(
    () => (impact && caseData.underImpact ? caseData.underImpact(project) : project),
    [caseData, impact, project],
  )
  const simulation = useMemo(() => simulate(circuit), [circuit])
  const [diagnosis, setDiagnosis] = useState<Cause | ''>('')
  const [safety, setSafety] = useState('')
  const [readings, setReadings] = useState<RecordedReading[]>([])
  const [observations, setObservations] = useState<CaseObservation[]>([])
  const [showDiscovery, setShowDiscovery] = useState(Boolean(caseData.reviewEvidence))
  const [showHint, setShowHint] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const previousAttempts = useAttempts()
  const caseId = `case-${caseData.cause}`
  const [result, setResult] = useState<Result | null>(null)

  function submit() {
    const next = gradeCase(
      caseData,
      project,
      diagnosis,
      readings.filter((reading) => reading.duringFault),
      safety,
      observations,
    )
    recordAttempt({
      mode: 'lab',
      lesson: 'fault-isolation',
      passed: next.passed,
      date: new Date().toISOString(),
      assessment: 'troubleshooting',
      question: caseId,
      firstTry: !previousAttempts.some((attempt) => attempt.question === caseId),
      hints: Number(usedHint),
    })
    setResult(next)
  }

  return (
    <div className="sim-page-sections">
      <section className="panel sim-brief">
        <div>
          <span className="eyebrow">{caseData.difficulty}</span>
          <h2>{scenarioNames[caseData.cause]}</h2>
          <p>{caseData.symptom}</p>
        </div>
        <div className="sim-case-actions">
          {caseData.underImpact && (
            <button className="btn" aria-pressed={impact} onClick={() => setImpact((value) => !value)}>
              {impact ? 'Return to rest condition' : 'Apply simulated jolt'}
            </button>
          )}
          <button
            className="btn"
            aria-expanded={showHint}
            onClick={() => {
              if (!showHint) setUsedHint(true)
              setShowHint((value) => !value)
            }}
          >
            {showHint ? 'Hide hint' : 'Show hint'}
          </button>
        </div>
        {showHint && (
          <div className="sim-case-hint">
            <FlaskConical size={17} aria-hidden />
            <p>{caseData.hint}</p>
          </div>
        )}
      </section>
      <Workbench history={{ ...history, project: circuit }} simulation={simulation} isCase />
      <div className="sim-analysis-grid">
        <MeterPanel
          project={circuit}
          onReading={(reading) =>
            setReadings((current) => {
              const duringFault =
                !caseData.verify({ ...project, energized: true }) &&
                (reading.mode !== 'voltage' || circuit.energized)
              if (
                current.some(
                  (item) =>
                    item.mode === reading.mode &&
                    item.red === reading.red &&
                    item.black === reading.black &&
                    item.value === reading.value &&
                    item.duringFault === duringFault,
                )
              )
                return current
              return [...current, { ...reading, duringFault }]
            })
          }
        />
        <section className="panel sim-panel">
          <div className="sim-panel-heading">
            <ClipboardCheck size={17} aria-hidden />
            <h2>Diagnostic report</h2>
          </div>
          <div className="sim-panel-content">
            <label className="sim-field">
              <span>Root cause</span>
              <select
                aria-label="Root cause"
                value={diagnosis}
                onChange={(event) => setDiagnosis(event.target.value as Cause | '')}
              >
                <option value="">Select your diagnosis</option>
                {(Object.keys(causes) as Cause[])
                  .sort((a, b) => causes[a].localeCompare(causes[b]))
                  .map((cause) => (
                    <option value={cause} key={cause}>
                      {causes[cause]}
                    </option>
                  ))}
              </select>
            </label>
            <label className="sim-field">
              <span>Before a resistance or continuity check</span>
              <select
                aria-label="Before a resistance or continuity check"
                value={safety}
                onChange={(event) => setSafety(event.target.value)}
              >
                <option value="">Choose a procedure</option>
                <option value="energized">Leave the circuit energized</option>
                <option value="isolate">Isolate power and verify the circuit is de-energized</option>
                <option value="disabled">Disable robot outputs and leave main power on</option>
              </select>
            </label>
            <details>
              <summary>Battery settings</summary>
              <NumericField
                label="Battery internal resistance (mΩ)"
                value={Math.round(project.internalOhms * 1000)}
                min={0}
                max={1500}
                onChange={(value) => update((current) => ({ ...current, internalOhms: value / 1000 }))}
              />
            </details>
            <div className="sim-group-label">Recorded measurements</div>
            {readings.length ? (
              <ul className="sim-compact-list">
                {readings.map((reading, index) => (
                  <li key={index}>
                    {reading.duringFault ? 'Fault reading' : 'Verification'} · {reading.mode} ·{' '}
                    {describeAddress(project, reading.red)} / {describeAddress(project, reading.black)} ·{' '}
                    {reading.value == null ? reading.note : `${fixed(reading.value, 3)} ${reading.unit}`}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sim-muted">Record a relevant reading before making the repair.</p>
            )}
            <details
              className="sim-case-discovery"
              open={showDiscovery}
              onToggle={(event) => setShowDiscovery(event.currentTarget.open)}
            >
              <summary>Device discovery and power snapshot</summary>
              <p className="sim-muted">
                {impact ? 'Simulated jolt condition' : 'Rest condition'} ·{' '}
                {circuit.energized ? 'Energized' : 'De-energized'}
              </p>
              <div className="sim-table-wrap">
                <table className="sim-table">
                  <thead>
                    <tr>
                      <th scope="col">Device</th>
                      <th scope="col">CAN no.</th>
                      <th scope="col">Supply</th>
                      <th scope="col">Current</th>
                      <th scope="col">Discovery</th>
                    </tr>
                  </thead>
                  <tbody>
                    {circuit.devices
                      .filter((device) => hardwareProfiles[device.kind].can)
                      .map((device) => {
                        const state = simulation.states[device.id]
                        return (
                          <tr key={device.id}>
                            <th scope="row">{device.name}</th>
                            <td>{device.canId}</td>
                            <td>{fixed(state?.voltage)} V</td>
                            <td>{fixed(simulation.loadReadings[device.id]?.currentA, 1)} A</td>
                            <td>
                              {state?.discovered
                                ? (simulation.busReadings[state.bus ?? -1]?.label ?? 'Online')
                                : 'Missing'}
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
              <button
                className="btn"
                onClick={() =>
                  setObservations((current) => [
                    ...current,
                    captureObservation(circuit, impact ? 'impact' : 'rest'),
                  ])
                }
              >
                Record discovery snapshot
              </button>
              {observations.length > 0 && (
                <ul className="sim-compact-list">
                  {observations.map((observation, index) => {
                    const devices = Object.values(observation.devices)
                    return (
                      <li key={index}>
                        {observation.phase === 'impact' ? 'Jolt' : 'Rest'} capture {index + 1} ·{' '}
                        {devices.filter((device) => device.discovered).length} device(s) discovered
                      </li>
                    )
                  })}
                </ul>
              )}
            </details>
            <button className="btn primary" disabled={!diagnosis || !safety} onClick={submit}>
              <ClipboardCheck size={16} aria-hidden /> Submit diagnosis and repair
            </button>
          </div>
        </section>
      </div>
      {result && (
        <section className="panel sim-panel" aria-live="polite">
          <div className="sim-panel-heading">
            {result.passed ? (
              <CheckCircle2 size={17} aria-hidden />
            ) : (
              <AlertTriangle size={17} aria-hidden />
            )}
            <h2>{result.passed ? 'Repair verified' : 'Review your diagnosis'}</h2>
          </div>
          <div className="sim-panel-content">
            <ul className="sim-compact-list">
              <li>Root cause · {result.diagnosed ? 'correct' : 'incorrect'}</li>
              <li>
                Supporting diagnostic evidence ·{' '}
                {result.evidence ? 'valid' : 'a relevant reading or discovery capture is needed'}
              </li>
              <li>
                Measurement safety ·{' '}
                {result.procedure
                  ? 'correct'
                  : 'isolate power before resistance or continuity measurements'}
              </li>
              <li>
                End-to-end verification ·{' '}
                {result.repaired
                  ? 'passed with power restored'
                  : 'energize a repaired circuit and recheck operation'}
              </li>
            </ul>
            <p>{caseData.explanation}</p>
            <p>{caseData.correction}</p>
            {!result.evidence && (
              <p className="sim-muted">
                If the abnormal reading was missed, use Undo to restore the fault or restart the same
                seed.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default function TroubleshootingPage() {
  const [cause, setCause] = useState<Cause>('breaker')
  const [seed, setSeed] = useState(8029)
  const [revision, setRevision] = useState(0)
  const caseData = useMemo(() => createCase(cause, seed), [cause, seed])
  return (
    <section className="page sim-page">
      <header className="sim-page-header">
        <div>
          <div className="eyebrow">Applied diagnostics</div>
          <h1>Competition troubleshooting</h1>
          <p>Find the fault, record meter readings and verify the repair</p>
        </div>
        <section className="sim-case-controls">
          <label className="sim-field">
            <span>Case</span>
            <select
              aria-label="Case"
              value={cause}
              onChange={(event) => setCause(event.target.value as Cause)}
            >
              {(Object.keys(scenarioNames) as Cause[]).map((value) => (
                <option value={value} key={value}>
                  {scenarioNames[value]}
                </option>
              ))}
            </select>
          </label>
          <NumericField
            label="Scenario seed"
            value={seed}
            min={0}
            max={1_000_000_000}
            onChange={setSeed}
          />
          <button className="btn" onClick={() => setRevision((value) => value + 1)}>
            <RotateCcw size={15} aria-hidden /> Restart case
          </button>
        </section>
      </header>
      <ActiveCase key={`${cause}-${seed}-${revision}`} caseData={caseData} />
    </section>
  )
}
