import { useRef, useState, useSyncExternalStore } from 'react'
import { Play, ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import { googlePrivacy, youtubeTerms } from '../../app/Policies'
import { videoTopics, watchUrl, type PracticalVideo } from '../../content/practicalVideos'

function subscribeNetwork(update: () => void) {
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return () => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
  }
}

function InspectionFigure({ video }: { video: PracticalVideo }) {
  const seating = video.diagram === 'seat'
  const stripping = video.diagram === 'strip'
  const caption = seating
    ? 'Compare seated depth at the mating face.'
    : stripping
      ? 'Inspect strands at the edge of the jacket.'
      : 'Inspect the conductor at the barrel entrance.'
  return (
    <figure className="inspection-sketch">
      <svg viewBox="0 0 250 72" role="img" aria-label={caption}>
        {seating ? (
          <>
            <path d="M37 22H92V14H157V22H213V59H37Z" fill="#344840" stroke="#b2c2b5" />
            {[61, 109, 157].map((x, i) => (
              <g key={x}>
                <rect x={x} y="30" width="31" height="20" rx="2" fill="#17201c" />
                <rect
                  x={x + (i === 1 ? 8 : 3)}
                  y={i === 1 ? 36 : 32}
                  width={i === 1 ? 15 : 25}
                  height={i === 1 ? 9 : 16}
                  fill={i === 1 ? '#987958' : '#e8bd82'}
                />
              </g>
            ))}
          </>
        ) : (
          <>
            <rect x="15" y="26" width="91" height="23" rx="3" fill="#5483a0" />
            {[30, 35, 40, 45].map((y) => (
              <path key={y} d={`M106 ${y}h73`} stroke="#e6bb87" strokeWidth="2.5" />
            ))}
            {!stripping && (
              <>
                <path d="M127 24h45l10 7h35v12h-35l-10 7h-45Z" fill="#b3bcb7" stroke="#e7ede9" />
                <path d="M137 27v20m12-20v20" stroke="#68736c" />
              </>
            )}
            <path d={stripping ? 'M105 23l12-14h29' : 'M124 23l12-14h29'} fill="none" stroke="#ff797d" />
          </>
        )}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

export function PracticalVideos({
  videos,
  inLesson = false,
  grouped = false,
}: {
  videos: PracticalVideo[]
  inLesson?: boolean
  grouped?: boolean
}) {
  const Title = grouped ? 'h4' : 'h3'
  const [loaded, setLoaded] = useState<string | null>(null)
  const permission = useRef<HTMLDialogElement>(null)
  const pending = useRef<string | null>(null)
  const online = useSyncExternalStore(subscribeNetwork, () => navigator.onLine)
  function renderGrid(chapters: PracticalVideo[]) {
    return (
      <div className="practical-grid">
        {chapters.map((video) => {
          const stamp = Math.floor(video.start / 60) + ':' + String(video.start % 60).padStart(2, '0')
          const active = online && loaded === video.slug
          return (
            <article
              key={video.slug}
              id={inLesson ? 'demo-' + video.slug : undefined}
              className="panel practical-card"
            >
              <Title>{video.title}</Title>
              <p className="resource-meta">
                {video.equipment} · {video.publisher}
              </p>
              <p>{video.prompt}</p>
              <div className="practical-actions">
                <button
                  className="btn"
                  disabled={!online}
                  aria-expanded={active}
                  aria-haspopup={active ? undefined : 'dialog'}
                  onClick={() => {
                    if (active) return setLoaded(null)
                    pending.current = video.slug
                    permission.current?.showModal()
                  }}
                >
                  <Play aria-hidden size={14} />
                  {active
                    ? 'Close player'
                    : online
                      ? video.start
                        ? 'Load video at ' + stamp
                        : 'Load video'
                      : 'Video offline'}
                </button>
                <a className="source-link" href={watchUrl(video)} target="_blank" rel="noreferrer">
                  Watch on YouTube <ExternalLink size={13} aria-hidden />
                </a>
              </div>
              {active && (
                <iframe
                  className="practical-player"
                  title={video.title + ' · ' + video.publisher}
                  src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?start=${video.start}&cc_load_policy=1&playsinline=1&autoplay=0`}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              )}
              <details open={inLesson || !online || undefined} className="inspection-checklist">
                <summary>Checklist and guide</summary>
                {video.diagram && <InspectionFigure video={video} />}
                <ul>
                  {video.checklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <a className="source-link" href={video.guide} target="_blank" rel="noreferrer">
                  {video.guideLabel} ↗
                </a>
                {video.slug === 'inspect-powerpole' && (
                  <p>
                    <a
                      className="source-link"
                      href="https://www.youtube.com/watch?v=bnF6INMdT1M&t=255s"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Second inspection example · 4:15 ↗
                    </a>
                  </p>
                )}
              </details>
              {!inLesson && (
                <Link className="source-link" to={'/learn/' + video.lesson + '#demo-' + video.slug}>
                  Open related tutorial →
                </Link>
              )}
            </article>
          )
        })}
      </div>
    )
  }

  const grid = !grouped
    ? renderGrid(videos)
    : Object.entries(videoTopics).map(([key, label]) => {
        const chapters = videos.filter((video) => video.topic === key)
        if (!chapters.length) return null
        return (
          <section className="video-topic" key={key}>
            <h3 className="video-topic-heading">{label}</h3>
            {renderGrid(chapters)}
          </section>
        )
      })

  return (
    <>
      {grid}
      <dialog ref={permission} aria-label="Load YouTube player?" className="video-permission">
        <h3>Load YouTube player?</h3>
        <p>
          Loading this video connects to Google and YouTube before playback. They receive your IP
          address, browser details and video selection, and may use cookies or show ads.
        </p>
        <p>
          By continuing, you agree to our{' '}
          <Link target="_blank" rel="noreferrer" to="/privacy">
            privacy policy
          </Link>{' '}
          and{' '}
          <a href={youtubeTerms} target="_blank" rel="noreferrer">
            YouTube’s terms
          </a>
          . See{' '}
          <a href={googlePrivacy} target="_blank" rel="noreferrer">
            Google’s privacy policy
          </a>
          . You can use the checklist without loading the video.
        </p>
        <div className="practical-actions">
          <button className="btn" onClick={() => permission.current?.close()}>
            Cancel
          </button>
          <button
            className="btn primary"
            disabled={!online}
            onClick={() => {
              permission.current?.close()
              setLoaded(pending.current)
            }}
          >
            Agree and load video
          </button>
        </div>
      </dialog>
    </>
  )
}
