import { readFile } from 'node:fs/promises'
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
  await expect(page.getByText('4 components · 5 connections', { exact: true })).toBeVisible()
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
  await page.getByLabel('Red probe', { exact: true }).selectOption('steer2:pos')
  await page.getByLabel('Black probe', { exact: true }).selectOption('steer2:neg')
  const measured = parseFloat(await page.getByTestId('meter-reading').innerText())
  await page.getByRole('link', { name: 'Return to competition assessment' }).click()
  await page.getByRole('button', { name: 'Submit robot for grading' }).click()
  await expect(page.getByRole('heading', { name: 'Commissioning review' })).toBeVisible()
  await page
    .getByLabel('Commissioning notes')
    .fill(
      'Restored the steering return and CAN pair, corrected the drive ID, and repeated the supply measurement at steer2.',
    )
  await page.getByLabel('Front-right steering supply after repair (V)').fill(String(measured))
  await page.getByText('MK5i motor and controller selection', { exact: true }).click()
  await page.getByRole('button', { name: 'Assign drive hardware' }).click()
  await page.getByLabel('Module position').selectOption('steer')
  await page.getByLabel('Candidate motor').selectOption('NEO V1.1')
  await page.getByRole('combobox', { name: 'Motor controller', exact: true }).selectOption('max')
  await page.getByRole('button', { name: 'Assign steer hardware' }).click()
  await page.getByLabel('Test current limit (A)').fill('8')
  for (const group of ['drive', 'steer', 'intake', 'elevator']) {
    await page.getByRole('combobox', { name: 'Motor group', exact: true }).selectOption(group)
    await page.getByRole('button', { name: 'Apply to motor group' }).click()
  }
  for (const [i, value] of ['35', '312', '284', '66'].entries()) {
    await page.getByLabel('Forward zero (°)').nth(i).fill(value)
    await page
      .getByLabel('Sensor direction')
      .nth(i)
      .selectOption(i % 2 ? '-1' : '1')
  }
  await page.getByRole('link', { name: 'Design competition layout' }).click()
  await expect(
    page.getByRole('combobox', { name: 'Component', exact: true }).locator('option[value="steer2"]'),
  ).toHaveCount(1)
  await page.getByLabel('X (mm)').fill('14')
  await page.getByRole('button', { name: 'Save competition layout' }).click()
  await page.getByRole('link', { name: 'Return to competition assessment' }).click()
  await page.getByRole('button', { name: 'Submit robot for grading' }).click()
  await expect(page.getByRole('heading', { name: 'Virtual commissioning passed' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export competency report' }).click()
  const file = JSON.parse(await readFile((await (await download).path())!, 'utf8'))
  expect(file.passed).toBe(true)
  expect(file.checks.every((c: { pass: boolean }) => c.pass)).toBe(true)
  expect(file.configuration.encoders.encoder2.sign).toBe('-1')
  expect(file.layout.placements.battery.x).toBe(14)
  await page.getByRole('link', { name: 'Measure the competition robot' }).click()
  await page.getByRole('button', { name: 'De-energize', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Project wires' }).click()
  await page
    .locator('details.sim-project-list button')
    .filter({ hasText: 'REV PDH · PDH 0 + → Front left drive' })
    .click()
  await page.getByLabel('Conductor gauge (AWG)').fill('30')
  await page.getByRole('button', { name: 'Energize', exact: true }).click()
  await page.getByRole('link', { name: 'Return to competition assessment' }).click()
  await page.getByRole('button', { name: 'Submit robot for grading' }).click()
  await expect(
    page.getByText(/Electrical checks pass, including terminal gauge and branch protection · Review/),
  ).toBeVisible()
})
