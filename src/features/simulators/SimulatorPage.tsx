import { useEffect, useMemo } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link, NavLink, useParams, useSearchParams } from 'react-router'
import { readStored, writeStored } from '../../app/storage'
import { benches } from '../../app/tools'
import { simulate } from '../../engine'
import { competitionProject } from '../applied/capstoneModel'
import { makeReferenceBench, validateProject } from './benchModel'
import { generalWorkbenchDraft, makeMk5iRobot, workbenchPresetKey } from './mk5iRobot'
import { CanAnalysis, LogAnalysis, PowerAnalysis } from './BenchAnalysis'
import { useProjectHistory } from './useProjectHistory'
import { Workbench } from './Workbench'
import { FindingsPanel, MeterPanel } from './WorkbenchPanels'
import { MotorLab, SmartIOLab, HarnessLab } from './HardwareLabs'
import '../../styles/simulators.css'

const coreTools = ['wiring', 'power', 'can', 'meter', 'logs'] as const
type CoreTool = (typeof coreTools)[number]
const workspaces = {
  mk5i: {
    draft: null,
    saved: 'workbench-saved',
  },
  capstone: {
    draft: 'capstone-project',
    saved: 'capstone-saved',
    back: 'Return to competition assessment',
    href: '/simulators/capstone',
  },
  migration: {
    draft: 'migration-project',
    saved: 'migration-saved',
    back: 'Return to controller migration',
    href: '/simulators/migration',
  },
  general: {
    draft: 'workbench-draft',
    saved: 'workbench-saved',
  },
}
type Workspace = keyof typeof workspaces

function CircuitSimulator({ tool, workspace }: { tool: CoreTool; workspace: Workspace }) {
  const [query] = useSearchParams()
  const keys = workspaces[workspace]
  const history = useProjectHistory(() => {
    // The directory example starts fresh and shares edits across circuit tabs only.
    if (!keys.draft) return makeMk5iRobot()
    if (workspace === 'general') return generalWorkbenchDraft()
    return (
      validateProject(readStored<unknown>(keys.draft, null)) ??
      (workspace === 'capstone' ? competitionProject() : makeReferenceBench('rio2'))
    )
  })
  const { project } = history
  const simulation = useMemo(() => simulate(project), [project])
  useEffect(() => {
    if (keys.draft) writeStored(keys.draft, project)
    if (workspace === 'general' && !readStored(workbenchPresetKey, false))
      writeStored(workbenchPresetKey, true)
  }, [keys.draft, project, workspace])

  if (tool === 'logs')
    return (
      <LogAnalysis
        project={project}
        update={history.update}
        wiringHref={'/simulators/wiring' + (query.size ? '?' + query : '')}
      />
    )

  const validation = workspace !== 'capstone' ? <FindingsPanel simulation={simulation} /> : null
  const meter = <MeterPanel project={project} />

  return (
    <div className="sim-page-sections">
      {tool === 'power' && (
        <PowerAnalysis project={project} simulation={simulation} update={history.update} />
      )}
      {tool === 'can' && (
        <CanAnalysis project={project} simulation={simulation} update={history.update} />
      )}
      {tool === 'meter' && (
        <div className="sim-analysis-grid">
          {meter}
          {validation}
        </div>
      )}
      <Workbench
        key={tool}
        history={history}
        simulation={simulation}
        savedProjectKey={keys.saved}
        initialFilter={tool === 'can' ? 'can' : tool === 'power' ? 'power' : 'all'}
      />
      {tool !== 'meter' && (
        <div className="sim-analysis-grid">
          {meter}
          {validation}
        </div>
      )}
    </div>
  )
}

export default function SimulatorPage() {
  const { tool } = useParams()
  const [query] = useSearchParams()
  const requestedWorkspace = query.get('project')
  const workspace =
    requestedWorkspace === 'capstone' ||
    requestedWorkspace === 'migration' ||
    requestedWorkspace === 'mk5i'
      ? requestedWorkspace
      : 'general'
  const parent = workspace === 'capstone' || workspace === 'migration' ? workspaces[workspace] : null
  const bench = benches.find((item) => item.id === tool)
  const coreTool = coreTools.find((item) => item === tool)

  return (
    <section className="page sim-page">
      {parent && (
        <Link className="sim-back" to={parent.href}>
          <ArrowLeft size={15} aria-hidden />
          {parent.back}
        </Link>
      )}
      <header className="sim-page-header">
        <div>
          <h1>
            {workspace === 'mk5i' && tool === 'wiring'
              ? 'Full robot'
              : (bench?.title ?? 'Simulator workspace')}
          </h1>
          <p>
            {workspace === 'mk5i'
              ? 'Save edits before leaving or reloading this example.'
              : (bench?.description ?? 'Choose an electrical or diagnostics bench.')}
          </p>
        </div>
        <Link className="btn sim-reference-link" to="/reference">
          Reference library <ArrowUpRight size={15} aria-hidden />
        </Link>
        {coreTool && (
          <nav className="sim-tool-tabs" aria-label="Circuit workspace tools">
            {coreTools.map((id) => (
              <NavLink to={{ pathname: `/simulators/${id}`, search: query.toString() }} key={id}>
                {benches.find((item) => item.id === id)?.title ?? id}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      {coreTool ? (
        <CircuitSimulator key={workspace} tool={coreTool} workspace={workspace} />
      ) : tool === 'motor' ? (
        <MotorLab />
      ) : tool === 'smart-io' ? (
        <SmartIOLab />
      ) : tool === 'harness' ? (
        <HarnessLab />
      ) : (
        <Link className="btn primary" to="/simulators/wiring">
          Open wiring workbench
        </Link>
      )}
    </section>
  )
}
