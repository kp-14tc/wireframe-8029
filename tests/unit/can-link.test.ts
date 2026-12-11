import { describe, expect, it } from 'vitest'
import {
  applyCounterEvents,
  differentialSample,
  errorPhase,
  estimateFrame,
  estimateLink,
  initialCounters,
  wirePayloadBytes,
} from '../../src/engine/can-link'
import type { LinkPlan, StreamPlan } from '../../src/engine/can-link'

const classic: StreamPlan = {
  id: 1,
  name: 'Classic stream',
  format: 'classic',
  payloadBytes: 8,
  framesPerSecond: 1000,
  switchRate: false,
}
const fd: StreamPlan = {
  id: 2,
  name: 'FD stream',
  format: 'fd',
  payloadBytes: 24,
  framesPerSecond: 1000,
  switchRate: true,
}
const mixed: LinkPlan = {
  profile: 'genericFD',
  dataRateMbps: 5,
  classicOnlyPeer: false,
  streams: [classic, fd],
}

describe('CAN airtime planner', () => {
  it('follows classical payload limits and rounds FD requests up to real DLC lengths', () => {
    expect(wirePayloadBytes('classic', 8)).toBe(8)
    expect(wirePayloadBytes('classic', 9)).toBeNull()
    expect(wirePayloadBytes('fd', 9)).toBe(12)
    expect(wirePayloadBytes('fd', 31)).toBe(32)
    expect(wirePayloadBytes('fd', 63)).toBe(64)
    expect(wirePayloadBytes('fd', 65)).toBeNull()
    expect(wirePayloadBytes('fd', 1.5)).toBeNull()
    expect(estimateFrame('fd', -1, 1)).toBeNull()
  })

  it('changes only the fast portion of FD timing and leaves Classical CAN unchanged', () => {
    const normal = estimateFrame('fd', 24, 1)!
    const faster = estimateFrame('fd', 24, 5)!
    expect(faster.nominalBits).toBe(normal.nominalBits)
    expect(faster.dataBits).toBe(normal.dataBits)
    expect(normal.microseconds - faster.microseconds).toBeCloseTo(normal.dataBits * 0.8)
    expect(estimateFrame('classic', 8, 5)).toEqual(estimateFrame('classic', 8, 1))
  })

  it('flags an incompatible active peer, profile or configured data rate', () => {
    const peer = estimateLink({ ...mixed, classicOnlyPeer: true })
    expect(peer.complete).toBe(false)
    expect(peer.streams[0].demand).toBeGreaterThan(0)
    expect(peer.streams[1].demand).toBeNull()
    expect(
      estimateLink({ ...mixed, profile: 'legacy', dataRateMbps: 1 }).streams[1].issues.join(),
    ).toMatch(/format/)
    expect(estimateLink({ ...mixed, profile: 'motioncoreDevice' }).streams[1].issues.join()).toMatch(
      /format/,
    )
    const bridge = estimateLink({ ...mixed, profile: 'motioncoreBridge' })
    expect(bridge.streams[0].issues.join()).toMatch(/format/)
    expect(bridge.streams[1].issues).toHaveLength(0)
    expect(
      estimateLink({ ...mixed, profile: 'systemcoreTest', dataRateMbps: 2 }).streams[1].issues.join(),
    ).toMatch(/data rate/)
  })

  it('adds requested airtime and exposes over-capacity instead of clamping demand', () => {
    const normal = estimateLink(mixed)
    expect(normal.complete).toBe(true)
    expect(normal.demand).toBeCloseTo(normal.streams[0].demand! + normal.streams[1].demand!)
    const over = estimateLink({ ...mixed, streams: [{ ...classic, framesPerSecond: 15000 }] })
    expect(over.demand).toBeGreaterThan(1)
    expect(over.overloaded).toBe(true)
  })
})

describe('CAN fault-counter exercise', () => {
  it('crosses error-passive and bus-off thresholds for transmit bit errors', () => {
    const active = applyCounterEvents(initialCounters, 'tx-bit', 15)
    expect(active.tec).toBe(120)
    expect(errorPhase(active)).toBe('error-active')
    const passive = applyCounterEvents(active, 'tx-bit', 1)
    expect(passive.tec).toBe(128)
    expect(errorPhase(passive)).toBe('error-passive')
    const offline = applyCounterEvents(passive, 'tx-bit', 32)
    expect(offline.tec).toBe(256)
    expect(errorPhase(offline)).toBe('bus-off')
    expect(applyCounterEvents(offline, 'tx-ok', 30)).toEqual(offline)
    expect(initialCounters).toEqual({ tec: 0, rec: 0, idleGroups: 0 })
  })

  it('models the isolated passive ACK exception and a representative successful receive recovery', () => {
    const passiveAck = applyCounterEvents(initialCounters, 'tx-ack', 32)
    expect(passiveAck.tec).toBe(128)
    expect(applyCounterEvents(passiveAck, 'tx-ok', 1).tec).toBe(127)
    const passiveReceive = applyCounterEvents(initialCounters, 'rx-error', 140)
    expect(passiveReceive.rec).toBe(140)
    expect(errorPhase(passiveReceive)).toBe('error-passive')
    expect(applyCounterEvents(passiveReceive, 'rx-ok', 2).rec).toBe(126)
  })

  it('requires 128 observed recovery groups to rejoin after bus-off', () => {
    const offline = applyCounterEvents(initialCounters, 'tx-bit', 32)
    const waiting = applyCounterEvents(offline, 'idle-group', 127)
    expect(waiting.idleGroups).toBe(127)
    expect(errorPhase(waiting)).toBe('bus-off')
    expect(applyCounterEvents(waiting, 'idle-group', 1)).toEqual(initialCounters)
  })

  it('preserves the ideal differential voltage under an equal common-mode shift', () => {
    expect(differentialSample(true, 1)).toEqual({ high: 4.5, low: 2.5, differential: 2 })
    expect(differentialSample(false, -1)).toEqual({ high: 1.5, low: 1.5, differential: 0 })
  })
})
