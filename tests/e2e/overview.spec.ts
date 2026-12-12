import { expect, test } from '@playwright/test'
import { lessons } from '../../src/content'

test('the first laptop view exposes the lesson, hardware, and three workbenches', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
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
  await expect(page.getByRole('heading', { name: 'Competition Troubleshooting' })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Continue learning' })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.getByRole('link', { name: 'View all simulators' }).click()
  await expect(page.getByRole('heading', { name: 'Simulators', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})
