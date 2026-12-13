import { expect, test } from '@playwright/test'
import { lessons } from '../../src/content'

test('the first laptop view exposes the lesson, hardware, and three workbenches', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
  const brand = page.getByRole('link', { name: 'wireFrame8029 home' })
  await expect(brand).toHaveAttribute('href', '/')
  await expect(brand).toHaveText('')
  await expect(brand.locator('img')).toBeVisible()
  await expect(page).toHaveTitle(/ \| wireFrame8029$/)
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByRole('link', { name: 'Start learning' })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Inspect Systemcore hardware' })).toBeInViewport()
  for (const name of ['Wiring workbench', 'Power distribution', 'CAN network']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeInViewport({ ratio: 1 })
  }
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('link', { name: 'View all simulators' }).click()
  await page.getByRole('button', { name: 'Electrical', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'CAN network' })).toHaveCount(0)
  await page.getByRole('link', { name: /Wiring workbench/ }).click()
  await expect(page.locator('.react-flow__edge-path').first()).toBeVisible()
})

test('learning path resumes the first missing lesson and handles a complete course', async ({
  page,
}) => {
  const core = lessons.filter((l) => l.unit > 0)
  const pending = core.filter((l) => l.unit === 5)[1]
  const results = core.map((l) => ({
    lesson: l.id,
    mode: 'lesson',
    passed: true,
    date: '2026-12-01T15:00:00Z',
  }))
  await page.goto('/')
  await page.evaluate(
    (data) => localStorage.setItem('wireframe8029.v1.attempts', JSON.stringify(data)),
    results.filter((r) => r.lesson !== pending.id),
  )
  await page.reload()
  const href = '/learn/' + pending.id
  await expect(page.getByRole('link', { name: 'Continue learning' })).toHaveAttribute('href', href)
  await expect(page.getByRole('link', { name: /Unit 05/ })).toHaveAttribute('href', href)
  await page.evaluate(
    (data) => localStorage.setItem('wireframe8029.v1.attempts', JSON.stringify(data)),
    results,
  )
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Course complete' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Review my progress' })).toHaveAttribute(
    'href',
    '/progress',
  )
})

test('phone overview keeps a long unit title, course controls and directory reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.evaluate(
    (ids) => {
      localStorage.setItem(
        'wireframe8029.v1.attempts',
        JSON.stringify(
          ids.map((lesson) => ({
            lesson,
            mode: 'lesson',
            passed: true,
            date: '2026-12-01T15:00:00Z',
          })),
        ),
      )
    },
    lessons.filter((l) => l.unit > 0 && l.unit < 10).map((l) => l.id),
  )
  await page.reload()
  const brand = page.locator('.topbar').getByRole('link', { name: 'wireFrame8029 home' })
  await expect(brand).toHaveText('')
  await expect(brand.locator('img')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Competition Troubleshooting' })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Continue learning' })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.getByRole('link', { name: 'View all simulators' }).click()
  await expect(page.getByRole('heading', { name: 'Simulators', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('Systemcore tilts on hover and scroll while the inspection link stays still', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const link = page.getByRole('link', { name: /Inspect Systemcore hardware/ })
  const model = link.locator('.controller-model')
  const reflection = link.locator('.controller-reflection')
  await expect(model).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const bounds = await link.boundingBox()
  const atRest = await model.evaluate((el) => getComputedStyle(el).transform)
  await link.hover({ position: { x: 100, y: 90 } })
  await expect(reflection).toHaveCSS('opacity', '1')
  await expect(model).not.toHaveCSS('transform', atRest)
  const tilt = await model.evaluate((el) => {
    const matrix = new DOMMatrix(getComputedStyle(el).transform)
    return Math.acos(matrix.m33) * (180 / Math.PI)
  })
  expect(tilt).toBeGreaterThan(0)
  expect(tilt).toBeLessThan(2.5)
  const highlights = await reflection.locator('span').evaluateAll(async (layers) => {
    return Promise.all(
      layers.map(async (layer) => {
        const mask = new Image()
        mask.src = getComputedStyle(layer).maskImage.slice(5, -2)
        await mask.decode()
        const movement = new DOMMatrix(getComputedStyle(layer, '::before').transform)
        return { mask: mask.src, travel: Math.abs(movement.m41) }
      }),
    )
  })
  expect(new Set(highlights.map((layer) => layer.mask)).size).toBe(3)
  const [housing, raised, glass] = highlights
  expect(glass.travel).toBeGreaterThan(0)
  expect(glass.travel).toBeLessThan(housing.travel)
  expect(raised.travel).toBeGreaterThan(housing.travel)
  expect(await link.boundingBox()).toEqual(bounds)
  await page.mouse.move(0, 0)
  await expect(reflection).toHaveCSS('opacity', '0')
  await expect(model).toHaveCSS('transform', atRest)
  await page.evaluate(() => window.scrollTo(0, 96))
  await expect(model).not.toHaveCSS('transform', atRest)
  await expect(reflection).not.toHaveCSS('opacity', '0')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await link.hover()
  await expect(model).toHaveCSS('transform', 'none')
  await expect(reflection).toBeHidden()
  await link.click()
  await expect(page).toHaveURL(/simulators\/hardware$/)
})

test('shared links include the square wF8029 logo before scripts run', async ({ request }) => {
  const html = await (await request.get('/learn')).text()
  for (const tag of ['og:image', 'twitter:image']) {
    const src = html.match(new RegExp(`"${tag}"\\s+content="([^"]+)"`))?.[1]
    expect(src).toMatch(/^(https?:\/\/[^/]+)?\/assets\/icon-512\.png$/)
  }
  const logo = await request.get('/assets/icon-512.png')
  expect(logo.headers()['content-type']).toContain('image/png')
})
