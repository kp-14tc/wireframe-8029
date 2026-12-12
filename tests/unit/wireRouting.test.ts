import { expect, it } from 'vitest'
import {
  routeWire,
  svgWirePath,
  crosses,
  type BoardBox,
  type Point,
  type Contact,
} from '../../src/features/simulators/wireRouting'
import { makeReferenceBench, validateProject } from '../../src/features/simulators/benchModel'
import { schematicSvg } from '../../src/features/applied/exports'
const a: Contact = { device: 'a', x: 20, y: 60, side: 'right' },
  b: Contact = { device: 'b', x: 400, y: 60, side: 'left' }
const block = (id: string, left: number, top: number, right: number, bottom: number): BoardBox => ({
  id,
  left,
  top,
  right,
  bottom,
})
const ends = [block('a', 0, 40, 20, 90), block('b', 400, 40, 420, 90)]
const assertClear = (path: Point[], boxes: BoardBox[]) => {
  for (let i = 1; i < path.length; i++) {
    expect(path[i].x === path[i - 1].x || path[i].y === path[i - 1].y).toBe(true)
    for (const box of boxes) expect(crosses(path[i - 1], path[i], box)).toBe(false)
  }
}
it('winds through staggered blockers and recomputes after a blocker moves', () => {
  const obstacles = [
    block('one', 70, 0, 110, 160),
    block('two', 180, -125, 215, 95),
    block('three', 260, 5, 310, 210),
  ]
  const r = routeWire(a, b, [...ends, ...obstacles])
  assertClear(r.points, obstacles)
  expect(r.points.length).toBeGreaterThan(3)
  expect(routeWire(a, b, ends).points).toEqual([a, b])
})
it('visits fixed bends in order and temporarily clears a pin covered by a moved part', () => {
  const pins = [
    { x: 100, y: -50 },
    { x: 245, y: -50 },
  ]
  const obstacle = block('middle', 80, -75, 132, -32)
  const result = routeWire(a, b, [...ends, obstacle], pins)
  expect(result.pins[0]).not.toEqual(pins[0])
  assertClear(result.points, [obstacle])
  expect(routeWire(a, b, ends, pins).pins).toEqual(pins)
})
it('leaves a downward facing socket before turning around its own nameplate', () => {
  const name = block('name', 20, 80, 110, 102)
  const device = { ...block('d', 0, 0, 130, 102), labelSide: 'bottom' as const }
  const path = routeWire({ device: 'd', x: 90, y: 60, side: 'bottom' }, b, [device, ends[1]])
  assertClear(path.points, [name])
})
it('preserves route pins through project validation and includes distant bends in SVG exports', () => {
  const project = makeReferenceBench()
  const old = validateProject(project)!
  expect(old.wires[0].route).toBeUndefined()
  project.wires[0].route = [{ x: -750, y: -620 }]
  expect(validateProject(project)?.wires[0].route).toEqual(project.wires[0].route)
  const svg = schematicSvg(project)
  const viewBox = svg
    .match(/viewBox="([^"]+)"/)![1]
    .split(' ')
    .map(Number)
  expect(viewBox[0]).toBeLessThan(-750)
  expect(viewBox[1]).toBeLessThan(-620)
  expect(svg).toContain('-750 -620')
})

it('keeps a narrow passage open between motor and distribution unit', () => {
  const pdh = block('pdh', 25, 0, 175, 120),
    motor = block('motor', 25, 128, 175, 252)
  const path = routeWire({ device: 'pdh', x: 96, y: 99, side: 'bottom' }, b, [pdh, motor, ends[1]])
  assertClear(path.points, [motor])
})

it('keeps manually permitted bends and straight runs inside a component', () => {
  const middle = block('middle', 80, 30, 140, 90),
    boxes = [...ends, middle]
  const pins = [
    { x: 64, y: 52, through: ['middle'] },
    { x: 156, y: 52, through: ['middle'] },
  ]
  const run = routeWire(a, b, boxes, pins)
  expect(run.segments.some((s) => s.a.y === 52 && s.b.y === 52 && crosses(s.a, s.b, middle))).toBe(true)
  const pin = { x: 105, y: 52, through: ['middle'] }
  expect(routeWire(a, b, boxes, [pin]).pins).toEqual([pin])
  assertClear(routeWire(a, b, boxes).points, [middle])
})

it('caps realistic bends at half a short stub and keeps schematic corners square', () => {
  const path = [
    { x: 0, y: 0 },
    { x: 0, y: 4 },
    { x: 20, y: 4 },
    { x: 20, y: 32 },
  ]
  expect(svgWirePath(path, 6)).toBe('M0 0 L0 2 Q0 4 2 4 L14 4 Q20 4 20 10 L20 32')
  expect(svgWirePath(path)).toBe('M0 0 L0 4 L20 4 L20 32')
})

import { planWires } from '../../src/features/simulators/wireRouting'
import { wiringBoard } from '../../src/features/simulators/deviceGeometry'
import { makeMk5iRobot } from '../../src/features/simulators/mk5iRobot'

it('separates competing automatic runs, respects fixed routes, and ignores import order', () => {
  const contacts = new Map<string, Contact>([
    ['a:1', a],
    ['b:1', b],
    ['a:2', { ...a, y: 62 }],
    ['b:2', { ...b, y: 62 }],
  ])
  const sample = makeReferenceBench().wires[0]
  const wires = [
    { ...sample, id: 'auto', a: 'a:1', b: 'b:1' },
    { ...sample, id: 'fixed', a: 'a:2', b: 'b:2', route: [{ x: 180, y: 62 }] },
  ]
  const saved = structuredClone(wires)
  const { routes } = planWires(wires, contacts, ends)
  expect(routes.get('fixed')!.pins).toEqual(wires[1].route)
  expect(routes.get('auto')!.points.some((p) => Math.abs(p.y - 62) >= 9)).toBe(true)
  expect(planWires([...wires].reverse(), contacts, ends).routes).toEqual(routes)
  expect(wires).toEqual(saved)
})

for (const realistic of [false, true]) {
  it('keeps the full MK5i ' + (realistic ? 'realistic' : 'schematic') + ' board readable', () => {
    const robot = makeMk5iRobot()
    const { boxes, contacts } = wiringBoard(robot.devices, robot.architecture, realistic)
    const { routes } = planWires(robot.wires, contacts, boxes)
    expect(routes.size).toBe(robot.wires.length)
    const drawn: { horizontal: boolean; line: number; lo: number; hi: number }[] = []
    let overlap = 0,
      total = 0
    for (const [id, { points, a, b }] of routes) {
      expect(points[0]).toEqual(a)
      expect(points.at(-1)).toEqual(b)
      const others = boxes.filter((box) => box.id !== a.device && box.id !== b.device)
      for (let i = 1; i < points.length; i++) {
        const p = points[i - 1],
          q = points[i],
          horizontal = p.y === q.y
        expect(horizontal || p.x === q.x, id + ' diagonal ' + JSON.stringify([p, q])).toBe(true)
        expect(
          others.filter((box) => crosses(p, q, box)).map((box) => box.id),
          id + ' crosses a device',
        ).toEqual([])
        const line = horizontal ? p.y : p.x,
          k = horizontal ? 'x' : 'y'
        const lo = Math.min(p[k], q[k]),
          hi = Math.max(p[k], q[k])
        total += hi - lo
        for (const previous of drawn) {
          if (previous.horizontal === horizontal && Math.abs(line - previous.line) < 1)
            overlap += Math.max(0, Math.min(hi, previous.hi) - Math.max(lo, previous.lo))
        }
        drawn.push({ horizontal, line, lo, hi })
      }
    }
    // Directly shared socket leads are unavoidable. Long hidden wires are not.
    expect(overlap / total).toBeLessThan(0.04)
  })
}
