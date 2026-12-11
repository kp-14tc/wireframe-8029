import { it, expect } from 'vitest'
import { makeProject, simulate } from '../../src/engine'
import { reviewRules } from '../../src/engine/rules/season'
it('checks the controller against the chosen season independently of electrical function', () => {
  const p = makeProject('rio2')
  expect(simulate(p).states.controller.powered).toBe(true)
  expect(reviewRules(p, 2027)[0].state).toBe('Review design')
  expect(reviewRules(p, 2026)[0].state).toBe('Matches documented scope')
  expect(reviewRules(makeProject(), 2027).at(-1)?.state).toBe('Pending publication')
})
it('finds undersized main leads and an incorrect legacy controller supply rating', () => {
  const p = makeProject('rio1')
  p.wires.find((w) => w.id === 'battery-feed')!.awg = 12
  p.devices.find((d) => d.kind === 'pdh')!.branchProtection = { 1: { ratingA: 15 } }
  const findings = reviewRules(p, 2026)
    .filter((r) => r.state === 'Review design')
    .map((r) => r.rule)
  expect(findings).toContain('R609 · main conductor schedule')
  expect(findings).toContain('R615 · dedicated controller supply')
})
