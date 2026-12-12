import { expect, it } from 'vitest'
import { makeMk5i } from '../../src/features/simulators/swerveModule'
import { canConnect, appendWire } from '../../src/features/simulators/benchModel'
import { simulate, measure } from '../../src/engine'
import { makeMk5iRobot } from '../../src/features/simulators/mk5iRobot'
import { validateProject } from '../../src/features/simulators/benchModel'

it('starts four independently powered and discoverable MK5i corners', () => {
  const p = makeMk5iRobot()
  expect(validateProject(p)).toEqual(p)
  expect(makeMk5iRobot()).toEqual(p)
  const result = simulate(p)
  expect(result.findings.filter((f) => f.severity !== 'info')).toEqual([])
  const channels = new Set<string>()
  for (const [corner, bus] of [
    ['fl', 1],
    ['fr', 2],
    ['rl', 1],
    ['rr', 2],
  ] as const) {
    const members = p.devices.filter((d) => d.mk5i?.id === 'mk5i-' + corner)
    expect(members.map((d) => [d.kind, d.mk5i?.role])).toEqual([
      ['talon', 'drive'],
      ['talon', 'steer'],
      ['cancoder', 'encoder'],
    ])
    for (const d of members) {
      expect(result.states[d.id]).toMatchObject({ powered: true, discovered: true, bus })
      const feed = p.wires.find((w) => w.b === d.id + ':pos')!.a
      expect(feed).toMatch(/^pdh:out\d+$/)
      expect(p.wires).toContainEqual(
        expect.objectContaining({ a: d.id + ':neg', b: feed.replace(':out', ':return') }),
      )
      channels.add(feed)
    }
  }
  expect(channels.size).toBe(12)
  for (const bus of [1, 2]) {
    expect(result.busReadings[bus].health).toBe('healthy')
    expect(result.buses.find((b) => b.id === bus)?.ohms).toBeCloseTo(60, 0)
  }
  expect(result.states.radio.powered).toBe(true)
  expect(result.states.imu.discovered).toBe(true)
})

it('routes each CANcoder through two interchangeable pairs on a single bus', () => {
  const p = makeMk5iRobot()
  for (const d of p.devices.filter((d) => d.kind === 'cancoder')) {
    const incoming = p.wires.filter((w) => w.b.startsWith(d.id + ':can1-'))
    const outgoing = p.wires.filter((w) => w.a.startsWith(d.id + ':can-thru-'))
    expect(incoming).toHaveLength(2)
    expect(outgoing).toHaveLength(2)
    for (const signal of ['high', 'low']) {
      const a = d.id + ':can1-' + signal
      const b = d.id + ':can-thru-' + signal
      expect(measure({ ...p, energized: false }, 'continuity', a, b).value).toBe(0)
    }
  }
  // Opening only the downstream lead leaves the encoder itself connected.
  const open = { ...p, wires: p.wires.filter((w) => w.a !== 'mk5i-fl-encoder:can-thru-high') }
  expect(simulate(open).states['mk5i-fl-encoder'].discovered).toBe(true)
  expect(simulate(open).states['mk5i-rl-drive'].discovered).toBe(false)

  const reversedPairs = {
    ...p,
    wires: p.wires.map((w) => ({
      ...w,
      a: w.a.replace('fl-encoder:can-thru-', 'fl-encoder:can1-'),
      b: w.b.replace('fl-encoder:can1-', 'fl-encoder:can-thru-'),
    })),
  }
  expect(simulate(reversedPairs).buses).toEqual(simulate(p).buses)
  expect(simulate(reversedPairs).findings).toEqual(simulate(p).findings)
})

import {
  analyzeBoard,
  defaultBoard,
  bounds,
  boardSchema,
  moduleOutline,
} from '../../src/features/applied/layoutModel'
import { deviceAngle } from '../../src/hardware/orientation'
import { rotationEdit } from '../../src/features/simulators/deviceGeometry'
it('places the wheel axes on a square and gives each module a clear corner in the millimeter plan', () => {
  const robot = makeMk5iRobot(),
    board = defaultBoard(robot)
  expect(analyzeBoard(robot, board).findings).toEqual([])
  expect(boardSchema.safeParse(board).success).toBe(true)
  const axis = (c: string) => {
    const d = robot.devices.find((d) => d.mk5i?.corner === c && d.mk5i.role === 'encoder')!
    const b = bounds(d, board.placements[d.id])
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 }
  }
  const fl = axis('fl'),
    fr = axis('fr'),
    rl = axis('rl'),
    rr = axis('rr')
  expect(fr.x - fl.x).toBeCloseTo(rl.y - fl.y, 5)
  expect(fr.y).toBeCloseTo(fl.y)
  expect(rr.x).toBeCloseTo(fr.x)
  expect(rl.x).toBeCloseTo(fl.x)
  expect(fr.x - fl.x).toBeGreaterThan(580)
})
it('retains the old half-turn and rotates a component back to its original position after four turns', () => {
  for (const realistic of [false, true]) {
    const start = { ...makeMk5iRobot().devices[0], rotated: true }
    expect(deviceAngle(start)).toBe(180)
    const d = start as typeof start & { rotation?: 0 | 90 | 180 | 270 }
    for (const expected of [270, 0, 90, 180]) {
      Object.assign(d, rotationEdit(d, 'systemcore', realistic))
      expect(deviceAngle(d)).toBe(expected)
    }
    expect(d.x).toBeCloseTo(440)
    expect(d.y).toBeCloseTo(100)
  }
})

it('keeps user-added MK5i assemblies together when filling the four corners and the service area', () => {
  const project = makeMk5iRobot()
  project.devices = []
  project.wires = []
  for (let i = 0; i < 5; i++) project.devices.push(...makeMk5i(project, 'custom-' + i, 0, 0))
  const board = defaultBoard(project)
  const outlines = Array.from({ length: 5 }, (_, i) => moduleOutline(project, board, 'custom-' + i)!)
  expect(new Set(outlines.slice(0, 4).map(({ x, y }) => x + ',' + y)).size).toBe(4)
  expect(outlines[4].y).toBeGreaterThan(750)
  expect(analyzeBoard(project, board).findings).toEqual([])
  for (const d of project.devices) {
    const box = bounds(d, board.placements[d.id])
    const outline = moduleOutline(project, board, d.mk5i!.id)!
    expect(box.x).toBeGreaterThanOrEqual(outline.x)
    expect(box.y).toBeGreaterThanOrEqual(outline.y)
    expect(box.x + box.w).toBeLessThanOrEqual(outline.x + 190)
    expect(box.y + box.h).toBeLessThanOrEqual(outline.y + 190)
  }
})

it('wires the radio and signal light with dedicated, single-occupancy harnesses', () => {
  const p = makeMk5iRobot()
  const radio = p.wires.find((w) => w.a === 'controller:ethernet')!,
    lamp = p.wires.find((w) => w.a === 'controller:rsl')!
  expect(radio.b).toBe('radio:aux1')
  expect(lamp.b).toBe('rsl:rsl')
  expect(simulate(p).states.rsl.powered).toBe(true)
  const open = { ...p, wires: p.wires.filter((w) => w !== radio && w !== lamp) }
  const result = simulate(open)
  expect(result.states.rsl.powered).toBe(false)
  expect(result.findings.map((f) => f.code)).toEqual(
    expect.arrayContaining(['missing-radio-link', 'missing-rsl']),
  )
  expect(canConnect(p, 'radio:aux2', 'controller:ethernet')).toBe(false)
  expect(canConnect(open, 'radio:aux2', 'controller:pos')).toBe(false)
  const repaired = appendWire(open, 'radio:aux2', 'controller:ethernet')
  expect(simulate(repaired).findings.some((f) => f.code === 'missing-radio-link')).toBe(false)
  expect(measure({ ...p, energized: false }, 'continuity', radio.a, radio.b).value).toBeNull()
  expect(
    validateProject({ ...p, wires: [...p.wires, { ...radio, id: 'duplicate-jack', b: 'radio:aux2' }] }),
  ).toBeNull()
})

it('uses the STEP envelope for Systemcore clearances and preserves legacy controller sizing', () => {
  const robot = makeMk5iRobot()
  const board = defaultBoard(robot)
  const controller = () => analyzeBoard(robot, board).boxes.find((box) => box.id === 'controller')
  expect(controller()).toMatchObject({ w: 135.5, h: 71.5 })
  board.placements.controller.angle = 90
  expect(controller()).toMatchObject({ w: 71.5, h: 135.5 })
  robot.architecture = 'rio2'
  expect(controller()).toMatchObject({ w: 80, h: 145 })
})
