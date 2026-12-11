import { useRef, useState } from 'react'
import { ArrowRight, ChartNoAxesColumnIncreasing, Download, Upload } from 'lucide-react'
import { Link } from 'react-router'
import { readStored, useAttempts, writeStored } from '../../app/storage'
import { lessons, units } from '../../content'
import type { Attempt } from '../../types/contracts'
import {
  lessonCompleted,
  placementPassed,
  prerequisitesReady,
  recheckId,
  skillRecord,
} from './assessment'
import { downloadProgress, mergeProgress } from './progressImport'

export function ProgressPage() {
  const attempts = useAttempts()
  const [message, setMessage] = useState('')
  const [askReset, setAskReset] = useState(false)
  const [historyLimit, setHistoryLimit] = useState(15)
  const importControl = useRef<HTMLInputElement>(null)
  const core = lessons.filter((lesson) => lesson.unit > 0)
  const completed = core.filter((lesson) => lessonCompleted(attempts, lesson.id)).length
  const skills = lessons.map((lesson) => ({ lesson, ...skillRecord(attempts, lesson.id) }))
  const suggestedReview = skills.filter((skill) => skill.needsReview).slice(0, 4)
  const next = core.find(
    (lesson) => !lessonCompleted(attempts, lesson.id) && prerequisitesReady(lesson, attempts),
  )
  const placementClear = placementPassed(attempts)

  async function importProgress(file?: File) {
    if (!file) return
    try {
      const text = file.size <= 5_000_000 ? await file.text() : ''
      const current = readStored<Attempt[]>('attempts', [])
      const merged = mergeProgress(current, text)
      if (!merged) {
        setMessage('Choose a valid Wireframe 8029 progress file under 5 MB.')
        return
      }
      writeStored('attempts', merged)
      setMessage(`Imported ${merged.length - current.length} additional attempts.`)
    } catch {
      setMessage('The progress file could not be read.')
    }
  }

  return (
    <section className="page learning-page">
      <div className="eyebrow">
        <ChartNoAxesColumnIncreasing size={14} /> Training record
      </div>
      <h1>My progress</h1>
      <p className="subtitle">Review lesson completion, independent practice and lab evidence.</p>
      <div className="learning-progress-grid">
        <section className="panel learning-summary">
          <h2>Course completion</h2>
          <p>
            <strong>
              {completed} of {core.length}
            </strong>{' '}
            core lesson checks passed
          </p>
          <progress aria-label="Core lessons completed" value={completed} max={core.length} />
          <p>Foundations placement · {placementClear ? 'Cleared' : 'Available'}</p>
          {next ? (
            <Link className="btn primary" to={`/learn/${next.id}`}>
              Continue learning <ArrowRight size={15} />
            </Link>
          ) : completed < core.length ? (
            <Link className="btn" to="/practice?mode=placement">
              Check foundations <ArrowRight size={15} />
            </Link>
          ) : (
            <Link className="btn" to="/practice?mode=mixed">
              Mixed practice <ArrowRight size={15} />
            </Link>
          )}
        </section>
        <section className="panel learning-summary">
          <h2>Recommended review</h2>
          {suggestedReview.length ? (
            <ul>
              {suggestedReview.map(({ lesson, reviewReason }) => (
                <li key={lesson.id}>
                  <Link to={`/learn/${lesson.id}`}>
                    {lesson.title} <ArrowRight size={14} />
                  </Link>
                  <small> · {reviewReason}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Practice feedback will appear here when a recent attempt identifies a skill to revisit.
            </p>
          )}
          <Link className="btn" to="/practice?mode=unit">
            Open unit assessments <ArrowRight size={15} />
          </Link>
        </section>
      </div>
      <section className="panel learning-skill-table">
        <h2>Skill evidence</h2>
        <p className="learning-dir">
          One independent case shows proficiency. Two distinct cases show mastery. Coached answers
          support practice, and an unassisted recheck after review can verify a previously seen case.
        </p>
        <div className="learning-table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Skill</th>
                <th scope="col">Level</th>
                <th scope="col">Correct / attempts</th>
                <th scope="col">Independent</th>
                <th scope="col">Hints</th>
              </tr>
            </thead>
            <tbody>
              {skills.map(({ lesson, level, correct, total, independent, hints }) => (
                <tr key={lesson.id}>
                  <th scope="row">
                    <Link to={`/learn/${lesson.id}`}>{lesson.title}</Link>
                  </th>
                  <td>{level}</td>
                  <td>
                    {correct} / {total}
                  </td>
                  <td>{independent}</td>
                  <td>{hints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="learning-dir">
          Physical crimping, harness installation, battery handling, and powered mechanism tests require
          supervised practical validation.
        </p>
      </section>
      <section className="panel learning-skill-table">
        <h2>Attempt history</h2>
        {attempts.length > 0 ? (
          <>
            <ul className="learning-history">
              {attempts
                .slice()
                .reverse()
                .slice(0, historyLimit)
                .map((item, index) => (
                  <li key={`${item.date}-${index}`}>
                    <span>
                      {lessons.find((lesson) => lesson.id === item.lesson)?.title ?? item.lesson}
                    </span>
                    <span>
                      {item.assessment === recheckId ? 'Recheck' : item.mode} ·{' '}
                      {item.passed ? 'Passed' : 'Needs review'}
                    </span>
                    <time dateTime={item.date}>{new Date(item.date).toLocaleDateString()}</time>
                  </li>
                ))}
            </ul>
            {attempts.length > historyLimit && (
              <button className="btn" onClick={() => setHistoryLimit((limit) => limit + 15)}>
                Show older attempts
              </button>
            )}
          </>
        ) : (
          <p className="learning-dir">
            Complete a lesson check or practice attempt to start your record.
          </p>
        )}
      </section>
      <section className="panel learning-skill-table">
        <h2>Progress data</h2>
        <p className="learning-dir">
          Export the local record as JSON or merge an earlier export with this browser’s record.
        </p>
        <div className="learning-actions">
          <button className="btn" type="button" onClick={() => downloadProgress(attempts)}>
            <Download size={15} /> Export progress
          </button>
          <input
            hidden
            type="file"
            ref={importControl}
            accept=".json,application/json"
            aria-label="Progress file"
            onChange={(event) => {
              void importProgress(event.currentTarget.files?.[0])
              event.currentTarget.value = ''
            }}
          />
          <button className="btn" type="button" onClick={() => importControl.current?.click()}>
            <Upload size={15} /> Import progress
          </button>
          {attempts.length > 0 && !askReset && (
            <button className="btn" type="button" onClick={() => setAskReset(true)}>
              Reset progress
            </button>
          )}
        </div>
        {askReset && (
          <div className="learning-reset">
            <p>Remove the assessment record and placement result stored in this browser?</p>
            <button
              className="btn primary"
              type="button"
              onClick={() => {
                writeStored('attempts', [])
                setAskReset(false)
                setMessage('The progress record was reset.')
              }}
            >
              Clear assessment record
            </button>
            <button className="btn" type="button" onClick={() => setAskReset(false)}>
              Cancel
            </button>
          </div>
        )}
        <p role="status">{message}</p>
      </section>
      <section className="learning-units-summary" aria-label="Unit assessments">
        <h2>Unit assessments</h2>
        <ul>
          {units.map((unit) => (
            <li key={unit.id}>
              <Link to={`/practice?mode=unit&unit=${unit.id}`}>{unit.title}</Link>
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}
