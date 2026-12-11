import { useState } from 'react'
import { useNavigate } from 'react-router'
import { makeProject } from '../../engine'
import { migrationChecks } from './migrationModel'
import { validateProject } from '../simulators/benchModel'
import { readStored, writeStored, recordAttempt, useAttempts } from '../../app/storage'
import { architectureProfiles, hardwareSources } from '../../hardware/profiles'
import { download, documentProject } from './exports'
import type { Architecture } from '../../types/contracts'
const decisions = [
  {
    label: 'PDH and motor branches',
    choices: [
      'Replace every branch solely because the main controller changes.',
      'Retain verified PDH branches and recheck protection against the current rules.',
      'Power the motors from the new controller.',
    ],
    answer: 1,
    why: 'An independent distribution branch can be retained after checking its hardware, protection and season applicability.',
  },
  {
    label: 'Controller supply',
    choices: [
      'Move the old removable plug directly to Systemcore.',
      'Power the controller only through Ethernet.',
      'Document supply and return on the matching supplied Bridge power harness.',
    ],
    answer: 2,
    why: 'Production Systemcore uses its Bridge connector for supply. Connector family and endpoint assignments matter.',
  },
  {
    label: 'Existing CAN trunk',
    choices: [
      'Adapt both conductors to a chosen Systemcore CAN port and document that bus in software.',
      'Move only CAN High and use chassis ground as CAN Low.',
      'Split High and Low across different controller ports.',
    ],
    answer: 0,
    why: 'Both conductors must terminate on the same physical bus. A port change affects software addressing.',
  },
  {
    label: 'Legacy digital sensor',
    choices: [
      'Copy its plug and software settings unchanged.',
      'Verify supply, signal range, pin mapping and input behavior against the exact sensor and controller revision.',
      'Use any three-pin cable as long as it fits.',
    ],
    answer: 1,
    why: 'Connector position, voltage compatibility and logical polarity are independent checks.',
  },
  {
    label: 'Software bring-up',
    choices: [
      'Restore a roboRIO image to Systemcore.',
      'Enable all mechanisms before checking discovery.',
      'Prepare a matching Systemcore image and vendor tools, set team networking and verify devices while disabled.',
    ],
    answer: 2,
    why: 'Use the controller-specific software stack and test management, Driver Station connectivity and bus discovery in sequence.',
  },
]
export default function Migration() {
  const previous = useAttempts()
  const navigate = useNavigate()
  const [project] = useState(() => validateProject(readStored('migration-project', null)))
  const [report, setReport] = useState<ReturnType<typeof migrationChecks> | null>(null)
  function openBench() {
    if (!project) {
      const p = makeProject(from)
      p.name = 'Legacy robot conversion'
      writeStored('migration-project', p)
      writeStored('migration-baseline', p)
    }
    navigate('/simulators/wiring?project=migration')
  }
  function assessBench() {
    if (!project) return
    const checked = migrationChecks(project)
    setReport(checked)
    recordAttempt({
      lesson: 'migration-review',
      mode: 'lab',
      assessment: 'migration',
      question: 'converted-schematic',
      firstTry: !previous.some((a) => a.question === 'converted-schematic'),
      date: new Date().toISOString(),
      passed: checked.every((c) => c.pass),
    })
  }
  const [from, setFrom] = useState<Architecture>('rio2')
  const [answers, setAnswers] = useState<number[]>(Array(decisions.length).fill(-1))
  const [result, setResult] = useState(false)
  const past = readStored<{ from: string; date: string } | null>('migration-report', null)
  const baseline = validateProject(readStored('migration-baseline', null))
  const legacy = architectureProfiles[baseline?.architecture ?? from],
    next = architectureProfiles.systemcore
  const rows = [
    ['Power input', legacy.powerConnector, next.powerConnector],
    [
      'CAN interfaces',
      legacy.buses.length + ' native interface',
      next.buses.length + ' modeled interfaces',
    ],
    ['I/O', legacy.io, next.io],
    ['Software', legacy.stockSoftware, next.stockSoftware],
  ]
  function grade() {
    setResult(true)
    const passed = decisions.every((d, i) => answers[i] === d.answer)
    recordAttempt({
      lesson: 'migration-review',
      question: 'legacy-conversion-handoff',
      firstTry: !previous.some((a) => a.question === 'legacy-conversion-handoff'),
      mode: 'lab',
      assessment: 'migration',
      date: new Date().toISOString(),
      passed,
    })
    if (passed)
      writeStored('migration-report', {
        from: legacy.label,
        date: new Date().toISOString(),
        decisions: decisions.map((d, i) => [d.label, d.choices[answers[i]]]),
      })
  }
  return (
    <>
      <div className="panel applied-panel">
        <h2>2026 robot handoff</h2>
        <p>
          The existing robot uses a REV PDH, a native CAN trunk, motor controllers and a three-wire
          digital sensor. Prepare its conversion for the 2027 main-controller requirement.
        </p>
        <label className="field-label">
          Existing controller
          <select
            disabled={!!project}
            value={baseline?.architecture ?? from}
            onChange={(e) => {
              setFrom(e.target.value as Architecture)
              setResult(false)
            }}
          >
            <option value="rio2">roboRIO 2.0</option>
            <option value="rio1">roboRIO 1.0</option>
          </select>
        </label>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Interface</th>
                <th>{legacy.label}</th>
                <th>Production Systemcore</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, a, b]) => (
                <tr key={label}>
                  <th>{label}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <a className="source-link" href={hardwareSources.connectors}>
          FIRST connector revision ↗
        </a>
      </div>
      <div className="panel applied-panel">
        <h2>Specify the conversion</h2>
        <div className="migration-fields">
          {decisions.map((d, i) => (
            <label className="field-label" key={d.label}>
              {d.label}
              <select
                value={answers[i]}
                onChange={(e) => {
                  setAnswers(answers.map((v, j) => (j === i ? Number(e.target.value) : v)))
                  setResult(false)
                }}
              >
                <option value="-1">Select an action</option>
                {d.choices.map((c, n) => (
                  <option key={c} value={n}>
                    {c}
                  </option>
                ))}
              </select>
              {result && (
                <span className="model-note">
                  {d.answer === answers[i] ? 'Correct. ' : 'Review. '}
                  {d.why}
                </span>
              )}
            </label>
          ))}
        </div>
        <div className="button-row">
          <button className="btn primary" disabled={answers.includes(-1) || result} onClick={grade}>
            Assess migration plan
          </button>
          {past && (
            <button
              className="btn"
              onClick={() =>
                download('migration-handoff.json', 'application/json', JSON.stringify(past, null, 2))
              }
            >
              Export passed handoff
            </button>
          )}
        </div>
        {result && (
          <p role="status">
            {decisions.filter((d, i) => d.answer === answers[i]).length} / {decisions.length} decisions
            verified.
          </p>
        )}
      </div>
      <article className="panel applied-panel">
        <h2>Convert the legacy schematic</h2>
        <p>
          Start with a working legacy robot. Change the controller profile and adapt the controller-side
          terminations on both supply conductors and the CAN pair. Preserve the PDH, two motor
          controllers and their protected branches. Energize the converted project and verify discovery.
        </p>
        <div className="button-row">
          <button className="btn primary" onClick={openBench}>
            {project ? 'Resume conversion' : 'Open legacy schematic'}
          </button>
          {project && (
            <button className="btn" onClick={assessBench}>
              Verify converted schematic
            </button>
          )}
        </div>
        {report && project && (
          <>
            <h3>Conversion results</h3>
            {report.map((c) => (
              <div className="acceptance-row" key={c.label}>
                {c.pass ? 'Pass' : 'Review'} · {c.label}
              </div>
            ))}
            <div className="button-row">
              {baseline && (
                <button
                  className="btn"
                  onClick={() => download('legacy-schedule.csv', 'text/csv', documentProject(baseline))}
                >
                  Export original schedule
                </button>
              )}
              <button
                className="btn"
                onClick={() => download('converted-schedule.csv', 'text/csv', documentProject(project))}
              >
                Export converted schedule
              </button>
            </div>
          </>
        )}
      </article>
    </>
  )
}
