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
test('desktop menu style is set in Appearance and persists across pages', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators/wiring?project=mk5i&view=realistic')
  await expect(page.locator('.sim-module-frame')).toHaveCount(4)
  await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveCount(0)
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  const learn = nav.getByRole('link', { name: 'Learn', exact: true })
  await expect(learn.locator('span')).toBeVisible()
  await nav.getByRole('link', { name: 'Settings' }).click()
  const menu = page.getByRole('group', { name: 'Top menu' })
  await menu.getByRole('button', { name: 'Icons' }).click()
  await expect(learn.locator('span')).toBeHidden()
  await expect(learn.locator('svg')).toBeVisible()
  await page.reload()
  await expect(menu.getByRole('button', { name: 'Icons' })).toHaveAttribute('aria-pressed', 'true')
  await expect(learn.locator('span')).toBeHidden()
  await menu.getByRole('button', { name: 'Words' }).click()
  await expect(learn.locator('span')).toBeVisible()
  await expect(learn.locator('svg')).toBeHidden()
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
  await page.goto('/simulators/hardware')
  await expect(page.getByRole('button', { name: 'Inspect RSL' })).toBeVisible()
  expect(
    await page.evaluate(async () =>
      (await fetch('/assets/systemcore-face.png')).headers.get('content-type'),
    ),
  ).toBe('image/png')
  await page.goto('/reference?type=videos&q=powerpole')
  await expect(page.getByRole('button', { name: 'Video offline' })).toHaveCount(3)
  await page
    .locator('.practical-card')
    .filter({ hasText: 'Inspect a Powerpole crimp' })
    .getByRole('link', { name: 'Open related tutorial' })
    .click()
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
      await expect(svg.locator('image')).toHaveAttribute('href', '/assets/systemcore-face.png')
      // Measurements from Limelight's STEP, independent of the hit areas.
      const rows: [string, number, number][] = [
        ['Power / Bridge', 29.58, 9.53],
        ['LINK', 46.51, 7.41],
        ['CONF', 17.75, 7.41],
        ...[62.85, 76.55, 90.25, 103.95, 117.65].map((x): [string, number, number] => ['CAN', x, 7.2]),
        ['RSL', 8, 57.48],
        ...[21.08, 28.25, 35.42, 42.59, 49.76, 56.93].map((x): [string, number, number] => [
          'Smart I/O',
          x,
          63.25,
        ]),
        ...[76.21, 87.38, 98.55, 109.71].map((x): [string, number, number] => ['USB / I²C', x, 59.31]),
        ['USB / I²C', 120.03, 54.69],
        ['USB / I²C', 127.2, 54.69],
        ['Ethernet', 125, 29.5],
        ['Status display', 56.25, 29.71],
        ['Compute', 90, 30],
      ]
      await svg.scrollIntoViewIfNeeded()
      for (const [label, x, y] of rows) {
        const pt = await svg.evaluate(
          (s, [x, y]) => {
            const p = new DOMPoint(x, y).matrixTransform((s as SVGSVGElement).getScreenCTM()!)
            return {
              x: p.x,
              y: p.y,
              target: document
                .elementFromPoint(p.x, p.y)
                ?.closest('[role=button]')
                ?.getAttribute('aria-label'),
            }
          },
          [x, y],
        )
        expect(pt.target).toBe('Inspect ' + label)
        if (touch) await page.touchscreen.tap(pt.x, pt.y)
        else await page.mouse.click(pt.x, pt.y)
        await expect(
          page.getByRole('button', { name: 'Inspect ' + label, exact: true }),
        ).toHaveAttribute('aria-pressed', 'true')
        if (label === 'Ethernet' || label === 'Compute') {
          const action = await page.locator('.inspector .applied-panel .btn').boundingBox()
          const docs = await page.getByRole('link', { name: 'Source documentation' }).boundingBox()
          if (!action || !docs) throw Error('Missing Systemcore action or source link')
          const gap = touch ? docs.y - action.y - action.height : docs.x - action.x - action.width
          expect(gap).toBeGreaterThanOrEqual(12)
        }
      }
    })
  })
}
