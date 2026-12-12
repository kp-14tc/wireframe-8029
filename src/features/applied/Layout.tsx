import { Mk5iPlate } from '../../hardware/Mk5iPlate'
import { mk5iEnvelopeMm, corners, encoderMount } from '../../hardware/mk5iLayout'
import { nextTurn } from '../../hardware/orientation'
import { useRef, useState } from 'react'
import { competitionProject } from './capstoneModel'
import { Link } from 'react-router'
import { generalWorkbenchDraft } from '../simulators/mk5iRobot'
import { hardwareProfiles } from '../../hardware/profiles'
import { readStored, writeStored } from '../../app/storage'
import { validateProject } from '../simulators/benchModel'
import { download, documentProject, schematicSvg, inspectionSheet } from './exports'
import {
  analyzeBoard,
  bounds,
  moduleCorner,
  moduleOutline,
  turnBoardModule,
  defaultBoard,
  boardSchema,
  layoutKey,
  type Board,
} from './layoutModel'
export default function Layout({ capstone = false }: { capstone?: boolean }) {
  const [project] = useState(() =>
    capstone
      ? (validateProject(readStored('capstone-project', null)) ?? competitionProject())
      : generalWorkbenchDraft(),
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
  const modules = Array.from(
    new Map(project.devices.flatMap((d) => (d.mk5i ? [[d.mk5i.id, d] as const] : []))).values(),
  )
  const moduleAnchor = modules.find((d) => selected === 'module:' + d.mk5i!.id)
  const result = analyzeBoard(project, board),
    dev = moduleAnchor ?? project.devices.find((d) => d.id === selected),
    point = moduleAnchor
      ? moduleOutline(project, board, moduleAnchor.mk5i!.id)
      : board.placements[selected]
  const update = (next: Board) => {
    setConfirmed(false)
    setBoard(next)
    writeStored(key, next)
  }
  function move(id: string, x: number, y: number) {
    const device = project.devices.find((d) => d.id === id)!
    const pos = board.placements[id]
    const dx = Math.round(x) - pos.x,
      dy = Math.round(y) - pos.y
    const placements = { ...board.placements }
    for (const member of project.devices) {
      if (member.id === id || (device.mk5i && member.mk5i?.id === device.mk5i.id)) {
        const old = placements[member.id]
        placements[member.id] = { ...old, x: old.x + dx, y: old.y + dy }
      }
    }
    update({ ...board, placements })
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
        planning envelopes.{' '}
        {project.devices.some((d) => moduleCorner(d)) && (
          <>The four-corner preset uses a 750 mm square chassis and a 189 mm envelope per MK5i. </>
        )}
        Routes follow right-angle centerlines and exclude service loops.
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
        {modules.map((d) => {
          const c = moduleCorner(d)
          const { x, y, angle } = moduleOutline(project, board, d.mk5i!.id)!
          return (
            <g
              key={d.id}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                const m = coord(e),
                  pos = board.placements[d.id]
                setSelected('module:' + d.mk5i!.id)
                drag.current = { id: d.id, dx: m.x - pos.x, dy: m.y - pos.y }
                svg.current?.setPointerCapture(e.pointerId)
              }}
            >
              <rect
                x={x}
                y={y}
                width={mk5iEnvelopeMm}
                height={mk5iEnvelopeMm}
                fill="#293432"
                stroke={moduleAnchor?.id === d.id ? '#f5777e' : '#72857c'}
                strokeWidth={moduleAnchor?.id === d.id ? 3 : 1}
                strokeDasharray="4 3"
              />
              <g transform={`translate(${x} ${y})`}>
                <Mk5iPlate angle={angle} />
              </g>
              <rect x={x + 2} y={y + 1} width="103" height="14" fill="#111416" />
              <text x={x + 5} y={y + 12} fontSize="9" fill="#f4f5f6">
                {c ? corners[c].name + ' · ' : ''}MK5i
              </text>
            </g>
          )
        })}
        {showRoutes &&
          result.routes.map((r) => (
            <path
              key={r.id}
              pointerEvents="none"
              d={`M${r.a[0]} ${r.a[1]} H${r.b[0]} V${r.b[1]}`}
              fill="none"
              stroke="#809a86"
              strokeDasharray="4 3"
              strokeWidth="1.8"
            />
          ))}
        {project.devices.map((d) => {
          const p = board.placements[d.id],
            b = bounds(d, p, project.architecture)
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
              {d.mk5i ? (
                <g>
                  <circle
                    cx={b.w / 2}
                    cy={b.h / 2}
                    r={Math.min(b.w, b.h) / 2}
                    fill={selected === d.id ? '#592a2d' : '#29372f'}
                    stroke={selected === d.id ? '#f5777e' : '#a8bbac'}
                    strokeWidth="2"
                  />
                  {d.mk5i.role === 'encoder' ? (
                    <g
                      transform={`translate(${b.w / 2} ${b.h / 2}) rotate(${p.angle + encoderMount.degrees})`}
                    >
                      <path d="M-10 6h20v5h-20Z" fill="#182327" stroke="#718689" />
                      {['#e75c61', '#8c969a', '#e5bc58', '#6bc597', '#e5bc58', '#6bc597'].map(
                        (color, i) => (
                          <path key={i} d={`M${-8 + i * 3.2} 11v5`} stroke={color} strokeWidth="1.6" />
                        ),
                      )}
                    </g>
                  ) : (
                    <g transform={`rotate(${p.angle} ${b.w / 2} ${b.h / 2})`}>
                      <path d="M14 40h32l-4 10H18Z" fill="#182327" stroke="#718689" />
                      <circle cx="21" cy="44" r="2" fill="#adb7b6" />
                      <circle cx="39" cy="44" r="2" fill="#e88076" />
                      <path d="M27 48h6" stroke="#e2b664" strokeWidth="2" />
                    </g>
                  )}
                </g>
              ) : (
                <>
                  <rect
                    width={b.w}
                    height={b.h}
                    fill={selected === d.id ? '#592a2d' : '#29372f'}
                    stroke={selected === d.id ? '#f5777e' : '#a8bbac'}
                    strokeWidth="2"
                  />
                  <path
                    d={`M0 0h12L0 12Z`}
                    transform={`translate(${p.angle === 90 || p.angle === 180 ? b.w : 0} ${p.angle === 180 || p.angle === 270 ? b.h : 0}) rotate(${p.angle})`}
                    fill="#d5e4e1"
                  />
                </>
              )}
              <text
                x={b.w / 2}
                y={b.h / 2}
                fontSize={d.mk5i ? 8 : Math.min(12, b.w / (d.name.length * 0.55))}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#fff"
              >
                {d.mk5i
                  ? { encoder: 'CANcoder', drive: 'Drive X60', steer: 'Steer X60' }[d.mk5i.role]
                  : d.name}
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
              {modules.map((d) => (
                <option key={'module:' + d.mk5i!.id} value={'module:' + d.mk5i!.id}>
                  {d.mk5i?.corner ? corners[d.mk5i.corner].name : d.name} · SDS MK5i module
                </option>
              ))}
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
                  if (Number.isFinite(v)) {
                    const pos = board.placements[dev.id]
                    move(
                      dev.id,
                      pos.x + (axis === 'x' ? v - point.x : 0),
                      pos.y + (axis === 'y' ? v - point.y : 0),
                    )
                  }
                }}
              />
            </label>
          ))}
          {!moduleAnchor && (
            <button
              className="btn"
              onClick={() => {
                const angle = nextTurn(point.angle),
                  before = bounds(dev, point, project.architecture),
                  after = bounds(dev, { ...point, angle }, project.architecture)
                update({
                  ...board,
                  placements: {
                    ...board.placements,
                    [selected]: {
                      x: point.x + (before.w - after.w) / 2,
                      y: point.y + (before.h - after.h) / 2,
                      angle,
                    },
                  },
                })
              }}
            >
              Rotate 90° · {point.angle}°
            </button>
          )}
          {dev.mk5i && (
            <button
              className="btn"
              onClick={() => update(turnBoardModule(project, board, dev.mk5i!.id))}
            >
              Rotate module 90°
            </button>
          )}
          <small>
            {moduleAnchor
              ? 'Module envelope'
              : hardwareProfiles[dev.kind].dimensionsMm
                ? 'Manufacturer footprint'
                : 'Planning envelope'}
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
