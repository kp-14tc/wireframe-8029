import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

for (const [name, route] of [
  ['overview', '/'],
  ['privacy policy', '/privacy'],
  ['terms of use', '/terms'],
  ['robot safety', '/safety'],
  ['Systemcore inspector', '/simulators/hardware'],
  ['resource library', '/reference?type=videos'],
  ['practical lesson', '/learn/harness-inspection'],
  ['lesson', '/learn/systemcore-robot-architecture'],
  ['wiring workbench', '/simulators/wiring'],
  ['realistic wiring view', '/simulators/wiring'],
  ['practice', '/practice'],
  ['network ports', '/simulators/network'],
  ['network ports light', '/simulators/network'],
  ['mobile navigation', '/settings'],
]) {
  test('accessibility of ' + name, async ({ page }) => {
    if (name === 'mobile navigation') await page.setViewportSize({ width: 390, height: 844 })
    if (name === 'network ports light')
      await page.addInitScript(() => localStorage.setItem('wireframe8029.v1.theme', '"light"'))
    await page.goto(route)
    if (name === 'realistic wiring view')
      await page.getByRole('button', { name: 'Realistic', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    if (name === 'mobile navigation') {
      await page.getByRole('button', { name: 'Light', exact: true }).click()
      await page.getByRole('button', { name: 'Toggle navigation' }).click()
    }
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const failures = result.violations.map((v) => ({
      rule: v.id,
      issues: v.nodes.map((n) => ({ target: n.target, reason: n.failureSummary })).slice(0, 4),
      count: v.nodes.length,
    }))
    expect(failures).toEqual([])
  })
}
