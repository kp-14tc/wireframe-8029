import { expect, test } from '@playwright/test'
import { legacyPdpRobot } from '../../src/engine/legacyProject'

test('uses an original PDP end jumper and the fused roboRIO supply', async ({ page }) => {
  await page.goto('/simulators/can')
  await page.getByRole('searchbox', { name: 'Search hardware' }).fill('CTRE PDP')
  await page.getByRole('button', { name: 'CTRE PDP', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Enable PDP CAN end jumper' })).toBeChecked()

  await page.getByText('Project actions', { exact: true }).click()
  const chooserPromise = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Import project JSON' }).click()
  const chooser = await chooserPromise
  await chooser.setFiles({
    name: 'legacy-pdp.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(legacyPdpRobot())),
  })
  await expect(page.getByText('Imported project JSON.')).toBeVisible()
  const pdp = page.getByRole('row', { name: /CTRE PDP/ })
  await expect(pdp).toContainText('Online')
  await page.locator('.sim-project-list').getByRole('button', { name: 'CTRE PDP', exact: true }).click()
  const jumper = page.getByRole('checkbox', { name: 'Enable PDP CAN end jumper' })
  await jumper.uncheck()
  await page.getByRole('button', { name: 'De-energize', exact: true }).click()
  await expect(page.getByText('120.0 Ω at controller', { exact: true })).toBeVisible()
  await jumper.check()
  await page.getByRole('button', { name: 'Energize', exact: true }).click()
  await page.getByText('Branch protection', { exact: true }).click()
  await page
    .getByText('10 A fixed fuse', { exact: true })
    .locator('..')
    .getByRole('checkbox', { name: 'Fuse open' })
    .check()
  await expect(pdp).toContainText('Undetected')
})
test('loads the complete legacy example from the normal project menu', async ({ page }) => {
  await page.goto('/simulators/can')
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByRole('button', { name: 'Load legacy CTRE PDP robot' }).click()
  await expect(page.getByRole('row', { name: /CTRE PDP/ })).toContainText('Online')
  await expect(page.getByLabel('Architecture', { exact: true })).toHaveValue('rio2')
})
