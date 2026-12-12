import { it, expect } from 'vitest'
import { competitionProject, acceptance } from '../../src/features/applied/capstoneModel'
import { analyzeBoard, defaultBoard } from '../../src/features/applied/layoutModel'
import { csv, documentProject } from '../../src/features/applied/exports'
import { makeProject } from '../../src/engine'

it('grades a fully commissioned two-bus robot and rejects the as-found faults', () => {
  const good = acceptance(competitionProject(false))
  expect(good.filter((c) => !c.pass).map((c) => c.label)).toEqual([])
  expect(acceptance(competitionProject()).filter((c) => !c.pass).length).toBeGreaterThanOrEqual(3)
})
it('refuses to pass an empty project or one with a missing radio', () => {
  expect(acceptance(makeProject('systemcore', 'empty')).every((c) => c.pass)).toBe(false)
  const p = competitionProject(false)
  p.devices = p.devices.filter((d) => d.kind !== 'radio')
  expect(acceptance(p).every((c) => c.pass)).toBe(false)
})
it('counts collisions and conductor routing changes after a placement edit', () => {
  const p = makeProject(),
    b = defaultBoard(p)
  const before = analyzeBoard(p, b)
  expect(before.findings).toEqual([])
  b.placements.battery = { ...b.placements.pdh }
  const after = analyzeBoard(p, b)
  expect(after.findings.some((f) => f.includes('overlap'))).toBe(true)
  expect(after.length).not.toBe(before.length)
})
it('exports actual electrical data and quotes CSV formula prefixes', () => {
  const p = makeProject()
  expect(documentProject(p)).toContain('battery-feed')
  expect(csv([['=1+1', 'a,b', '"probe"', -2]])).toBe('"\'=1+1","a,b","""probe""","-2"')
})
it('rejects a commissioned robot with an unprotected main feed', () => {
  const p = competitionProject(false)
  p.wires = p.wires.map((w) => (w.id === 'breaker-feed' ? { ...w, a: 'battery:pos' } : w))
  expect(
    acceptance(p)
      .filter((c) => !c.pass)
      .map((c) => c.label),
  ).toContain('Main feed passes through the breaker and branch protection is within the model ratings')
})

import { migrationChecks } from '../../src/features/applied/migrationModel'
it('requires a powered, documented migrated circuit', () => {
  const p = makeProject('rio2')
  expect(migrationChecks(p).every((c) => c.pass)).toBe(false)
  p.architecture = 'systemcore'
  for (const w of p.wires) {
    for (const end of ['a', 'b'] as const) {
      if (w[end].startsWith('controller:'))
        Object.assign(w, {
          [end === 'a' ? 'connectorA' : 'connectorB']: w[end].includes('can') ? 'sl' : 'microfit',
        })
    }
  }
  expect(migrationChecks(p).filter((c) => !c.pass)).toEqual([])
})
import { evaluateModule, type ModuleChoice } from '../../src/hardware/moduleFit'
it('checks mechanical options independently of controller pairing', () => {
  const p: ModuleChoice = {
    role: 'drive',
    motor: 'NEO Vortex',
    adaptation: 'standard',
    controller: 'max',
    accessory: 'solo',
  }
  expect(evaluateModule(p)).toEqual({ listed: true, mechanical: false, control: true })
  expect(evaluateModule({ ...p, adaptation: 'keyed', accessory: 'none' })).toEqual({
    listed: true,
    mechanical: true,
    control: false,
  })
  expect(
    evaluateModule({
      ...p,
      motor: 'Kraken X44',
      role: 'steer',
      controller: 'integrated',
      accessory: 'none',
    }).mechanical,
  ).toBe(true)
  expect(evaluateModule({ ...p, motor: 'Kraken X44' }).listed).toBe(false)
})

import { inspectionSheet } from '../../src/features/applied/exports'
it('prints scoped inspection prompts and escapes learner-supplied names', () => {
  const p = makeProject('rio1')
  p.name = '<Example & robot>'
  const sheet = inspectionSheet(p, ['Service margin at A'], 2.35)
  expect(sheet).toContain('&lt;Example &amp; robot&gt;')
  expect(sheet).toContain('2.35 m')
  expect(sheet).toContain('Season review · 2026')
  expect(sheet).toContain('Service margin at A')
  expect(sheet).toContain('Practical sign-off')
  expect(sheet).toContain('Simulated results cannot certify safety')
})

it('rejects a tapped motion branch during capstone grading', () => {
  const p = competitionProject(false)
  p.wires.push({
    id: 'parallel-controller-supply',
    a: 'pdh:out2',
    b: 'controller:pos',
    awg: 18,
    lengthM: 0.25,
    extraOhms: 0,
  })
  expect(acceptance(p).find((s) => s.label.startsWith('One dedicated'))?.pass).toBe(false)
})

import { schematicSvg } from '../../src/features/applied/exports'
it('exports both CAN signals and identifies every wire by its actual endpoints', () => {
  const project = makeProject()
  project.name = 'Training <panel>'
  const svg = schematicSvg(project)
  expect(svg).toContain('Training &lt;panel&gt;')
  for (const w of project.wires) expect(svg).toContain(w.id + ' · ' + w.a + ' to ' + w.b)
  expect(svg).toContain('stroke-dasharray="7 3"')
  expect(svg).toContain('stroke-dasharray="8 3 2 3"')
})

it('rejects an out-of-range drive branch terminal gauge', () => {
  const project = competitionProject(false)
  project.wires.find((w) => w.id === 'drive1-power')!.awg = 30
  expect(acceptance(project).find((c) => c.label.includes('terminal gauge'))?.pass).toBe(false)
})

it('exports rotated terminal labels in the order used on the canvas', () => {
  const project = makeProject()
  const plain = schematicSvg(project)
  Object.assign(
    project.devices.find((d) => d.id === 'pdh')!,
    { rotated: true },
  )
  const rotated = schematicSvg(project)
  expect(rotated).not.toBe(plain)
  for (const w of project.wires) expect(rotated).toContain(w.id + ' · ' + w.a + ' to ' + w.b)
})

import { lessons } from '../../src/content'
import { lessonDiagrams } from '../../src/features/learning/LessonDiagram'
it('provides a distinct illustrated concept for each lesson beside its workbench', () => {
  const illustrated = lessons.filter((l) => l.diagram !== 'architecture')
  expect(Object.keys(lessonDiagrams).sort()).toEqual(illustrated.map((l) => l.id).sort())
  expect(new Set(Object.values(lessonDiagrams).map(([caption]) => caption)).size).toBe(
    illustrated.length,
  )
})
