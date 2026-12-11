export const hardware = {
  laptop: { name: 'Diagnostic laptop', ports: ['Ethernet'], volts: 19, bridge: false },
  radio: { name: 'VH-109 radio', ports: ['AUX1', 'AUX2'], volts: 12, bridge: true },
  switch: {
    name: 'Unmanaged switch',
    ports: ['Port 1', 'Port 2', 'Port 3', 'Port 4'],
    volts: 5,
    bridge: true,
  },
  controller: { name: 'Systemcore', ports: ['Ethernet'], volts: 12, bridge: false },
  vision: { name: 'PhotonVision coprocessor', ports: ['Ethernet'], volts: 5, bridge: false },
} as const

export type DeviceId = keyof typeof hardware
export type HostId = Exclude<DeviceId, 'switch'>
export type Port = `${DeviceId}:${string}`
type Cable = { id: string; a: Port; b: Port; intact: boolean }
export type Network = {
  power: Record<DeviceId, boolean>
  ip: Record<HostId, string>
  cables: Cable[]
  visionTarget: string
}
export const deviceIds = Object.keys(hardware) as DeviceId[]
export const addresses = {
  laptop: '10.80.29.15',
  radio: '10.80.29.1',
  controller: '10.80.29.2',
  vision: '10.80.29.11',
}
export const hostIds = Object.keys(addresses) as HostId[]

export function deviceOf(port: Port): DeviceId {
  return port.split(':', 1)[0] as DeviceId
}

export function portLabel(port: Port): string {
  return `${hardware[deviceOf(port)].name} · ${port.slice(port.indexOf(':') + 1)}`
}

export function referenceNetwork(): Network {
  return {
    power: { laptop: true, radio: true, switch: true, controller: true, vision: true },
    ip: { ...addresses },
    visionTarget: addresses.controller,
    cables: [
      { id: 'laptop-radio', a: 'laptop:Ethernet', b: 'radio:AUX2', intact: true },
      { id: 'radio-switch', a: 'radio:AUX1', b: 'switch:Port 1', intact: true },
      { id: 'switch-core', a: 'switch:Port 2', b: 'controller:Ethernet', intact: true },
      { id: 'switch-camera', a: 'switch:Port 3', b: 'vision:Ethernet', intact: true },
    ],
  }
}

function validPort(port: Port) {
  const pins: readonly string[] = hardware[deviceOf(port)]?.ports ?? []
  return pins.includes(port.slice(port.indexOf(':') + 1))
}

export function cableAt(network: Network, port: Port) {
  return network.cables.find((cable) => cable.a === port || cable.b === port)
}

export function connectPorts(network: Network, a: Port, b: Port): Network {
  if (
    !validPort(a) ||
    !validPort(b) ||
    deviceOf(a) === deviceOf(b) ||
    cableAt(network, a) ||
    cableAt(network, b)
  )
    return network
  const id = [a, b].sort().join('|')
  return { ...network, cables: [...network.cables, { id, a, b, intact: true }] }
}

export function supplyVoltage(network: Network, device: DeviceId) {
  return network.power[device] ? hardware[device].volts : 0
}

function cableHasLink(network: Network, cable: Cable) {
  return cable.intact && network.power[deviceOf(cable.a)] && network.power[deviceOf(cable.b)]
}

export function portHasLink(network: Network, port: Port) {
  const cable = cableAt(network, port)
  return Boolean(cable && cableHasLink(network, cable))
}

function findPath(network: Network, source: DeviceId, target: DeviceId): DeviceId[] {
  if (!network.power[source] || !network.power[target]) return []
  const active = network.cables.filter((cable) => cableHasLink(network, cable))
  const visited = new Set<DeviceId>([source])
  const queue = [[source]]
  while (queue.length) {
    const path = queue.shift()!
    const device = path[path.length - 1]
    if (device === target) return path
    if (device !== source && !hardware[device].bridge) continue
    for (const cable of active) {
      const a = deviceOf(cable.a)
      const b = deviceOf(cable.b)
      const neighbor = a === device ? b : b === device ? a : null
      if (neighbor && !visited.has(neighbor)) {
        visited.add(neighbor)
        queue.push([...path, neighbor])
      }
    }
  }
  return []
}

function address(raw: string) {
  const octets = raw.trim().split('.')
  if (octets.length !== 4 || octets.some((octet) => !/^\d{1,3}$/.test(octet) || Number(octet) > 255))
    return null
  if (Number(octets[3]) === 0 || Number(octets[3]) === 255) return null
  return { host: octets.map(Number).join('.'), subnet: octets.slice(0, 3).map(Number).join('.') }
}

type Reachability = {
  ok: boolean
  code: 'ok' | 'unpowered' | 'link-down' | 'bad-address' | 'wrong-subnet' | 'duplicate'
  text: string
  path: DeviceId[]
}

export function checkReachability(network: Network, source: HostId, target: HostId): Reachability {
  if (!network.power[source] || !network.power[target])
    return { ok: false, code: 'unpowered', text: 'A test endpoint has no DC power.', path: [] }
  const path = findPath(network, source, target)
  if (!path.length)
    return { ok: false, code: 'link-down', text: 'No active Ethernet path reaches the endpoint.', path }
  const from = address(network.ip[source])
  const to = address(network.ip[target])
  if (!from || !to)
    return {
      ok: false,
      code: 'bad-address',
      text: 'A test endpoint has an invalid IPv4 host address.',
      path,
    }
  if (from.subnet !== to.subnet)
    return { ok: false, code: 'wrong-subnet', text: 'The endpoints are on different /24 subnets.', path }
  const collision =
    hostIds.some(
      (device) =>
        device !== source &&
        address(network.ip[device])?.host === from.host &&
        findPath(network, source, device).length > 0,
    ) ||
    hostIds.some(
      (device) =>
        device !== target &&
        address(network.ip[device])?.host === to.host &&
        findPath(network, target, device).length > 0,
    )
  if (collision)
    return {
      ok: false,
      code: 'duplicate',
      text: 'An endpoint address is duplicated on this Ethernet segment.',
      path,
    }
  return { ok: true, code: 'ok', text: 'IPv4 host reachable.', path }
}

export function checkVisionData(network: Network) {
  const networkPath = checkReachability(network, 'vision', 'controller')
  if (!networkPath.ok)
    return { ...networkPath, text: 'Vision endpoint cannot reach Systemcore over IPv4.' }
  return address(network.visionTarget)?.host === address(network.ip.controller)?.host
    ? {
        ok: true,
        code: 'ok',
        text: 'Vision data reaches the modeled robot server.',
        path: networkPath.path,
      }
    : {
        ok: false,
        code: 'server-target',
        text: 'Vision data did not reach the configured robot server.',
        path: networkPath.path,
      }
}

export type Probe =
  | { kind: 'dc'; device: DeviceId }
  | { kind: 'ping'; from: HostId; to: HostId }
  | { kind: 'port'; port: Port }
  | { kind: 'dashboard' }
  | { kind: 'vision-data' }

export type Evidence = { probe: Probe; code: string; ok: boolean; summary: string }

export function runProbe(network: Network, probe: Probe): Evidence {
  switch (probe.kind) {
    case 'dc': {
      const voltage = supplyVoltage(network, probe.device)
      return {
        probe,
        code: voltage > 0 ? 'available' : 'no-voltage',
        ok: voltage > 0,
        summary: `${hardware[probe.device].name} DC input · ${voltage.toFixed(1)} V`,
      }
    }
    case 'port': {
      const ok = portHasLink(network, probe.port)
      return {
        probe,
        code: ok ? 'link-up' : 'no-link',
        ok,
        summary: `${portLabel(probe.port)} · Link ${ok ? 'up' : 'down'}`,
      }
    }
    case 'ping': {
      const result = checkReachability(network, probe.from, probe.to)
      return {
        probe,
        ...result,
        summary: `${hardware[probe.from].name} → ${hardware[probe.to].name} · ${result.text}`,
      }
    }
    case 'dashboard': {
      const result = checkReachability(network, 'laptop', 'vision')
      return {
        probe,
        ...result,
        summary: result.ok
          ? 'PhotonVision dashboard · Available on virtual port 5800'
          : 'PhotonVision dashboard · No response from laptop',
      }
    }
    case 'vision-data': {
      const result = checkVisionData(network)
      return { probe, ...result, summary: result.text }
    }
  }
}

const definitions = {
  cable: {
    title: 'Robot disappears from the pit laptop',
    cause: 'Failed Ethernet uplink',
    symptom:
      'The laptop can still reach the radio, but the robot controller and vision dashboard are missing.',
    explanation:
      'The radio remains powered while its Ethernet uplink fails to carry traffic to the switch. Devices on the switch can still communicate locally.',
  },
  visionTarget: {
    title: 'Camera dashboard works, robot sees no targets',
    cause: 'Wrong PhotonVision robot-server target',
    symptom: 'The laptop can open the vision dashboard. Robot code receives no camera data.',
    explanation:
      'The coprocessor has DC power and a working IP path. It sends application data to the wrong server address.',
  },
  visionPower: {
    title: 'Vision endpoint is dark',
    cause: 'Vision coprocessor DC branch unavailable',
    symptom: 'The laptop reaches Systemcore. The camera dashboard and vision results both disappeared.',
    explanation:
      'The coprocessor’s DC supply is absent, so it cannot form an Ethernet link or run the vision service.',
  },
  duplicate: {
    title: 'Vision addition disrupts controller addressing',
    cause: 'Duplicate IPv4 addresses',
    symptom:
      'A static-IP camera was added. Ethernet links are illuminated, but the laptop cannot reliably reach either endpoint.',
    explanation:
      'Both endpoints use the same address on the same segment. Each needs a unique host number in the robot subnet.',
  },
} as const
export type CaseId = keyof typeof definitions
export const networkCases = definitions

export function caseNetwork(id: CaseId | 'free'): Network {
  const project = referenceNetwork()
  switch (id) {
    case 'free':
      return project
    case 'cable':
      return {
        ...project,
        cables: project.cables.map((cable) =>
          cable.id === 'radio-switch' ? { ...cable, intact: false } : cable,
        ),
      }
    case 'visionTarget':
      return { ...project, visionTarget: '10.80.29.12' }
    case 'visionPower':
      return { ...project, power: { ...project.power, vision: false } }
    case 'duplicate':
      return { ...project, ip: { ...project.ip, vision: project.ip.controller } }
  }
}

function recordedPing(readings: Evidence[], from: HostId, to: HostId, code: string) {
  return readings.some(
    (item) =>
      item.probe.kind === 'ping' &&
      item.probe.from === from &&
      item.probe.to === to &&
      item.code === code,
  )
}

function supportsCase(caseId: CaseId, evidence: Evidence[]) {
  switch (caseId) {
    case 'cable':
      return (
        recordedPing(evidence, 'laptop', 'controller', 'link-down') &&
        recordedPing(evidence, 'laptop', 'radio', 'ok')
      )
    case 'visionTarget':
      return (
        evidence.some((item) => item.probe.kind === 'dashboard' && item.ok) &&
        evidence.some((item) => item.probe.kind === 'vision-data' && item.code === 'server-target')
      )
    case 'visionPower':
      return (
        evidence.some(
          (item) => item.probe.kind === 'dc' && item.probe.device === 'vision' && !item.ok,
        ) && recordedPing(evidence, 'laptop', 'controller', 'ok')
      )
    case 'duplicate':
      return (
        recordedPing(evidence, 'laptop', 'controller', 'duplicate') &&
        evidence.some(
          (item) => item.probe.kind === 'port' && item.probe.port === 'controller:Ethernet' && item.ok,
        )
      )
  }
}

export function networkRestored(network: Network) {
  return (
    checkReachability(network, 'laptop', 'radio').ok &&
    checkReachability(network, 'laptop', 'controller').ok &&
    checkReachability(network, 'laptop', 'vision').ok &&
    checkVisionData(network).ok
  )
}

export function gradeNetworkCase(
  caseId: CaseId,
  network: Network,
  diagnosis: CaseId | '',
  faultEvidence: Evidence[],
  verification: Evidence[],
) {
  const diagnosed = diagnosis === caseId
  const evidence = supportsCase(caseId, faultEvidence)
  const restored = networkRestored(network)
  const verified =
    verification.some((item) => item.probe.kind === 'vision-data' && item.ok) &&
    recordedPing(verification, 'laptop', 'controller', 'ok')
  return {
    diagnosed,
    evidence,
    restored,
    verified,
    passed: diagnosed && evidence && restored && verified,
  }
}
