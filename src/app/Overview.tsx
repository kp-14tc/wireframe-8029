import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  FlaskConical,
  Layers3,
  ChevronRight,
  ScanLine,
} from 'lucide-react'
import { Link } from 'react-router'
import { lessons, units } from '../content'
import { useAttempts } from './storage'
import ControllerDrawing from '../components/ControllerDrawing'
import { BenchArt } from '../components/BenchArt'
import { benches } from './tools'
import { useState } from 'react'

export function SimulatorDirectory() {
  const [group, setGroup] = useState('All')
  return (
    <section className="page">
      <div className="eyebrow">
        <FlaskConical size={14} /> Engineering workspace
      </div>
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
            <BenchCard key={b.id} bench={b} />
          ))}
      </div>
    </section>
  )
}
function BenchCard({ bench }: { bench: (typeof benches)[number] }) {
  return (
    <Link className="bench-card" to={'/simulators/' + bench.id}>
      <div className="bench-preview">
        <BenchArt kind={bench.id} />
      </div>
      <div className="bench-copy">
        <div>
          <h3>{bench.title}</h3>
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
  const count = within.filter((l) => passed.has(l.id)).length
  return (
    <section className="page overview">
      <header className="page-heading">
        <div>
          <div className="eyebrow">
            <i /> Training workspace
          </div>
          <h1>Workspace overview</h1>
          <p className="subtitle">
            Study a Systemcore robot, build its circuits and test your diagnosis.
          </p>
        </div>
      </header>
      <div className="feature">
        <div className="feature-main">
          <div className="feature-copy">
            <div className="course-tag">
              <span className="tag-line" /> {unfinished ? 'CURRENT UNIT' : 'CORE COURSE COMPLETE'}{' '}
              <span>/</span> {String(unit.id).padStart(2, '0')}
            </div>
            <h2>{unit.title}</h2>
            <p>
              {unit.id === 1
                ? 'Trace power and communication from the robot battery to the Systemcore and motor controllers.'
                : unit.summary}
            </p>
            <Link to={unfinished ? '/learn/' + next.id : '/progress'} className="btn primary">
              {!unfinished ? 'Review my progress' : passed.size ? 'Continue learning' : 'Start learning'}
              <ArrowRight size={16} />
            </Link>
          </div>
          <Link className="drawing-wrap" to="/simulators/hardware">
            <ControllerDrawing />
            <span className="drawing-footer">
              <span>
                <b /> Inspect Systemcore hardware
              </span>
              <ScanLine size={14} />
            </span>
          </Link>
        </div>
        <div className="feature-footer">
          <span>
            <BookOpen />
            {within.length} lessons
          </span>
          <span>
            <Clock3 />
            {within.reduce((sum, l) => sum + l.minutes, 0)} min
          </span>
          <div className="unit-progress">
            <span>Unit progress</span>
            <div
              role="progressbar"
              aria-label="Unit progress"
              aria-valuenow={count}
              aria-valuemax={within.length}
              aria-valuemin={0}
            >
              <i style={{ width: (count / within.length) * 100 + '%' }} />
            </div>
            <span>
              {count}/{within.length}
            </span>
          </div>
        </div>
      </div>
      <div className="section-title">
        <h2>Simulation workbenches</h2>
        <Link to="/simulators">
          View all simulators <ArrowRight />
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
        {units
          .filter((u) => u.id > 0)
          .slice(0, 3)
          .map((u) => {
            const ls = lessons.filter((l) => l.unit === u.id)
            return (
              <Link key={u.id} to={'/learn/' + ls[0].id}>
                <span className="unit-index">{String(u.id).padStart(2, '0')}</span>
                <div>
                  <b>{u.title}</b>
                  <small>{ls.length} lessons</small>
                </div>
                <span className="path-tag">
                  <Layers3 size={13} />
                  {ls.every((l) => passed.has(l.id)) ? 'Completed' : 'Course unit'}
                </span>
                <ChevronRight size={16} />
              </Link>
            )
          })}
      </div>
    </section>
  )
}
