import { useState } from 'react'
import { ArrowRight, BookOpenCheck, FlaskConical } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { readStored, recordAttempt, useAttempts } from '../../app/storage'
import { lessons, units, type CourseLesson } from '../../content'
import { mixedCases } from '../../content/mixedCases'
import {
  grade,
  isAnswered,
  placementId,
  placementPassed,
  prerequisitesReady,
  recordEvidence,
  skillRecord,
  placementQuestions,
  transferCheck,
  verificationPlan,
  recheckId,
  voltageDrill,
  type AssessmentQuestion,
  type Response,
} from './assessment'
import { AnswerFeedback, QuestionFields } from './QuestionFields'
import { gradeWiringAssessment, wiringAssessmentId } from './wiringAssessment'

const modes = [
  { id: 'focus', title: 'Focused review' },
  { id: 'unit', title: 'Unit assessment' },
  { id: 'mixed', title: 'Mixed practice' },
  { id: 'placement', title: 'Foundations placement' },
  { id: 'wiring', title: 'Wiring assessment' },
  { id: 'numbers', title: 'Voltage drills' },
] as const
type Mode = (typeof modes)[number]['id']

export function PracticePage() {
  const [params, setParams] = useSearchParams()
  const attempts = useAttempts()
  const mode: Mode = modes.find((option) => option.id === params.get('mode'))?.id ?? 'focus'
  const [defaultLesson] = useState(
    () =>
      lessons.find(
        (lesson) => prerequisitesReady(lesson, attempts) && skillRecord(attempts, lesson.id).needsReview,
      ) ?? lessons[0],
  )
  const lesson = lessons.find((lesson) => lesson.id === params.get('lesson')) ?? defaultLesson
  const form = params.get('case') === 'verification' ? 'verification' : 'transfer'
  function pickCase(next: 'transfer' | 'verification') {
    setParams({ mode: 'focus', lesson: lesson.id, case: next })
    setRound((value) => value + 1)
  }
  const unit = units.find((unit) => String(unit.id) === params.get('unit')) ?? units[0]
  const [round, setRound] = useState(0)
  const practiceAttemptCount = attempts.filter(
    (attempt) => attempt.assessment === 'voltage-drills',
  ).length
  const [seed, setSeed] = useState(practiceAttemptCount)
  const unitLessons = lessons.filter((lesson) => lesson.unit === unit.id)
  const [mixedStart] = useState(() => {
    const seen = new Set(
      attempts
        .filter((attempt) => attempt.assessment === 'mixed-review')
        .map((attempt) => attempt.question),
    )
    return Math.max(
      0,
      mixedCases.findIndex((set) => set.some((question) => !seen.has(question.id))),
    )
  })
  const selected =
    mode === 'placement'
      ? placementQuestions
      : mode === 'unit'
        ? unitLessons.map(transferCheck)
        : mode === 'numbers'
          ? [voltageDrill(seed)]
          : mode === 'mixed'
            ? mixedCases[(mixedStart + round) % mixedCases.length]
            : [transferCheck(lesson)]
  const id =
    mode === 'placement'
      ? placementId
      : mode === 'unit'
        ? `unit-${unit.id}`
        : mode === 'numbers'
          ? 'voltage-drills'
          : mode === 'mixed'
            ? 'mixed-review'
            : 'focused-review'
  return (
    <section className="page learning-page">
      <div className="eyebrow">
        <BookOpenCheck size={14} /> Assessment workspace
      </div>
      <h1>Practice</h1>
      <p className="subtitle">Apply electrical reasoning and save evidence against each skill.</p>
      <div className="learning-modes" aria-label="Practice options">
        {modes.map((option) => (
          <button
            key={option.id}
            type="button"
            className="btn"
            aria-pressed={mode === option.id}
            onClick={() => {
              setSeed(practiceAttemptCount)
              setParams({ mode: option.id })
            }}
          >
            {option.title}
          </button>
        ))}
      </div>
      <div className="panel learning-assessment">
        {mode === 'wiring' ? (
          <WiringAssessment />
        ) : (
          <>
            <header>
              <h2>{modes.find((option) => option.id === mode)?.title}</h2>
              {mode === 'focus' && (
                <>
                  <label className="learning-input">
                    <span>Skill</span>
                    <select
                      aria-label="Skill"
                      value={lesson.id}
                      onChange={(event) =>
                        setParams({ mode, lesson: event.currentTarget.value, case: form })
                      }
                    >
                      {lessons.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div
                    className="learning-modes focus-form-options"
                    aria-label="Focused assessment forms"
                  >
                    <button
                      type="button"
                      className="btn"
                      aria-pressed={form === 'transfer'}
                      onClick={() => pickCase('transfer')}
                    >
                      Transfer case
                    </button>
                    <button
                      type="button"
                      className="btn"
                      aria-pressed={form === 'verification'}
                      onClick={() => pickCase('verification')}
                    >
                      Verification case
                    </button>
                  </div>
                </>
              )}
              {mode === 'unit' && (
                <label className="learning-input">
                  <span>Unit</span>
                  <select
                    aria-label="Unit"
                    value={unit.id}
                    onChange={(event) => setParams({ mode, unit: event.currentTarget.value })}
                  >
                    {units.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {mode === 'placement' && (
                <p className="learning-dir">
                  {placementPassed(attempts)
                    ? 'Placement cleared. You can skip the optional foundations lessons.'
                    : 'Answer all four questions correctly in one attempt to clear the optional foundations unit.'}
                </p>
              )}
              {mode === 'numbers' && (
                <p className="learning-dir">
                  Calculate with ohms, amperes and volts. Each round varies the training load and path
                  resistance.
                </p>
              )}
            </header>
            {mode === 'focus' ? (
              <FocusedAssessment
                key={`${lesson.id}-${form}-${round}`}
                lesson={lesson}
                form={form}
                next={() => pickCase('verification')}
              />
            ) : (
              <AssessmentSession
                key={`${id}-${selected[0]?.id}-${round}`}
                id={id}
                questions={selected}
                mode={mode}
                restart={() => {
                  if (mode === 'numbers') setSeed((value) => value + 1)
                  setRound((value) => value + 1)
                }}
              />
            )}
          </>
        )}
      </div>
    </section>
  )
}

function FocusedAssessment({
  lesson,
  form,
  next,
}: {
  lesson: CourseLesson
  form: 'transfer' | 'verification'
  next: () => void
}) {
  const attempts = useAttempts()
  const [plan] = useState(() =>
    form === 'transfer'
      ? { question: transferCheck(lesson), recheck: false, ready: true }
      : verificationPlan(lesson, attempts),
  )
  if (!plan.ready)
    return (
      <div className="learning-assessment-item">
        <p className="learning-dir">
          You’ve seen the available cases for this skill. Review the lesson and pass its knowledge check,
          then return for a recheck.
        </p>
        <Link className="btn" to={`/learn/${lesson.id}`}>
          Review lesson <ArrowRight size={15} />
        </Link>
      </div>
    )
  return (
    <>
      {plan.recheck && (
        <p className="learning-dir">
          Recheck after review. You’ve seen this case before. A correct unassisted result can verify this
          case once.
        </p>
      )}
      <AssessmentSession
        id={plan.recheck ? recheckId : form === 'verification' ? 'skill-verification' : 'focused-review'}
        mode="focus"
        questions={[plan.question]}
        restart={next}
        allowHint={form === 'transfer'}
      />
    </>
  )
}

function AssessmentSession({
  questions,
  id,
  mode,
  restart,
  allowHint = false,
}: {
  questions: AssessmentQuestion[]
  id: string
  mode: Mode
  restart: () => void
  allowHint?: boolean
}) {
  const attempts = useAttempts()
  const [responses, setResponses] = useState<Record<string, Response>>({})
  const [hints, setHints] = useState<string[]>([])
  const [result, setResult] = useState<boolean[]>()
  const score = result?.filter(Boolean).length
  const done = result !== undefined
  const canSubmit = questions.every((question) => isAnswered(question, responses[question.id]))
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (done || !canSubmit) return
        const assessment = mode === 'placement' ? `${id}/${crypto.randomUUID()}` : id
        const date = new Date().toISOString()
        const scores = questions.map((question) => grade(question, responses[question.id]))
        questions.forEach((question, index) =>
          recordAttempt(
            recordEvidence(
              {
                lesson: question.lesson,
                mode: mode === 'placement' ? 'placement' : 'practice',
                passed: scores[index],
                date,
                assessment,
                question: question.id,
                hints: hints.includes(question.id) ? 1 : 0,
              },
              attempts,
            ),
          ),
        )
        setResult(scores)
      }}
    >
      {questions.map((question, index) => (
        <div className="learning-assessment-item" key={question.id}>
          <QuestionFields
            question={question}
            response={responses[question.id]}
            disabled={done}
            change={(value) => setResponses((previous) => ({ ...previous, [question.id]: value }))}
          />
          {!done && allowHint && !hints.includes(question.id) && (
            <button
              type="button"
              className="btn"
              onClick={() => setHints((previous) => [...previous, question.id])}
            >
              Show reasoning hint
            </button>
          )}
          {!done && hints.includes(question.id) && (
            <p className="learning-dir" role="status">
              List the conditions given in the problem. Check what each answer would establish before
              choosing.
            </p>
          )}
          {done && (
            <>
              <AnswerFeedback question={question} passed={result[index]} />
              {!result[index] && (
                <Link className="learning-review-link" to={`/learn/${question.lesson}`}>
                  Review {lessons.find((lesson) => lesson.id === question.lesson)?.title}{' '}
                  <ArrowRight size={14} />
                </Link>
              )}
            </>
          )}
        </div>
      ))}
      <div className="learning-actions">
        {done ? (
          <>
            <p role="status">
              <strong>
                {score} of {questions.length} correct.
              </strong>
              {mode === 'placement' &&
                (score === questions.length
                  ? ' Foundations placement cleared.'
                  : ' Review the linked lessons and try placement again.')}
            </p>
            <button className="btn" type="button" onClick={restart}>
              {mode === 'focus'
                ? 'Try a different case'
                : mode === 'numbers' || mode === 'mixed'
                  ? 'New set'
                  : 'Retry assessment'}
            </button>
            <Link className="btn" to="/progress">
              Review progress <ArrowRight size={15} />
            </Link>
          </>
        ) : (
          <button className="btn primary" disabled={!canSubmit}>
            Submit answers
          </button>
        )}
      </div>
    </form>
  )
}

function WiringAssessment() {
  const [result, setResult] = useState<ReturnType<typeof gradeWiringAssessment>>()
  const attempts = useAttempts()
  return (
    <>
      <header>
        <h2>Build two independent CAN buses</h2>
        <p className="learning-dir">
          Your wiring workbench draft is graded using its actual terminals, power, and CAN topology.
        </p>
      </header>
      <ol className="wiring-criteria">
        <li>
          Use one battery, one breaker, one PDH, and one Systemcore. Complete the main path and the
          return.
        </li>
        <li>Supply Systemcore and the two motor controllers from separate protected branch pairs.</li>
        <li>Connect SPARK MAX ID 17 to the first bus and Talon FX ID 24 to the second.</li>
        <li>
          Terminate both physical trunks at their ends. Energize the project and verify both devices are
          discovered.
        </li>
      </ol>
      <div className="learning-actions">
        <Link className="btn" to="/simulators/wiring">
          <FlaskConical size={15} /> Open Wiring Workbench
        </Link>
        <button
          className="btn primary"
          type="button"
          onClick={() => {
            const grading = gradeWiringAssessment(readStored<unknown>('workbench-draft', null))
            setResult(grading)
            recordAttempt(
              recordEvidence(
                {
                  lesson: 'build-power-and-data',
                  mode: 'lab',
                  assessment: wiringAssessmentId,
                  question: wiringAssessmentId,
                  passed: grading.every((item) => item.passed),
                  date: new Date().toISOString(),
                },
                attempts,
              ),
            )
          }}
        >
          Grade saved wiring
        </button>
      </div>
      {result && (
        <div className="wire-grade" aria-live="polite">
          <strong>
            {result.every((item) => item.passed)
              ? 'Wiring assessment passed'
              : 'Review your workbench draft'}
          </strong>
          <ul>
            {result.map((item) => (
              <li key={item.criterion}>
                {item.passed ? 'Pass' : 'Needs review'} · {item.criterion}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
