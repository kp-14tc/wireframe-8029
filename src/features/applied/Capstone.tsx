import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { readStored, writeStored, recordAttempt, useAttempts } from '../../app/storage'
import { validateProject } from '../simulators/benchModel'
import { acceptance, competitionProject } from './capstoneModel'
import { download, documentProject, schematicSvg } from './exports'
import ModuleFit from './ModuleFit'
export default function Capstone() {
  const navigate = useNavigate()
  const previous = useAttempts()
  const [p] = useState(() => validateProject(readStored('capstone-project', null)))
  const [submitted, setSubmitted] = useState(false)
  const [memo, setMemo] = useState(() => readStored('capstone-evidence', ''))
  const checks = useMemo(() => acceptance(p ?? competitionProject(false)), [p])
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
            This assessment covers the power and CAN subsystems. The motor loads represent a low-load
            commissioning condition. Systemcore provides the IMU. Shaft position, field networking,
            module fit and closed-loop motion require separate validation.
          </p>
        </article>
        <article className="panel applied-panel">
          <p className="eyebrow">Independent assessment</p>
          <h2>Robot handoff</h2>
          <p>
            Compare power and discovery on both buses. Record a probe location, the observed reading and
            the check you repeated after the repair.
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
                setMemo(e.target.value)
                writeStored('capstone-evidence', e.target.value)
              }}
            />
          </label>
          {p && (
            <button className="btn" onClick={submit}>
              Submit robot for grading
            </button>
          )}
        </article>
      </div>
      <ModuleFit />
      {submitted && p && (
        <div className="panel applied-panel" aria-live="polite">
          <h2>
            {checks.every((c) => c.pass) ? 'Virtual commissioning passed' : 'Commissioning review'}
          </h2>
          <p>
            {checks.filter((c) => c.pass).length} of {checks.length} acceptance checks passed.
          </p>
          {checks.map((c) => (
            <div key={c.label} className="acceptance-row">
              {c.pass ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />} {c.label} ·{' '}
              {c.pass ? 'Pass' : 'Review'}
            </div>
          ))}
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
