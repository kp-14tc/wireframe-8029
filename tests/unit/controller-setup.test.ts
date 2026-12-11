import { describe, expect, it } from 'vitest'
import {
  alpha8Checks,
  configureController,
  gradeSetup,
  modelImageUpdate,
  observeSetup,
  robotIP,
  setupFixture,
  wirelessStationReady,
} from '../../src/engine/controller-setup'
import type { ControllerSetupState } from '../../src/engine/controller-setup'

function readyFixture(): ControllerSetupState {
  return {
    ...setupFixture('independent'),
    usb: true,
    ethernet: 'radio',
    controllerTeam: 8029,
    stationTeam: 8029,
    stationRelease: 7,
    image: 17,
    phoenix: 'alpha8',
    rev: 'alpha8',
  }
}

describe('virtual Systemcore configuration', () => {
  it('distinguishes USB, radio reachability, controller Ethernet and Driver Station communication', () => {
    const state = { ...setupFixture('independent'), usb: true }
    expect(observeSetup(state, 'usb', 'ip')).toMatchObject({
      reachable: true,
      address: '172.27.0.1',
      stationConnected: false,
    })
    expect(observeSetup({ ...state, stationOS: 'windows' }, 'usb', 'ip').address).toBe('172.26.0.1')
    expect(observeSetup(state, 'radio', 'ip')).toMatchObject({
      radioReachable: true,
      reachable: false,
      address: '10.80.29.2',
    })
    expect(observeSetup({ ...state, ethernet: 'radio' }, 'radio', 'ip')).toMatchObject({
      reachable: true,
      stationConnected: false,
    })
    expect(observeSetup({ ...state, ethernet: 'direct' }, 'direct', 'ip').address).toMatch(/^169\.254\./)
    expect(robotIP(122)).toBe('10.1.22.2')
  })

  it('distinguishes local name resolution and physical connectivity independently', () => {
    const state = { ...readyFixture(), mdns: false }
    expect(observeSetup(state, 'radio', 'hostname')).toMatchObject({
      reachable: false,
      radioReachable: true,
    })
    expect(observeSetup(state, 'radio', 'ip')).toMatchObject({
      reachable: true,
      radioReachable: true,
      stationConnected: false,
    })
  })

  it('checks team identity without accepting stale probe evidence or out-of-range numbers', () => {
    const state = { ...setupFixture('guided'), usb: true }
    const probe = observeSetup(state, 'usb', 'ip')
    expect(configureController(state, probe, 8029).controllerTeam).toBe(8029)
    expect(configureController(state, probe, 25600)).toBe(state)
    const unplugged = { ...state, usb: false }
    expect(configureController(unplugged, probe, 8029)).toBe(unplugged)
    expect(wirelessStationReady({ ...readyFixture(), stationTeam: 1234 })).toBe(false)
  })

  it('requires a matching update package and appropriate web updater', () => {
    const state = { ...setupFixture('guided'), usb: true }
    const probe = observeSetup(state, 'usb', 'ip')
    expect(modelImageUpdate(state, probe, 'alpha').setup).toBe(state)
    expect(modelImageUpdate(state, probe, 'beta').setup.image).toBe(17)
    expect(modelImageUpdate({ ...state, image: 9 }, probe, 'beta').setup.image).toBe(9)
  })

  it('distinguishes an available Driver Station session from vendor stack compatibility', () => {
    const state = { ...readyFixture(), rev: 'earlier' as const }
    expect(alpha8Checks(state).rev).toBe(false)
    expect(observeSetup(state, 'radio', 'hostname')).toMatchObject({
      stationConnected: true,
      ready: false,
    })
  })

  it('requires real evidence captured in the exercise and the disabled program running', () => {
    const state = readyFixture()
    const usb = observeSetup(state, 'usb', 'ip')
    const radio = observeSetup(state, 'radio', 'hostname')
    expect(gradeSetup(state, [usb, radio]).passed).toBe(false)
    const running = { ...state, codeRunning: true }
    expect(gradeSetup(running, [radio]).passed).toBe(false)
    expect(gradeSetup(running, [usb]).passed).toBe(false)
    expect(gradeSetup(running, [usb, radio]).passed).toBe(true)
  })
})
