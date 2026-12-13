import { lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Route, Routes, NavLink, Link, useLocation, useNavigationType } from 'react-router'
import {
  Activity,
  BookOpen,
  BookOpenCheck,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Compass,
  FlaskConical,
  LayoutDashboard,
  LibraryBig,
  Menu,
  LayoutGrid,
  Type,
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
import { PolicyPage, policyTitles, SiteFooter, TeamCredit, TrainingDataControls } from './Policies'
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
function Settings({
  theme,
  change,
  iconsOnly,
  onMenuChange,
}: {
  theme: string
  change: (theme: string) => void
  iconsOnly: boolean
  onMenuChange: (icons: boolean) => void
}) {
  return (
    <section className="page settings">
      <h1>Settings</h1>
      <p className="subtitle">Choose a theme and manage offline training</p>
      <div className="settings-panel">
        <section>
          <h2>Appearance</h2>
          <div className="filter-row" role="group" aria-label="Theme">
            {['dark', 'light'].map((t) => (
              <button key={t} aria-pressed={t === theme} onClick={() => change(t)}>
                {t === 'dark' ? <Moon size={16} /> : <Sun size={16} />} {t === 'dark' ? 'Dark' : 'Light'}
              </button>
            ))}
          </div>
          <fieldset className="menu-preference">
            <legend>Top menu</legend>
            <div className="filter-row">
              <button aria-pressed={!iconsOnly} onClick={() => onMenuChange(false)}>
                <Type size={16} aria-hidden /> Words
              </button>
              <button aria-pressed={iconsOnly} onClick={() => onMenuChange(true)}>
                <LayoutGrid size={16} aria-hidden /> Icons
              </button>
            </div>
          </fieldset>
        </section>
        <section>
          <h2>Local workspace</h2>
          <p>
            This browser stores your lessons, practice results and projects. Export projects from the
            wiring workbench and download your training record from My progress.
          </p>
          <Link className="btn" to="/progress">
            View my progress <ChevronRight size={16} />
          </Link>
          <TrainingDataControls />
        </section>
        <section>
          <OfflinePanel />
        </section>
      </div>
    </section>
  )
}
export default function App() {
  const { pathname, search, hash, key: locationKey } = useLocation()
  const navigationType = useNavigationType()
  const policy = (Object.keys(policyTitles) as (keyof typeof policyTitles)[]).find(
    (key) => pathname.replace(/\/$/, '') === '/' + key,
  )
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
    if (welcomeEntry === locationKey) {
      if (!policy) writeStored('walkthrough-seen', true)
    } else if (welcomeEntry !== null) {
      setWelcomeEntry(readStored('walkthrough-seen', false) ? null : locationKey)
    }
    if (tour && tour.entry !== locationKey) setTour(null)
  }, [locationKey, welcomeEntry, tour, policy])
  // The circuit tabs share one project and undo history.
  const boundaryKey = /^\/simulators\/(wiring|power|can|meter|logs)\/?$/.test(pathname)
    ? 'circuit:' + (new URLSearchParams(search).get('project') ?? 'general')
    : pathname
  const [theme, setTheme] = useState(() =>
    readStored<string>('theme', 'dark') === 'light' ? 'light' : 'dark',
  )
  const [open, setOpen] = useState(false)
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 840px)').matches)
  const navRef = useRef<HTMLDivElement>(null)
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
  const [iconsOnly, setIconsOnly] = useState(
    () => readStored<boolean>('sidebar-collapsed', false) === true,
  )
  const limited = useStorageLimited()
  const current = navigation
    .flatMap((n) => n.links)
    .find((n) => (n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)))
  const toolTitle = policy ? policyTitles[policy] : bench?.title
  const welcome = welcomeEntry === locationKey
  const home = pathname === '/'
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    const section = policy && hash ? document.getElementById(hash.slice(1)) : null
    if (section) section.scrollIntoView()
    else window.scrollTo(0, 0)
    document.title = (toolTitle ?? current?.title ?? 'Workspace') + ' | wireFrame8029'
  }, [pathname, hash, policy, current?.title, toolTitle])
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
  function changeMenu(icons: boolean) {
    setIconsOnly(icons)
    writeStored('sidebar-collapsed', icons)
  }
  return (
    <div className={'shell ' + (open ? 'nav-open ' : '') + (iconsOnly ? 'nav-compact' : '')}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {open && (
        <button aria-label="Close navigation" className="nav-scrim" onClick={() => setOpen(false)} />
      )}
      <header className="masthead">
        <div className="masthead-inner">
          <div ref={navRef} className="sidebar" inert={narrow && !open} id="workspace-navigation">
            {open && (
              <button className="drawer-close" aria-label="Close menu" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            )}
            <Link
              className="brand"
              aria-label="wireFrame8029 home"
              to="/"
              onClick={() => setOpen(false)}
            >
              <img
                src={
                  theme === 'light'
                    ? '/assets/wf-8029-light-theme.png'
                    : '/assets/wf-8029-transparent.png'
                }
                alt=""
              />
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
                      aria-label={n.title}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                    >
                      <n.icon size={17} />
                      <span>
                        {narrow
                          ? n.title
                          : n.title
                              .replace(' lab', '')
                              .replace(' library', '')
                              .replace('My progress', 'Progress')}
                      </span>
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>
            <TeamCredit inMenu />
          </div>
          <div className="topbar">
            {narrow && (
              <>
                <button
                  ref={menuRef}
                  aria-controls="workspace-navigation"
                  aria-expanded={open}
                  className="menu-button"
                  aria-label="Toggle navigation"
                  onClick={() => setOpen(!open)}
                >
                  {open ? <X /> : <Menu />}
                </button>
                <Link to="/" className="mobile-brand" aria-label="wireFrame8029 home">
                  <img
                    alt=""
                    src={
                      theme === 'light'
                        ? '/assets/wf-8029-light-theme.png'
                        : '/assets/wf-8029-transparent.png'
                    }
                  />
                </Link>
              </>
            )}
            {home && welcome ? (
              <FirstVisitGuide
                onStart={() => startTour('site')}
                onDismiss={() => setWelcomeEntry(null)}
              />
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
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} data-navigation={navigationType}>
        {home && <h1 className="learning-sr">Workspace overview</h1>}
        {bench && (
          <div className="tool-context">
            <Link to="/simulators">
              <ChevronRight /> Simulator directory
            </Link>
            <span>{bench.group}</span>
            <Link to="/safety" className="bench-safety" target="_blank" rel="noreferrer">
              Training only · Robot safety ↗
            </Link>
          </div>
        )}
        {!home && !policy && welcome && (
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
                      Review season rules →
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
            <Route path="/privacy" element={<PolicyPage page="privacy" />} />
            <Route path="/terms" element={<PolicyPage page="terms" />} />
            <Route path="/safety" element={<PolicyPage page="safety" />} />
            <Route path="/simulators" element={<SimulatorDirectory />} />
            {['hardware', 'migration', 'layout', 'capstone'].map((slug) => (
              <Route key={slug} path={'/simulators/' + slug} element={<Applied tool={slug} />} />
            ))}
            <Route path="/simulators/network" element={<NetworkLab />} />
            <Route path="/simulators/can-link" element={<CanLinkLab />} />
            <Route path="/simulators/configuration" element={<ControllerSetup />} />
            <Route path="/simulators/:tool" element={<Simulator />} />
            <Route path="/troubleshooting" element={<Troubleshooting />} />
            <Route
              path="/settings"
              element={
                <Settings
                  theme={theme}
                  change={change}
                  iconsOnly={iconsOnly}
                  onMenuChange={changeMenu}
                />
              }
            />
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
      <SiteFooter />
    </div>
  )
}
