import { describe, expect, it } from 'vitest'
import {
  caseNetwork,
  checkReachability,
  checkVisionData,
  connectPorts,
  gradeNetworkCase,
  networkRestored,
  portHasLink,
  referenceNetwork,
  runProbe,
} from './networkModel'

describe('wired training network', () => {
  it('uses active, powered bridges to connect unique same-subnet endpoints', () => {
    const robot = referenceNetwork()
    expect(checkReachability(robot, 'laptop', 'controller')).toMatchObject({
      ok: true,
      path: ['laptop', 'radio', 'switch', 'controller'],
    })
    expect(checkVisionData(robot).ok).toBe(true)
  })

  it('distinguishes an open uplink from a working local vision path', () => {
    const fault = caseNetwork('cable')
    expect(portHasLink(fault, 'radio:AUX1')).toBe(false)
    expect(checkReachability(fault, 'laptop', 'radio').ok).toBe(true)
    expect(checkReachability(fault, 'laptop', 'controller').code).toBe('link-down')
    expect(checkVisionData(fault).ok).toBe(true)
  })

  it('distinguishes an application target error from IP connectivity and missing DC power', () => {
    const wrongTarget = caseNetwork('visionTarget')
    expect(runProbe(wrongTarget, { kind: 'dashboard' }).ok).toBe(true)
    expect(checkVisionData(wrongTarget).code).toBe('server-target')
    const powerLost = caseNetwork('visionPower')
    expect(runProbe(powerLost, { kind: 'dc', device: 'vision' }).summary).toContain('0.0 V')
    expect(portHasLink(powerLost, 'switch:Port 3')).toBe(false)
    expect(checkVisionData(powerLost).code).toBe('unpowered')
    const switchOff = { ...powerLost, power: { ...powerLost.power, vision: true, switch: false } }
    expect(checkReachability(switchOff, 'laptop', 'controller').code).toBe('link-down')
  })

  it('validates same-subnet and unique IPv4 declarations independently of physical link', () => {
    const duplicate = caseNetwork('duplicate')
    expect(portHasLink(duplicate, 'controller:Ethernet')).toBe(true)
    expect(checkReachability(duplicate, 'laptop', 'controller').code).toBe('duplicate')
    const different = { ...duplicate, ip: { ...duplicate.ip, vision: '10.80.30.11' } }
    expect(checkReachability(different, 'laptop', 'vision').code).toBe('wrong-subnet')
    const invalid = { ...different, ip: { ...different.ip, vision: '10.80.29.255' } }
    expect(checkReachability(invalid, 'laptop', 'vision').code).toBe('bad-address')
    const isolated = {
      ...duplicate,
      cables: duplicate.cables.filter((cable) => cable.id !== 'switch-camera'),
    }
    expect(checkReachability(isolated, 'laptop', 'controller').ok).toBe(true)
  })

  it('requires distinct open physical ports to install a cable', () => {
    const broken = caseNetwork('cable')
    expect(connectPorts(broken, 'radio:AUX1', 'switch:Port 4')).toBe(broken)
    const unplugged = { ...broken, cables: broken.cables.filter((cable) => cable.id !== 'radio-switch') }
    expect(connectPorts(unplugged, 'switch:Port 1', 'switch:Port 4')).toBe(unplugged)
    expect(networkRestored(connectPorts(unplugged, 'radio:AUX1', 'switch:Port 4'))).toBe(true)
  })

  it('requires consistent original symptoms, a restored topology, and repeated successful tests', () => {
    const fault = caseNetwork('visionTarget')
    const repaired = referenceNetwork()
    const evidence = [runProbe(fault, { kind: 'dashboard' }), runProbe(fault, { kind: 'vision-data' })]
    const verification = [
      runProbe(repaired, { kind: 'vision-data' }),
      runProbe(repaired, { kind: 'ping', from: 'laptop', to: 'controller' }),
    ]
    expect(
      gradeNetworkCase('visionTarget', fault, 'visionTarget', evidence, verification),
    ).toMatchObject({ restored: false, passed: false })
    expect(gradeNetworkCase('visionTarget', repaired, 'visionTarget', [], verification)).toMatchObject({
      evidence: false,
      passed: false,
    })
    expect(gradeNetworkCase('visionTarget', repaired, 'visionTarget', evidence, [])).toMatchObject({
      verified: false,
      passed: false,
    })
    expect(
      gradeNetworkCase('visionTarget', repaired, 'visionTarget', evidence, verification).passed,
    ).toBe(true)
  })
})
