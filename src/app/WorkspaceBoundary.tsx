import { Component, Suspense, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'

const recoveryKey = 'wireframe8029.workspace-recovery'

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
              Simulator directory
            </Link>
          </div>
        </section>
      )
    return (
      <Suspense
        fallback={
          <p className="page" role="status">
            Opening workspace…
          </p>
        }
      >
        <WorkspaceContent route={this.props.route}>{this.props.children}</WorkspaceContent>
      </Suspense>
    )
  }
}
