import { Component, Suspense, useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import './skeleton.css'

const recoveryKey = 'wireframe8029.workspace-recovery'

function Rows({ count }: { count: number }) {
  return (
    <div className="skeleton-rows">
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <span className="skeleton-block" />
        </div>
      ))}
    </div>
  )
}

function WorkspaceSkeleton() {
  const { pathname } = useLocation()
  const lesson = pathname === '/learn' || pathname.startsWith('/learn/')
  const bench = pathname.startsWith('/simulators/') || pathname === '/troubleshooting'
  return (
    <div className="page workspace-skeleton" role="status">
      <span className="learning-sr">Loading {lesson ? 'lesson' : bench ? 'simulator' : 'page'}…</span>
      <div aria-hidden="true" className={lesson ? 'learning-layout' : undefined}>
        {lesson && <Rows count={10} />}
        <div>
          <div className="skeleton-block skeleton-title" />
          <div className="skeleton-block skeleton-subtitle" />
          {bench ? (
            <div className="skeleton-bench">
              <Rows count={9} />
              <div className="skeleton-block" />
              <Rows count={5} />
            </div>
          ) : (
            <>
              <div className="skeleton-block skeleton-panel" />
              <Rows count={6} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function WorkspaceContent({ route, children }: { route: string; children: ReactNode }) {
  useEffect(() => {
    // A new document must actually render the requested tool before it can retry again.
    try {
      if (sessionStorage.getItem(recoveryKey) === route) sessionStorage.removeItem(recoveryKey)
    } catch {
      /* Browser storage may be disabled. */
    }
  }, [route])
  return children
}

export default class WorkspaceBoundary extends Component<
  { route: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    // Lazy route files can disappear during a deployment. Re-enter this URL
    // through its current HTML so the browser gets the current asset names.
    if (
      !navigator.onLine ||
      !/dynamically imported module|importing a module script failed|loading chunk|unable to preload css|error loading dynamically imported module/i.test(
        error.message,
      )
    )
      return
    try {
      if (sessionStorage.getItem(recoveryKey) === this.props.route) return
      sessionStorage.setItem(recoveryKey, this.props.route)
    } catch {
      return
    }
    window.location.reload()
  }

  render() {
    if (this.state.failed)
      return (
        <section className="page">
          <h1>Workspace couldn’t open</h1>
          <p className="subtitle">
            {navigator.onLine
              ? 'Try opening this page again, or choose another simulator.'
              : 'Reconnect to open this workspace, or choose a simulator already available offline.'}
          </p>
          <div className="button-row">
            <button className="btn" onClick={() => window.location.reload()}>
              Try again
            </button>{' '}
            <Link className="btn" to="/simulators">
              Browse simulators
            </Link>
          </div>
        </section>
      )
    return (
      <Suspense fallback={<WorkspaceSkeleton />}>
        <WorkspaceContent route={this.props.route}>{this.props.children}</WorkspaceContent>
      </Suspense>
    )
  }
}
