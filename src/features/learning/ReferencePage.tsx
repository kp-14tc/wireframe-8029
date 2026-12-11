import { ReferenceBookmark } from '../../app/StudyNotes'
import { useState } from 'react'
import { ArrowRight, LibraryBig, Search, SquareArrowOutUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { lessons, sources } from '../../content'

type Source = (typeof sources)[number]
const fields = [
  { field: 'topic', title: 'Topic' },
  { field: 'org', title: 'Organization' },
  { field: 'product', title: 'Hardware or product' },
  { field: 'architecture', title: 'Architecture' },
  { field: 'season', title: 'Season' },
  { field: 'status', title: 'Verification' },
] as const

const definitions = [
  {
    title: 'Loop voltage drop',
    formula: 'ΔV = I(R₊ + R₋)',
    explanation: 'Use the resistance of both conductors and the current in their shared load path.',
    lesson: 'loaded-voltage',
    lab: '/simulators/power',
  },
  {
    title: 'Resistive heating',
    formula: 'P = I²R',
    explanation: 'Local joint heating increases with the square of the current.',
    lesson: 'battery-or-wiring',
    lab: '/simulators/power',
  },
  {
    title: 'CAN termination',
    formula: '120 Ω ∥ 120 Ω ≈ 60 Ω',
    explanation:
      'Measure with power disconnected. Equivalent resistance alone cannot identify terminator position.',
    lesson: 'can-wiring',
    lab: '/simulators/can',
  },
]

export function ReferencePage() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<Partial<Record<(typeof fields)[number]['field'], string>>>({})
  const search = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matching = sources.filter((source) => {
    const text = [
      source.title,
      source.org,
      source.product,
      source.topic,
      source.architecture,
      source.revision,
      ...source.claims,
    ]
      .join(' ')
      .toLowerCase()
    return (
      search.every((word) => text.includes(word)) &&
      fields.every(({ field }) => !filters[field] || source[field] === filters[field])
    )
  })
  const formulaMatches = definitions.filter((entry) =>
    search.every((word) =>
      [entry.title, entry.formula, entry.explanation].join(' ').toLowerCase().includes(word),
    ),
  )
  return (
    <section className="page learning-page">
      <div className="eyebrow">
        <LibraryBig size={14} /> Electrical references
      </div>
      <h1>Reference Library</h1>
      <p className="subtitle">
        Find primary documentation by controller, hardware revision, manufacturer, or season.
      </p>
      <section className="panel reference-filters" aria-label="Source filters">
        <label className="reference-search">
          <Search size={17} />
          <span className="learning-sr">Search references</span>
          <input
            type="search"
            placeholder="Search CAN, Molex, Systemcore…"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        <div>
          {fields.map(({ field, title }) => (
            <div className="learning-input" key={field}>
              <label htmlFor={`reference-${field}`}>{title}</label>
              <select
                id={`reference-${field}`}
                value={filters[field] ?? ''}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  setFilters((current) => ({ ...current, [field]: value }))
                }}
              >
                <option value="">All</option>
                {[...new Set(sources.map((source) => source[field]).filter(Boolean))]
                  .sort()
                  .map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
              </select>
            </div>
          ))}
        </div>
        <div className="reference-result">
          <p role="status">
            {matching.length} reference{matching.length === 1 ? '' : 's'}
          </p>
          {(query || Object.values(filters).some(Boolean)) && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setQuery('')
                setFilters({})
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>
      {!Object.values(filters).some(Boolean) && formulaMatches.length > 0 && (
        <section aria-labelledby="formula-title" className="reference-formulas">
          <h2 id="formula-title">Formulas</h2>
          <div>
            {formulaMatches.map((entry) => (
              <article className="panel" key={entry.title}>
                <h3>{entry.title}</h3>
                <p className="reference-equation">{entry.formula}</p>
                <p>{entry.explanation}</p>
                <div>
                  <Link to={`/learn/${entry.lesson}`}>
                    Lesson <ArrowRight size={13} />
                  </Link>
                  <Link to={entry.lab}>
                    Workbench <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {matching.length ? (
        <div className="reference-results">
          {matching.map((source) => (
            <SourceCard key={source.id} source={source} />
          ))}
        </div>
      ) : (
        <div className="panel learning-summary">
          <h2>No matching sources</h2>
          <p>Try a different term or clear a filter.</p>
        </div>
      )}
    </section>
  )
}

function SourceCard({ source }: { source: Source }) {
  const related = lessons.filter((lesson) => lesson.sources.includes(source.id))
  return (
    <article className="panel reference-card">
      <div className="reference-status">
        <span>{source.topic}</span>
        <span>{source.status}</span>
      </div>
      <h2>
        <a href={source.url} target="_blank" rel="noreferrer">
          {source.title} <SquareArrowOutUpRight size={15} />
        </a>
      </h2>
      <p className="reference-org">
        {source.org} · {source.product}
      </p>
      <ul>
        {source.claims.map((claim) => (
          <li key={claim}>{claim}</li>
        ))}
      </ul>
      <dl>
        <div>
          <dt>Revision</dt>
          <dd>{source.revision}</dd>
        </div>
        <div>
          <dt>Season</dt>
          <dd>{source.season}</dd>
        </div>
        <div>
          <dt>Verified on</dt>
          <dd>
            <time dateTime={source.checked}>{source.checked}</time>
          </dd>
        </div>
        {source.software && (
          <div>
            <dt>Software</dt>
            <dd>{source.software}</dd>
          </div>
        )}
        {source.firmware && (
          <div>
            <dt>Firmware</dt>
            <dd>{source.firmware}</dd>
          </div>
        )}
      </dl>
      <ReferenceBookmark id={source.id} />
      {related.length > 0 && (
        <details>
          <summary>Related lessons ({related.length})</summary>
          <ul>
            {related.map((lesson) => (
              <li key={lesson.id}>
                <Link to={`/learn/${lesson.id}`}>{lesson.title}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  )
}
