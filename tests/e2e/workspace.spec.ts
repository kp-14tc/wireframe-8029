import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('overview, controller inspection and nested refresh', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
  await page.getByRole('link', { name: 'Inspect Systemcore hardware' }).click()
  await page.getByRole('button', { name: 'Smart I/O', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sensors and control' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Systemcore hardware' })).toBeVisible()
})
test('migration assess and export handoff', async ({ page }) => {
  await page.goto('/simulators/migration')
  const selections = page.locator('.migration-fields select')
  for (const [i, n] of [1, 2, 0, 1, 2].entries()) await selections.nth(i).selectOption(String(n))
  await page.getByRole('button', { name: 'Assess migration plan' }).click()
  await expect(page.getByRole('status')).toHaveText('5 / 5 decisions verified.')
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export passed handoff' }).click()
  const data = JSON.parse(await readFile((await (await file).path())!, 'utf8'))
  expect(data.from).toBe('roboRIO 2.0')
  expect(data.decisions).toHaveLength(5)
})
test('move a component, verify clearance and persist layout', async ({ page }) => {
  await page.goto('/simulators/layout')
  await page.getByLabel('X (mm)').fill('-20')
  await expect(page.getByText(/encroaches on the board boundary/)).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('X (mm)')).toHaveValue('-20')
  await page.getByRole('button', { name: 'Rotate 90°' }).click()
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export electrical schedule' }).click()
  expect(await readFile((await (await file).path())!, 'utf8')).toContain('battery-feed')
})
test('capstone returns real failing checks on the as-found robot', async ({ page }) => {
  await page.goto('/simulators/capstone')
  await page.getByRole('button', { name: 'Open assessment bench' }).click()
  await expect(page).toHaveURL(/wiring\?project=capstone/)
  await page.goto('/simulators/capstone')
  await page.getByRole('button', { name: 'Submit robot for grading' }).click()
  await expect(page.getByText('Commissioning review', { exact: true })).toBeVisible()
  await expect(page.getByText(/discovered on S0, steering and intake on S1 · Review/)).toBeVisible()
})
test('theme and mobile navigation survive refresh', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Light', exact: true }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('downloaded production build serves a previously unopened lesson offline', async ({
  page,
  context,
}) => {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Download for offline training' }).click()
  await expect(page.getByRole('status')).toContainText('available offline')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.goto('/learn/systemcore-robot-architecture')
  await expect(
    page.getByRole('heading', { name: 'Systemcore robot architecture', exact: true }),
  ).toBeVisible()
  await page.goto('/reference?type=videos&q=powerpole')
  await expect(page.getByRole('button', { name: 'Video offline' })).toHaveCount(2)
  await page.getByRole('link', { name: 'Open related tutorial' }).first().click()
  await expect(page.locator('#demo-inspect-powerpole')).toBeInViewport()
  await expect(
    page.getByText('Identify the contact and wire size before comparing it with the drawing.'),
  ).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
})
test('electrical calculations respond to current and reachable termination', async ({ page }) => {
  await page.goto('/reference/equations')
  await page.getByLabel('Load current (A)').fill('40')
  await page.getByLabel('Loop resistance (mΩ)').fill('10')
  await expect(page.getByText('0.400 V', { exact: true })).toBeVisible()
  await expect(page.getByText('16.00 W', { exact: true })).toBeVisible()
  await page.getByRole('combobox').selectOption('3')
  await expect(page.getByText('40.0 Ω', { exact: true })).toBeVisible()
})
test('season review distinguishes the historical controller rule', async ({ page }) => {
  await page.goto('/reference/rules')
  await expect(page.getByText('Pending publication')).toBeVisible()
  await page.getByRole('combobox').selectOption('2026')
  await expect(page.locator('.rules-row').filter({ hasText: 'R701' })).toContainText('Review design')
})

test('inspect a diagram port with the keyboard and save its source for later', async ({ page }) => {
  await page.goto('/simulators/hardware')
  const port = page.getByRole('button', { name: 'Inspect Smart I/O', exact: true })
  await port.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Smart I/O', exact: true })).toBeVisible()
  await page.goto('/reference')
  await page.getByRole('searchbox').fill('MK5i')
  const card = page.locator('.reference-card').first()
  const title = await card.getByRole('heading').innerText()
  await card.getByRole('button', { name: 'Save reference' }).click()
  await page.goto('/progress')
  await expect(page.getByRole('link', { name: title.trim(), exact: false }).first()).toBeVisible()
})

for (const touch of [false, true]) {
  test.describe(touch ? 'phone touch' : 'laptop mouse', () => {
    test.use({
      hasTouch: touch,
      viewport: touch ? { width: 375, height: 812 } : { width: 1280, height: 900 },
    })
    test('selects each illustrated socket at the center of its visible face', async ({ page }) => {
      await page.goto('/simulators/hardware')
      const svg = page.locator('.hardware-picture svg')
      const rows: [string, number, number, number][] = [
        ['Power / Bridge', 23.5, 97.5, 36],
        ...Array.from({ length: 5 }, (_, i): [string, number, number, number] => [
          'CAN',
          89.5 + 24 * i,
          99,
          34,
        ]),
        ...Array.from({ length: 6 }, (_, i): [string, number, number, number] => [
          'Smart I/O',
          18.75 + 12.4 * i,
          19.5,
          33,
        ]),
        ...Array.from({ length: 4 }, (_, i): [string, number, number, number] => [
          'USB / I²C',
          115.75 + 14 * i,
          21.5,
          40,
        ]),
        ['USB / I²C', 190.5, 19, 34],
        ['USB / I²C', 207.5, 19, 34],
        ['Ethernet', 208.5, 58.5, 41],
      ]
      await svg.scrollIntoViewIfNeeded()
      for (const [label, x, y, z] of rows) {
        const pt = await svg.evaluate(
          (s, [x, y, z]) => {
            const p = new DOMPoint(
              84 + x * 1.05 + y * 0.65,
              131 + x * 0.29 - y * 0.54 - z * 0.88,
            ).matrixTransform((s as SVGSVGElement).getScreenCTM()!)
            return {
              x: p.x,
              y: p.y,
              target: document
                .elementFromPoint(p.x, p.y)
                ?.closest('[role=button]')
                ?.getAttribute('aria-label'),
            }
          },
          [x, y, z],
        )
        expect(pt.target).toBe('Inspect ' + label)
        if (touch) await page.touchscreen.tap(pt.x, pt.y)
        else await page.mouse.click(pt.x, pt.y)
        await expect(
          page.getByRole('button', { name: 'Inspect ' + label, exact: true }),
        ).toHaveAttribute('aria-pressed', 'true')
      }
    })
  })
}
