import { expect, test } from '@playwright/test'

test('brings up a Systemcore and records independent evidence', async ({ page }) => {
  await page.goto('/simulators/configuration')
  await expect(page.getByRole('heading', { name: 'Systemcore setup and diagnostics' })).toBeVisible()
  await page.getByRole('button', { name: 'Independent bring-up' }).click()
  const probe = page.getByRole('button', { name: 'Capture connection test' })
  await probe.click()
  await expect(
    page.getByRole('status').filter({ hasText: 'USB data path is disconnected' }),
  ).toBeVisible()
  await page.getByLabel('USB data cable').check()
  await probe.click()
  await expect(
    page.getByRole('list', { name: 'Captured observations' }).getByText('USB · 172.27.0.1').last(),
  ).toBeVisible()
  await page.getByLabel('Systemcore team number').fill('8029')
  await page.getByRole('button', { name: 'Apply controller team' }).click()
  await page.getByLabel('Driver Station team number').fill('8029')
  await page.getByLabel('Mock image 17 package').selectOption('beta')
  await page.getByRole('button', { name: 'Apply virtual image' }).click()
  await page.getByRole('combobox', { name: 'FIRST Driver Station', exact: true }).selectOption('7')
  await page.getByRole('combobox', { name: 'Phoenix 6', exact: true }).selectOption('alpha8')
  await page.getByRole('combobox', { name: 'REVLib', exact: true }).selectOption('alpha8')
  await page.getByLabel('Systemcore Ethernet cable').selectOption('radio')
  await page.getByLabel('Probe path').selectOption('radio')
  await probe.click()
  await page.getByRole('button', { name: 'Run disabled test program' }).click()
  await page.getByRole('button', { name: 'Check bring-up' }).click()
  await expect(page.getByText('Bring-up passed', { exact: true })).toBeVisible()
  const attempts = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('wireframe8029.v1.attempts') ?? '[]'),
  )
  expect(attempts).toContainEqual(
    expect.objectContaining({
      lesson: 'controller-connectivity',
      passed: true,
      mode: 'lab',
      assessment: 'systemcore-commissioning',
      question: 'systemcore-commissioning-v1',
      firstTry: true,
    }),
  )
})
