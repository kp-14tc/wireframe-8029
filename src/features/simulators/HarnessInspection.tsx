import { useState } from 'react'
import { recordAttempt, useAttempts } from '../../app/storage'

export const workmanship = [
  'Seated',
  'Backed out',
  'Reversed',
  'Exposed copper',
  'Insulation under conductor wings',
  'No strain relief',
  'Damaged conductor',
] as const
type Condition = (typeof workmanship)[number]

const observations: Record<Condition, string> = {
  Seated:
    'The receptacle reaches the mating stop. Bare strands are under the inner wings and the jacket is under the rear wings.',
  'Backed out':
    'The center terminal sits farther from the mating face than its neighbors. There is a gap between the contact and its forward stop.',
  Reversed:
    'The contact retention feature faces down while the housing latch window is above the contact.',
  'Exposed copper': 'Uncovered strands extend behind the terminal and outside its insulation wings.',
  'Insulation under conductor wings':
    'The jacket reaches the inner crimp wings, covering the strands at their electrical contact point.',
  'No strain relief': 'The rear wings are open with a visible gap around the jacket.',
  'Damaged conductor': 'Several strands are interrupted where their insulation ends.',
}

export function ContactDiagram({
  condition,
  view,
  guided,
}: {
  condition: Condition
  view: 'face' | 'section'
  guided: boolean
}) {
  const offset = condition === 'Backed out' ? 37 : 0
  const insulation =
    condition === 'Exposed copper' ? 340 : condition === 'Insulation under conductor wings' ? 205 : 280
  const broken = condition === 'Damaged conductor'
  const reverse = condition === 'Reversed'
  const openWings = condition === 'No strain relief'
  return (
    <svg
      className="sim-contact-diagram"
      viewBox="0 0 420 176"
      role="img"
      aria-label={observations[condition]}
    >
      <rect width={420} height={176} rx={8} fill="#11191b" />
      {[24, 48, 72, 96, 120, 144, 168].map((y) => (
        <path key={y} d={`M0 ${y}H420`} stroke="#1d2a2d" />
      ))}
      {view === 'face' ? (
        <>
          <path
            d="M57 55h97V36h112v19h97l17 17v66H40V72Z"
            fill="#263639"
            stroke="#799496"
            strokeWidth={2}
          />
          <path d="M151 55h118l-13 12h-92Z" fill="#557075" />
          {[100, 210, 320].map((x, index) => (
            <g key={x}>
              <rect
                x={x - 37}
                y={76}
                width={74}
                height={46}
                rx={7}
                fill="#121d20"
                stroke="#6c8589"
                strokeWidth={2}
              />
              <rect
                x={x - 22}
                y={87}
                width={44}
                height={24}
                rx={4}
                fill={index === 1 && offset ? '#785e42' : '#e3b16d'}
                stroke="#b48e62"
                strokeWidth={index === 1 && offset ? 1 : 2}
              />
              <path d={`M${x - 14} 99h28`} stroke="#30271c" strokeWidth={4} />
              <path
                d={`M${x - 15} ${index === 1 && reverse ? 109 : 89}h12`}
                stroke="#ffe3b5"
                strokeWidth={3}
              />
            </g>
          ))}
          {guided && (
            <text x={210} y={156} textAnchor="middle" fill="#a7bcbc" fontSize={11}>
              Mating face · keyed latch at top
            </text>
          )}
        </>
      ) : (
        <>
          <path
            d="M24 58H147V43h106v15H390v13H43v45h347v13H24Z"
            fill="#35494d"
            stroke="#799496"
            strokeWidth={2}
          />
          <path d="M56 78v27m77-33v10m0 23v10" stroke="#9cbbc0" strokeWidth={2} strokeDasharray="3 3" />
          <g transform={`translate(${offset} 0)`}>
            <path
              d={`M${insulation} 89h${423 - insulation - offset}v17h-${423 - insulation - offset}`}
              fill="#428bab"
              stroke="#7fccde"
              strokeWidth={1.2}
            />
            {[92, 97, 102].map((y) => (
              <path
                key={y}
                d={
                  broken
                    ? `M203 ${y}h42m9 0h${Math.max(23, insulation - 214)}`
                    : `M203 ${y}h${Math.max(60, insulation - 190)}`
                }
                stroke="#eea669"
                strokeWidth={1.8}
              />
            ))}
            <path
              d="M57 88h73l17 7h116v9H145l-17 8H57v-7h63l12-9-12-2H57Z"
              fill="#c89955"
              stroke="#ffe0a3"
              strokeWidth={1.1}
            />
            <path
              d={reverse ? 'M126 105l17 14 26-14' : 'M126 94l17-14 26 14'}
              fill="#e2ad69"
              stroke="#ffdeab"
              strokeWidth={1.3}
            />
            <path d="M220 104v-9q8-13 19 0v9" fill="none" stroke="#ffe0a3" strokeWidth={3} />
            {openWings ? (
              <path d="M276 106v-9l-7-12m30 21v-9l7-12" fill="none" stroke="#ffe0a3" strokeWidth={3} />
            ) : (
              <path d="M276 105v-10q11-18 25 0v10" fill="none" stroke="#ffe0a3" strokeWidth={3} />
            )}
          </g>
          {guided && (
            <>
              <path
                d="M126 31h25l-8 44m82 64v-27m59 27v-26"
                fill="none"
                stroke="#8fafb3"
                strokeWidth={1.2}
              />
              <text x={54} y={34} fill="#bad2d2" fontSize={11}>
                Retention feature
              </text>
              <text x={160} y={154} fill="#bad2d2" fontSize={11}>
                Conductor wings
              </text>
              <text x={277} y={154} fill="#bad2d2" fontSize={11}>
                Insulation wings
              </text>
            </>
          )}
        </>
      )}
    </svg>
  )
}

const samples = workmanship.filter((condition) => condition !== 'Seated')
export function HarnessIdentification() {
  const [sample, setSample] = useState(0)
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [active, setActive] = useState(false)
  const previousAttempts = useAttempts()
  const condition = samples[sample]
  const passed = answer === condition
  const question = `harness-defect-${sample}`
  return (
    <details
      open={active}
      onToggle={(event) => setActive(event.currentTarget.open)}
      className="sim-defect-challenge"
    >
      <summary>Identify a workmanship defect</summary>
      {active && (
        <div className="sim-defect-body">
          <p className="sim-muted">
            Inspect the contact against the housing and conductor. Choose the defect shown.
          </p>
          <ContactDiagram condition={condition} view="section" guided={false} />
          <label className="sim-field">
            <span>Which defect is shown?</span>
            <select
              aria-label="Which defect is shown?"
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value)
                setSubmitted(false)
              }}
            >
              <option value="">Choose the defect</option>
              {samples.map((choice) => (
                <option key={choice}>{choice}</option>
              ))}
            </select>
          </label>
          <div className="sim-chart-controls">
            <button
              className="btn primary"
              disabled={!answer || submitted}
              onClick={() => {
                recordAttempt({
                  lesson: 'harness-inspection',
                  mode: 'lab',
                  date: new Date().toISOString(),
                  passed,
                  assessment: 'harness-defect',
                  question,
                  firstTry: !previousAttempts.some((attempt) => attempt.question === question),
                })
                setSubmitted(true)
              }}
            >
              Submit identification
            </button>
            <button
              className="btn"
              onClick={() => {
                setSample((value) => (value + 1) % samples.length)
                setAnswer('')
                setSubmitted(false)
              }}
            >
              Next image
            </button>
          </div>
          {submitted && (
            <p role="status" className={passed ? 'sim-success' : 'sim-error'}>
              {passed ? 'Correct. ' : `${condition}. `}
              {observations[condition]}
            </p>
          )}
        </div>
      )}
    </details>
  )
}
