import type { RoutePin } from '../../types/contracts'
import { useMemo, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { BaseEdge, useReactFlow, type Edge, type EdgeProps } from '@xyflow/react'
import {
  manualPin,
  maxRoutePins,
  routeWire,
  svgWirePath,
  type BoardBox,
  type Point,
} from './wireRouting'

export type WireEdge = Edge<
  {
    boxes: BoardBox[]
    pins: RoutePin[]
    obstacles: BoardBox[]
    geometry: ReturnType<typeof routeWire>
    active: boolean
    realistic: boolean
    onRoute: (id: string, pins: RoutePin[]) => void
  },
  'routed'
>
type Segment = ReturnType<typeof routeWire>['segments'][number]
type Grip = { pin: number } | { segment: Segment }
const length = (s: Segment) => Math.abs(s.a.x - s.b.x) + Math.abs(s.a.y - s.b.y)
const middle = (s: Segment) => ({ x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 })
const snap = (n: number) => Math.max(-50000, Math.min(50000, Math.round(n / 4) * 4))

function movedGrip(grip: Grip, pins: RoutePin[], delta: Point, displayed: Point[], boxes: BoardBox[]) {
  const next = [...pins]
  if ('pin' in grip) {
    const p = displayed[grip.pin]
    next[grip.pin] = manualPin({ x: snap(p.x + delta.x), y: snap(p.y + delta.y) }, boxes)
  } else {
    const { a, b, leg } = grip.segment
    const vertical = a.x === b.x
    const translate = (p: Point) =>
      vertical ? { x: snap(p.x + delta.x), y: p.y } : { x: p.x, y: snap(p.y + delta.y) }
    // Reuse a fixed corner at either end so repeated adjustments do not add pins.
    const match = (p: Point, q?: Point) => p.x === q?.x && p.y === q?.y
    const reuseA = match(a, displayed[leg - 1]),
      reuseB = match(b, displayed[leg])
    const inset = Math.min(12, length(grip.segment) / 4)
    const step = { x: Math.sign(b.x - a.x) * inset, y: Math.sign(b.y - a.y) * inset }
    const first = reuseA ? a : { x: a.x + step.x, y: a.y + step.y }
    const last = reuseB ? b : { x: b.x - step.x, y: b.y - step.y }
    next.splice(
      leg - Number(reuseA),
      Number(reuseA) + Number(reuseB),
      manualPin(translate(first), boxes, translate(last)),
      manualPin(translate(last), boxes, translate(first)),
    )
  }
  return next.length <= maxRoutePins ? next : pins
}

export function RoutedWire({ id, style, selected, data }: EdgeProps<WireEdge>) {
  const { screenToFlowPosition } = useReactFlow()
  const [preview, setPreview] = useState<RoutePin[] | null>(null)
  const drag = useRef<{
    id: number
    grip: Grip
    start: Point
    pins: RoutePin[]
    displayed: Point[]
    next: RoutePin[] | null
  } | null>(null)
  const group = useRef<SVGGElement>(null)
  const pins = preview ?? data!.pins
  const geometry = useMemo(() => {
    const { geometry, boxes, obstacles } = data!
    if (!preview) return geometry
    return routeWire(geometry.a, geometry.b, boxes, preview, obstacles)
  }, [data, preview])
  const path = svgWirePath(geometry.points, data!.realistic ? 6 : 0)
  const wireWidth = Number(style?.strokeWidth ?? 2.5)
  function begin(e: PointerEvent, grip: Grip) {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    group.current?.setPointerCapture(e.pointerId)
    drag.current = {
      id: e.pointerId,
      grip,
      start: screenToFlowPosition({ x: e.clientX, y: e.clientY }),
      pins: [...pins],
      displayed: geometry.pins,
      next: null,
    }
  }
  function move(e: PointerEvent) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const p = screenToFlowPosition({ x: e.clientX, y: e.clientY })
    const delta = { x: p.x - d.start.x, y: p.y - d.start.y }
    if (!d.next && Math.abs(delta.x) + Math.abs(delta.y) < 3) return
    d.next = movedGrip(d.grip, d.pins, delta, d.displayed, data!.obstacles)
    setPreview(d.next)
  }
  function finish(save: boolean) {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (group.current?.hasPointerCapture(d.id)) group.current.releasePointerCapture(d.id)
    if (save && d.next) data!.onRoute(id, d.next)
    setPreview(null)
  }
  function key(e: KeyboardEvent, grip: Grip) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (e.key === 'Escape') finish(false)
    else if ((e.key === 'Backspace' || e.key === 'Delete') && 'pin' in grip)
      data!.onRoute(
        id,
        pins.filter((_, i) => i !== grip.pin),
      )
    else if (dx || dy) {
      const step = e.shiftKey ? 16 : 4
      data!.onRoute(
        id,
        movedGrip(grip, pins, { x: dx * step, y: dy * step }, geometry.pins, data!.obstacles),
      )
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  return (
    <g
      ref={group}
      data-traced={data!.active || undefined}
      data-manual-crossing={pins.some((p: RoutePin) => p.through?.length) ? true : undefined}
      onDoubleClick={(e) => {
        if ((e.target as Element).closest('.sim-wire-grip') || pins.length >= maxRoutePins) return
        e.stopPropagation()
        const p = screenToFlowPosition({ x: e.clientX, y: e.clientY })
        const distance = (s: Segment) =>
          Math.max(Math.min(s.a.x, s.b.x) - p.x, p.x - Math.max(s.a.x, s.b.x), 0) +
          Math.max(Math.min(s.a.y, s.b.y) - p.y, p.y - Math.max(s.a.y, s.b.y), 0)
        const nearest = geometry.segments.reduce<Segment | undefined>(
          (best, s) => (!best || distance(s) < distance(best) ? s : best),
          undefined,
        )
        const index = nearest?.leg ?? 0
        data!.onRoute(id, [
          ...pins.slice(0, index),
          manualPin({ x: snap(p.x), y: snap(p.y) }, data!.obstacles),
          ...pins.slice(index),
        ])
      }}
      onPointerMove={move}
      onPointerUp={() => finish(true)}
      onPointerCancel={() => finish(false)}
      onLostPointerCapture={() => finish(false)}
    >
      {data!.active && (
        <path
          d={path}
          className={data!.realistic ? 'sim-wire-jacket' : 'sim-wire-gap'}
          strokeWidth={wireWidth + (selected || !data!.realistic ? 4 : 1.8)}
          style={{ stroke: selected ? '#e9f6f7' : undefined }}
          opacity={style?.opacity}
        />
      )}
      <BaseEdge id={id} path={path} style={style} interactionWidth={14} />
      {data!.realistic && data!.active && (
        <g fill="none" pointerEvents="none" opacity={style?.opacity} strokeLinecap="round">
          <path
            d={path}
            stroke="#000"
            strokeOpacity=".27"
            strokeWidth={wireWidth * 0.32}
            transform={`translate(${wireWidth * 0.24} ${wireWidth * 0.24})`}
          />
          <path
            d={path}
            stroke="#fff"
            strokeOpacity=".36"
            strokeWidth={wireWidth * 0.18}
            transform={`translate(${-wireWidth * 0.19} ${-wireWidth * 0.19})`}
          />
        </g>
      )}
      {selected && (
        <>
          {geometry.segments.map((s, i) => {
            if (length(s) < 18) return null
            const p = middle(s),
              vertical = s.a.x === s.b.x
            return (
              <g
                key={'s' + i}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                className={'sim-wire-grip nodrag nopan ' + (vertical ? 'vertical' : 'horizontal')}
                aria-label={
                  'Move wire segment ' + (i + 1) + (vertical ? ' left or right' : ' up or down')
                }
                onKeyDown={(e) => key(e, { segment: s })}
                onPointerDown={(e) => begin(e, { segment: s })}
              >
                <title>
                  Drag segment {vertical ? 'left or right' : 'up or down'} · Arrow keys to adjust
                </title>
                <rect x="-9" y="-9" width="18" height="18" fill="transparent" />
                <rect
                  className="sim-grip-mark"
                  x={vertical ? -3 : -7}
                  y={vertical ? -7 : -3}
                  width={vertical ? 6 : 14}
                  height={vertical ? 14 : 6}
                />
              </g>
            )
          })}
          {geometry.pins.map((p, i) => (
            <g
              key={'p' + i}
              transform={`translate(${p.x} ${p.y})`}
              role="button"
              tabIndex={0}
              aria-label={'Move bend ' + (i + 1)}
              className="sim-wire-grip bend nodrag nopan"
              onPointerDown={(e) => begin(e, { pin: i })}
              onKeyDown={(e) => key(e, { pin: i })}
              onDoubleClick={(e) => {
                e.stopPropagation()
                data!.onRoute(
                  id,
                  pins.filter((_, j) => j !== i),
                )
              }}
            >
              <title>Drag bend · Double-click or press Delete to remove</title>
              <circle r="9" fill="transparent" />
              <path className="sim-grip-mark" d="M0 -5 5 0 0 5 -5 0Z" />
            </g>
          ))}
        </>
      )}
    </g>
  )
}
