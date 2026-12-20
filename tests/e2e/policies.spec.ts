import { test, expect } from '@playwright/test'

test('workbench credits open the manufacturer section without leaving the robot', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators/wiring?project=mk5i&view=realistic')
  const note = page.locator('.sim-workbench .sim-manufacturer-note')
  await expect(note).toContainText('not affiliated with, sponsored by or endorsed by')
  for (const name of ['REV Robotics', 'WestCoast Products (WCP)', 'CTR Electronics']) {
    await expect(note).toContainText(name)
  }
  const opened = page.waitForEvent('popup')
  await note.getByRole('link', { name: /Manufacturer credits/ }).click()
  const terms = await opened
  await expect(terms).toHaveURL('/terms#manufacturers')
  const heading = terms.getByRole('heading', { name: 'Manufacturer acknowledgments' })
  await expect(heading).toBeInViewport({ ratio: 1 })
  await expect(terms.getByText('not affiliated with, sponsored by or endorsed by')).toBeInViewport()
  await expect(terms.getByText(/Kraken X60 integrates/)).toBeVisible()
  const contact = terms.getByText('For questions or concerns, contact info@team8029.com.')
  await expect(contact.getByRole('link')).toHaveAttribute('href', 'mailto:info@team8029.com')
  await expect(terms.getByText('Availability and responsibility')).toHaveCount(0)
  await terms.close()
  await expect(page.locator('.sim-module-frame')).toHaveCount(4)
})

test('the policy links and contact work across the workspace and on direct visits', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators/wiring?project=mk5i&view=realistic')
  await expect(page.locator('.sim-module-frame')).toHaveCount(4)
  await expect(page.locator('.bench-safety')).toHaveAttribute('href', '/safety')
  const team = page.getByRole('contentinfo').getByRole('link', { name: /Steel Bronco Robotics/ })
  await expect(team).toHaveAttribute('href', 'https://team8029.com/')
  await expect(team).toHaveAttribute('target', '_blank')
  await expect(team.locator('svg')).toBeVisible()
  const footer = page.getByRole('navigation', { name: 'Site policies' })
  await expect(footer.getByRole('link', { name: 'info@team8029.com' })).toHaveAttribute(
    'href',
    'mailto:info@team8029.com',
  )
  for (const [path, title] of [
    ['privacy', 'Privacy policy'],
    ['terms', 'Terms of use'],
    ['safety', 'Robot safety'],
  ]) {
    await footer.getByRole('link', { name: title }).click()
    await expect(page).toHaveURL('/' + path)
    await page.reload()
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page).toHaveTitle(title + ' | wireFrame8029')
    if (path === 'privacy') {
      await expect(page.getByRole('link', { name: 'Vercel Web Analytics' })).toHaveAttribute(
        'href',
        'https://vercel.com/docs/analytics/privacy-policy',
      )
    }
    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  }
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  const menuTeam = page.locator('#workspace-navigation').getByRole('link', { name: /Steel Bronco/ })
  await expect(menuTeam).toBeVisible()
  await expect(menuTeam).toHaveAttribute('href', 'https://team8029.com/')
})

test('clearing training data requires confirmation and preserves unrelated keys and preferences', async ({
  page,
}) => {
  await page.goto('/settings')
  const prefix = 'wireframe8029.v1.'
  const records = [
    'attempts',
    'study-notes',
    'workbench-saved',
    'capstone-evidence',
    'saved-references',
    'workbench-draft',
  ]
  await page.evaluate(
    ({ prefix, records }) => {
      for (const key of records) localStorage.setItem(prefix + key, '[]')
      localStorage.setItem(prefix + 'theme', '"light"')
      localStorage.setItem('unrelated', 'keep')
    },
    { prefix, records },
  )
  const clear = page.getByRole('button', { name: 'Clear training data' })
  await clear.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect(await page.evaluate((key) => localStorage.getItem(key), prefix + 'study-notes')).toBe('[]')
  await clear.click()
  await page.getByRole('button', { name: 'Delete training data' }).click()
  await expect(page.getByText('Training data cleared from this browser.')).toBeVisible()
  await page.reload()
  const stored = await page.evaluate(() => ({ ...localStorage }))
  for (const key of records) expect(stored[prefix + key]).toBeUndefined()
  expect(stored.unrelated).toBe('keep')
  expect(stored[prefix + 'theme']).toBe('"light"')
})
