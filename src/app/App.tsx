import { lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Route, Routes, NavLink, Link, useLocation } from 'react-router'
import {
  Activity,
  BookOpen,
  BookOpenCheck,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Compass,
  FlaskConical,
  Flag,
  LayoutDashboard,
  LibraryBig,
  Menu,
  PanelLeft,
  Settings2,
  Sun,
  Moon,
  X,
  SquareTerminal,
} from 'lucide-react'
import Overview, { SimulatorDirectory } from './Overview'
import { readStored, useStorageLimited, writeStored } from './storage'
import { benches } from './tools'
import WorkspaceBoundary from './WorkspaceBoundary'
import { FirstVisitGuide, Walkthrough } from './Walkthrough'
import { directorySteps, simulatorSteps, siteSteps, troubleshootingSteps } from './walkthroughs'
import OfflinePanel from './OfflinePanel'
import { SavedNotes } from './StudyNotes'
import '../styles/learning.css'
const LearnPage = lazy(() =>
  import('../features/learning/LearnPage').then((m) => ({ default: m.LearnPage })),
)
const PracticePage = lazy(() =>
  import('../features/learning/PracticePage').then((m) => ({ default: m.PracticePage })),
)
const ProgressPage = lazy(() =>
  import('../features/learning/ProgressPage').then((m) => ({ default: m.ProgressPage })),
)
const ReferencePage = lazy(() =>
  import('../features/learning/ReferencePage').then((m) => ({ default: m.ReferencePage })),
)
const Simulator = lazy(() => import('../features/simulators/SimulatorPage'))
const Troubleshooting = lazy(() => import('../features/simulators/TroubleshootingPage'))
const FormulaSheet = lazy(() => import('../features/applied/FormulaSheet'))
const RuleReview = lazy(() => import('../features/applied/RuleReview'))
const NetworkLab = lazy(() => import('../features/network/NetworkLab'))
const CanLinkLab = lazy(() => import('../features/controller/CanLinkLab'))
const ControllerSetup = lazy(() => import('../features/controller/ControllerSetup'))
const Applied = lazy(() => import('../features/applied/Applied'))
const navigation = [
  {
    label: 'Training',
    links: [
      { path: '/', title: 'Overview', icon: LayoutDashboard },
      { path: '/learn', title: 'Learn', icon: BookOpen },
      { path: '/practice', title: 'Practice', icon: BookOpenCheck },
    ],
  },
  {
    label: 'Workspace',
    links: [
      { path: '/simulators', title: 'Simulators', icon: FlaskConical },
      { path: '/troubleshooting', title: 'Troubleshooting lab', icon: Activity },
      { path: '/reference', title: 'Reference library', icon: LibraryBig },
    ],
  },
  {
    label: 'Personal',
    links: [
      { path: '/progress', title: 'My progress', icon: ChartNoAxesColumnIncreasing },
      { path: '/settings', title: 'Settings', icon: Settings2 },
    ],
  },
]
function Settings({ theme, change }: { theme: string; change: (theme: string) => void }) {
  return (
    <section className="page">
      <h1>Settings</h1>
      <p className="subtitle">Choose how the training workspace appears on this device.</p>
      <div className="settings-panel panel">
        <h2>Appearance</h2>
        <div className="filter-row">
          {['dark', 'light'].map((t) => (
            <button key={t} aria-pressed={t === theme} onClick={() => change(t)}>
              {t === 'dark' ? <Moon size={16} /> : <Sun size={16} />} {t === 'dark' ? 'Dark' : 'Light'}
            </button>
          ))}
        </div>
        <hr />
        <h2>Local workspace</h2>
        <p>
          Lesson results, practice history and saved projects are stored in this browser profile. Use the
          wiring workbench to export a project and the progress page to review your learning record.
        </p>
        <Link className="btn" to="/progress">
          View my progress <ChevronRight size={16} />
        </Link>
        <OfflinePanel />
      </div>
    </section>
  )
}
export default function App() {
  const { pathname, search, key: locationKey } = useLocation()
  const [welcomeEntry, setWelcomeEntry] = useState(() =>
    readStored('walkthrough-seen', false) ? null : locationKey,
  )
  const [tour, setTour] = useState<{ scope: 'site' | 'page'; entry: string } | null>(null)
  const bench = benches.find((item) => pathname.replace(/\/$/, '') === '/simulators/' + item.id)
  const directory = pathname.replace(/\/$/, '') === '/simulators'
  const troubleshooting = pathname.replace(/\/$/, '') === '/troubleshooting'
  const pageSteps = bench
    ? simulatorSteps[bench.id]
    : directory
      ? directorySteps
      : troubleshooting
        ? troubleshootingSteps
        : siteSteps
  const siteTour = tour?.scope === 'site' || pageSteps === siteSteps
  function startTour(scope: 'site' | 'page') {
    setWelcomeEntry(null)
    setTour({ scope, entry: locationKey })
  }
  useEffect(() => {
    if (welcomeEntry === locationKey) writeStored('walkthrough-seen', true)
    else if (welcomeEntry !== null) setWelcomeEntry(null)
    if (tour && tour.entry !== locationKey) setTour(null)
  }, [locationKey, welcomeEntry, tour])
  // The circuit tabs share one project and undo history.
  const boundaryKey = /^\/simulators\/(wiring|power|can|meter|logs)\/?$/.test(pathname)
    ? 'circuit' + search
    : pathname
  const [theme, setTheme] = useState(() =>
    readStored<string>('theme', 'dark') === 'light' ? 'light' : 'dark',
  )
  const [open, setOpen] = useState(false)
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 840px)').matches)
  const navRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const q = window.matchMedia('(max-width: 840px)')
    const resize = () => {
      setNarrow(q.matches)
      if (!q.matches) setOpen(false)
    }
    q.addEventListener('change', resize)
    return () => q.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    if (!open || !narrow) return
    const node = navRef.current
    node?.querySelector<HTMLElement>('.active')?.focus()
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !node) return
      const items = node.querySelectorAll<HTMLElement>('a,button')
      if (!items.length) return
      const first = items[0],
        last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      menuRef.current?.focus()
    }
  }, [open, narrow])
  const [collapsed, setCollapsed] = useState(
    () => readStored<boolean>('sidebar-collapsed', false) === true,
  )
  const limited = useStorageLimited()
  const current = navigation
    .flatMap((n) => n.links)
    .find((n) => (n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)))
  const toolTitle = bench?.title
  const welcome = welcomeEntry === locationKey
  const home = pathname === '/'
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = (toolTitle ?? current?.title ?? 'Workspace') + ' | Wireframe 8029'
  }, [pathname, current?.title, toolTitle])
  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [open])
  function change(t: string) {
    setTheme(t)
    writeStored('theme', t)
  }
  function toggle() {
    if (window.matchMedia('(max-width: 840px)').matches) {
      setOpen(!open)
      return
    }
    setCollapsed(!collapsed)
    writeStored('sidebar-collapsed', !collapsed)
  }
  return (
    <div className={'shell ' + (open ? 'nav-open ' : '') + (collapsed ? 'nav-compact' : '')}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {open && (
        <button aria-label="Close navigation" className="nav-scrim" onClick={() => setOpen(false)} />
      )}
      <aside ref={navRef} className="sidebar" inert={narrow && !open} id="workspace-navigation">
        {open && (
          <button className="drawer-close" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X size={16} />
          </button>
        )}
        <Link
          className="brand"
          aria-label={collapsed && !narrow ? 'Wireframe 8029 Electrical Systems home' : undefined}
          to="/"
          onClick={() => setOpen(false)}
        >
          <img
            src={
              theme === 'light' ? '/assets/wf-8029-light-theme.png' : '/assets/wf-8029-transparent.png'
            }
            alt=""
          />
          <span>
            Wireframe <b>8029</b>
            <small>ELECTRICAL SYSTEMS</small>
          </span>
        </Link>
        <nav aria-label="Main navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.links.map((n) => (
                <NavLink
                  end={n.path === '/'}
                  key={n.path}
                  to={n.path}
                  title={n.title}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                >
                  <n.icon size={17} />
                  <span>{n.title}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="team-sign">
          <img src="/assets/team-mark.png" alt="" />
          <div>
            Steel Bronco Robotics<small>FRC TEAM 8029</small>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            ref={menuRef}
            aria-controls="workspace-navigation"
            aria-expanded={narrow ? open : !collapsed}
            className="menu-button"
            aria-label="Toggle navigation"
            onClick={toggle}
          >
            {open ? (
              <X />
            ) : (
              <>
                <Menu className="mobile-icon" />
                <PanelLeft className="desktop-icon" />
              </>
            )}
          </button>
          {home ? (
            <h1 className="breadcrumbs">Workspace overview</h1>
          ) : (
            <div className="breadcrumbs">
              <Link to="/" aria-label="Workspace overview">
                Workspace
              </Link>
              <ChevronRight />
              {toolTitle ? (
                <Link to="/simulators">Simulator directory</Link>
              ) : (
                <span>{current?.title ?? 'Page'}</span>
              )}
            </div>
          )}
          <div className="season">
            <Flag size={14} aria-hidden /> 2027 season
          </div>
          {home && welcome ? (
            <FirstVisitGuide onStart={() => startTour('site')} onDismiss={() => setWelcomeEntry(null)} />
          ) : (
            <button
              type="button"
              className="walkthrough-launch"
              aria-haspopup="dialog"
              onClick={() => startTour('page')}
            >
              <Compass size={16} aria-hidden /> Walkthrough
            </button>
          )}
          <button
            className="theme-toggle"
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
            onClick={() => change(nextTheme)}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>
        <main id="main" tabIndex={-1}>
          {!home && welcome && (
            <FirstVisitGuide onStart={() => startTour('site')} onDismiss={() => setWelcomeEntry(null)} />
          )}
          {tour?.entry === locationKey && (
            <Walkthrough
              name={
                siteTour
                  ? 'Site walkthrough'
                  : (bench?.title ?? (troubleshooting ? 'Troubleshooting lab' : 'Simulator directory'))
              }
              steps={siteTour ? siteSteps : pageSteps}
              onClose={() => setTour(null)}
            />
          )}
          {limited && (
            <p role="status" className="storage-notice">
              Browser storage is unavailable. Changes last for this session.
            </p>
          )}
          <WorkspaceBoundary key={boundaryKey} route={pathname + search}>
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/:lessonId" element={<LearnPage />} />
              <Route path="/practice" element={<PracticePage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route
                path="/reference"
                element={
                  <>
                    <ReferencePage />
                    <div className="notes-block">
                      <Link className="btn" to="/reference/rules">
                        Review season rules against your wiring draft →
                      </Link>{' '}
                      <Link className="btn" to="/reference/equations">
                        Electrical calculations →
                      </Link>
                    </div>
                  </>
                }
              />
              <Route path="/reference/equations" element={<FormulaSheet />} />
              <Route path="/reference/rules" element={<RuleReview />} />
              <Route path="/simulators" element={<SimulatorDirectory />} />
              {['hardware', 'migration', 'layout', 'capstone'].map((slug) => (
                <Route key={slug} path={'/simulators/' + slug} element={<Applied tool={slug} />} />
              ))}
              <Route path="/simulators/network" element={<NetworkLab />} />
              <Route path="/simulators/can-link" element={<CanLinkLab />} />
              <Route path="/simulators/configuration" element={<ControllerSetup />} />
              <Route path="/simulators/:tool" element={<Simulator />} />
              <Route path="/troubleshooting" element={<Troubleshooting />} />
              <Route path="/settings" element={<Settings theme={theme} change={change} />} />
              <Route
                path="*"
                element={
                  <section className="page">
                    <SquareTerminal />
                    <h1>Page unavailable</h1>
                    <Link className="btn" to="/">
                      Return to overview
                    </Link>
                  </section>
                }
              />
            </Routes>
            {pathname === '/progress' && <SavedNotes />}
          </WorkspaceBoundary>
        </main>
      </div>
    </div>
  )
}
