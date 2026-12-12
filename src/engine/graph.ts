import type { Finding, Signal, Terminal, Wire } from '../types/contracts'
import { isHarness, terminals, type ElectricalProject } from './model'

export interface Resistor {
  a: string
  b: string
  ohms: number
}

export interface Conductor extends Resistor {
  wire: Wire
  aSignal: Signal
  bSignal: Signal
}

// A floor keeps an ideal short finite and the conductance system well conditioned.
export const resistanceFloor = 0.000001

export function nonNegative(value: number, fallback = 0): number {
  return Number.isFinite(value) && value >= 0 ? value : fallback
}

export function conductorOhms(wire: Wire): number {
  const gauge = Math.max(0, Math.min(40, nonNegative(wire.awg, 22)))
  const diameterMm = 0.127 * 92 ** ((36 - gauge) / 39)
  const crossSectionMm2 = Math.PI * (diameterMm / 2) ** 2
  const wireResistance = (0.01724 * nonNegative(wire.lengthM)) / crossSectionMm2
  return Math.max(resistanceFloor, wireResistance + nonNegative(wire.extraOhms))
}

export function isPower(signal: Signal): boolean {
  return signal === 'positive' || signal === 'negative'
}

export function isCAN(signal: Signal): boolean {
  return signal === 'high' || signal === 'low'
}

export function graphProject(project: ElectricalProject, findings: Finding[]) {
  const nodes = new Map<string, Terminal>()
  const commonPins = new Map<string, string>()
  for (const device of project.devices) {
    for (const terminal of terminals(device, project.architecture))
      nodes.set(`${device.id}:${terminal.id}`, terminal)
    // The CANcoder's two pigtails share the same H and L pads electrically.
    if (device.kind === 'cancoder')
      for (const signal of ['high', 'low'])
        commonPins.set(device.id + ':can-thru-' + signal, device.id + ':can1-' + signal)
  }
  const electricalNode = (pin: string) => commonPins.get(pin) ?? pin
  const conductors: Conductor[] = []
  for (const wire of project.wires) {
    const a = nodes.get(wire.a)
    const b = nodes.get(wire.b)
    if (!a || !b || wire.a === wire.b) {
      findings.push({
        code: 'invalid-terminal',
        severity: 'error',
        message: `Wire ${wire.id} has an invalid endpoint.`,
      })
      continue
    }
    if (
      a.signal !== b.signal &&
      !(isPower(a.signal) && isPower(b.signal)) &&
      !(isCAN(a.signal) && isCAN(b.signal))
    ) {
      findings.push({
        code: 'mixed-signal',
        severity: 'error',
        message: `${wire.a} connects incompatible signals at ${wire.b}.`,
      })
    }
    if (isHarness(a.signal) || isHarness(b.signal)) continue
    conductors.push({
      a: electricalNode(wire.a),
      b: electricalNode(wire.b),
      wire,
      aSignal: a.signal,
      bSignal: b.signal,
      ohms: conductorOhms(wire),
    })
  }
  return { nodes, conductors, electricalNode }
}

export function adjacency(edges: readonly Resistor[]): Map<string, string[]> {
  const neighbors = new Map<string, string[]>()
  for (const { a, b } of edges) {
    if (!neighbors.has(a)) neighbors.set(a, [])
    if (!neighbors.has(b)) neighbors.set(b, [])
    neighbors.get(a)?.push(b)
    neighbors.get(b)?.push(a)
  }
  return neighbors
}

export function reachable(neighbors: Map<string, string[]>, start: string): Set<string> {
  const visited = new Set([start])
  const queue = [start]
  for (const node of queue) {
    for (const next of neighbors.get(node) ?? []) {
      if (visited.has(next)) continue
      visited.add(next)
      queue.push(next)
    }
  }
  return visited
}

export function solveNodes(edges: readonly Resistor[], fixed: Map<string, number>): Map<string, number> {
  const neighbors = adjacency(edges)
  const nodes = new Set<string>()
  for (const root of fixed.keys()) {
    for (const node of reachable(neighbors, root)) nodes.add(node)
  }
  const unknown = Array.from(nodes).filter((node) => !fixed.has(node))
  const index = new Map(unknown.map((node, i) => [node, i]))
  const matrix = unknown.map(() => new Float64Array(unknown.length + 1))
  for (const { a, b, ohms } of edges) {
    const g = 1 / ohms
    for (const [node, neighbor] of [
      [a, b],
      [b, a],
    ]) {
      const row = index.get(node)
      if (row === undefined) continue
      const column = index.get(neighbor)
      matrix[row][row] += g
      if (column !== undefined) matrix[row][column] -= g
      else matrix[row][unknown.length] += g * (fixed.get(neighbor) ?? 0)
    }
  }
  for (let col = 0; col < unknown.length; col += 1) {
    let pivot = col
    for (let row = col + 1; row < matrix.length; row += 1) {
      if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row
    }
    if (pivot !== col) [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]]
    for (let row = col + 1; row < matrix.length; row += 1) {
      if (matrix[row][col] === 0) continue
      const factor = matrix[row][col] / matrix[col][col]
      for (let k = col; k <= unknown.length; k += 1) matrix[row][k] -= factor * matrix[col][k]
    }
  }
  const volts = new Map(fixed)
  for (let col = unknown.length - 1; col >= 0; col -= 1) {
    let sum = matrix[col][unknown.length]
    for (let k = col + 1; k < unknown.length; k += 1)
      sum -= matrix[col][k] * (volts.get(unknown[k]) ?? 0)
    volts.set(unknown[col], sum / matrix[col][col])
  }
  return volts
}

export function resistanceBetween(edges: readonly Resistor[], a: string, b: string): number | null {
  if (a === b) return 0
  if (!reachable(adjacency(edges), a).has(b)) return null
  const volts = solveNodes(
    edges,
    new Map([
      [a, 1],
      [b, 0],
    ]),
  )
  let currentA = 0
  for (const edge of edges) {
    if (edge.a === a) currentA += (1 - (volts.get(edge.b) ?? 1)) / edge.ohms
    else if (edge.b === a) currentA += (1 - (volts.get(edge.a) ?? 1)) / edge.ohms
  }
  return currentA > 0 ? 1 / currentA : null
}
