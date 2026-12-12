import { ReferenceBookmark } from '../../app/StudyNotes'
import { ArrowRight, Search, SquareArrowOutUpRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { practicalVideos, videoTopics } from '../../content/practicalVideos'
import { findDocs, findTutorials, findVideos, queryWords } from '../../content/resourceSearch'
import { PracticalVideos } from './PracticalVideos'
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

const types = {
  all: 'All resources',
  tutorials: 'Tutorials',
  docs: 'Official docs',
  videos: 'Practical videos',
} as const
type ResourceType = keyof typeof types

function countLabel(count: number, noun: string) {
  return count + ' ' + noun + (count === 1 ? '' : 's')
}

export function ReferencePage() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('type') ?? 'all'
  const type: ResourceType = Object.hasOwn(types, requested) ? (requested as ResourceType) : 'all'
  const query = params.get('q') ?? ''
  function update(name: string, value: string, replace = false) {
    // Consecutive edits may arrive before React Router commits the previous render.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name === 'type') {
      for (const { field } of fields) next.delete(field)
      next.delete('sort')
    }
    setParams(next, { replace, preventScrollReset: true })
  }
  const search = queryWords(query)
  const matching = findDocs(sources, search).filter(
    (source) =>
      type !== 'docs' ||
      fields.every(({ field }) => !params.get(field) || source[field] === params.get(field)),
  )
  const featuredIds = ['kraken-wiring', 'pdh-specs', 'spark']
  const visibleDocs =
    type === 'all' && !query.trim()
      ? featuredIds.flatMap((id) => matching.filter((doc) => doc.id === id))
      : matching.slice(0, type === 'all' ? 3 : undefined)
  const tutorials = findTutorials(lessons, search)
  const videoLibrary = type === 'videos'
  const topic =
    videoLibrary && Object.hasOwn(videoTopics, params.get('topic') ?? '') ? params.get('topic') : ''
  const requestedSort = videoLibrary ? params.get('sort') : null
  const sort =
    requestedSort === 'title' || requestedSort === 'publisher' || requestedSort === 'topic'
      ? requestedSort
      : search.length
        ? 'relevance'
        : 'topic'
  const videoMatches = findVideos(practicalVideos, search, sort)
  const videos = topic ? videoMatches.filter((video) => video.topic === topic) : videoMatches
  const videoCount = new Set(videos.map((video) => video.youtubeId)).size
  const count = { docs: matching.length, tutorials: tutorials.length, videos: videos.length }
  const all = type === 'all'
  const formulaMatches = definitions.filter((entry) =>
    search.every((word) =>
      [entry.title, entry.formula, entry.explanation].join(' ').toLowerCase().includes(word),
    ),
  )
  return (
    <section className="page learning-page">
      <header className="reference-masthead">
        <h1>Reference library</h1>
        <p className="subtitle">Find a lesson, manufacturer document or hands-on demonstration</p>
        <label className="reference-search">
          <Search size={17} />
          <span className="learning-sr">Search learning resources</span>
          <input
            type="search"
            placeholder="Search by part or task"
            value={query}
            onChange={(e) => update('q', e.target.value, true)}
          />
        </label>
      </header>
      <section className="reference-filters" aria-label="Resource filters">
        <nav className="resource-types" aria-label="Resource type">
          {(Object.keys(types) as ResourceType[]).map((key) => (
            <button
              type="button"
              className="btn"
              key={key}
              aria-pressed={type === key}
              onClick={() => update('type', key === 'all' ? '' : key)}
            >
              {types[key]}
            </button>
          ))}
        </nav>
        {type === 'docs' && (
          <div>
            {fields.map(({ field, title }) => (
              <div className="learning-input" key={field}>
                <label htmlFor={`reference-${field}`}>{title}</label>
                <select
                  id={`reference-${field}`}
                  value={params.get(field) ?? ''}
                  onChange={(e) => update(field, e.currentTarget.value)}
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
        )}
        {videoLibrary && (
          <div className="video-filters">
            <div className="learning-input">
              <label htmlFor="video-topic">Topic</label>
              <select
                id="video-topic"
                value={topic || ''}
                onChange={(e) => update('topic', e.currentTarget.value)}
              >
                <option value="">All topics</option>
                {Object.entries(videoTopics).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label} ({videoMatches.filter((video) => video.topic === key).length})
                  </option>
                ))}
              </select>
            </div>
            <div className="learning-input">
              <label htmlFor="video-sort">Sort by</label>
              <select
                id="video-sort"
                value={sort}
                onChange={(e) =>
                  update('sort', e.currentTarget.value === 'relevance' ? '' : e.currentTarget.value)
                }
              >
                {search.length > 0 && <option value="relevance">Best match</option>}
                <option value="topic">Topic and learning order</option>
                <option value="title">Title (A–Z)</option>
                <option value="publisher">Publisher (A–Z)</option>
              </select>
            </div>
          </div>
        )}
        <div className="reference-result">
          <p role="status">
            {all
              ? [
                  countLabel(count.tutorials, 'tutorial'),
                  countLabel(count.docs, 'document'),
                  countLabel(videoCount, 'video'),
                ].join(' · ')
              : type === 'docs'
                ? `${count.docs} reference${count.docs === 1 ? '' : 's'}`
                : type === 'tutorials'
                  ? countLabel(count.tutorials, 'tutorial')
                  : countLabel(videoCount, 'video') + ' · ' + countLabel(count.videos, 'chapter')}
          </p>
          {(query || requestedSort || fields.some(({ field }) => params.has(field))) && (
            <button
              type="button"
              className="btn"
              onClick={() => setParams(type === 'all' ? {} : { type })}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>
      {(all || type === 'tutorials') && tutorials.length > 0 && (
        <section className="resource-section">
          <header>
            <h2>Tutorials</h2>
            {all && tutorials.length > 3 && (
              <button className="btn" onClick={() => update('type', 'tutorials')}>
                All {tutorials.length} tutorials →
              </button>
            )}
          </header>
          <div className="tutorial-results">
            {tutorials.slice(0, all ? 3 : undefined).map(({ lesson, section }) => (
              <article className="tutorial-result" key={lesson.id}>
                <span className="resource-meta">
                  Unit {String(lesson.unit).padStart(2, '0')} · {lesson.minutes} min
                </span>
                <h3>
                  <Link to={'/learn/' + lesson.id}>{lesson.title}</Link>
                </h3>
                <p>{lesson.goal}</p>
                {section && (
                  <Link
                    className="source-link"
                    to={'/learn/' + lesson.id + '#section-' + (section.index + 1)}
                  >
                    {section.title} →
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {(all || type === 'docs') && matching.length > 0 && (
        <section className="resource-section">
          <header>
            <h2>Official docs</h2>
            {all && matching.length > 3 && (
              <button className="btn" onClick={() => update('type', 'docs')}>
                All {matching.length} documents →
              </button>
            )}
          </header>
          <div className="reference-results">
            {visibleDocs.map((source) => (
              <SourceCard key={source.id} source={source} />
            ))}
          </div>
        </section>
      )}
      {(all || type === 'videos') && videos.length > 0 && (
        <section className="resource-section">
          <header>
            <h2>Practical videos</h2>
            {all && videos.length > 2 && (
              <button className="btn" onClick={() => update('type', 'videos')}>
                All {countLabel(count.videos, 'chapter')} →
              </button>
            )}
          </header>
          <PracticalVideos
            videos={videos.slice(0, all ? 2 : undefined)}
            grouped={videoLibrary && sort === 'topic'}
          />
        </section>
      )}
      {all && formulaMatches.length > 0 && (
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
      {(all
        ? !matching.length && !tutorials.length && !videos.length && !formulaMatches.length
        : !count[type]) && (
        <div className="panel learning-summary">
          <h2>No matching resources</h2>
          <p>Try a device name, a task, or a shorter search.</p>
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
      <h3>
        <a href={source.url} target="_blank" rel="noreferrer">
          {source.title} <SquareArrowOutUpRight size={15} />
        </a>
      </h3>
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
