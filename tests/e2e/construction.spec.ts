import { test, expect, type Page } from '@playwright/test'

async function addWire(page: Page, start: string, end: string) {
  await page.getByRole('combobox', { name: 'Start terminal', exact: true }).selectOption(start)
  await page.getByRole('combobox', { name: 'End terminal', exact: true }).selectOption(end)
  await page.getByRole('button', { name: 'Add wire', exact: true }).click()
}

test('constructs a new positive and return path from an empty workbench', async ({ page }) => {
  await page.goto('/simulators/wiring')
  await page.locator('summary').filter({ hasText: 'Project actions' }).click()
  await page.getByRole('button', { name: 'New empty project' }).click()
  await page.locator('summary').filter({ hasText: 'Project actions' }).click()
  for (const name of ['12 V battery', 'Main breaker', 'REV PDH', 'Limelight Systemcore']) {
    await page.locator('.sim-library-group').getByRole('button', { name, exact: true }).click()
  }
  const start = page.getByRole('combobox', { name: 'Start terminal', exact: true })
  async function addr(kind: string, terminal: string) {
    const value = await start
      .locator('option[value^="' + kind + '-"][value$=":' + terminal + '"]')
      .getAttribute('value')
    if (!value) throw new Error('Missing terminal ' + kind + ':' + terminal)
    return value
  }
  for (const [ak, at, bk, bt] of [
    ['battery', 'pos', 'breaker', 'in'],
    ['breaker', 'out', 'pdh', 'pos'],
    ['battery', 'neg', 'pdh', 'neg'],
    ['pdh', 'out1', 'controller', 'pos'],
    ['pdh', 'return1', 'controller', 'neg'],
  ]) {
    await addWire(page, await addr(ak, at), await addr(bk, bt))
  }
  await expect(page.getByText('4 components · 5 conductors', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Energize', exact: true }).click()
  await page.getByLabel('Red probe', { exact: true }).selectOption(await addr('controller', 'pos'))
  await page.getByLabel('Black probe', { exact: true }).selectOption(await addr('controller', 'neg'))
  await expect(page.getByTestId('meter-reading')).toHaveText(/^12\.\d+ V$/)
})

test('repairs and passes the independent competition robot through the bench', async ({ page }) => {
  await page.goto('/simulators/capstone')
  await page.getByRole('button', { name: 'Open assessment bench' }).click()
  await page.getByRole('button', { name: 'De-energize', exact: true }).click()
  await addWire(page, 'steer2:neg', 'pdh:return5')
  await addWire(page, 'drive2:can1-low', 'drive3:can1-low')
  await page
    .locator('.sim-project-list')
    .getByRole('button', { name: 'Rear right drive · Kraken X60', exact: true })
    .click()
  await page.getByLabel('CAN device number', { exact: true }).fill('7')
  await page.getByRole('button', { name: 'Energize', exact: true }).click()
  await page.getByRole('link', { name: 'Return to competition assessment' }).click()
  await page.getByRole('button', { name: 'Submit robot for grading' }).click()
  await expect(page.getByRole('heading', { name: 'Virtual commissioning passed' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Export competency report' })).toBeVisible()
})
