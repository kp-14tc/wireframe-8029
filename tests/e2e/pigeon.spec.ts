import { expect, test } from '@playwright/test'

test('adds and discovers a Pigeon on the terminal workbench', async ({ page }) => {
  await page.goto('/simulators/can')
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByRole('button', { name: 'Load reference robot', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search hardware' }).fill('Pigeon')
  await page.getByRole('button', { name: 'Pigeon 2.0', exact: true }).click()
  const start = page.getByLabel('Start terminal', { exact: true })
  const end = page.getByLabel('End terminal', { exact: true })
  const imu = page.getByRole('row', { name: /Pigeon 2\.0/ })
  await expect(imu).toContainText('No power')
  async function wire(from: string, to: string) {
    await start.selectOption({ label: from })
    await end.selectOption({ label: to })
    await page.getByRole('button', { name: 'Add wire', exact: true }).click()
  }
  await wire('REV PDH · PDH 2 +', 'Pigeon 2.0 · + Supply')
  await wire('Pigeon 2.0 · − Return', 'REV PDH · PDH 2 −')
  await expect(imu).toContainText('Undetected')
  await wire('Limelight Systemcore · S1 H', 'Pigeon 2.0 · CAN H')
  await wire('Limelight Systemcore · S1 L', 'Pigeon 2.0 · CAN L')
  await expect(imu).toContainText('Online')
  await expect(imu).toContainText('S1')
})
