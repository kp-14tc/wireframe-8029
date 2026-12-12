import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  CircleCheck,
  ChevronRight,
  Scan,
} from 'lucide-react'
import { Link } from 'react-router'
import { lessons, units } from '../content'
import { useAttempts } from './storage'
import ControllerDrawing from '../components/ControllerDrawing'
import { BenchArt } from '../components/BenchArt'
import { benches } from './tools'
import { useState } from 'react'
import './overview.css'

export function SimulatorDirectory() {
  const [group, setGroup] = useState('All')
  return (
    <section className="page directory">
      <h1>Simulators</h1>
      <p className="subtitle">Build, measure and diagnose virtual robot systems.</p>
      <div className="filter-row">
        {['All', ...new Set(benches.map((b) => b.group))].map((name) => (
          <button key={name} aria-pressed={name === group} onClick={() => setGroup(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="bench-grid">
        {benches
          .filter((b) => group === 'All' || b.group === group)
          .map((b) => (
            <BenchCard key={b.id} bench={b} heading="h2" />
          ))}
      </div>
    </section>
  )
}
function BenchCard({
  bench,
  heading: Heading = 'h3',
}: {
  bench: (typeof benches)[number]
  heading?: 'h2' | 'h3'
}) {
  return (
    <Link className="bench-card" to={'/simulators/' + bench.id}>
      <div className="bench-preview">
        <BenchArt kind={bench.id} />
      </div>
      <div className="bench-copy">
        <div>
          <Heading>{bench.title}</Heading>
          <ArrowUpRight size={17} />
        </div>
        <p>{bench.description}</p>
      </div>
    </Link>
  )
}
export default function Overview() {
  const attempts = useAttempts()
  const passed = new Set(attempts.filter((a) => a.passed && a.mode === 'lesson').map((a) => a.lesson))
  const core = lessons.filter((l) => l.unit > 0)
  const unfinished = core.find((l) => !passed.has(l.id))
  const next = unfinished ?? core[core.length - 1]
  const unit = units.find((u) => u.id === next.unit)!
  const within = lessons.filter((l) => l.unit === unit.id)
  const complete = within.filter((l) => passed.has(l.id)).length
  const course = units.filter((u) => u.id > 0)
  const first = Math.min(course.indexOf(unit), Math.max(0, course.length - 3))
  return (
    <section className="page overview">
      <div className="feature">
        <div className="feature-copy">
          <div className="course-tag">
            {unfinished ? (
              <>
                Unit {String(unit.id).padStart(2, '0')} <span>of {course.length}</span>
              </>
            ) : (
              'FRC electrical systems'
            )}
          </div>
          <h2>{unfinished ? unit.title : 'Course complete'}</h2>
          <p>
            {unfinished
              ? unit.summary
              : `You’ve passed all ${core.length} core lessons. Review your results or revisit a unit.`}
          </p>
          <div className="course-actions">
            <Link to={unfinished ? '/learn/' + next.id : '/progress'} className="btn primary">
              {!unfinished ? 'Review my progress' : passed.size ? 'Continue learning' : 'Start learning'}
              <ArrowRight size={17} />
            </Link>
            {unfinished && (
              <div className="unit-meta">
                <span>
                  <BookOpen size={15} />
                  {complete ? `${complete}/${within.length} lessons` : `${within.length} lessons`}
                </span>
                <span>
                  <Clock3 size={15} /> {within.reduce((sum, l) => sum + l.minutes, 0)} min
                </span>
              </div>
            )}
          </div>
        </div>
        <Link className="drawing-wrap" to="/simulators/hardware">
          <ControllerDrawing />
          <span className="drawing-footer">
            <Scan size={16} /> Inspect Systemcore hardware
          </span>
        </Link>
      </div>
      <div className="section-title">
        <h2>Simulation workbenches</h2>
        <Link to="/simulators" aria-label="View all simulators">
          View all <span>simulators</span> <ArrowRight />
        </Link>
      </div>
      <div className="bench-grid">
        {benches.slice(0, 3).map((b) => (
          <BenchCard key={b.id} bench={b} />
        ))}
      </div>
      <div className="section-title">
        <h2>Learning path</h2>
        <Link to="/learn">
          Full curriculum <ArrowRight />
        </Link>
      </div>
      <div className="path-list">
        {course.slice(first, first + 3).map((u) => {
          const ls = lessons.filter((l) => l.unit === u.id)
          const resume = ls.find((l) => !passed.has(l.id))
          const count = ls.filter((l) => passed.has(l.id)).length
          return (
            <Link key={u.id} to={'/learn/' + (resume ?? ls[0]).id}>
              <span className="unit-index">Unit {String(u.id).padStart(2, '0')}</span>
              <b>{u.title}</b>
              <div
                className="unit-progress"
                role="progressbar"
                aria-label={u === unit ? 'Unit progress' : u.title + ' progress'}
                aria-valuenow={count}
                aria-valuemax={ls.length}
                aria-valuemin={0}
              >
                {ls.map((l) => (
                  <i key={l.id} className={passed.has(l.id) ? 'passed' : ''} />
                ))}
              </div>
              <span className="path-count">
                {resume ? (
                  `${count}/${ls.length} lessons`
                ) : (
                  <>
                    <CircleCheck size={15} /> Completed
                  </>
                )}
              </span>
              <ChevronRight size={16} />
            </Link>
          )
        })}
      </div>
    </section>
  )
}
