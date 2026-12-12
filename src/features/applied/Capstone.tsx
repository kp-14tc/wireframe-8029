import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { readStored, writeStored, recordAttempt, useAttempts } from '../../app/storage'
import { validateProject } from '../simulators/benchModel'
import { simulate } from '../../engine'
import { blocksCommissioning } from '../../engine/commissioning'
import { boardSchema, layoutKey } from './layoutModel'
import {
  calibratedDegrees,
  encoderFixtures,
  reviewChecks,
  reviewSchema,
  type Review,
} from './commissioningReview'
import { acceptance, actuators, competitionProject } from './capstoneModel'
import { download, documentProject, schematicSvg } from './exports'
import ModuleFit from './ModuleFit'
export default function Capstone() {
  const navigate = useNavigate()
  const previous = useAttempts()
  const [p, setProject] = useState(() => validateProject(readStored('capstone-project', null)))
  const [submitted, setSubmitted] = useState(false)
  const [memo, setMemo] = useState(() => readStored('capstone-evidence', ''))
  const [review, setReview] = useState<Review>(() => {
    const stored = reviewSchema.safeParse(readStored('capstone-design', {}))
    return stored.success ? stored.data : reviewSchema.parse({})
  })
  const board = useMemo(() => {
    if (!p) return null
    const saved = boardSchema.safeParse(readStored(layoutKey(p, true), null))
    return saved.success ? saved.data : null
  }, [p])
  const robot = useMemo(() => p ?? competitionProject(), [p])
  const simulation = useMemo(() => simulate(robot), [robot])
  const electricalChecks = useMemo(() => acceptance(robot, simulation), [robot, simulation])
  const checks = [...electricalChecks, ...reviewChecks(robot, review, board, memo, simulation)]
  function saveReview(next: Review) {
    setReview(next)
    writeStored('capstone-design', next)
    setSubmitted(false)
  }
  const [testLimit, setTestLimit] = useState('')
  const [motorGroup, setMotorGroup] = useState('drive')
  function applyLimit() {
    if (!p || !testLimit.trim()) return
    const limit = Number(testLimit)
    if (!Number.isFinite(limit) || limit < 0 || limit > 300) return
    const next = {
      ...p,
      devices: p.devices.map((d) =>
        actuators.some((a) => a.id === d.id && a.id.startsWith(motorGroup))
          ? { ...d, currentLimitA: limit }
          : d,
      ),
    }
    setProject(next)
    writeStored('capstone-project', next)
    setSubmitted(false)
  }
  function begin() {
    if (!p) writeStored('capstone-project', competitionProject())
    navigate('/simulators/wiring?project=capstone')
  }
  function submit() {
    if (!p) return
    setSubmitted(true)
    recordAttempt({
      lesson: 'capstone-review',
      question: 'robot-commissioning',
      firstTry: !previous.some((a) => a.question === 'robot-commissioning'),
      mode: 'lab',
      date: new Date().toISOString(),
      passed: checks.every((c) => c.pass),
      assessment: 'capstone',
    })
  }
  return (
    <>
      <div className="applied-split">
        <article className="panel applied-panel">
          <p className="eyebrow">Commissioning brief</p>
          <h2>Four-module swerve robot</h2>
          <p>
            Your handoff includes four Kraken X60 drive controllers, four SPARK MAX steering controllers,
            an intake, an elevator, four absolute CAN encoders, a radio and a vision camera. Three
            changes were made after the schematic review. Find them, repair the virtual robot and
            document the evidence.
          </p>
          <h3>Acceptance conditions</h3>
          <ol>
            {checks.map((c) => (
              <li key={c.label}>{c.label}</li>
            ))}
          </ol>
          <p className="model-note">
            The robot uses Systemcore’s IMU. Configure the hardware for the simulated low-load test. The
            8 A budget, calibration readings and board clearance are exercise assumptions. Verify real
            hardware, mounting and motion with a mentor.
          </p>
        </article>
        <article className="panel applied-panel">
          <p className="eyebrow">Independent assessment</p>
          <h2>Robot handoff</h2>
          <p>
            Describe the fault, what you changed, and how you repeated the test. With the repaired
            virtual robot energized, use the DC voltmeter across the front-right steering controller’s
            supply and return. Record the result within 0.05 V.
          </p>
          <button className="btn primary" onClick={begin}>
            {p ? 'Resume assessment bench' : 'Open assessment bench'} →
          </button>
          <label className="field-label">
            Commissioning notes
            <textarea
              value={memo}
              rows={4}
              onChange={(e) => {
                setSubmitted(false)
                setMemo(e.target.value)
                writeStored('capstone-evidence', e.target.value)
              }}
            />
          </label>
          <label className="field-label">
            Front-right steering supply after repair (V)
            <input
              type="number"
              step="0.01"
              value={review.observedV}
              onChange={(e) => saveReview({ ...review, observedV: e.target.value })}
            />
          </label>
          {p && (
            <Link className="source-link" to="/simulators/meter?project=capstone">
              Measure the competition robot ↗
            </Link>
          )}
          {p && (
            <button className="btn" onClick={submit}>
              Submit robot for grading
            </button>
          )}
        </article>
      </div>
      <ModuleFit
        saved={review.hardware}
        onAssign={
          p
            ? (choice) =>
                saveReview({ ...review, hardware: { ...review.hardware, [choice.role]: choice } })
            : undefined
        }
      />
      {p && (
        <section className="panel applied-panel">
          <h2>Competition robot configuration</h2>
          <p>
            Set each virtual branch limit between its test load and 8 A. Drive draws 6 A, steering 2 A,
            intake 3 A and elevator 4 A in this fixture.
          </p>
          <div className="layout-controls">
            <label>
              Motor group
              <select value={motorGroup} onChange={(e) => setMotorGroup(e.target.value)}>
                {['drive', 'steer', 'intake', 'elevator'].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label>
              Test current limit (A)
              <input
                type="number"
                min="0"
                max="300"
                value={testLimit}
                onChange={(e) => setTestLimit(e.target.value)}
              />
            </label>
            <button className="btn" onClick={applyLimit}>
              Apply to motor group
            </button>
          </div>
          <p>
            {p.devices
              .filter((d) => actuators.some((a) => a.id === d.id && a.id.startsWith(motorGroup)))
              .map(
                (d) =>
                  d.name.split(' · ')[0] +
                  ' · ' +
                  ('currentLimitA' in d && typeof d.currentLimitA === 'number'
                    ? d.currentLimitA + ' A'
                    : 'unset'),
              )
              .join(' / ')}
          </p>
          <h3>Steering encoder calibration</h3>
          <p>
            For each installed encoder, enter its raw wheel-forward reading as zero and choose the sign
            that makes the second fixture position +90°.
          </p>
          {encoderFixtures.map((f) => {
            const device = p.devices.find((d) => d.id === f.id && d.kind === 'cancoder')
            const config = review.encoders[f.id] ?? { zero: '', sign: '' }
            const change = (key: 'zero' | 'sign', value: string) =>
              saveReview({
                ...review,
                encoders: { ...review.encoders, [f.id]: { ...config, [key]: value } },
              })
            return (
              <fieldset className="layout-controls" key={f.id}>
                <legend>{device?.name ?? f.id + ' missing'}</legend>
                <span>
                  Raw readings {f.forward}° → {f.quarter}°
                </span>
                <label>
                  Forward zero (°)
                  <input
                    type="number"
                    min="0"
                    max="359"
                    value={config.zero}
                    onChange={(e) => change('zero', e.target.value)}
                  />
                </label>
                <label>
                  Sensor direction
                  <select value={config.sign} onChange={(e) => change('sign', e.target.value)}>
                    <option value="">Choose direction</option>
                    <option value="1">Same as raw</option>
                    <option value="-1">Reverse raw</option>
                  </select>
                </label>
                <output>
                  Calibrated {calibratedDegrees(f.forward, config) ?? '—'}° →{' '}
                  {calibratedDegrees(f.quarter, config) ?? '—'}°
                </output>
              </fieldset>
            )
          })}
          <h3>Electrical layout</h3>
          <p>
            Place the installed components and save a layout with at least 8 mm service clearance for
            this exercise.
          </p>
          <Link className="btn" to="/simulators/layout?project=capstone">
            Design competition layout
          </Link>
        </section>
      )}
      {submitted && p && (
        <div className="panel applied-panel" aria-live="polite">
          <h2>
            {checks.every((c) => c.pass) ? 'Virtual commissioning passed' : 'Commissioning review'}
          </h2>
          <p>
            {checks.filter((c) => c.pass).length} of {checks.length} acceptance checks passed. These
            results apply only to the simulation. A physical robot still needs mentor review and event
            inspection.
          </p>
          {checks.map((c) => (
            <div key={c.label} className="acceptance-row">
              {c.pass ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />} {c.label} ·{' '}
              {c.pass ? 'Pass' : 'Review'}
            </div>
          ))}
          {simulation.findings.some(blocksCommissioning) && (
            <ul aria-label="Electrical findings">
              {simulation.findings.filter(blocksCommissioning).map((f, i) => (
                <li key={i}>{f.message}</li>
              ))}
            </ul>
          )}
          <p>
            Mentor sign-off remains necessary for physical crimps, battery restraint, conductor routing,
            sensor installation and safe powered mechanism tests.
          </p>
          <div className="button-row">
            <button
              className="btn"
              onClick={() =>
                download(
                  'commissioning-report.json',
                  'application/json',
                  JSON.stringify(
                    {
                      project: p.name,
                      submitted: new Date().toISOString(),
                      checks,
                      configuration: review,
                      layout: board,
                      devices: p.devices,
                      conductors: p.wires,
                      findings: simulation.findings,
                      passed: checks.every((c) => c.pass),
                      evidence: memo,
                      practicalValidation: [
                        'Crimp inspection',
                        'Battery restraint',
                        'Wire routing',
                        'Mechanism safety',
                        'Sensor setup',
                      ],
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              Export competency report
            </button>
            <button
              className="btn"
              onClick={() => download('capstone-schedule.csv', 'text/csv', documentProject(p))}
            >
              Export electrical schedule
            </button>
            <button
              className="btn"
              onClick={() => download('capstone-schematic.svg', 'image/svg+xml', schematicSvg(p))}
            >
              Export schematic
            </button>
            <Link className="btn" to="/progress">
              Review progress
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
