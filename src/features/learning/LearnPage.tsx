import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  FlaskConical,
  SquareArrowOutUpRight,
} from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { recordAttempt, useAttempts } from '../../app/storage'
import { lessons, sources, units, type CourseLesson } from '../../content'
import {
  grade,
  isAnswered,
  knowledgeCheck,
  lessonCompleted,
  placementPassed,
  recordEvidence,
  skillRecord,
  type Response,
} from './assessment'
import { practicalVideos } from '../../content/practicalVideos'
import { ContactDiagram } from '../simulators/HarnessInspection'
import { PracticalVideos } from './PracticalVideos'
import { LessonNote } from '../../app/StudyNotes'
import { LessonDiagram } from './LessonDiagram'
import { ArchitectureDiagram } from './ArchitectureDiagram'
import { AnswerFeedback, QuestionFields } from './QuestionFields'

function wasPlaced(attempts: ReturnType<typeof useAttempts>, lesson: CourseLesson) {
  return lesson.unit === 0 && placementPassed(attempts)
}

export function LearnPage() {
  const { lessonId } = useParams()
  const [unitsOpen, setUnitsOpen] = useState(false)
  const attempts = useAttempts()
  const recommended =
    lessons.find((lesson) => lesson.unit > 0 && !lessonCompleted(attempts, lesson.id)) ?? lessons[0]
  const lesson = lessonId ? lessons.find((item) => item.id === lessonId) : recommended
  if (!lesson)
    return (
      <section className="page">
        <h1>Lesson unavailable</h1>
        <p className="subtitle">Find a lesson in the curriculum.</p>
        <Link className="btn" to="/learn">
          Open curriculum
        </Link>
      </section>
    )
  const unit = units.find((item) => item.id === lesson.unit)!
  return (
    <section className="page learning-page">
      <div className="learning-layout">
        <button
          type="button"
          className="btn course-toggle"
          aria-expanded={unitsOpen}
          aria-controls="course-units"
          onClick={() => setUnitsOpen(!unitsOpen)}
        >
          Course units <ChevronDown aria-hidden />
        </button>
        <nav id="course-units" className="learning-nav" aria-label="Course units">
          <Link className="find-tutorials" to="/reference?type=tutorials">
            Search tutorials →
          </Link>
          {units.map((item) => {
            const within = lessons.filter((candidate) => candidate.unit === item.id)
            const completed = within.filter((candidate) =>
              lessonCompleted(attempts, candidate.id),
            ).length
            return (
              <details key={`${lesson.id}-${item.id}`} open={item.id === unit.id}>
                <summary>
                  <span className="learn-unit-number">{String(item.id).padStart(2, '0')}</span>
                  <span>
                    {item.title}
                    {completed === within.length && <span className="learning-sr">, completed</span>}
                  </span>
                  <ChevronDown size={13} aria-hidden="true" />
                </summary>
                {within.map((candidate) => (
                  <Link
                    key={candidate.id}
                    to={`/learn/${candidate.id}`}
                    onClick={() => setUnitsOpen(false)}
                    aria-current={candidate.id === lesson.id ? 'page' : undefined}
                  >
                    {lessonCompleted(attempts, candidate.id) && (
                      <Check size={13} aria-label="Completed" />
                    )}
                    {candidate.title}
                  </Link>
                ))}
              </details>
            )
          })}
        </nav>
        <LessonViewer key={lesson.id} lesson={lesson} attempts={attempts} />
      </div>
    </section>
  )
}

function LessonViewer({
  lesson,
  attempts,
}: {
  lesson: CourseLesson
  attempts: ReturnType<typeof useAttempts>
}) {
  const index = lessons.findIndex((item) => item.id === lesson.id)
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const frame = requestAnimationFrame(() =>
      document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [hash, lesson.id])
  const demonstrations = practicalVideos.filter((v) => v.lesson === lesson.id)
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  const unit = units.find((item) => item.id === lesson.unit)!
  const completed = lessonCompleted(attempts, lesson.id)
  const skill = skillRecord(attempts, lesson.id)
  const transferAttempted = attempts.some((attempt) => attempt.question === `transfer-${lesson.id}`)
  const related = sources.filter((source) => lesson.sources.includes(source.id))
  return (
    <article className="lesson-view">
      <header className="lesson-header">
        <div className="lesson-meta">
          <span>
            Unit {String(unit.id).padStart(2, '0')} · {unit.title}
          </span>
          <span>
            <Clock3 size={14} /> {lesson.minutes} min
          </span>
          <span>
            {completed ? 'Completed' : wasPlaced(attempts, lesson) ? 'Placement cleared' : 'Lesson'}
          </span>
        </div>
        <h1>{lesson.title}</h1>
        <p>{lesson.goal}</p>
      </header>
      <div className="lesson-body">
        {lesson.prerequisites.length > 0 && (
          <section className="lesson-prereqs" aria-label="Prerequisites">
            <h3>Before this lesson</h3>
            <ul>
              {lesson.prerequisites.map((id) => {
                const requirement = lessons.find((item) => item.id === id)!
                const ready = lessonCompleted(attempts, id) || wasPlaced(attempts, requirement)
                return (
                  <li key={id}>
                    <Link to={`/learn/${id}`}>{requirement.title}</Link>
                    <span>{ready ? 'Ready' : 'Review recommended'}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        <div className="lesson-problem">
          <h3>Engineering problem</h3>
          <p>{lesson.problem}</p>
        </div>
        {lesson.diagram === 'architecture' ? <ArchitectureDiagram /> : <LessonDiagram lesson={lesson} />}
        {lesson.sections.map((section, i) => (
          <section id={'section-' + (i + 1)} className="lesson-instruction" key={section.title}>
            <h3>{section.title}</h3>
            <p>{section.body}</p>
          </section>
        ))}
        {demonstrations.length > 0 && (
          <section id="demonstrations" className="lesson-demonstrations">
            <h2>Practical demonstrations</h2>
            <PracticalVideos videos={demonstrations} inLesson />
            {lesson.id === 'harness-inspection' && (
              <details className="sample-comparison">
                <summary>Compare three open-barrel crimp samples</summary>
                <p>
                  In this training drawing, the inner wings grip the conductor and the rear wings support
                  the jacket.
                </p>
                {(['Seated', 'Insulation under conductor wings', 'Damaged conductor'] as const).map(
                  (condition, i) => (
                    <figure key={condition}>
                      <ContactDiagram condition={condition} guided={false} view="section" />
                      <figcaption>
                        {
                          [
                            'Reference sample · bare strands under the conductor wings',
                            'Reject · insulation under the conductor wings',
                            'Reject · broken strands at the jacket',
                          ][i]
                        }
                      </figcaption>
                    </figure>
                  ),
                )}
              </details>
            )}
          </section>
        )}
        <section className="lesson-exercise">
          <h3>Guided exercise</h3>
          <p>{lesson.exercise}</p>
          {lesson.lab && (
            <Link className="btn" to={lesson.lab}>
              <FlaskConical size={15} /> Open workbench <ArrowRight size={15} />
            </Link>
          )}
        </section>
        <p className="lesson-takeaway">
          <strong>Takeaway</strong> {lesson.takeaway}
        </p>
        <LessonNote key={lesson.id} id={lesson.id} />
        <LessonCheck lesson={lesson} attempts={attempts} />
        <div className="lesson-practice-link">
          <span>Skill level · {skill.level}</span>
          <Link
            className="btn"
            to={`/practice?lesson=${lesson.id}${transferAttempted ? '&case=verification' : ''}`}
          >
            Try independent practice <ArrowRight size={15} />
          </Link>
        </div>
        <section className="lesson-references">
          <h3>Technical references</h3>
          <ul>
            {related.map((source) => (
              <li key={source.id}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.title} <SquareArrowOutUpRight size={13} />
                </a>
                <p>
                  {source.org} · {source.status} · {source.season}
                </p>
              </li>
            ))}
          </ul>
          <Link to="/reference">
            Browse the reference library <ArrowRight size={14} />
          </Link>
        </section>
      </div>
      <footer className="lesson-navigation">
        {previous ? (
          <Link className="btn" to={`/learn/${previous.id}`}>
            <ArrowLeft size={15} /> Previous lesson
          </Link>
        ) : (
          <Link className="btn" to="/practice?mode=placement">
            <ArrowLeft size={15} /> Foundations placement
          </Link>
        )}
        {next ? (
          <Link className="btn primary" to={`/learn/${next.id}`}>
            Next lesson <ArrowRight size={15} />
          </Link>
        ) : (
          <Link className="btn primary" to="/progress">
            View progress <ArrowRight size={15} />
          </Link>
        )}
      </footer>
    </article>
  )
}

function LessonCheck({
  lesson,
  attempts,
}: {
  lesson: CourseLesson
  attempts: ReturnType<typeof useAttempts>
}) {
  const question = knowledgeCheck(lesson)
  const [response, setResponse] = useState<Response>()
  const [result, setResult] = useState<boolean>()
  return (
    <section className="lesson-check" aria-labelledby="check-title">
      <h3 id="check-title">Knowledge check</h3>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (result !== undefined || !isAnswered(question, response)) return
          const passed = grade(question, response)
          recordAttempt(
            recordEvidence(
              {
                lesson: lesson.id,
                mode: 'lesson',
                passed,
                date: new Date().toISOString(),
                assessment: 'lesson-check',
                question: question.id,
              },
              attempts,
            ),
          )
          setResult(passed)
        }}
      >
        <QuestionFields
          question={question}
          response={response}
          change={setResponse}
          disabled={result !== undefined}
        />
        {result === undefined && (
          <button className="btn primary" disabled={!isAnswered(question, response)}>
            Check answer
          </button>
        )}
        <div aria-live="polite">
          {result !== undefined && <AnswerFeedback question={question} passed={result} />}
        </div>
        {result === false && (
          <button
            className="btn"
            type="button"
            onClick={() => {
              setResponse(undefined)
              setResult(undefined)
            }}
          >
            Try again
          </button>
        )}
      </form>
    </section>
  )
}
