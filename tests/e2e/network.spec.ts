import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function runTool(page: Page, instrument: string) {
  await page.getByLabel('Instrument', { exact: true }).selectOption(instrument)
  await page.getByRole('button', { name: 'Run and record test' }).click()
}

async function verifyRepair(page: Page, diagnosis: string) {
  await runTool(page, 'vision-data')
  await page.getByLabel('Instrument', { exact: true }).selectOption('ping')
  await page.getByLabel('Source host', { exact: true }).selectOption('laptop')
  await page.getByLabel('Destination host', { exact: true }).selectOption('controller')
  await page.getByRole('button', { name: 'Run and record test' }).click()
  await page.getByLabel('Diagnosed cause', { exact: true }).selectOption(diagnosis)
  await page.getByRole('button', { name: 'Submit diagnosis and repair' }).click()
  await expect(page.getByRole('heading', { name: 'Network repair verified' })).toBeVisible()
}

test('isolates a broken wired uplink and repairs by connecting two Ethernet ports', async ({ page }) => {
  await page.goto('/simulators/network')
  await page.getByLabel('Bench or fault case', { exact: true }).selectOption('cable')
  await runTool(page, 'ping')
  await expect(page.locator('.net-reading')).toContainText('No active Ethernet path')
  await page.getByLabel('Destination host', { exact: true }).selectOption('radio')
  await page.getByRole('button', { name: 'Run and record test' }).click()
  await expect(page.locator('.net-reading')).toContainText('IPv4 host reachable')
  await page
    .getByRole('button', {
      name: 'Disconnect VH-109 radio · AUX1 to Unmanaged switch · Port 1',
      exact: true,
    })
    .click()
  await page.getByRole('button', { name: 'Select VH-109 radio · AUX1 Open', exact: true }).click()
  await page.getByRole('button', { name: 'Select Unmanaged switch · Port 4 Open', exact: true }).click()
  await expect(
    page.getByRole('button', {
      name: 'Disconnect VH-109 radio · AUX1 to Unmanaged switch · Port 4',
      exact: true,
    }),
  ).toBeVisible()
  await verifyRepair(page, 'cable')
})

test('separates working vision dashboard connectivity from wrong server target', async ({ page }) => {
  await page.goto('/simulators/network')
  await page.getByLabel('Bench or fault case', { exact: true }).selectOption('visionTarget')
  await runTool(page, 'dashboard')
  await expect(page.locator('.net-reading')).toContainText('Available on virtual port 5800')
  await runTool(page, 'vision-data')
  await expect(page.locator('.net-reading')).toContainText('did not reach the configured robot server')
  await page.getByLabel('PhotonVision robot server IPv4', { exact: true }).fill('10.80.29.2')
  await verifyRepair(page, 'visionTarget')
})

test('restores DC availability to an independently powered vision coprocessor', async ({ page }) => {
  await page.goto('/simulators/network')
  await page.getByLabel('Bench or fault case', { exact: true }).selectOption('visionPower')
  await runTool(page, 'dc')
  await expect(page.locator('.net-reading')).toHaveText('PhotonVision coprocessor DC input · 0.0 V')
  await runTool(page, 'ping')
  await expect(page.locator('.net-reading')).toContainText('IPv4 host reachable')
  await page.getByRole('checkbox', { name: 'PhotonVision coprocessor DC input available' }).check()
  await verifyRepair(page, 'visionPower')
})
