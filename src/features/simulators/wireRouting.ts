import type { RoutePin, Wire } from '../../types/contracts'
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
      (b.x - a.x) * (p.x - b.x) >= 0 &&
      (b.y - a.y) * (p.y - b.y) >= 0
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

function routingObstacles(bodies: BoardBox[]) {
  const gap = 8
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

// Route the board together. A terminal can have several unavoidable short leads,
// but a long shared run hides both the wire colour and its click target.
interface Run {
  horizontal: boolean
  line: number
  lo: number
  hi: number
}
function run(a: Point, b: Point): Run {
  const horizontal = a.y === b.y
  const k = horizontal ? 'x' : 'y'
  return { horizontal, line: horizontal ? a.y : a.x, lo: Math.min(a[k], b[k]), hi: Math.max(a[k], b[k]) }
}

const laneWidth = 9
function conflict(segment: Run, taken: Run[]) {
  if (segment.hi === segment.lo) return 0
  let penalty = 0
  for (const other of taken) {
    if (segment.horizontal === other.horizontal) {
      const separation = Math.abs(segment.line - other.line)
      if (separation >= laneWidth) continue
      const overlap = Math.min(segment.hi, other.hi) - Math.max(segment.lo, other.lo)
      if (overlap > 0) penalty += overlap * (laneWidth - separation)
    } else if (
      segment.line > other.lo &&
      segment.line < other.hi &&
      other.line > segment.lo &&
      other.line < segment.hi
    )
      penalty += 28
  }
  return penalty
}

// Slide a congested straight run, extending its neighbouring turns. At the
// ends add a jog so the contact and the mandatory exit never move.
function separateRuns(path: Point[], obstacles: BoardBox[], taken: Run[]) {
  if (!taken.length) return path
  const points = [...path]
  const cost = (a: Point, b: Point) => dist(a, b) + conflict(run(a, b), taken)
  for (let i = points.length - 1; i > 0; i--) {
    const a = points[i - 1],
      b = points[i]
    const segment = run(a, b)
    if (segment.hi - segment.lo < laneWidth || !conflict(segment, taken)) continue
    const prev = points[i - 2] ?? a,
      next = points[i + 1] ?? b
    const axis = segment.horizontal ? 'y' : 'x'
    if ((prev !== a && prev[axis] === a[axis]) || (next !== b && next[axis] === b[axis])) continue
    let best = cost(prev, a) + cost(a, b) + cost(b, next)
    let choice: Point[] | undefined
    for (let lane = 1; lane <= 16; lane++) {
      for (const delta of [lane * laneWidth, -lane * laneWidth]) {
        const pos = segment.line + delta
        if (pos === prev[axis] || pos === next[axis]) continue
        // Do not double back over the next elbow.
        if (
          (pos - prev[axis]) * (segment.line - prev[axis]) < 0 ||
          (pos - next[axis]) * (segment.line - next[axis]) < 0
        )
          continue
        const p = { ...a, [axis]: pos },
          q = { ...b, [axis]: pos }
        if (
          obstacles.some((box) => crosses(prev, p, box) || crosses(p, q, box) || crosses(q, next, box))
        )
          continue
        const score =
          cost(prev, p) + cost(p, q) + cost(q, next) + (prev === a ? 22 : 0) + (next === b ? 22 : 0)
        if (score < best) {
          best = score
          choice = [p, q]
        }
      }
    }
    if (choice)
      points.splice(i - 1, 2, ...(prev === a ? [a] : []), ...choice, ...(next === b ? [b] : []))
  }
  return compact(points)
}

export function planWires(wires: Wire[], contacts: Map<string, Contact>, bodies: BoardBox[]) {
  const obstacles = routingObstacles(bodies)
  const routes = new Map<string, ReturnType<typeof routeWire>>()
  const taken: Run[] = []
  const jobs = wires.flatMap((wire) => {
    const a = contacts.get(wire.a),
      b = contacts.get(wire.b)
    return a && b ? [{ wire, a, b, priority: wire.route?.length ? -1 : dist(a, b) }] : []
  })
  // Reserve manual routes first, then the short local connections. JSON array
  // order, selection, filtering and zoom must never decide the routing order.
  jobs.sort((a, b) => a.priority - b.priority || (a.wire.id < b.wire.id ? -1 : 1))
  for (const { wire, a, b } of jobs) {
    const route = routeWire(a, b, bodies, wire.route, obstacles, taken)
    routes.set(wire.id, route)
    for (let i = 1; i < route.points.length; i++) taken.push(run(route.points[i - 1], route.points[i]))
  }
  // React Flow normally fits nodes alone. A saved bend can be well beyond
  // them, leaving a route that looks disconnected when the project opens.
  let left = Math.min(...bodies.map((b) => b.left)),
    right = Math.max(...bodies.map((b) => b.right))
  let top = Math.min(...bodies.map((b) => b.top)),
    bottom = Math.max(...bodies.map((b) => b.bottom))
  const width = right - left,
    height = bottom - top
  for (const route of routes.values())
    for (const point of route.points) {
      left = Math.min(left, point.x)
      top = Math.min(top, point.y)
      right = Math.max(right, point.x)
      bottom = Math.max(bottom, point.y)
    }
  const extendedBounds =
    right - left > width + 24 || bottom - top > height + 24
      ? { x: left, y: top, width: right - left, height: bottom - top }
      : null
  return { routes, obstacles, extendedBounds }
}

export function routeWire(
  a: Contact,
  b: Contact,
  bodies: BoardBox[],
  pins: RoutePin[] = [],
  boxes = routingObstacles(bodies),
  taken: Run[] = [],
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
    const base = routeLeg(anchors[leg], anchors[leg + 1], obstacles)
    const path = pins.length ? base : separateRuns(base, obstacles, taken)
    for (let i = 1; i < path.length; i++) {
      points.push(path[i])
      segments.push({ a: path[i - 1], b: path[i], leg })
    }
  }
  points.push(...end.slice(0, -1).reverse())
  return { a, b, points: compact(points), segments, pins: anchors.slice(1, -1) }
}

// Only round the drawn jacket. Keep anchors, drag handles and clearance checks
// on the routed centreline. Short stubs limit the radius at either end.
export function svgWirePath(points: Point[], radius = 0) {
  return points
    .map((p, i) => {
      const a = points[i - 1],
        b = points[i + 1]
      if (!a) return 'M' + p.x + ' ' + p.y
      if (!b || !radius) return 'L' + p.x + ' ' + p.y
      const before = Math.hypot(a.x - p.x, a.y - p.y),
        after = Math.hypot(b.x - p.x, b.y - p.y)
      const r = Math.min(radius, before / 2, after / 2)
      if (!r) return 'L' + p.x + ' ' + p.y
      const startX = p.x + ((a.x - p.x) * r) / before,
        startY = p.y + ((a.y - p.y) * r) / before
      const endX = p.x + ((b.x - p.x) * r) / after,
        endY = p.y + ((b.y - p.y) * r) / after
      return `L${startX} ${startY} Q${p.x} ${p.y} ${endX} ${endY}`
    })
    .join(' ')
}
