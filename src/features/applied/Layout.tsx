import { useRef, useState } from 'react'
import { competitionProject } from './capstoneModel'
import { Link } from 'react-router'
import { makeProject } from '../../engine'
import { hardwareProfiles } from '../../hardware/profiles'
import { readStored, writeStored } from '../../app/storage'
import { validateProject } from '../simulators/benchModel'
import { download, documentProject, schematicSvg, inspectionSheet } from './exports'
import { analyzeBoard, bounds, defaultBoard, boardSchema, layoutKey, type Board } from './layoutModel'
export default function Layout({ capstone = false }: { capstone?: boolean }) {
  const [project] = useState(
    () =>
      validateProject(readStored(capstone ? 'capstone-project' : 'workbench-draft', null)) ??
      (capstone ? competitionProject() : makeProject()),
  )
  const key = layoutKey(project, capstone)
  const fallback = defaultBoard(project)
  function load(k: string) {
    const p = boardSchema.safeParse(readStored(k, null))
    return p.success ? { ...p.data, placements: { ...fallback.placements, ...p.data.placements } } : null
  }
  const [board, setBoard] = useState<Board>(() => load(key) ?? fallback)
  const [comparison, setComparison] = useState<Board | null>(() => load(key + '-compare'))
  const [confirmed, setConfirmed] = useState(false)
  const [selected, setSelected] = useState(project.devices[0]?.id ?? '')
  const [showRoutes, setShowRoutes] = useState(true)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)
  const result = analyzeBoard(project, board),
    dev = project.devices.find((d) => d.id === selected),
    point = board.placements[selected]
  const update = (next: Board) => {
    setConfirmed(false)
    setBoard(next)
    writeStored(key, next)
  }
  function move(id: string, x: number, y: number) {
    update({
      ...board,
      placements: {
        ...board.placements,
        [id]: { ...board.placements[id], x: Math.round(x), y: Math.round(y) },
      },
    })
  }
  function coord(e: React.PointerEvent) {
    const m = svg.current?.getScreenCTM()
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : new DOMPoint()
  }
  return (
    <>
      <div className="applied-toolbar">
        <b>{project.name}</b>
        {capstone && (
          <Link className="btn" to="/simulators/capstone">
            Return to competition assessment
          </Link>
        )}
        <Link
          className="source-link"
          to={capstone ? '/simulators/wiring?project=capstone' : '/simulators/wiring'}
        >
          Edit electrical schematic ↗
        </Link>
      </div>
      <p className="model-note">
        Dimensions are in millimeters. The inspector identifies manufacturer footprints and approximate
        planning envelopes. Routes follow right-angle centerlines and exclude service loops.
      </p>
      <div className="layout-controls">
        {(['width', 'height', 'clearance'] as const).map((n) => (
          <label key={n}>
            {n === 'clearance' ? 'Service clearance' : n === 'width' ? 'Board width' : 'Board height'}
            <input
              type="number"
              min={n === 'clearance' ? 0 : 100}
              max={n === 'clearance' ? 100 : 3000}
              value={board[n]}
              onChange={(e) => {
                const a = e.target.valueAsNumber
                if (Number.isFinite(a))
                  update({
                    ...board,
                    [n]: Math.max(
                      n === 'clearance' ? 0 : 100,
                      Math.min(n === 'clearance' ? 100 : 3000, a),
                    ),
                  })
              }}
            />
          </label>
        ))}
        <label>
          <input
            type="checkbox"
            checked={showRoutes}
            onChange={(e) => setShowRoutes(e.target.checked)}
          />{' '}
          Show routes
        </label>
      </div>
      <svg
        ref={svg}
        className="board-canvas"
        viewBox={[-10, -10, board.width + 20, board.height + 20].join(' ')}
        role="group"
        aria-label="Board layout. Use the coordinate inputs or drag a device."
        onPointerMove={(e) => {
          if (drag.current) {
            const p = coord(e)
            move(drag.current.id, p.x - drag.current.dx, p.y - drag.current.dy)
          }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <rect width={board.width} height={board.height} fill="#161c19" stroke="#7f9388" />
        {showRoutes &&
          result.routes.map((r) => (
            <path
              key={r.id}
              d={`M${r.a[0]} ${r.a[1]} H${r.b[0]} V${r.b[1]}`}
              fill="none"
              stroke="#809a86"
              strokeDasharray="4 3"
              strokeWidth="1.8"
            />
          ))}
        {project.devices.map((d) => {
          const p = board.placements[d.id],
            b = bounds(d.kind, p)
          return (
            <g
              key={d.id}
              transform={`translate(${p.x} ${p.y})`}
              onPointerDown={(e) => {
                const c = coord(e)
                setSelected(d.id)
                drag.current = { id: d.id, dx: c.x - p.x, dy: c.y - p.y }
                svg.current?.setPointerCapture(e.pointerId)
              }}
            >
              <title>{d.name}</title>
              <rect
                width={b.w}
                height={b.h}
                fill={selected === d.id ? '#592a2d' : '#29372f'}
                stroke={selected === d.id ? '#f5777e' : '#a8bbac'}
                strokeWidth="2"
              />
              <text
                x={b.w / 2}
                y={b.h / 2}
                fontSize={Math.min(12, b.w / (d.name.length * 0.55))}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#fff"
              >
                {d.name}
              </text>
            </g>
          )
        })}
      </svg>
      {dev && point && (
        <div className="layout-controls">
          <label>
            Component
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              {project.devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          {(['x', 'y'] as const).map((axis) => (
            <label key={axis}>
              {axis.toUpperCase()} (mm)
              <input
                type="number"
                value={point[axis]}
                onChange={(e) => {
                  const v = e.target.valueAsNumber
                  if (Number.isFinite(v))
                    move(selected, axis === 'x' ? v : point.x, axis === 'y' ? v : point.y)
                }}
              />
            </label>
          ))}
          <button
            className="btn"
            onClick={() =>
              update({
                ...board,
                placements: {
                  ...board.placements,
                  [selected]: { ...point, angle: point.angle === 0 ? 90 : 0 },
                },
              })
            }
          >
            Rotate 90°
          </button>
          <small>
            {hardwareProfiles[dev.kind].dimensionsMm ? 'Manufacturer footprint' : 'Planning envelope'}
          </small>
        </div>
      )}
      <div className="applied-panel panel">
        <h2>Layout review</h2>
        <p>
          {result.findings.length
            ? result.findings.join(' ')
            : 'All modeled footprints clear the selected margin.'}
        </p>
        <p>
          Combined conductor route estimate <strong>{(result.length / 1000).toFixed(2)} m</strong>
          {comparison && (
            <>
              {' '}
              · Comparison layout{' '}
              <strong>{(analyzeBoard(project, comparison).length / 1000).toFixed(2)} m</strong>
            </>
          )}
        </p>
        <div className="button-row">
          {capstone && (
            <button
              className="btn"
              onClick={() => {
                writeStored(key, board)
                setConfirmed(true)
              }}
            >
              Save competition layout
            </button>
          )}
          {confirmed && <span role="status">Competition layout saved.</span>}
          <button
            className="btn"
            onClick={() => {
              writeStored(key + '-compare', board)
              setComparison(board)
            }}
          >
            Save comparison
          </button>
          {comparison && (
            <button className="btn" onClick={() => update(comparison)}>
              Restore comparison
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              if (svg.current) {
                const copy = svg.current.cloneNode(true) as SVGSVGElement
                copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
                download('panel-layout.svg', 'image/svg+xml', copy.outerHTML)
              }
            }}
          >
            Export layout SVG
          </button>
          <button
            className="btn"
            onClick={() => download('wiring-schedule.csv', 'text/csv', documentProject(project))}
          >
            Export electrical schedule
          </button>
          <button
            className="btn"
            onClick={() => download('schematic.svg', 'image/svg+xml', schematicSvg(project))}
          >
            Export schematic SVG
          </button>
          <button
            className="btn"
            onClick={() =>
              download(
                'electrical-inspection.html',
                'text/html',
                inspectionSheet(project, result.findings, result.length / 1000),
              )
            }
          >
            Export printable inspection sheet
          </button>
        </div>
      </div>
    </>
  )
}
