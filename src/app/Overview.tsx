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
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import './overview.css'

const FullRobotPreview = lazy(() => import('../features/simulators/FullRobotPreview'))

export function SimulatorDirectory() {
  const [group, setGroup] = useState('All')
  return (
    <section className="page directory">
      <h1>Simulators</h1>
      <p className="subtitle">Wire a robot, measure its circuits and track down faults</p>
      <div className="filter-row">
        {['All', ...new Set(benches.map((b) => b.group))].map((name) => (
          <button key={name} aria-pressed={name === group} onClick={() => setGroup(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="bench-grid">
        {(group === 'All' || group === 'Electrical') && <FullRobotCard />}
        {benches
          .filter((b) => group === 'All' || b.group === group)
          .map((b) => (
            <BenchCard key={b.id} bench={b} heading="h2" />
          ))}
      </div>
    </section>
  )
}

function FullRobotCard() {
  return (
    <Link className="bench-card full-robot-card" to="/simulators/wiring?project=mk5i&view=realistic">
      <div>
        <h2>Full robot</h2>
        <p>
          Trace power and both CAN buses through a fully wired Systemcore robot with four SDS MK5i swerve
          modules.
        </p>
        <span className="btn primary">
          Open full robot <ArrowRight size={17} aria-hidden />
        </span>
      </div>
      <div className="full-robot-preview" aria-hidden="true">
        <Suspense fallback={<div className="robot-plan" />}>
          <FullRobotPreview />
        </Suspense>
      </div>
    </Link>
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
        {bench.id === 'hardware' ? <ControllerDrawing /> : <BenchArt kind={bench.id} />}
      </div>
      <div className="bench-copy">
        {Heading === 'h2' && <span className="bench-category">{bench.group}</span>}
        <div>
          <Heading>{bench.title}</Heading>
          <ArrowUpRight size={17} />
        </div>
        <p>{bench.description}</p>
      </div>
    </Link>
  )
}
function SystemcorePreview() {
  const link = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const card = link.current!
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const listeners = new AbortController()
    const { signal } = listeners
    let frame = 0
    let pointer: { x: number; y: number } | null = null

    // Measure the stationary link so the tilt never feeds back into the pointer position.
    function draw() {
      frame = 0
      const box = card.getBoundingClientRect()
      if (box.bottom <= 0 || box.top >= window.innerHeight || !box.width || !box.height) return
      const scroll = Math.min(1, Math.max(0, window.scrollY / box.height))
      const x = pointer ? (2 * (pointer.x - box.left)) / box.width - 1 : 0
      const y = pointer ? (2 * (pointer.y - box.top)) / box.height - 1 : 0
      card.style.setProperty('--pitch', 1.4 * y - 1.2 * scroll + 'deg')
      card.style.setProperty('--yaw', -2 * x + 0.65 * scroll + 'deg')
      card.style.setProperty('--lift', (pointer ? -1 : 0) + 'px')
      card.style.setProperty(
        '--glint',
        (pointer ? 36 * x + 8 * y + 20 * scroll : 100 * scroll - 48) + '%',
      )
      card.style.setProperty('--reflection', pointer ? '1' : String(Math.min(1, scroll * 5)))
    }
    function requestDraw() {
      if (motion.matches && !frame) frame = requestAnimationFrame(draw)
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      requestDraw()
    }
    function leave() {
      pointer = null
      requestDraw()
    }
    card.addEventListener('pointermove', move, { signal })
    card.addEventListener('pointerleave', leave, { signal })
    card.addEventListener('pointercancel', leave, { signal })
    window.addEventListener('blur', leave, { signal })
    window.addEventListener('scroll', requestDraw, { passive: true, signal })
    window.addEventListener('resize', leave, { signal })
    motion.addEventListener('change', leave, { signal })
    requestDraw()
    return () => {
      cancelAnimationFrame(frame)
      listeners.abort()
    }
  }, [])

  return (
    <Link ref={link} className="drawing-wrap" to="/simulators/hardware">
      <span className="drawing-id">Fig. 01 &nbsp; / &nbsp; Systemcore</span>
      <span className="controller-model" aria-hidden="true">
        <ControllerDrawing />
        <span className="controller-reflection">
          <span className="case-light" />
          <span className="relief-light" />
          <span className="display-light" />
        </span>
      </span>
      <span className="drawing-footer">
        <Scan size={16} /> Inspect Systemcore hardware
      </span>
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
                <span className="unit-track" aria-hidden>
                  {course.map((u) => (
                    <i key={u.id} className={u.id <= unit.id ? 'filled' : ''} />
                  ))}
                </span>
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
        <SystemcorePreview />
      </div>
      <div className="overview-index">
        <section>
          <div className="section-title">
            <h2>Workbenches</h2>
            <Link to="/simulators" aria-label="View all simulators">
              View all <span>simulators</span> <ArrowRight />
            </Link>
          </div>
          <div className="bench-grid">
            {benches.slice(0, 3).map((b) => (
              <BenchCard key={b.id} bench={b} />
            ))}
          </div>
        </section>
        <section>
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
      </div>
      <footer className="team-credit">
        <img src="/assets/team-mark.png" alt="" />
        Steel Bronco Robotics · FRC Team 8029
      </footer>
    </section>
  )
}
