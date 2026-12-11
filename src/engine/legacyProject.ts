import { makeDevice, makeProject } from './model'

export function legacyPdpRobot(architecture: 'rio1' | 'rio2' = 'rio2') {
  const reference = makeProject(architecture)
  return {
    ...reference,
    name: 'Legacy PDP example',
    devices: reference.devices
      .filter((device) => device.kind !== 'terminator')
      .map((device) => (device.kind === 'pdh' ? makeDevice('pdp', 'pdp', device.x, device.y) : device)),
    wires: reference.wires
      .filter((wire) => !wire.id.includes('terminator'))
      .map((wire) => {
        const map = (address: string): string => {
          if (!address.startsWith('pdh:')) return address
          return address
            .replace(/^pdh:/, 'pdp:')
            .replace(
              /(out|return)([123])$/,
              (_match, direction, branch) =>
                direction + ({ '1': '17', '2': '1', '3': '13' }[String(branch)] ?? branch),
            )
        }
        return { ...wire, a: map(wire.a), b: map(wire.b) }
      }),
  }
}
