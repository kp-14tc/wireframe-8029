import { expect, test } from '@playwright/test'
import { makeReferenceBench } from '../../src/features/simulators/benchModel'
import { makeMk5iRobot } from '../../src/features/simulators/mk5iRobot'

test('upgrades the previous MK5i preset and preserves custom single-pair wiring', async ({ page }) => {
  const robot = makeMk5iRobot()
  const old = {
    ...robot,
    wires: robot.wires.map((w) => ({ ...w, a: w.a.replace(':can-thru-', ':can1-') })),
  }
  await page.goto('/')
  const key = 'wireframe8029.v1.workbench-draft'
  for (const edited of [false, true]) {
    if (edited) old.devices[0].x += 10
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, JSON.stringify(old)])
    await page.goto('/simulators/wiring')
    await expect(page.locator('.react-flow__edge')).toHaveCount(robot.wires.length)
    await expect
      .poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key))
      .toEqual(edited ? old : robot)
    await page.goto('/')
  }
})

for (const edited of [false, true]) {
  test(
    edited
      ? 'keeps an edited old draft and can load or undo the MK5i preset'
      : 'upgrades an untouched starter once and remembers an explicit reference selection',
    async ({ page }) => {
      const old = makeReferenceBench()
      if (edited) old.devices[0].x += 1
      await page.addInitScript((project) => {
        const key = 'wireframe8029.v1.workbench-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(project))
      }, old)
      await page.goto('/simulators/wiring')
      const groups = page.locator('.sim-module-frame')
      await expect(groups).toHaveCount(edited ? 0 : 4)
      await page.getByText('Project actions', { exact: true }).click()
      if (edited) {
        await page.getByRole('button', { name: 'Load SDS MK5i robot', exact: true }).click()
        await expect(groups).toHaveCount(4)
        await page.getByRole('button', { name: 'Undo change' }).click()
      } else {
        await page.getByRole('button', { name: 'Load reference robot', exact: true }).click()
      }
      await page.reload()
      await expect(groups).toHaveCount(0)
      await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Reference robot')
      expect(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!).devices[0].x,
        ),
      ).toBe(old.devices[0].x)
    },
  )
}

test('the wide Full robot card opens a fresh wired example without replacing the workbench draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators')
  const key = 'wireframe8029.v1.workbench-draft'
  const draft = JSON.stringify({ ...makeReferenceBench(), name: 'My robot' })
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, draft])
  const first = page.locator('.bench-card').first()
  await expect(first.getByRole('heading')).toHaveText('Full robot')
  const robot = makeMk5iRobot()
  const plan = first.locator('.robot-plan')
  await expect(plan.locator('[data-device-id]')).toHaveCount(robot.devices.length)
  await expect(plan.locator('[data-wire-id]')).toHaveCount(robot.wires.length)
  expect(
    await plan
      .locator('[data-device-id]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-device-id'))),
  ).toEqual(robot.devices.map((d) => d.id))
  expect(
    await plan
      .locator('[data-wire-id]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-wire-id'))),
  ).toEqual(robot.wires.map((w) => w.id))
  await expect(plan.locator('.robot-labels')).toBeVisible()
  const wheels = first.locator('[data-wheel-axis]')
  await expect(wheels).toHaveCount(4)
  const [frontLeft, frontRight, rearRight] = await wheels.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().toJSON()),
  )
  expect(frontRight.x - frontLeft.x).toBeCloseTo(rearRight.y - frontRight.y, 1)
  expect(await first.evaluate((card) => card.clientWidth >= card.parentElement!.clientWidth - 2)).toBe(
    true,
  )
  await page.getByRole('button', { name: 'Hardware', exact: true }).click()
  await expect(page.locator('.full-robot-card')).toHaveCount(0)
  await page.getByRole('button', { name: 'Electrical', exact: true }).click()
  await first.click()
  await expect(page.getByRole('button', { name: 'Realistic', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.sim-module-frame')).toHaveCount(4)
  await expect(page.locator('.react-flow__edge')).toHaveCount(makeMk5iRobot().wires.length)
  const name = page.getByRole('textbox', { name: 'Project name' })
  await name.fill('Experiment')
  await page.getByRole('link', { name: 'CAN network', exact: true }).click()
  await expect(page).toHaveURL(/simulators\/can\?project=mk5i/)
  await expect(name).toHaveValue('Experiment')
  await page.getByRole('link', { name: 'Simulator directory', exact: true }).click()
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(plan.locator('[data-wire-id]')).toHaveCount(robot.wires.length)
  await expect(plan.locator('.robot-labels')).toBeHidden()
  await expect(first.getByText('Open full robot')).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await first.click()
  await expect(name).toHaveValue(makeMk5iRobot().name)
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(draft)
})
