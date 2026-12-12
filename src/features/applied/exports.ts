import {
  deviceAngle,
  turnedPoint,
  turnedSide,
  turnedSize,
  turnTransform,
  type Side,
} from '../../hardware/orientation'
import {
  mountedPosition,
  workspaceModules,
  schematicWidth,
  schematicHeight,
  schematicPin,
} from '../simulators/deviceGeometry'
import { routingObstacles, routeWire, svgWirePath, type Point } from '../simulators/wireRouting'
import { architectureProfiles, hardwareProfiles } from '../../hardware/profiles'
import { reviewRules, type Edition } from '../../engine/rules/season'
import { simulate } from '../../engine'
import { diagramTerminals, type BenchWire } from '../simulators/benchModel'
import type { Project, Signal } from '../../types/contracts'

export function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function csv(rows: (string | number | null)[][]) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let s = String(cell ?? '')
          if (typeof cell === 'string' && /^[=+@\-\t\r]/.test(s)) s = "'" + s
          return '"' + s.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
}
export const escapeXml = (str: string) =>
  str.replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!,
  )
export function documentProject(p: Project) {
  const s = simulate(p)
  return csv([
    ['Project', p.name],
    ['Architecture', p.architecture],
    ['Energized', String(p.energized)],
    [],
    ['Bill of materials', 'Instance', 'Kind', 'CAN ID', 'Observed bus', 'Powered'],
    ...p.devices.map((d) => [
      d.name,
      d.id,
      d.kind,
      hardwareProfiles[d.kind].can ? d.canId : null,
      architectureProfiles[p.architecture].buses.find((b) => b.id === s.states[d.id]?.bus)?.label ??
        null,
      String(s.states[d.id]?.powered ?? false),
    ]),
    [],
    ['Distribution device', 'Physical channel', 'Protection (A)', 'Branch draw (A)', 'Open'],
    ...s.branches.map((b) => [
      b.deviceId,
      b.physicalChannel,
      b.ratingA,
      b.currentA.toFixed(2),
      String(b.open),
    ]),
    [],
    [
      'Wire or cable',
      'From',
      'To',
      'Gauge (AWG)',
      'Length (m)',
      'Added resistance (ohm)',
      'From connector',
      'To connector',
    ],
    ...p.wires.map((w) => {
      const jack = w.a.split(':')[1]
      const cable = ['ethernet', 'aux1', 'aux2', 'rsl'].includes(jack)
      const plug = jack === 'rsl' ? 'RSL harness' : 'RJ45'
      return [
        w.id,
        w.a,
        w.b,
        cable ? null : w.awg,
        w.lengthM,
        cable ? null : w.extraOhms,
        cable ? plug : ((w as BenchWire).connectorA ?? 'Unspecified'),
        cable ? plug : ((w as BenchWire).connectorB ?? 'Unspecified'),
      ]
    }),
    [],
    ['Inspection observations', 'Severity', 'Description'],
    ...s.findings.map((f) => [f.code, f.severity, f.message]),
    [],
    [
      'Scope',
      'Model-derived inspection observations. Mentor verification required for the physical robot.',
    ],
  ])
}
export function schematicSvg(project: Project) {
  type Endpoint = { x: number; y: number; side: Side; signal: Signal }
  const styles: Record<Signal, { color: string; dash: string }> = {
    positive: { color: '#aa2630', dash: '' },
    negative: { color: '#353e46', dash: '3 3' },
    phaseA: { color: '#9b3827', dash: '' },
    phaseB: { color: '#566574', dash: '6 2' },
    phaseC: { color: '#65726c', dash: '8 2 2 2' },
    ethernet: { color: '#276ba3', dash: '14 3' },
    rsl: { color: '#a76715', dash: '5 2 1 2' },
    encoder: { color: '#76469a', dash: '4 3' },
    high: { color: '#875900', dash: '7 3' },
    low: { color: '#177353', dash: '8 3 2 3' },
  }
  const points = new Map<string, Endpoint>()
  const modules = workspaceModules(project.devices)
  const boxes = project.devices.map((device) => {
    const d = device.mk5i
      ? {
          ...device,
          ...mountedPosition(device, modules.get(device.mk5i.id)!, project.architecture, false),
        }
      : device
    const ports = diagramTerminals(d, project.architecture)
    const h = schematicHeight(ports.length),
      angle = deviceAngle(d)
    for (const [i, port] of ports.entries()) {
      const base = schematicPin(i),
        p = turnedPoint(base.x, base.y, schematicWidth, h, angle)
      points.set(d.id + ':' + port.id, {
        x: d.x + p.x,
        y: d.y + p.y,
        signal: port.signal,
        side: turnedSide(base.side, angle),
      })
    }
    return { ...d, ports, h, angle, ...turnedSize(schematicWidth, h, angle) }
  })
  const routed: Point[] = []
  const obstacles = boxes.map((b) => ({
    id: b.id,
    left: b.x,
    top: b.y,
    right: b.x + b.width,
    bottom: b.y + b.height,
  }))
  const lanes = Array.from({ length: 5 }, (_, i) => routingObstacles(obstacles, i))
  const overlay: string[] = []
  const wires = project.wires
    .map((w, i) => {
      const a = points.get(w.a),
        b = points.get(w.b)
      if (!a || !b) return ''
      const contact = (point: Endpoint, address: string) => ({
        ...point,
        device: address.split(':')[0],
        side: point.side,
      })
      const result = routeWire(
        contact(a, w.a),
        contact(b, w.b),
        obstacles,
        w.route,
        lanes[i % lanes.length],
      )
      routed.push(...result.points)
      const path = svgWirePath(result.points)
      const style = styles[a.signal]
      const markup = `<path d="${path}" fill="none" stroke="${style.color}" stroke-dasharray="${style.dash}" stroke-width="1.5"><title>${escapeXml(w.id + ' · ' + w.a + ' to ' + w.b)}</title></path>`
      if (w.route?.some((p) => p.through?.length)) {
        overlay.push(markup)
        return ''
      }
      return markup
    })
    .join('')
  const minX = routed.reduce((v, p) => Math.min(v, p.x), Math.min(0, ...boxes.map((b) => b.x))) - 95
  const minY = routed.reduce((v, p) => Math.min(v, p.y), Math.min(0, ...boxes.map((b) => b.y))) - 55
  const maxX =
    routed.reduce((v, p) => Math.max(v, p.x), Math.max(240, ...boxes.map((b) => b.x + b.width))) + 95
  const maxY =
    routed.reduce((v, p) => Math.max(v, p.y), Math.max(150, ...boxes.map((b) => b.y + b.height))) + 25
  const nodes = boxes
    .map((b) => {
      const labels = b.ports
        .map((port, i) => {
          const pt = schematicPin(i),
            right = pt.side === 'right'
          return `<circle cx="${pt.x}" cy="${pt.y}" r="3" fill="${styles[port.signal].color}"/><text x="${pt.x + (right ? -7 : 7)}" y="${pt.y + 3}" font-size="9" text-anchor="${right ? 'end' : 'start'}">${escapeXml(port.label)}</text>`
        })
        .join('')
      return `<g transform="translate(${b.x} ${b.y}) ${turnTransform(schematicWidth, b.h, b.angle)}"><rect width="${schematicWidth}" height="${b.h}" fill="white" stroke="#38413d"/><text x="7" y="20" font-size="${Math.min(11, 270 / b.name.length)}">${escapeXml(b.name)}</text>${labels}</g>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" font-family="monospace" font-size="11"><title>${escapeXml(project.name)}</title><rect x="${minX}" y="${minY}" width="${maxX - minX}" height="${maxY - minY}" fill="white"/><text x="${minX + 12}" y="${minY + 23}" font-size="15">${escapeXml(project.name)}</text>${wires}${nodes}${overlay.join('')}</svg>`
}

/** A portable worksheet. The mentor records observations on the actual assembly. */
export function inspectionSheet(project: Project, layoutFindings: string[], routeMeters: number) {
  const simulation = simulate(project)
  const edition: Edition = project.architecture === 'systemcore' ? 2027 : 2026
  const list = (values: string[]) =>
    '<ul>' + values.map((v) => '<li>' + escapeXml(v) + '</li>').join('') + '</ul>'
  const componentRows = project.devices
    .map((d) => {
      const state = simulation.states[d.id]
      return (
        '<tr><td>' +
        escapeXml(d.name) +
        '</td><td>' +
        escapeXml(d.id) +
        '</td><td>' +
        (state?.voltage == null ? '—' : state.voltage.toFixed(2) + ' V') +
        '</td><td>□ Mounting &nbsp; □ Harness retention</td></tr>'
      )
    })
    .join('')
  const ruleFindings = reviewRules(project, edition).map((r) => r.rule + ' — ' + r.state + '. ' + r.note)
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>Electrical inspection worksheet</title>' +
    '<style>body{font:15px system-ui;max-width:900px;margin:2em auto;color:#141414}table{border-collapse:collapse;width:100%}td,th{text-align:left;border:1px solid #bbb;padding:.45em}li{margin:.4em 0}tr,h2{break-inside:avoid}h2{break-after:avoid}@media print{body{margin:0;font-size:10pt}thead{display:table-header-group}}</style>' +
    '<main><h1>Electrical inspection worksheet</h1><h2>' +
    escapeXml(project.name) +
    '</h2><p>' +
    escapeXml(architectureProfiles[project.architecture].label) +
    ' · ' +
    project.devices.length +
    ' components · ' +
    project.wires.length +
    ' conductors · simulated battery ' +
    (project.energized ? 'connected' : 'disconnected') +
    '</p>' +
    '<h2>Component checks</h2><table><thead><tr><th>Device</th><th>Instance</th><th>Modeled voltage</th><th>Mentor inspection</th></tr></thead><tbody>' +
    componentRows +
    '</tbody></table><h2>Wiring observations</h2>' +
    list(
      simulation.findings.length
        ? simulation.findings.map((f) => f.message)
        : ['No findings from the modeled electrical checks.'],
    ) +
    '<h2>Panel review</h2><p>Combined schematic routing estimate ' +
    routeMeters.toFixed(2) +
    ' m. Measure final routes and service loops on the assembly.</p>' +
    list(
      layoutFindings.length
        ? layoutFindings
        : ['No footprint or clearance conflicts under the selected panel settings.'],
    ) +
    '<h2>Season review · ' +
    edition +
    '</h2>' +
    list(ruleFindings) +
    '<h2>Practical sign-off</h2><p>□ Battery restraint &nbsp; □ Crimp and terminal inspection &nbsp; □ Breaker access &nbsp; □ Routing and strain relief</p>' +
    '<p>Observed issues and corrective work ______________________________________________</p><p>Mentor ______________________________ &nbsp; Date ______________</p></main></html>'
  )
}
