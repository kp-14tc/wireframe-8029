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
