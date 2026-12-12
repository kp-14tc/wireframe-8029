import type { RoutePin } from '../../types/contracts'
// All coordinates are in board space. A route changes only the drawing of a conductor.
export interface Point {
  x: number
  y: number
}
export interface BoardBox {
  id: string
  left: number
  right: number
  top: number
  bottom: number
  labelSide?: 'top' | 'bottom'
}
export type Side = 'left' | 'right' | 'top' | 'bottom'
export interface Contact extends Point {
  side: Side
  device: string
}
export const labelStrip = 30
export const maxRoutePins = 64
const dist = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const inside = (p: Point, b: BoardBox) => p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom

export function crosses(a: Point, b: Point, box: BoardBox) {
  if (a.x === b.x)
    return (
      a.x > box.left &&
      a.x < box.right &&
      Math.max(a.y, b.y) > box.top &&
      Math.min(a.y, b.y) < box.bottom
    )
  return (
    a.y > box.top && a.y < box.bottom && Math.max(a.x, b.x) > box.left && Math.min(a.x, b.x) < box.right
  )
}

function compact(points: Point[]) {
  const out: Point[] = []
  for (const p of points) {
    const b = out.at(-1),
      a = out.at(-2)
    if (b && !dist(b, p)) continue
    if (
      a &&
      b &&
      ((a.x === b.x && b.x === p.x) || (a.y === b.y && b.y === p.y)) &&
      dist(a, p) === dist(a, b) + dist(b, p)
    )
      out.pop()
    out.push(p)
  }
  return out
}

function advance(p: Point, side: Side, box: BoardBox): Point {
  if (side === 'left' || side === 'right') return { x: box[side], y: p.y }
  return { x: p.x, y: box[side] }
}

// If overlapping components bury a port or an old layout pin, escape their union.
function outside(p: Point, side: Side, boxes: BoardBox[]) {
  let next = p
  for (;;) {
    const box = boxes.find((b) => inside(next, b))
    if (!box) return next
    next = advance(next, side, box)
  }
}
function freePin(p: Point, boxes: BoardBox[]) {
  return (['left', 'right', 'top', 'bottom'] as const)
    .map((side) => outside(p, side, boxes))
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
}

// Record only the obstacles the user actually enters during this edit. Later
// component moves can still trigger automatic detours around other bodies.
export function manualPin(p: Point, boxes: BoardBox[], other?: Point): RoutePin {
  const through = boxes.filter((b) => inside(p, b) || (other && crosses(p, other, b))).map((b) => b.id)
  return through.length ? { x: p.x, y: p.y, through } : { x: p.x, y: p.y }
}

// Attach at the socket first. When its exit faces the nameplate, turn in the
// small gap between the drawing and its name before entering a routing lane.
function escapeContact(p: Contact, boxes: BoardBox[], bodies: BoardBox[]) {
  const box = boxes.find((b) => b.id === p.device)
  if (!box) return [p]
  let side = p.side
  const lead: Point[] = [p]
  if (box.labelSide === side) {
    const face = bodies.find((b) => b.id === p.device)!
    lead.push({
      x: p.x,
      y: side === 'top' ? face.top + labelStrip - 4 : face.bottom - labelStrip + 4,
    })
    side = p.x < (box.left + box.right) / 2 ? 'left' : 'right'
  }
  lead.push(outside(advance(lead.at(-1)!, side, box), side, boxes))
  return compact(lead)
}

type Visit = { key: number; cost: number; score: number }
// Binary heap for Manhattan A* on the obstacle-edge coordinate grid.
function push(heap: Visit[], v: Visit) {
  let i = heap.length
  heap.push(v)
  while (i) {
    const parent = (i - 1) >> 1
    if (heap[parent].score <= v.score) break
    heap[i] = heap[parent]
    i = parent
  }
  heap[i] = v
}
function pop(heap: Visit[]) {
  const first = heap[0],
    last = heap.pop()!
  if (heap.length) {
    let i = 0
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1
      if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++
      if (last.score <= heap[child].score) break
      heap[i] = heap[child]
      i = child
    }
    heap[i] = last
  }
  return first
}

function routeLeg(a: Point, b: Point, boxes: BoardBox[]): Point[] {
  const clear = (p: Point, q: Point) => !boxes.some((box) => crosses(p, q, box))
  const elbows = [
    [a, { x: b.x, y: a.y }, b],
    [a, { x: a.x, y: b.y }, b],
  ]
  for (const path of elbows) if (clear(path[0], path[1]) && clear(path[1], path[2])) return compact(path)
  const sorted = (v: number[]) => [...new Set(v)].sort((x, y) => x - y)
  const xs = sorted([a.x, b.x, ...boxes.flatMap((r) => [r.left, r.right])])
  const ys = sorted([a.y, b.y, ...boxes.flatMap((r) => [r.top, r.bottom])])
  const index = (p: Point) => ys.indexOf(p.y) * xs.length + xs.indexOf(p.x)
  const point = (n: number) => ({ x: xs[n % xs.length], y: ys[Math.floor(n / xs.length)] })
  const start = index(a) * 3,
    goal = index(b)
  const best = new Map([[start, 0]]),
    parent = new Map<number, number>()
  const heap = [{ key: start, cost: 0, score: dist(a, b) }]
  while (heap.length) {
    const { key, cost } = pop(heap)
    if (best.get(key) !== cost) continue
    const n = Math.floor(key / 3),
      dir = key % 3
    if (n === goal) {
      const path: Point[] = []
      for (let k: number | undefined = key; k !== undefined; k = parent.get(k))
        path.push(point(Math.floor(k / 3)))
      return compact(path.reverse())
    }
    const p = point(n),
      col = n % xs.length
    for (const [next, axis] of [
      [col ? n - 1 : -1, 1],
      [col + 1 < xs.length ? n + 1 : -1, 1],
      [n - xs.length, 2],
      [n + xs.length, 2],
    ]) {
      if (next < 0 || next >= xs.length * ys.length) continue
      const q = point(next),
        k = next * 3 + axis
      const g = cost + dist(p, q) + (dir && dir !== axis ? 18 : 0)
      if (g >= (best.get(k) ?? Infinity) || !clear(p, q)) continue
      best.set(k, g)
      parent.set(k, key)
      push(heap, { key: k, cost: g, score: g + dist(q, b) })
    }
  }
  // A closed ring of overlapping bodies can isolate a terminal completely.
  const hits = (path: Point[]) =>
    boxes.filter((r) => crosses(path[0], path[1], r) || crosses(path[1], path[2], r)).length
  return compact(elbows.sort((u, v) => hits(u) - hits(v))[0])
}

export function routingObstacles(bodies: BoardBox[], lane: number) {
  const gap = 8 + (lane % 5) * 2
  // Preserve even narrow passages. A fixed margin would merge two nearby devices
  // and force a lead through the second body on its way out of the first.
  return bodies.map((r) => {
    const box = {
      ...r,
      left: r.left - gap,
      right: r.right + gap,
      top: r.top - gap,
      bottom: r.bottom + gap,
    }
    for (const other of bodies) {
      if (other === r) continue
      if (other.left <= r.right + 2 * gap && other.right >= r.left - 2 * gap) {
        if (other.top >= r.bottom)
          box.bottom = Math.min(box.bottom, r.bottom + (other.top - r.bottom) * 0.4)
        if (other.bottom <= r.top) box.top = Math.max(box.top, r.top - (r.top - other.bottom) * 0.4)
      }
      if (other.top <= r.bottom + 2 * gap && other.bottom >= r.top - 2 * gap) {
        if (other.left >= r.right)
          box.right = Math.min(box.right, r.right + (other.left - r.right) * 0.4)
        if (other.right <= r.left) box.left = Math.max(box.left, r.left - (r.left - other.right) * 0.4)
      }
    }
    return box
  })
}

export function routeWire(
  a: Contact,
  b: Contact,
  bodies: BoardBox[],
  pins: RoutePin[] = [],
  boxes = routingObstacles(bodies, 0),
) {
  const start = escapeContact(a, boxes, bodies),
    end = escapeContact(b, boxes, bodies)
  const anchors = [
    start.at(-1)!,
    ...pins.map((p) => freePin(p, p.through ? boxes.filter((b) => !p.through!.includes(b.id)) : boxes)),
    end.at(-1)!,
  ]
  const segments: { a: Point; b: Point; leg: number }[] = []
  const points = [...start]
  for (let leg = 0; leg < anchors.length - 1; leg++) {
    const before = pins[leg - 1],
      after = pins[leg]
    const allowed = (pin: RoutePin | undefined, other: RoutePin | undefined, b: BoardBox) =>
      pin?.through?.includes(b.id) && (inside(pin, b) || other?.through?.includes(b.id))
    const obstacles =
      before?.through || after?.through
        ? boxes.filter((b) => !allowed(before, after, b) && !allowed(after, before, b))
        : boxes
    const path = routeLeg(anchors[leg], anchors[leg + 1], obstacles)
    for (let i = 1; i < path.length; i++) {
      points.push(path[i])
      segments.push({ a: path[i - 1], b: path[i], leg })
    }
  }
  points.push(...end.slice(0, -1).reverse())
  return { points: compact(points), segments, pins: anchors.slice(1, -1) }
}

export const svgWirePath = (points: Point[]) =>
  points.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ')
