import { test, expect } from '@playwright/test'

const toolChunk = /\/assets\/SimulatorPage-[^/]+\.js$/

test('a slow workspace shows a skeleton until the full robot is ready', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators')
  let release!: () => void
  const download = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(toolChunk, async (route) => {
    await download
    await route.continue()
  })
  await page.locator('.full-robot-card').click()
  const loading = page.locator('.workspace-skeleton')
  try {
    await expect(loading).toContainText('Loading simulator')
    await expect(loading.locator('.skeleton-bench')).toBeInViewport()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(loading.locator('.skeleton-title')).toHaveCSS('animation-name', 'none')
  } finally {
    release()
  }
  await expect(page.locator('.sim-module-frame')).toHaveCount(4)
  await expect(loading).toHaveCount(0)
})

test('opens every simulator from its directory card without a document reload', async ({ page }) => {
  await page.goto('/simulators')
  const cards = page.locator('.bench-card')
  const paths = await cards.evaluateAll((items) => items.map((item) => item.getAttribute('href')!))
  const documentId = await page.evaluate(() => performance.timeOrigin)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const path of paths) {
    await page.locator(`.bench-card[href="${path}"]`).click()
    await expect(page).toHaveURL(path)
    await expect(page.locator('main h2').first()).toBeVisible()
    if (
      ['/simulators/wiring', '/simulators/power', '/simulators/can', '/simulators/meter'].includes(path)
    )
      await expect(page.locator('.react-flow__edge-path').first()).toBeVisible()
    if (['/simulators/motor', '/simulators/logs', '/simulators/power'].includes(path))
      await expect(page.locator('.recharts-surface').first()).toBeVisible()
    await page.goBack()
    await expect(cards.first()).toBeVisible()
  }
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentId)
  expect(errors).toEqual([])
})

test('recovers an interrupted simulator download at the requested URL', async ({ page }) => {
  await page.goto('/simulators')
  let newDocuments = 0
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) newDocuments++
  })
  await page.route(toolChunk, (route) => (newDocuments ? route.continue() : route.abort('failed')))
  await page.locator('.bench-card[href="/simulators/motor"]').click()
  await expect(page.getByRole('heading', { name: 'Motor and feedback settings' })).toBeVisible()
  expect(newDocuments).toBe(1)
  await expect(page).toHaveURL(/\/simulators\/motor$/)
})

test('a persistent asset failure leaves the directory usable and stops retrying', async ({ page }) => {
  await page.goto('/simulators')
  let newDocuments = 0
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) newDocuments++
  })
  await page.route(toolChunk, (route) => route.abort('failed'))
  await page.locator('.bench-card[href="/simulators/power"]').click()
  await expect(page.getByRole('heading', { name: 'Workspace couldn’t open' })).toBeVisible()
  await expect.poll(() => newDocuments).toBe(1)
  await expect(page.getByRole('heading', { name: 'Workspace couldn’t open' })).toBeVisible()
  await page.getByRole('link', { name: 'Simulator directory', exact: true }).click()
  await expect(page.locator('.bench-card').first()).toBeVisible()
  expect(newDocuments).toBe(1)
})

test('motor feedback settles at the requested speed and Smart I/O reports an open input', async ({
  page,
}) => {
  await page.goto('/simulators/motor')
  await page.getByLabel('Control mode').selectOption('velocity')
  await page.getByLabel('Velocity reference (rpm)').fill('1200')
  const step = page.getByRole('button', { name: 'Step 50 ms' })
  for (let i = 0; i < 8; i++) await step.click()
  await expect(page.getByTestId('encoder-speed')).toHaveText('1200 rpm')
  await page.getByRole('link', { name: 'Simulator directory', exact: true }).click()
  await page.locator('.bench-card[href="/simulators/smart-io"]').click()
  await page.getByLabel('Signal lead connected').uncheck()
  await expect(page.getByRole('status')).toContainText('high at 3.3 V')
  await page.getByLabel('Virtual digital bias').selectOption('down')
  await expect(page.getByRole('status')).toContainText('low at 0 V')
})
test('can energize a flat diagnostic log and retains the workspace on return', async ({ page }) => {
  await page.goto('/simulators/wiring?project=migration')
  const off = page.getByRole('button', { name: 'De-energize', exact: true })
  await off.click()
  await page
    .getByRole('navigation', { name: 'Circuit workspace tools' })
    .getByRole('link', { name: 'Diagnostic logs' })
    .click()
  await expect(page.getByText('The shared circuit is de-energized.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Energize circuit' }).click()
  await expect(page.getByRole('button', { name: 'Energize circuit' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Edit the source circuit' }).click()
  await expect(page).toHaveURL(/wiring\?project=migration$/)
  await expect(off).toBeVisible()
})

test('the motor plot follows the workspace theme without resetting motor controls', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators/motor')
  const mode = page.getByLabel('Control mode')
  await mode.selectOption('velocity')
  const tick = page.locator('.recharts-cartesian-axis-tick-value').first()
  const trace = page.locator('.recharts-line-curve').first()
  await expect(trace).toBeVisible()
  const ink = await tick.evaluate((el) => getComputedStyle(el).fill)
  const line = await trace.evaluate((el) => getComputedStyle(el).stroke)
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(tick).not.toHaveCSS('fill', ink)
  await expect(trace).not.toHaveCSS('stroke', line)
  await expect(mode).toHaveValue('velocity')
})
