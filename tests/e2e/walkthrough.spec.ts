import { expect, test } from '@playwright/test'
import { benches } from '../../src/app/tools'
import { directorySteps, simulatorSteps, troubleshootingSteps } from '../../src/app/walkthroughs'

test('first visit introduces the site, remembers dismissal, and allows replay', async ({ page }) => {
  await page.goto('/simulators/wiring')
  const welcome = page.getByRole('region', { name: 'Welcome to Wireframe 8029' })
  await expect(welcome).toBeVisible()
  await welcome.getByRole('button', { name: 'Take the tour' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Start with a lesson' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('[data-walkthrough-target]')).toHaveAttribute('href', '/simulators')
  await dialog.getByRole('button', { name: 'Back' }).click()
  await dialog.getByRole('link', { name: 'Open Learn' }).click()
  await expect(page).toHaveURL(/\/learn$/)
  await page.reload()
  await expect(welcome).toHaveCount(0)
  await page.getByRole('button', { name: 'Walkthrough', exact: true }).click()
  await expect(dialog.getByRole('heading', { name: 'Start with a lesson' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Walkthrough', exact: true })).toBeFocused()
})

test('mobile first visit can be dismissed and replayed with the navigation button highlighted', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 750 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Dismiss welcome' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Take the tour' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Walkthrough', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeInViewport()
  await expect(
    page.getByRole('button', { name: 'Toggle navigation', includeHidden: true }),
  ).toHaveAttribute('data-walkthrough-target', '')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('link', { name: 'Open Simulators' }).click()
  await expect(page.getByRole('heading', { name: 'Simulators', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('every directory and simulator walkthrough points to visible controls and finishes', async ({
  page,
}) => {
  test.setTimeout(90000)
  const routes = [
    { url: '/simulators', steps: directorySteps },
    ...benches.map((b) => ({ url: '/simulators/' + b.id, steps: simulatorSteps[b.id] })),
    { url: '/troubleshooting', steps: troubleshootingSteps },
  ]
  for (const { url, steps } of routes) {
    await page.goto(url)
    await page.getByRole('button', { name: 'Walkthrough', exact: true }).click()
    const dialog = page.getByRole('dialog')
    for (const [i, step] of steps.entries()) {
      await expect(dialog.getByRole('heading', { name: step.title })).toBeVisible()
      await expect(page.locator('[data-walkthrough-target]')).toBeInViewport()
      await expect(page.locator(step.target).first()).toHaveAttribute('data-walkthrough-target', '')
      await dialog.getByRole('button', { name: i + 1 === steps.length ? 'Finish' : 'Next' }).click()
    }
    await expect(dialog).toHaveCount(0)
    await expect(page.locator('[data-walkthrough-target]')).toHaveCount(0)
  }
})
