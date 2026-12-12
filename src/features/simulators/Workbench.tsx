import { HardwareMaterials } from '../../hardware/HardwareMaterials'
import { legacyPdpRobot } from '../../engine/legacyProject'
import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  CircuitBoard,
  Box,
  Check,
  ChevronDown,
  Download,
  FolderOpen,
  Power,
  Redo2,
  Save,
  Undo2,
  Upload,
} from 'lucide-react'
import { readStored, writeStored } from '../../app/storage'
import { manufacturerNotice } from '../../app/Policies'
import { architectureLabels, makeDevice, makeProject } from '../../engine'
import type { ElectricalSimulation } from '../../engine'
import type { Architecture, Project } from '../../types/contracts'
import {
  appendWire,
  canConnect,
  describeAddress,
  downloadProject,
  fixed,
  makeReferenceBench,
  signalStyle,
  splitAddress,
  switchArchitecture,
  validateProject,
} from './benchModel'
import { HardwareLibrary, Inspector } from './WorkbenchPanels'
import { makeMk5iRobot } from './mk5iRobot'
import { makeMk5i, movedPositions, type LibraryKind } from './swerveModule'
import WorkbenchCanvas from './WorkbenchCanvas'
import type { BenchSelection, ComponentView, ViewFilter } from './WorkbenchCanvas'
import type { ProjectHistory } from './useProjectHistory'

const snapshotKey = 'workbench-snapshots'

function projectSnapshots() {
  const stored = readStored<unknown>(snapshotKey, [])
  return Array.isArray(stored)
    ? stored.flatMap((item) => {
        const project = validateProject(item)
        return project ? [project] : []
      })
    : []
}

function snapshotName(project: Project) {
  return project.name.trim() || 'Untitled wiring project'
}

interface WorkbenchProps {
  history: ProjectHistory
  simulation: ElectricalSimulation
  initialFilter?: ViewFilter
  isCase?: boolean
  savedProjectKey?: string
}

export function Workbench({
  history,
  simulation,
  initialFilter = 'all',
  isCase,
  savedProjectKey = 'workbench-saved',
}: WorkbenchProps) {
  const { project, update } = history
  const [selection, setSelection] = useState<BenchSelection>(null)
  const [filter, setFilter] = useState<ViewFilter>(initialFilter)
  const traceWire = selection?.type === 'wire' && project.wires.find((w) => w.id === selection.id)
  const traceName = traceWire
    ? describeAddress(project, traceWire.a) + ' → ' + describeAddress(project, traceWire.b)
    : selection?.type === 'device'
      ? project.devices.find((d) => d.id === selection.id)?.name
      : selection?.type === 'module'
        ? 'SDS MK5i module'
        : undefined
  const [params, setParams] = useSearchParams()
  const [preference, setPreference] = useState<ComponentView>(() =>
    readStored<unknown>('component-view', 'schematic') === 'realistic' ? 'realistic' : 'schematic',
  )
  // A link can open the hardware view without overwriting a saved preference.
  const view = params.get('view') === 'realistic' ? 'realistic' : preference
  const [wide, setWide] = useState(false)
  const [notice, setNotice] = useState('')
  const [snapshots, setSnapshots] = useState<Project[]>(() =>
    savedProjectKey === 'workbench-saved' && !isCase ? projectSnapshots() : [],
  )
  const [canvasRevision, setCanvasRevision] = useState(0)
  const filePicker = useRef<HTMLInputElement>(null)
  const bench = useRef<HTMLElement>(null)
  const updateCanvas = () => setCanvasRevision((revision) => revision + 1)
  function load(next: Project, message: string) {
    update(() => next)
    setSelection(null)
    setFilter(initialFilter)
    setNotice(message)
    updateCanvas()
  }

  function saveProject() {
    writeStored(savedProjectKey, project)
    if (savedProjectKey === 'workbench-saved') {
      const named = [
        project,
        ...projectSnapshots().filter((item) => snapshotName(item) !== snapshotName(project)),
      ]
      writeStored(snapshotKey, named)
      setSnapshots(named)
    }
    setNotice(`Saved “${snapshotName(project)}” in this browser.`)
  }

  function addDevice(kind: LibraryKind) {
    const id = `${kind}-${crypto.randomUUID()}`
    const layoutIndex = project.devices.length
    const rightmost = Math.max(0, ...project.devices.map((device) => device.x))
    if (kind === 'mk5i') {
      const members = makeMk5i(project, id, layoutIndex ? rightmost + 278 : 24, 55)
      if (!members.length) {
        setNotice('This module needs three available device slots and three free CAN IDs.')
        return
      }
      update((current) => ({ ...current, devices: [...current.devices, ...members] }))
      setSelection({ type: 'module', id })
      setNotice('')
      updateCanvas()
      return
    }
    const device = makeDevice(kind, id, layoutIndex ? rightmost + 278 : 40, 50 + (layoutIndex % 3) * 120)
    if (kind === 'controller') device.name = architectureLabels[project.architecture]
    update((current) => ({ ...current, devices: [...current.devices, device] }))
    setSelection({ type: 'device', id })
    updateCanvas()
  }

  function connect(a: string, b: string) {
    const next = appendWire(project, a, b)
    if (next === project) {
      setNotice('Choose compatible, available terminals. Each cable jack accepts one plug.')
      return
    }
    update((current) => ({ ...current, wires: [...current.wires, next.wires[next.wires.length - 1]] }))
    setSelection({ type: 'wire', id: next.wires[next.wires.length - 1].id })
    setNotice('')
  }

  function removeSelection() {
    if (!selection) return
    const { id, type } = selection
    update((current) => {
      if (type === 'wire') {
        const wires = current.wires.filter((wire) => wire.id !== id)
        return wires.length === current.wires.length ? current : { ...current, wires }
      }
      const removed = new Set(
        current.devices
          .filter((d) => (type === 'module' ? d.mk5i?.id === id : d.id === id))
          .map((d) => d.id),
      )
      if (!removed.size) return current
      return {
        ...current,
        devices: current.devices.filter((d) => !removed.has(d.id)),
        wires: current.wires.filter(
          (w) => !removed.has(splitAddress(w.a).deviceId) && !removed.has(splitAddress(w.b).deviceId),
        ),
      }
    })
    setSelection(null)
  }

  return (
    <section
      ref={bench}
      className="panel sim-workbench"
      aria-label="Wiring workbench"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (
          !selection ||
          (event.key !== 'Backspace' && event.key !== 'Delete') ||
          event.defaultPrevented ||
          event.repeat ||
          event.nativeEvent.isComposing ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey ||
          (event.target as Element).closest(
            'input, textarea, select, [contenteditable], [role="textbox"]',
          )
        )
          return
        event.preventDefault()
        removeSelection()
      }}
    >
      {view === 'realistic' && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          <HardwareMaterials />
        </svg>
      )}
      <div className="sim-toolbar">
        <div className="sim-toolbar-main">
          <label className={`sim-field sim-project-name ${isCase ? 'sim-case-title' : ''}`}>
            <span>{isCase ? 'Case circuit' : 'Project'}</span>
            {isCase ? (
              <strong>{project.name}</strong>
            ) : (
              <input
                aria-label="Project name"
                value={project.name}
                maxLength={120}
                onChange={(event) => {
                  const name = event.target.value
                  update((current) => ({ ...current, name }))
                }}
              />
            )}
          </label>
          {!isCase && (
            <label className="sim-field sim-architecture">
              <span>Architecture</span>
              <select
                aria-label="Architecture"
                value={project.architecture}
                onChange={(event) => {
                  const architecture = event.target.value as Architecture
                  const next = switchArchitecture(project, architecture)
                  const removed = project.wires.length - next.wires.length
                  load(
                    next,
                    removed
                      ? `Switched profile and removed ${removed} conductor(s) on unavailable interfaces.`
                      : 'Switched controller profile. Circuit is de-energized.',
                  )
                }}
              >
                {Object.entries(architectureLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="sim-toolbar-controls">
          <span className="sim-status" aria-live="polite">
            <i className={`sim-led ${project.energized ? 'sim-led-on' : ''}`} />
            {project.energized ? 'Energized' : 'De-energized'}
          </span>
          <button
            className={`btn ${project.energized ? '' : 'primary'}`}
            onClick={() => update((current) => ({ ...current, energized: !current.energized }))}
          >
            <Power size={15} aria-hidden /> {project.energized ? 'De-energize' : 'Energize'}
          </button>
          <button
            className="btn sim-icon-btn"
            aria-label="Undo change"
            title="Undo change"
            disabled={!history.canUndo}
            onClick={history.undo}
          >
            <Undo2 size={17} aria-hidden />
          </button>
          <button
            className="btn sim-icon-btn"
            aria-label="Redo change"
            title="Redo change"
            disabled={!history.canRedo}
            onClick={history.redo}
          >
            <Redo2 size={17} aria-hidden />
          </button>
          {!isCase && (
            <>
              <button className="btn" onClick={saveProject}>
                <Save size={15} aria-hidden /> Save
              </button>
              <details
                className="sim-project-menu"
                onToggle={(event) => {
                  if (event.currentTarget.open && savedProjectKey === 'workbench-saved')
                    setSnapshots(projectSnapshots())
                }}
              >
                <summary className="btn">
                  Project actions <ChevronDown size={14} aria-hidden />
                </summary>
                <div>
                  <button
                    className="sim-list-item"
                    onClick={() => {
                      const saved = validateProject(readStored<unknown>(savedProjectKey, null))
                      if (saved) load(saved, 'Loaded saved project.')
                      else setNotice('No saved project is available.')
                    }}
                  >
                    <FolderOpen size={15} aria-hidden /> Load saved
                  </button>
                  {snapshots.length > 0 && (
                    <details className="sim-snapshots">
                      <summary>Saved project snapshots</summary>
                      {snapshots.map((item) => (
                        <button
                          className="sim-list-item"
                          key={snapshotName(item)}
                          onClick={() => load(item, `Loaded “${snapshotName(item)}”.`)}
                        >
                          {snapshotName(item)}
                        </button>
                      ))}
                    </details>
                  )}
                  <button className="sim-list-item" onClick={() => filePicker.current?.click()}>
                    <Upload size={15} aria-hidden /> Import project JSON
                  </button>
                  <button
                    className="sim-list-item"
                    onClick={() => {
                      downloadProject(project)
                      setNotice('Project JSON exported.')
                    }}
                  >
                    <Download size={15} aria-hidden /> Export project JSON
                  </button>
                  {project.wires.some((w) => w.route?.length) && (
                    <button
                      className="sim-list-item"
                      onClick={() => {
                        update((current) => ({
                          ...current,
                          wires: current.wires.map((w) =>
                            w.route?.length ? { ...w, route: undefined } : w,
                          ),
                        }))
                        setNotice('Automatic routing applied. Undo restores the saved bends.')
                        setSelection(null)
                        updateCanvas()
                      }}
                    >
                      Auto-route all wires (clear bends)
                    </button>
                  )}
                  {savedProjectKey === 'workbench-saved' && (
                    <button
                      className="sim-list-item"
                      onClick={() => load(makeMk5iRobot(), 'Loaded the wired SDS MK5i drivetrain.')}
                    >
                      Load SDS MK5i robot
                    </button>
                  )}
                  <button
                    className="sim-list-item"
                    onClick={() =>
                      load(
                        makeReferenceBench(project.architecture),
                        'Loaded the reference robot. Undo can restore your previous project.',
                      )
                    }
                  >
                    Load reference robot
                  </button>
                  {savedProjectKey === 'workbench-saved' && (
                    <button
                      className="sim-list-item"
                      onClick={() =>
                        load(
                          legacyPdpRobot(project.architecture === 'rio1' ? 'rio1' : 'rio2'),
                          'Loaded a legacy roboRIO and original CTRE PDP. Undo can restore your previous project.',
                        )
                      }
                    >
                      Load legacy CTRE PDP robot
                    </button>
                  )}
                  <button
                    className="sim-list-item"
                    onClick={() =>
                      load(
                        makeProject(project.architecture, 'empty'),
                        'Started an empty project. Undo can restore your previous project.',
                      )
                    }
                  >
                    New empty project
                  </button>
                </div>
              </details>
              <input
                ref={filePicker}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  if (file.size > 1_000_000) {
                    setNotice('Choose a project JSON file under 1 MB.')
                    return
                  }
                  void file
                    .text()
                    .then((raw) => validateProject(JSON.parse(raw)))
                    .then((next) => {
                      if (next) load(next, 'Imported project JSON.')
                      else
                        setNotice(
                          'This file is missing a valid project or contains invalid terminal references.',
                        )
                    })
                    .catch(() => setNotice('Could not read this project JSON.'))
                }}
              />
            </>
          )}
        </div>
      </div>
      {notice && (
        <div className="sim-notice" role="status">
          <Check size={15} aria-hidden /> {notice}
        </div>
      )}
      <div className={'sim-workbench-grid' + (wide ? ' sim-wide-board' : '')}>
        <HardwareLibrary project={project} onAdd={addDevice} onSelect={setSelection} />
        <div className="sim-canvas-wrap">
          <div className="sim-canvas-top">
            <div role="group" aria-label="Component view">
              {(['schematic', 'realistic'] as const).map((mode) => (
                <button
                  key={mode}
                  className="sim-view-button"
                  aria-pressed={view === mode}
                  onClick={() => {
                    setPreference(mode)
                    if (params.has('view')) {
                      const next = new URLSearchParams(params)
                      next.delete('view')
                      setParams(next, { replace: true, preventScrollReset: true })
                    }
                    writeStored('component-view', mode)
                  }}
                >
                  {mode === 'schematic' ? (
                    <>
                      <CircuitBoard aria-hidden /> Schematic
                    </>
                  ) : (
                    <>
                      <Box aria-hidden /> Realistic
                    </>
                  )}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Conductor visibility">
              {(
                [
                  ['all', 'All'],
                  ['power', 'Power'],
                  ['can', 'CAN'],
                  ['motor', 'Motor'],
                  ['cables', 'Cables'],
                ] as const
              ).map(([value, label]) => (
                <button
                  className="sim-view-button"
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button className="sim-view-button" aria-pressed={wide} onClick={() => setWide(!wide)}>
              {wide ? 'Restore layout' : 'Expand canvas'}
            </button>
          </div>
          <WorkbenchCanvas
            key={canvasRevision}
            expanded={wide}
            project={project}
            simulation={simulation}
            selection={selection}
            filter={filter}
            view={view}
            onSelect={setSelection}
            onMove={(id, position) =>
              update((current) => {
                const device = current.devices.find((item) => item.id === id)
                if (!device || (device.x === position.x && device.y === position.y)) return current
                const positions = movedPositions(current.devices, id, position)
                return {
                  ...current,
                  devices: current.devices.map((item) =>
                    Object.hasOwn(positions, item.id) ? { ...item, ...positions[item.id] } : item,
                  ),
                }
              })
            }
            onConnect={connect}
            onRoute={(id, route) =>
              update((current) => ({
                ...current,
                wires: current.wires.map((w) => (w.id === id ? { ...w, route } : w)),
              }))
            }
            onReconnect={(id, a, b) => {
              if (!canConnect(project, a, b, id)) return
              update((current) => ({
                ...current,
                wires: current.wires.map((wire) => (wire.id === id ? { ...wire, a, b } : wire)),
              }))
            }}
          />
          <div className="sim-portrait-note">
            {traceName ? (
              <>
                <span aria-live="polite">Tracing · {traceName}</span>
                <button className="sim-view-button" onClick={() => setSelection(null)}>
                  Clear trace
                </button>
              </>
            ) : (
              <span>
                Select a component or module to trace its wires. Select a wire to see both terminals.
                Double-click a component to zoom in.
              </span>
            )}
          </div>
          <div className="sim-legend" aria-label="Wire legend">
            {Object.entries(signalStyle).map(([signal, style]) => (
              <span key={signal}>
                <i
                  style={{
                    color: style.color,
                    borderTopStyle: view === 'schematic' && style.dash ? 'dashed' : 'solid',
                  }}
                >
                  {style.short}
                </i>
                {style.label}
              </span>
            ))}
          </div>
        </div>
        <Inspector
          realistic={view === 'realistic'}
          project={project}
          simulation={simulation}
          selection={selection}
          update={update}
          onRemove={removeSelection}
          onSelect={(next) => {
            setSelection(next)
            bench.current?.focus({ preventScroll: true })
          }}
          onConnect={connect}
        />
      </div>
      <div className="sim-bench-footer">
        <span>
          {project.devices.length} components · {project.wires.length} connections
        </span>
        <div>
          <span>
            Battery terminals <strong>{fixed(simulation.loadedV)} V</strong>
          </span>
          <span>
            Main draw <strong>{fixed(simulation.currentA, 1)} A</strong>
          </span>
        </div>
      </div>
      <p className="sim-manufacturer-note">
        {manufacturerNotice}{' '}
        <Link to="/terms#manufacturers" target="_blank" rel="noreferrer">
          Manufacturer credits ↗
        </Link>
      </p>
    </section>
  )
}
